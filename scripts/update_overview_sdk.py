"""
update_overview_sdk.py
=======================
Multi-agent orchestrator using the Claude Agent SDK (claude_agent_sdk).
Updates the Course Overview page (app/src/app/summary/).

Key design points:
  - No manual agentic loop - query() handles tool execution internally.
  - Subagents defined via AgentDefinition; the coordinator invokes them via
    the built-in Agent tool (not a custom Task tool).
  - Agents pass data via JSON artifact files in RUN_DIR, not by shuttling large
    blobs through the coordinator prompt. The coordinator passes only file paths.
  - The current page is a BASELINE, not a fixed contract: the flow may add or
    remove UI sections and data-model entries when relevant. Reliability comes
    from backups + a typecheck gate, not from locking agents to today's shape.
  - Async by default (AsyncIterator[Message]).

Naming note - Task vs Agent:
  The official exam PDF refers to the subagent-spawning tool as the "Task tool" and says
  allowedTools must include "Task". This was the correct name before Claude Code v2.1.63,
  when the tool was renamed to "Agent". Old "Task" references still work as aliases, but
  current code and docs use "Agent" - hence allowed_tools=["Read", "Agent"] below.
  Note: subagents cannot spawn other subagents - only the main thread (the coordinator)
  can use the Agent tool, which is why the coverage auto-fix loop is coordinator-driven.

Architecture:
  Coordinator  --Agent-->  scenarios_analyzer   -> scenarios.json         (parallel)
               --Agent-->  domains_analyzer     -> domains.json           (parallel)
               --Agent-->  questions_analyzer   -> questions_coverage.json (parallel)
               --Agent-->  change_detector      -> scope_changes.json (web check, sequential)
               --Agent-->  summary_compiler     -> content_plan.json   (sequential)
               --Agent-->  page_updater         writes examGuide.ts/page.tsx/page.module.css
               --Agent-->  coverage_reviewer    -> coverage_report.json
               (coordinator reads the report and re-dispatches fixes, bounded)

Usage (from repo root):
  uv run python scripts/update_overview_sdk.py
"""

import asyncio
import shutil
import subprocess
from pathlib import Path
from typing import Any

from claude_agent_sdk import AgentDefinition, ClaudeAgentOptions, HookMatcher, query
from dotenv import load_dotenv
from rich.console import Console
from rich.panel import Panel

load_dotenv()
console = Console()

REPO_ROOT = Path(__file__).parent.parent
APP_DIR = REPO_ROOT / "app"
SUMMARY_DIR = APP_DIR / "src" / "app" / "summary"
SUMMARY_PAGE = SUMMARY_DIR / "page.tsx"
DATA_FILE = APP_DIR / "src" / "data" / "examGuide.ts"
CSS_MODULE = SUMMARY_DIR / "page.module.css"
QUESTIONS_FILE = REPO_ROOT / "app" / "src" / "data" / "questions.json"
EXAM_PDF = REPO_ROOT / "scripts" / "official-exam-info.pdf"

# Intermediate artifacts shared between agents (one JSON file per stage).
RUN_DIR = REPO_ROOT / "scripts" / ".overview_run"
SCENARIOS_ARTIFACT = RUN_DIR / "scenarios.json"
DOMAINS_ARTIFACT = RUN_DIR / "domains.json"
QUESTIONS_ARTIFACT = RUN_DIR / "questions_coverage.json"
SCOPE_ARTIFACT = RUN_DIR / "scope_changes.json"
PLAN_ARTIFACT = RUN_DIR / "content_plan.json"
COVERAGE_ARTIFACT = RUN_DIR / "coverage_report.json"

# Files backed up before the run and restored if the run fails or typecheck breaks.
_BACKUP_TARGETS = (DATA_FILE, SUMMARY_PAGE, CSS_MODULE)

# Flip to False for a full-quality run.
CHEAP_TEST = False
_MODEL = "claude-haiku-4-5-20251001" if CHEAP_TEST else None  # None = SDK default (Sonnet)

