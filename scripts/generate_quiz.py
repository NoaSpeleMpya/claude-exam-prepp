"""
generate_quiz.py
================
Generates multiple-choice quiz questions for the Claude Certified Architect - Foundations
exam using the Claude API. Writes results to app/src/data/questions.json, replacing
questions for the chosen scenario so the Next.js app picks them up immediately.

The real exam has 6 scenarios (4 are randomly selected per sitting), each with 15 questions:
  Scenario 1: Customer Support Resolution Agent
  Scenario 2: Code Generation with Claude Code
  Scenario 3: Multi-Agent Research System
  Scenario 4: Developer Productivity with Claude
  Scenario 5: Claude Code for Continuous Integration
  Scenario 6: Structured Data Extraction

Key API patterns demonstrated:
  - Prompt caching: cache_control on the last system block (>1 024 tokens)
  - Forced tool use: tool_choice {"type": "tool", "name": "..."} for structured JSON output
  - JSON Schema in input_schema guarantees valid output shape

Usage (run from repo root):
  uv run python scripts/content_generation/generate_quiz.py --scenario customer-support-agent --count 15
  uv run python scripts/content_generation/generate_quiz.py --scenario all --count 15
"""

import argparse
import json
import os
from pathlib import Path
from typing import Any

import anthropic
from dotenv import load_dotenv
from rich.console import Console
from rich.panel import Panel

load_dotenv()
console = Console()

MODEL = os.environ.get("ANTHROPIC_MODEL", "claude-sonnet-4-6")

DATA_FILE = Path(__file__).parent.parent.parent / "app" / "src" / "data" / "questions.json"

DOMAIN_NAMES: dict[int, str] = {
    1: "Agentic Architecture & Orchestration",
    2: "Tool Design & MCP Integration",
    3: "Claude Code Configuration & Workflows",
    4: "Prompt Engineering & Structured Output",
    5: "Context Management & Reliability",
}

SCENARIOS: dict[str, dict[str, Any]] = {
    "customer-support-agent": {
        "prefix": "csa",
        "label": "Customer Support Resolution Agent",
        "domain_targets": {1: 8, 2: 6, 5: 1},
        "domains": (
            "Agentic Architecture & Orchestration, "
            "Tool Design & MCP Integration, "
            "Context Management & Reliability"
        ),
        "context": (
            "Building a customer support agent with the Claude Agent SDK. The agent handles "
            "returns, billing disputes, and account issues via MCP tools (get_customer, "
            "lookup_order, process_refund, escalate_to_human). Target: 80%+ first-contact "
            "resolution while knowing when to escalate."
        ),
    },
    "code-generation-claude-code": {
        "prefix": "cgcc",
        "label": "Code Generation with Claude Code",
        "domain_targets": {3: 10, 5: 5},
        "domains": "Claude Code Configuration & Workflows, Context Management & Reliability",
        "context": (
            "Using Claude Code to accelerate software development. The team uses it for code "
            "generation, refactoring, debugging, and documentation. Integration into the "
            "development workflow with custom slash commands, CLAUDE.md configurations, and "
            "decisions about plan mode vs direct execution."
        ),
    },
    "multi-agent-research": {
        "prefix": "mar",
        "label": "Multi-Agent Research System",
        "domain_targets": {1: 8, 2: 6, 5: 1},
        "domains": (
            "Agentic Architecture & Orchestration, "
            "Tool Design & MCP Integration, "
            "Context Management & Reliability"
        ),
        "context": (
            "A coordinator agent delegates to specialized subagents: one searches the web, "
            "one analyzes documents, one synthesizes findings, one generates reports. The "
            "system researches topics and produces comprehensive, cited reports."
        ),
    },
    "developer-productivity": {
        "prefix": "dp",
        "label": "Developer Productivity with Claude",
        "domain_targets": {1: 8, 2: 4, 3: 3},
        "domains": (
            "Tool Design & MCP Integration, "
            "Claude Code Configuration & Workflows, "
            "Agentic Architecture & Orchestration"
        ),
        "context": (
            "Building developer productivity tools using the Claude Agent SDK. The agent helps "
            "engineers explore unfamiliar codebases, understand legacy systems, generate "
            "boilerplate code, and automate repetitive tasks. It uses built-in tools "
            "(Read, Write, Bash, Grep, Glob) and integrates with MCP servers."
        ),
    },
    "ci-cd-integration": {
        "prefix": "cicd",
        "label": "Claude Code for Continuous Integration",
        "domain_targets": {3: 5, 4: 10},
        "domains": "Claude Code Configuration & Workflows, Prompt Engineering & Structured Output",
        "context": (
            "Integrating Claude Code into CI/CD pipelines. The system runs automated code "
            "reviews, generates test cases, and provides feedback on pull requests. Designing "
            "prompts that provide actionable feedback and minimize false positives."
        ),
    },
    "structured-data-extraction": {
        "prefix": "sde",
        "label": "Structured Data Extraction",
        "domain_targets": {4: 8, 5: 7},
        "domains": "Prompt Engineering & Structured Output, Context Management & Reliability",
        "context": (
            "Building a structured data extraction system using Claude. The system extracts "
            "information from unstructured documents, validates output using JSON schemas, and "
            "maintains high accuracy. It must handle edge cases gracefully and integrate with "
            "downstream systems."
        ),
    },
}