# Generous cap so a full run plus ~2 coverage fix iterations completes, but a
# runaway loop cannot continue forever.
_MAX_TURNS = 60

_ALLOWED_APP_FILES = {str(SUMMARY_PAGE), str(DATA_FILE), str(CSS_MODULE)}


def _is_allowed_write(file_path: str) -> bool:
    return file_path in _ALLOWED_APP_FILES or file_path.startswith(str(RUN_DIR))


async def _guard_write(hook_input: dict[str, Any], _tool_use_id: str | None, _context: Any) -> Any:
    """PreToolUse guard for Write/Edit.

    The Python Agent SDK honors the hookSpecificOutput/permissionDecision shape -
    the older {"decision": "block"} form is ignored, so do NOT use it.
    Returning {} allows the operation.
    """
    if hook_input.get("tool_name") not in ("Write", "Edit"):
        return {}
    file_path = hook_input.get("tool_input", {}).get("file_path", "")
    if _is_allowed_write(file_path):
        return {}
    return {
        "hookSpecificOutput": {
            "hookEventName": "PreToolUse",
            "permissionDecision": "deny",
            "permissionDecisionReason": (
                f"Write to '{file_path}' not permitted. Allowed: examGuide.ts, page.tsx, "
                f"page.module.css, and files under {RUN_DIR}."
            ),
        }
    }


# -----------------------------------------------------------------------------
# SUBAGENT DEFINITIONS
# Each AgentDefinition has: description (used by the coordinator for routing),
# prompt (the subagent's system instructions), and tools (built-in tool allowlist).
# Analyzers read the authoritative source (PDF / questions.json) and write their
# findings to a JSON artifact file so downstream agents read structured data
# instead of receiving it second-hand through the coordinator prompt.
# All generated content MUST be ASCII only (see CLAUDE.md).
# -----------------------------------------------------------------------------

_ASCII_RULE = (
    "ASCII only: in everything you write use '-' not en/em dashes, '\"' not curly quotes, "
    "'...' not an ellipsis character, and plain '*' or '-' for bullets. No typographic punctuation."
)