# Intentionally >1 024 tokens to demonstrate prompt caching.
SYSTEM_PROMPT = """
You are an expert question writer for the Claude Certified Architect - Foundations certification exam.
You produce rigorous scenario-grounded multiple-choice questions that test deep, practical judgment
about the Claude Agent SDK, Claude Code, the Claude API, and Model Context Protocol (MCP).

=== EXAM DOMAIN KNOWLEDGE ===

DOMAIN 1 - AGENTIC ARCHITECTURE & ORCHESTRATION

Agentic loop lifecycle:
  - Send request to Claude, inspect stop_reason: "tool_use" → execute tool and loop; "end_turn" → stop.
  - Tool results are appended to conversation history so the model reasons about the next action.
  - Model-driven decision-making (Claude chooses tools based on context) vs pre-configured decision trees.
  - Anti-patterns: parsing natural language signals to determine loop termination; setting arbitrary
    iteration caps as the primary stopping mechanism; checking for assistant text content as a
    completion indicator.

Multi-agent coordinator-subagent patterns (hub-and-spoke):
  - Coordinator manages all inter-subagent communication, error handling, and information routing.
  - Subagents have ISOLATED context - they do not automatically inherit the coordinator's conversation history.
  - Coordinator responsibilities: task decomposition, delegation, result aggregation, dynamic subagent selection.
  - Risk of overly narrow task decomposition by coordinator → incomplete topic coverage.

Subagent spawning and context passing:
  - Task tool spawns subagents; coordinator's allowedTools must include "Task".
  - Subagent context must be passed explicitly in the prompt - no automatic inheritance.
  - AgentDefinition: descriptions, system prompts, tool restrictions per subagent type.
  - Parallel subagent spawning: emit multiple Task tool calls in ONE coordinator turn.
  - Coordinator prompts should specify goals and quality criteria, not step-by-step procedures.

Multi-step workflow enforcement:
  - Programmatic enforcement (hooks, prerequisite gates) vs prompt-based guidance.
  - Prompt instructions alone have a non-zero failure rate for critical business rules.
  - PostToolUse hooks: intercept tool results for transformation before model processes them.
  - Tool call interception hooks: block policy-violating actions (e.g. refunds above $500).
  - Structured handoff summaries for escalation: customer ID, root cause, refund amount, recommended action.

Task decomposition strategies:
  - Prompt chaining (fixed sequential) for predictable multi-aspect reviews.
  - Dynamic adaptive decomposition for open-ended investigation tasks.
  - Per-file local analysis passes + separate cross-file integration pass to avoid attention dilution.

Session management:
  - --resume <session-name> to continue a named prior conversation.
  - fork_session for independent branches from a shared analysis baseline.
  - Resume when prior context is mostly valid; start fresh with structured summary when tool results are stale.


DOMAIN 2 - TOOL DESIGN & MCP INTEGRATION

Tool descriptions:
  - Tool descriptions are the PRIMARY mechanism LLMs use for tool selection.
  - Minimal descriptions → unreliable selection among similar tools.
  - Include input formats, example queries, edge cases, and boundary explanations.
  - Overlapping descriptions cause misrouting; rename or split tools to eliminate overlap.
  - System prompt wording can create unintended tool associations (keyword-sensitive).

MCP error handling:
  - isError flag signals tool failures back to the agent.
  - Error categories: transient (timeouts, unavailability), validation (invalid input),
    business (policy violations), permission errors.
  - Generic "Operation failed" errors prevent intelligent recovery decisions.
  - isRetryable boolean distinguishes retryable from non-retryable failures.
  - Local error recovery in subagents for transient failures; propagate only unresolvable errors.
  - Distinguish access failures (retry decision needed) from valid empty results (successful query, no matches).

Tool distribution across agents:
  - Too many tools (e.g. 18 instead of 4-5) degrades tool selection reliability.
  - Agents with out-of-scope tools tend to misuse them.
  - Give each agent only the tools needed for its role.
  - tool_choice: "auto" (default), "any" (must call at least one), {"type":"tool","name":"X"} (forced).

MCP server configuration:
  - Project-level (.mcp.json): shared team tooling, version-controlled.
  - User-level (~/.claude.json): personal or experimental servers.
  - Environment variable expansion in .mcp.json (e.g. ${GITHUB_TOKEN}) for secrets without committing them.
  - Tools from all configured MCP servers are available simultaneously at connection time.
  - MCP resources expose content catalogs (issue summaries, DB schemas) to reduce exploratory tool calls.
  - Choose existing community MCP servers over custom implementations for standard integrations (e.g. Jira).

Built-in tools:
  - Grep: content search (function names, error messages, import statements across files).
  - Glob: file path pattern matching (find files by name or extension, e.g. **/*.test.tsx).
  - Read/Write: full file operations; Edit: targeted modifications using unique text matching.
  - When Edit fails due to non-unique anchor text → use Read + Write as fallback.
  - Build codebase understanding incrementally: Grep for entry points, then Read to trace flows.


DOMAIN 3 - CLAUDE CODE CONFIGURATION & WORKFLOWS

CLAUDE.md hierarchy:
  - User-level: ~/.claude/CLAUDE.md - applies only to that user, NOT shared via version control.
  - Project-level: .claude/CLAUDE.md or root CLAUDE.md - shared with team via version control.
  - Directory-level: subdirectory CLAUDE.md files for area-specific instructions.
  - @import syntax references external files to keep CLAUDE.md modular.
  - .claude/rules/ for topic-specific rule files (alternative to a monolithic CLAUDE.md).
  - /memory command to verify which memory files are loaded.

Custom commands and skills:
  - Project-scoped commands: .claude/commands/ - version-controlled, available to all developers on clone.
  - User-scoped commands: ~/.claude/commands/ - personal only, not shared.
  - Skills: .claude/skills/ with SKILL.md frontmatter (context: fork, allowed-tools, argument-hint).
  - context: fork runs the skill in an isolated sub-agent, preventing output from polluting main session.
  - allowed-tools restricts which tools are available during skill execution.
  - argument-hint prompts developer for required parameters when invoked without arguments.
  - Skills = on-demand invocation; CLAUDE.md = always-loaded universal standards.

Path-specific rules:
  - .claude/rules/ files with YAML frontmatter paths: glob patterns for conditional activation.
  - Rules load ONLY when editing matching files, reducing irrelevant context and token usage.
  - Glob-pattern rules (e.g. **/*.test.tsx) apply regardless of directory - better than directory CLAUDE.md
    for conventions that span multiple directories.

Plan mode vs direct execution:
  - Plan mode: complex tasks with large-scale changes, multiple valid approaches, architectural decisions.
  - Direct execution: simple, well-scoped single-file changes (clear stack trace, single validation check).
  - Plan mode enables safe codebase exploration before committing to changes.
  - Explore subagent: isolates verbose discovery output, returns summary to preserve main context.
  - Combine: plan mode for investigation, direct execution for implementation.

Iterative refinement:
  - Concrete input/output examples are the most effective way to communicate expected transformations.
  - Test-driven iteration: write test suites first, iterate by sharing test failures.
  - Interview pattern: have Claude ask questions before implementing to surface unconsidered design concerns.
  - Address multiple interacting issues in ONE message; iterate sequentially on independent issues.

CI/CD integration:
  - -p / --print flag: non-interactive mode for automated pipelines (prevents interactive input hangs).
  - --output-format json with --json-schema: machine-parseable structured findings for inline PR comments.
  - New session per review run: the same session that generated code is less effective at reviewing it.
  - Include prior review findings in re-runs; instruct Claude to report only new or still-unaddressed issues.
  - Document testing standards, fixtures, and review criteria in CLAUDE.md to improve CI output quality.


DOMAIN 4 - PROMPT ENGINEERING & STRUCTURED OUTPUT

Explicit criteria vs vague instructions:
  - Explicit categorical criteria outperform vague instructions like "be conservative" or
    "only report high-confidence findings" for reducing false positives.
  - High false-positive categories undermine trust in accurate categories.
  - Write criteria that define WHICH issues to report (bugs, security) vs skip (minor style, local patterns).

Few-shot prompting:
  - Most effective technique for achieving consistently formatted, actionable output.
  - Demonstrates ambiguous-case handling; enables generalization to novel patterns.
  - 2-4 targeted examples for ambiguous scenarios showing reasoning for the choice made.
  - Examples showing desired output format (location, issue, severity, suggested fix).
  - Examples that distinguish acceptable patterns from genuine issues to reduce false positives.

Structured output via tool_use:
  - tool_use with JSON schemas: most reliable for guaranteed schema-compliant output.
  - Eliminates JSON syntax errors but does NOT prevent semantic errors (wrong field values, totals that don't sum).
  - tool_choice "auto": model may return text instead of calling a tool.
  - tool_choice "any": model must call at least one tool (guarantees structured output).
  - tool_choice {"type":"tool","name":"X"}: model must call exactly that tool.
  - Nullable fields: prevent the model from fabricating values to satisfy required fields.
  - Enum + "other" + detail string pattern for extensible categorization.

Validation, retry, and feedback loops:
  - Retry-with-error-feedback: append specific validation errors to prompt on retry.
  - Retries are INEFFECTIVE when required information is simply absent from the source document.
  - Retries succeed for format mismatches and structural output errors.
  - detected_pattern field: tracks which code constructs trigger findings → systematic dismissal analysis.
  - Self-correction flows: extract "calculated_total" alongside "stated_total" to flag discrepancies.

Batch processing:
  - Message Batches API: 50% cost savings, up to 24-hour processing window, no latency SLA.
  - Appropriate for: overnight reports, weekly audits, nightly test generation.
  - NOT appropriate for: blocking workflows (pre-merge checks), anything requiring real-time results.
  - Does NOT support multi-turn tool calling within a single request.
  - custom_id fields correlate batch request/response pairs.
  - Resubmit only failed items (by custom_id) with modifications (e.g. chunk oversized documents).

Multi-instance and multi-pass review:
  - Self-review limitation: model retains reasoning context from generation, less likely to question own decisions.
  - Independent review instance (no prior context) outperforms self-review instructions or extended thinking.
  - Multi-pass: per-file local analysis + separate cross-file integration pass to avoid attention dilution.


DOMAIN 5 - CONTEXT MANAGEMENT & RELIABILITY

Conversation context management:
  - Progressive summarization risk: numerical values, dates, amounts condensed into vague summaries.
  - "Lost in the middle" effect: models reliably process beginning and end; may miss middle sections.
  - Tool results accumulate tokens disproportionately to their relevance (e.g. 40+ fields when 5 are needed).
  - Trim verbose tool outputs to only relevant fields before they accumulate.
  - Extract transactional facts (amounts, dates, order IDs) into a persistent "case facts" block outside
    summarized history.
  - Place key findings summaries at the beginning; use explicit section headers to mitigate position effects.

Escalation and ambiguity resolution:
  - Escalation triggers: explicit customer request for human, policy exception/gap, inability to progress.
  - NOT reliable triggers: sentiment, self-reported confidence scores.
  - Honor explicit human-agent requests IMMEDIATELY - no investigation attempt first.
  - When issue is within agent capability: acknowledge frustration, offer resolution, escalate only if
    customer reiterates their preference.
  - Escalate when policy is ambiguous or silent on the customer's specific request.
  - Multiple customer matches → ask for additional identifiers, never select by heuristic.

Error propagation across multi-agent systems:
  - Structured error context: failure type, attempted query, partial results, alternative approaches.
  - Distinguishes access failures (retry decisions needed) from valid empty results (no matches).
  - Generic statuses ("search unavailable") hide valuable context from the coordinator.
  - Anti-patterns: silently suppressing errors (returning empty as success); terminating entire workflow on
    single failures.
  - Subagents implement local recovery for transient failures; propagate only unresolvable errors with partial
    results and what was attempted.

Large codebase context management:
  - Context degradation in extended sessions: models reference "typical patterns" instead of specific
    earlier discoveries.
  - Scratchpad files persist key findings across context boundaries.
  - Subagent delegation isolates verbose exploration output.
  - Structured state persistence for crash recovery: agents export state to known locations; coordinator
    loads manifest on resume.
  - /compact reduces context usage during extended exploration sessions.

Human review workflows and confidence calibration:
  - Aggregate accuracy metrics (e.g. 97% overall) may mask poor performance on specific document types.
  - Stratified random sampling of high-confidence extractions for ongoing error rate measurement.
  - Field-level confidence scores calibrated with labeled validation sets for routing review attention.
  - Validate accuracy by document type AND field segment before automating high-confidence extractions.

Information provenance in multi-source synthesis:
  - Source attribution is lost during summarization when findings are compressed without claim-source mappings.
  - Synthesis agent must preserve and merge structured claim-source mappings.
  - Conflicting statistics from credible sources: annotate with attribution, do not arbitrarily select one.
  - Temporal data: require publication/collection dates to prevent temporal differences from appearing as
    contradictions.

=== QUESTION WRITING RULES ===

1. Each question has exactly 4 options (no A/B/C/D prefix in the text - the UI adds those).
2. Exactly one option is correct; the other three are plausible distractors a partially-informed
   developer might choose.
3. Never use "all of the above" or "none of the above".
4. Questions must be unambiguous and test a single concept.
5. Explanations cite the specific rule, flag, hook name, or mechanism - not just the answer restated.
6. Vary question types: definitions, scenario-based decisions, "which is NOT correct", comparison
   between approaches, specific flag/config/threshold identification.
7. Ground every question in the scenario's production context. Use realistic details like tool names,
   config file paths, and API flags from that scenario.
8. Target difficulty: a developer who skimmed the docs would likely get it wrong.
9. Do not generate two questions that test the same sub-concept within the same batch.
""".strip()