AGENTS: dict[str, AgentDefinition] = {
    "scenarios_analyzer": AgentDefinition(
        description=(
            "Analyses all Claude Certified Architect exam scenarios from the exam PDF. "
            "Use to extract scenario slugs, display labels, domain coverage strings, and summaries. "
            "Reads the exam PDF and writes its findings to a JSON artifact path given in the prompt."
        ),
        prompt=(
            "You are a scenario analysis agent for the Claude Certified Architect exam prep app.\n"
            "Read the exam PDF file whose path is given to you, then extract all exam scenarios.\n"
            "Write a JSON object to the artifact path given to you with a 'scenarios' array. "
            "Each entry must include: slug (kebab-case), label, "
            "domains (e.g. 'Domain 1 - Domain 2 - Domain 5'), summary (2-3 sentences).\n"
            f"{_ASCII_RULE}"
        ),
        tools=["Read", "Write"],
        model=_MODEL,
    ),
    "domains_analyzer": AgentDefinition(
        description=(
            "Summarises the exam domains from the exam PDF (names, descriptions, key concepts, "
            "and percentage weightings). Reads the exam PDF and writes findings to a JSON artifact path."
        ),
        prompt=(
            "You are a domain analysis agent for the Claude Certified Architect exam prep app.\n"
            "Read the exam PDF file whose path is given to you, then summarise each exam domain.\n"
            "Write a JSON object to the artifact path given to you with a 'domains' array. "
            "Each entry must include: number (int), name (string), description (2-3 sentences), "
            "keyConcepts (array of 5-6 specific concept strings), weighting (int percentage).\n"
            f"{_ASCII_RULE}"
        ),
        tools=["Read", "Write"],
        model=_MODEL,
    ),
    "questions_analyzer": AgentDefinition(
        description=(
            "Reads app/src/data/questions.json and analyses question distribution by scenario. "
            "Use to identify question counts per scenario and coverage gaps. "
            "Writes findings to a JSON artifact path."
        ),
        prompt=(
            "You are a question coverage analysis agent for an exam prep app.\n"
            "Read the questions.json file whose path is given to you. Each question has a "
            "'scenario' field. Analyse the distribution across scenarios.\n"
            "Write a JSON object to the artifact path given to you with:\n"
            "  scenario_counts: array of {scenario, count}\n"
            "  coverage_notes: array of strings noting imbalances or gaps.\n"
            f"{_ASCII_RULE}"
        ),
        tools=["Read", "Write"],
        model=_MODEL,
    ),
    "change_detector": AgentDefinition(
        description=(
            "Checks the live web for changes to the official Claude Certified Architect exam scope "
            "and compares current public information against the analyzer summaries. "
            "Reads the analyzer artifacts, searches the web, and writes a scope-change report artifact."
        ),
        prompt=(
            "You are an exam-scope change detection agent.\n"
            "Read the analyzer artifact files whose paths are given to you (scenarios, domains, "
            "question coverage) - these summarise what the app currently teaches.\n"
            "Use WebSearch and WebFetch to find the CURRENT official information about the "
            "'Claude Certified Architect - Foundations' certification (exam structure, domains, "
            "scenarios, scope). Prefer official Anthropic / Claude sources.\n"
            "Compare the live information against the analyzer summaries and write a JSON object "
            "to the artifact path given to you with:\n"
            "  scope_changes: array of {change_type ('added'|'removed'|'changed'|'confirmed'), "
            "area, description, source_url, confidence ('high'|'medium'|'low')}\n"
            "  summary: 1-2 sentence overall assessment.\n"
            "Only report a removal/change when you have a concrete web source for it; otherwise "
            "mark items as 'confirmed'. Always include source_url for non-confirmed changes.\n"
            f"{_ASCII_RULE}"
        ),
        tools=["Read", "Write", "WebSearch", "WebFetch"],
        model=_MODEL,
    ),
    "summary_compiler": AgentDefinition(
        description=(
            "Synthesises the analyzer artifacts and the web scope-change report into a single "
            "flexible content plan describing the UI sections the overview page should contain. "
            "Reads all upstream artifacts plus the current page as a baseline and writes content_plan.json. "
            "Use as the compilation step before page_updater."
        ),
        prompt=(
            "You are a content compilation agent for an exam prep app.\n"
            "Read the artifact files whose paths are given to you (scenarios, domains, question "
            "coverage, scope changes) AND the CURRENT examGuide.ts + page.tsx given as a baseline.\n"
            "Decide what the Course Overview page SHOULD contain. You are NOT limited to the "
            "current sections - you may propose new sections or remove ones that are out of scope.\n"
            "Write a JSON object to the artifact path given to you with:\n"
            "  intro: a 3-4 sentence overview paragraph string\n"
            "  sections: array of {id, title, action ('keep'|'update'|'add'|'remove'), "
            "kind (e.g. 'scenarios'|'domains'|'exam_structure'|'tips'|'profile'|<new>), content}\n"
            "    where 'content' holds the structured data for that section "
            "(e.g. for 'domains': the full domains array with number/name/description/keyConcepts/weighting)\n"
            "  notes: free-form array of strings explaining notable decisions.\n"
            "REMOVAL GUARDRAIL: only use action 'remove' when the scope_changes report has explicit "
            "web evidence (a source_url) that the content is out of scope. Otherwise default to "
            "'keep' or 'update' - never delete good content on a guess.\n"
            f"{_ASCII_RULE}"
        ),
        tools=["Read", "Write"],
        model=_MODEL,
    ),
    "page_updater": AgentDefinition(
        description=(
            "Turns the compiled content plan into a working Next.js page. Reads content_plan.json "
            "and the current summary files, then edits examGuide.ts (content/data model), page.tsx "
            "(section components + layout), and page.module.css (styles). Use as the build step, "
            "and again to apply fixes the coverage_reviewer reports."
        ),
        prompt=(
            "You are a TypeScript/React page generation agent for a Next.js App Router exam prep app.\n"
            "The summary page lives in three files whose paths are given to you:\n"
            "  - examGuide.ts          : exported constants (e.g. EXAM_SCENARIOS, EXAM_DOMAINS, "
            "EXAM_STRUCTURE, EXAM_TIPS) - the data model\n"
            "  - page.tsx         : imports from examGuide.ts and renders one component per section\n"
            "  - page.module.css  : CSS module classes\n\n"
            "You are given a compiled content plan (content_plan.json). Apply it:\n"
            "1. Read all three files plus the plan to understand the current structure.\n"
            "2. For action 'update'/'keep': edit the matching examGuide.ts export in place (prefer the "
            "   Edit tool for surgical changes so dense existing content is not lost).\n"
            "3. For action 'add': add/extend a examGuide.ts export, add a matching section component in "
            "   page.tsx, and render it in SummaryPage. REUSE existing CSS module classes first "
            "   (section, sectionTitle, card*, *List, etc.); only add new classes in page.module.css "
            "   when no existing class fits, to keep the visual language consistent.\n"
            "4. For action 'remove': delete the export, its component, its usage in SummaryPage, and "
            "   any now-orphaned CSS classes.\n"
            "CONSISTENCY CONTRACT: examGuide.ts exports, page.tsx imports/usage, and page.module.css "
            "classes MUST stay mutually consistent - the project is type-checked with tsc. If you "
            "add an export, wire it into page.tsx; if you remove one, remove all references.\n"
            "Preserve the existing import style, the section-component pattern, and Link usage.\n"
            f"{_ASCII_RULE}"
        ),
        tools=["Read", "Edit", "Write"],
        model=_MODEL,
    ),
    "coverage_reviewer": AgentDefinition(
        description=(
            "Final QA reviewer. Reads the finished examGuide.ts/page.tsx and questions.json plus the "
            "analyzer artifacts, validates a content/UX checklist, and writes coverage_report.json. "
            "Use after page_updater. Reports gaps for the coordinator to fix; does not edit files."
        ),
        prompt=(
            "You are a coverage and UX QA reviewer for the Course Overview page.\n"
            "Read the final examGuide.ts and page.tsx, the questions.json, and the analyzer artifacts "
            "whose paths are given to you. Validate this checklist:\n"
            "  - Exam setup is present (total questions, passing score, key structure facts).\n"
            "  - Most-important details are surfaced (domain weightings, 'all scenarios in scope / "
            "    subset selected per sitting', out-of-scope topics).\n"
            "  - Every domain and every scenario from the analyzer artifacts is represented.\n"
            "  - Link/UX integrity: every <Link href=...> resolves to a real destination - "
            "    '/quiz?scenario=<slug>' slugs must exist in the scenarios data / questions.json, "
            "    and '/quiz', '/flashcards', '/' are valid routes. Flag dead or placeholder links.\n"
            "Write a JSON object to the artifact path given to you with:\n"
            "  checks: array of {name, passed (bool), detail}\n"
            "  passed: bool (true only if every check passed)\n"
            f"{_ASCII_RULE}"
        ),
        tools=["Read", "Write"],
        model=_MODEL,
    ),
}


# -----------------------------------------------------------------------------
# COORDINATOR PROMPT
# -----------------------------------------------------------------------------

COORDINATOR_PROMPT = f"""
You are orchestrating an update to the Claude Certified Architect exam prep Course Overview page.
You delegate to specialist subagents via the Agent tool. Each subagent has ISOLATED context and
cannot see prior conversation turns, so you MUST pass every needed file path explicitly in the
prompt you give each agent. Agents exchange data through JSON artifact files (paths below), so
you only need to pass file paths, never large content blobs.

Files (read-only sources):
  Exam PDF      : {EXAM_PDF}
  Overview page : {SUMMARY_PAGE}
  Data model    : {DATA_FILE}
  CSS module    : {CSS_MODULE}
  Questions data: {QUESTIONS_FILE}

Artifact files (written/read by agents, all under {RUN_DIR}):
  scenarios       : {SCENARIOS_ARTIFACT}
  domains         : {DOMAINS_ARTIFACT}
  question coverage: {QUESTIONS_ARTIFACT}
  scope changes   : {SCOPE_ARTIFACT}
  content plan    : {PLAN_ARTIFACT}
  coverage report : {COVERAGE_ARTIFACT}

Follow this workflow:

STEP 1 - ANALYSIS (you may dispatch these three together; they are independent):
  - scenarios_analyzer: read the exam PDF {EXAM_PDF}; write to {SCENARIOS_ARTIFACT}
  - domains_analyzer  : read the exam PDF {EXAM_PDF}; write to {DOMAINS_ARTIFACT}
  - questions_analyzer: read {QUESTIONS_FILE}; write to {QUESTIONS_ARTIFACT}

STEP 2 - WEB SCOPE CHECK:
  - change_detector: read {SCENARIOS_ARTIFACT}, {DOMAINS_ARTIFACT}, {QUESTIONS_ARTIFACT};
    check the live web for the current official exam scope; write to {SCOPE_ARTIFACT}

STEP 3 - COMPILATION:
  - summary_compiler: read {SCENARIOS_ARTIFACT}, {DOMAINS_ARTIFACT}, {QUESTIONS_ARTIFACT},
    {SCOPE_ARTIFACT}, and the current {DATA_FILE} + {SUMMARY_PAGE} as a baseline;
    write a flexible content plan to {PLAN_ARTIFACT}

STEP 4 - PAGE UPDATE:
  - page_updater: read {PLAN_ARTIFACT} and the current {DATA_FILE}, {SUMMARY_PAGE}, {CSS_MODULE};
    apply the plan, editing those three files. It may add or remove sections per the plan.

STEP 5 - COVERAGE REVIEW (auto-fix loop, at most 2 fix iterations):
  - coverage_reviewer: read final {DATA_FILE}, {SUMMARY_PAGE}, {QUESTIONS_FILE}, and the analyzer
    artifacts; write {COVERAGE_ARTIFACT}.
  - Read {COVERAGE_ARTIFACT}. If passed is true, you are done.
  - If passed is false, decide how to fix each failing check and route it to the BEST-SUITED
    subagent (not always page_updater). For example:
      * missing/incorrect domain or scenario -> re-run domains_analyzer / scenarios_analyzer,
        then summary_compiler, then page_updater
      * a suspected scope change -> re-run change_detector
      * a broken link, wiring, or structural issue -> page_updater directly
    Then re-run coverage_reviewer. Repeat at most twice.
  - If checks still fail after 2 iterations, STOP and clearly summarise the remaining gaps for a
    human in your final message.

When finished, give a short summary of what changed and the final coverage status.
""".strip()