GENERATE_TOOL: anthropic.types.ToolParam = {
    "name": "generate_quiz_questions",
    "description": "Output structured multiple-choice quiz questions for a Claude exam scenario.",
    "input_schema": {
        "type": "object",
        "properties": {
            "questions": {
                "type": "array",
                "description": "List of generated quiz questions",
                "items": {
                    "type": "object",
                    "properties": {
                        "question": {"type": "string"},
                        "options": {
                            "type": "array",
                            "description": "Exactly 4 answer options (no A/B/C/D prefix)",
                            "items": {"type": "string"},
                            "minItems": 4,
                            "maxItems": 4,
                        },
                        "correctAnswer": {
                            "type": "string",
                            "enum": ["A", "B", "C", "D"],
                        },
                        "explanation": {"type": "string"},
                        "domain": {
                            "type": "integer",
                            "minimum": 1,
                            "maximum": 5,
                            "description": (
                                "The single exam domain (1-5) this question primarily tests. "
                                "Choose the one domain that best represents the core concept. "
                                "Write each question so it clearly tests exactly one domain."
                            ),
                        },
                    },
                    "required": ["question", "options", "correctAnswer", "explanation", "domain"],
                },
            }
        },
        "required": ["questions"],
    },
}


def generate_for_scenario(
    client: anthropic.Anthropic, scenario: str, count: int
) -> list[dict[str, Any]]:
    meta = SCENARIOS[scenario]
    prefix = meta["prefix"]

    params: dict[str, Any] = {
        "model": MODEL,
        "max_tokens": 8192,
        "system": [
            {
                "type": "text",
                "text": SYSTEM_PROMPT,
                "cache_control": {"type": "ephemeral"},
            }
        ],
        "tools": [GENERATE_TOOL],
        "tool_choice": {"type": "tool", "name": "generate_quiz_questions"},
        "messages": [
            {
                "role": "user",
                "content": (
                    f"Generate exactly {count} scenario-based multiple-choice questions.\n\n"
                    f"SCENARIO: {meta['label']}\n"
                    f"PRODUCTION CONTEXT: {meta['context']}\n"
                    f"PRIMARY DOMAINS: {meta['domains']}\n\n"
                    f"Requirements:\n"
                    f"- Ground each question in the scenario context above. Questions should "
                    f"feel like they could appear in a real exam section on this scenario.\n"
                    f"- Spread coverage across all primary domains listed; no domain may be skipped.\n"
                    f"- Focus on practical judgment: architecture decisions, tradeoff identification, "
                    f"anti-pattern recognition, and specific API/SDK behaviors for this scenario.\n"
                    f"- Include questions testing specific flags, config keys, hook names, or "
                    f"thresholds that commonly appear in production implementations of this type.\n"
                    f"- Each question must clearly test exactly ONE domain (1-5). Write it so the "
                    f"primary concept is unambiguous, then set the domain field to that domain number.\n\n"
                    f"Domain distribution (MUST be followed exactly - these counts must match exam "
                    f"weightings):\n"
                    + "".join(
                        f"  Domain {d} ({DOMAIN_NAMES[d]}): {n} question{'s' if n != 1 else ''}\n"
                        for d, n in sorted(meta["domain_targets"].items())
                    )
                ),
            }
        ],
    }

    with console.status("[dim]Waiting for API response...[/dim]", spinner="dots"):
        with client.messages.stream(**params) as stream:
            response = stream.get_final_message()

    usage = response.usage
    console.print(
        f"  [dim]cache_write={getattr(usage, 'cache_creation_input_tokens', 0)}  "
        f"cache_read={getattr(usage, 'cache_read_input_tokens', 0)}  "
        f"output={usage.output_tokens}[/dim]"
    )

    tool_block = next(b for b in response.content if b.type == "tool_use")
    raw: list[dict[str, Any]] = tool_block.input["questions"]

    return [
        {
            "id": f"{prefix}-{i + 1}",
            "scenario": scenario,
            "domain": q["domain"],
            "question": q["question"],
            "options": q["options"],
            "correctAnswer": q["correctAnswer"],
            "explanation": q["explanation"],
        }
        for i, q in enumerate(raw)
    ]