# -----------------------------------------------------------------------------
# MESSAGE HANDLING
# -----------------------------------------------------------------------------


def _print_message(message: Any) -> None:
    """Print relevant progress info from each streamed message."""
    msg_type = type(message).__name__

    if msg_type == "AssistantMessage":
        # Attribute output to a subagent when the message originates inside one.
        parent = getattr(message, "parent_tool_use_id", None)
        prefix = "    " if parent else ""
        for block in getattr(message, "content", []):
            block_type = type(block).__name__
            if block_type == "TextBlock":
                text = (getattr(block, "text", "") or "").strip()
                if text:
                    console.print(f"{prefix}[dim]{text[:300]}[/dim]")
            elif block_type == "ToolUseBlock":
                name = getattr(block, "name", "")
                inp = getattr(block, "input", {}) or {}
                if name == "Agent":
                    subagent = inp.get("subagent_type", "?")
                    console.print(f"[bold cyan]  -> {subagent}[/bold cyan]")
                elif name in ("Read", "Write", "Edit"):
                    path = inp.get("file_path", inp.get("path", "?"))
                    console.print(f"{prefix}  [dim]{name}: {path}[/dim]")
                elif name in ("WebSearch", "WebFetch"):
                    q = inp.get("query", inp.get("url", ""))
                    console.print(f"{prefix}  [dim]{name}: {q}[/dim]")

    elif msg_type == "ResultMessage":
        cost = getattr(message, "total_cost_usd", None)
        result = (getattr(message, "result", "") or "").strip()
        console.print()
        if cost is not None:
            console.print(f"[dim]Total cost: ${cost:.4f}[/dim]")
        if result:
            console.print(f"[bold]Result:[/bold] {result[:800]}")


# -----------------------------------------------------------------------------
# BACKUP / RESTORE / VERIFY
# -----------------------------------------------------------------------------


def _backup_paths() -> dict[Path, Path]:
    return {target: RUN_DIR / f"{target.name}.bak" for target in _BACKUP_TARGETS}


def _make_backups() -> None:
    for target, backup in _backup_paths().items():
        if target.exists():
            shutil.copy2(target, backup)


def _restore_backups() -> None:
    for target, backup in _backup_paths().items():
        if backup.exists():
            shutil.copy2(backup, target)
    console.print("[yellow]Restored summary files from pre-run backups.[/yellow]")


def _type_check() -> bool:
    """Run the app's tsc type-check. Returns True on success."""
    console.print("\n[dim]Running npm run type-check in app/ ...[/dim]")
    proc = subprocess.run(
        ["npm", "run", "type-check"],
        cwd=str(APP_DIR),
        capture_output=True,
        text=True,
    )
    if proc.returncode == 0:
        console.print("[green]Type-check passed.[/green]")
        return True
    console.print("[red]Type-check FAILED:[/red]")
    console.print((proc.stdout or "")[-2000:])
    console.print((proc.stderr or "")[-2000:])
    return False


# -----------------------------------------------------------------------------
# ENTRY POINT
# -----------------------------------------------------------------------------


async def run() -> None:
    for required in (EXAM_PDF, SUMMARY_PAGE, DATA_FILE, QUESTIONS_FILE):
        if not required.exists():
            console.print(f"[red]Error: {required} not found[/red]")
            return

    RUN_DIR.mkdir(parents=True, exist_ok=True)
    _make_backups()

    title = "Overview Update - Agent SDK Run" + (" [CHEAP TEST MODE]" if CHEAP_TEST else "")
    console.print(Panel(f"[bold]{title}[/bold]", style="cyan" if not CHEAP_TEST else "yellow"))
    console.print(f"[dim]Page:      {SUMMARY_PAGE}[/dim]")
    console.print(f"[dim]Questions: {QUESTIONS_FILE}[/dim]")
    console.print(f"[dim]Run dir:   {RUN_DIR}[/dim]")
    if CHEAP_TEST:
        console.print(f"[dim]Model:     {_MODEL} (set CHEAP_TEST=False for full quality)[/dim]")
    console.print()

    try:
        async for message in query(
            prompt=COORDINATOR_PROMPT,
            options=ClaudeAgentOptions(
                cwd=str(REPO_ROOT),
                allowed_tools=["Read", "Agent"],  # "Agent" is the post-v2.1.63 rename of "Task"
                permission_mode="acceptEdits",     # auto-approve Read/Write/Edit without prompting
                hooks={"PreToolUse": [HookMatcher(matcher="Write|Edit", hooks=[_guard_write])]},
                model=_MODEL,
                max_turns=_MAX_TURNS,
                # Load project CLAUDE.md + .claude/rules so agents honor repo conventions.
                setting_sources=["project"],
                agents=AGENTS,
            ),
        ):
            _print_message(message)
    except Exception as exc:  # noqa: BLE001 - surface and roll back on any failure
        console.print(f"[red]Run failed: {exc}[/red]")
        _restore_backups()
        return

    if not _type_check():
        _restore_backups()
        return

    console.print("\n[bold green]Overview update complete.[/bold green]")


def main() -> None:
    asyncio.run(run())


if __name__ == "__main__":
    main()