def load_existing() -> list[dict[str, Any]]:
    if DATA_FILE.exists():
        return json.loads(DATA_FILE.read_text()).get("questions", [])
    return []


def save(questions: list[dict[str, Any]]) -> None:
    DATA_FILE.write_text(json.dumps({"questions": questions}, indent=2) + "\n")


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate quiz questions via the Claude API")
    parser.add_argument(
        "--scenario",
        required=True,
        choices=[*SCENARIOS.keys(), "all"],
        help="Scenario slug, or 'all' to regenerate every scenario",
    )
    parser.add_argument(
        "--count",
        type=int,
        default=15,
        help="Questions to generate per scenario (default: 15, matches the real exam)",
    )
    args = parser.parse_args()

    client = anthropic.Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])
    scenarios_to_run = list(SCENARIOS.keys()) if args.scenario == "all" else [args.scenario]
    # When regenerating all scenarios, start clean to avoid stale questions from old slugs.
    existing = [] if args.scenario == "all" else load_existing()

    for scenario in scenarios_to_run:
        console.print(
            f"\n[bold cyan]Generating {args.count} questions:[/bold cyan] "
            f"{SCENARIOS[scenario]['label']}"
        )
        new_qs = generate_for_scenario(client, scenario, args.count)
        existing = [q for q in existing if q.get("scenario") != scenario] + new_qs
        console.print(f"  [green]✓[/green] {len(new_qs)} questions written")

    save(existing)
    console.print(
        Panel(
            f"[bold green]Saved to:[/bold green] {DATA_FILE}\n"
            f"Total questions in file: {len(existing)}",
            title="Quiz Generation Complete",
        )
    )


if __name__ == "__main__":
    main()
