"""
generate_flashcards.py
======================
Generates study flashcards for the Claude Certified Architect exam using the Claude API.
Writes results to app/src/data/flashcards.json, replacing cards for the chosen topic
so the Next.js app picks them up immediately.

Key API patterns demonstrated:
  - Prompt caching: cache_control on the last system block (>1 024 tokens)
  - Forced tool use: tool_choice {"type": "tool", "name": "..."} for structured JSON output
  - JSON Schema in input_schema guarantees valid output shape

Usage (run from repo root):
  uv run python scripts/content_generation/generate_flashcards.py --topic prompt-caching --count 5
  uv run python scripts/content_generation/generate_flashcards.py --topic all --count 5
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

DATA_FILE = Path(__file__).parent.parent.parent / "app" / "src" / "data" / "flashcards.json"

TOPICS: dict[str, str] = {
    "prompt-caching": "pc",
    "tool-use": "tu",
    "multi-agent-orchestration": "mao",
    "context-window-management": "cwm",
    "safety-and-trust-boundaries": "stb",
    "model-selection-and-cost": "msc",
}

# Intentionally >1 024 tokens to demonstrate prompt caching.
SYSTEM_PROMPT = """
You are an expert flashcard writer for the Claude Certified Architect - Foundations certification exam.
You create concise front/back flashcards that help developers memorise key facts, numbers, and rules
from the Claude API documentation.

=== EXAM TOPIC KNOWLEDGE ===

PROMPT CACHING
  - Attach cache_control: {"type": "ephemeral"} to the LAST content block of the system array.
  - Minimum token thresholds to activate caching:
      claude-opus-4, claude-sonnet-4-*, claude-3-5-*  → 1 024 tokens
      claude-haiku-3                                   → 2 048 tokens
  - Cache TTL: 5 minutes, refreshed on every cache hit (sliding window).
  - Billing: WRITE = 1.25× base input price; READ = 0.1× base input price.
  - Response fields: cache_creation_input_tokens (written), cache_read_input_tokens (served).
  - Cache scope: per API key + model version. Different model versions don't share a cache.
  - Up to 4 cache breakpoints are allowed per request.
  - Tool definitions and document blocks can also be cached.

TOOL USE
  - Tools are declared in the top-level 'tools' array: {name, description, input_schema}.
  - input_schema must be a valid JSON Schema object (type: "object" at the root).
  - When the model wants to call a function: stop_reason == "tool_use".
  - Each tool call block contains: id, name, input (parsed JSON).
  - Return results via a tool_result content block: {type, tool_use_id, content}.
  - Agentic loop: keep calling the API until stop_reason == "end_turn".
  - Parallel tool calls: model can emit multiple tool_use blocks in one turn.
  - tool_choice options:
      {"type": "auto"}              - model decides (default)
      {"type": "any"}               - model must call at least one tool
      {"type": "tool", "name": X}  - model must call tool X
  - disable_parallel_tool_use: true prevents the model from calling tools in parallel.
  - Tool results can be strings or structured content block arrays.

MULTI-AGENT ORCHESTRATION
  - Orchestrators route tasks using a capable model (Sonnet/Opus); subagents use cheaper models.
  - Principle of least privilege: subagents receive only the context they need.
  - Subagents return results as tool_result blocks fed back to the orchestrator.
  - Prompt injection risk: never forward raw external or user content to privileged subagents.
  - Each agent should have a single, well-defined responsibility.
  - Orchestrators aggregate and synthesise results across multiple subagent calls.
  - State is managed by the orchestrator, not shared across agents directly.
  - Agents can spawn further subagents (hierarchical orchestration).

CONTEXT WINDOW MANAGEMENT
  - Context windows are measured in tokens (not characters or words).
  - Limits (approximate, may change with model updates):
      claude-opus-4   → 200 000 input / 32 000 max output
      claude-sonnet-4 → 200 000 input / 64 000 max output
      claude-haiku-3  → 200 000 input / 4 096 max output
  - Strategies to stay within limits: summarisation, RAG, sliding window, conversation compaction.
  - Token counting: client.messages.count_tokens() returns usage before sending a request.
  - Document blocks: {"type": "document", "source": {...}} for PDFs and plain text.
  - Images also consume tokens (vary by resolution and model).
  - Output tokens are billed separately from input tokens.

SAFETY AND TRUST BOUNDARIES
  - Hardcoded behaviours: always active, cannot be overridden by any prompt (e.g. CBRN refusal).
  - Softcoded behaviours: operators can enable/disable within Anthropic's usage policy.
  - Trust hierarchy: Anthropic policy > Operator system prompt > User human turn.
  - Operators set system prompts; users interact in human turns.
  - Operators can expand permissions up to their own level, or restrict them below default.
  - Users cannot override hardcoded safety or exceed operator-granted permissions.
  - System prompt confidentiality: Claude can be instructed not to reveal its system prompt.
  - Prompt injection: malicious instructions hidden in external data (tool results, documents).

MODEL SELECTION AND COST
  - claude-opus-4:    most capable; best for complex multi-step reasoning; highest cost.
  - claude-sonnet-4-6: strong balance of capability and speed; mid-tier cost.
  - claude-haiku-3:  fastest and cheapest; ideal for high-volume simple tasks.
  - Cost = (input tokens × input price) + (output tokens × output price), per model.
  - Prompt caching lowers effective cost for large repeated system prompts.
  - Batch API: 50% discount for async workloads; results available within 24 hours.
  - Model version strings are pinned (e.g. "claude-sonnet-4-6") for deployment stability.
  - Choosing a model: match capability tier to task complexity; over-engineering costs money.

=== FLASHCARD WRITING RULES ===

1. FRONT: a crisp question or prompt - one idea only. Should be answerable without context.
2. BACK: the direct answer. Include specific numbers, enums, or code snippets where relevant.
   Keep it under ~3 sentences so it fits on a card.
3. Mix card types in a batch:
   - "What is X?" (definition)
   - "What happens when Y?" (behaviour)
   - "What is the minimum/maximum Z?" (threshold)
   - "How does A differ from B?" (comparison)
   - "Which model/option should you choose for X?" (decision)
4. Do not include the topic name in every front - it is already shown in the UI.
5. Do not repeat the same fact in two cards in the same batch.
6. Avoid vague fronts like "What are the key features of prompt caching?" - be specific.
""".strip()


GENERATE_TOOL: anthropic.types.ToolParam = {
    "name": "generate_flashcards",
    "description": "Output structured study flashcards for a Claude exam topic.",
    "input_schema": {
        "type": "object",
        "properties": {
            "flashcards": {
                "type": "array",
                "description": "List of generated flashcards",
                "items": {
                    "type": "object",
                    "properties": {
                        "front": {
                            "type": "string",
                            "description": "The question or prompt shown on the front of the card",
                        },
                        "back": {
                            "type": "string",
                            "description": "The answer shown on the back of the card",
                        },
                    },
                    "required": ["front", "back"],
                },
            }
        },
        "required": ["flashcards"],
    },
}


def generate_for_topic(client: anthropic.Anthropic, topic: str, count: int) -> list[dict[str, Any]]:
    prefix = TOPICS[topic]
    topic_label = topic.replace("-", " ").title()

    response = client.messages.create(
        model=MODEL,
        max_tokens=4096,
        system=[
            {
                "type": "text",
                "text": SYSTEM_PROMPT,
                "cache_control": {"type": "ephemeral"},
            }
        ],
        tools=[GENERATE_TOOL],
        tool_choice={"type": "tool", "name": "generate_flashcards"},
        messages=[
            {
                "role": "user",
                "content": (
                    f"Generate exactly {count} flashcards on the topic: **{topic_label}**.\n"
                    f"Cover a variety of specific facts, thresholds, and behavioural rules "
                    f"from the Claude API documentation for this topic."
                ),
            }
        ],
    )

    usage = response.usage
    console.print(
        f"  [dim]cache_write={getattr(usage, 'cache_creation_input_tokens', 0)}  "
        f"cache_read={getattr(usage, 'cache_read_input_tokens', 0)}  "
        f"output={usage.output_tokens}[/dim]"
    )

    tool_block = next(b for b in response.content if b.type == "tool_use")
    raw: list[dict[str, Any]] = tool_block.input["flashcards"]

    return [
        {
            "id": f"{prefix}-fc-{i + 1}",
            "topic": topic,
            "front": card["front"],
            "back": card["back"],
        }
        for i, card in enumerate(raw)
    ]


def load_existing() -> list[dict[str, Any]]:
    if DATA_FILE.exists():
        return json.loads(DATA_FILE.read_text())
    return []


def save(cards: list[dict[str, Any]]) -> None:
    DATA_FILE.write_text(json.dumps(cards, indent=2) + "\n")


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate flashcards via the Claude API")
    parser.add_argument(
        "--topic",
        required=True,
        choices=[*TOPICS.keys(), "all"],
        help="Topic slug, or 'all' to regenerate every topic",
    )
    parser.add_argument(
        "--count",
        type=int,
        default=5,
        help="Flashcards to generate per topic (default: 5)",
    )
    args = parser.parse_args()

    client = anthropic.Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])
    topics_to_run = list(TOPICS.keys()) if args.topic == "all" else [args.topic]
    existing = load_existing()

    for topic in topics_to_run:
        console.print(f"\n[bold cyan]Generating {args.count} flashcards:[/bold cyan] {topic}")
        new_cards = generate_for_topic(client, topic, args.count)
        existing = [c for c in existing if c.get("topic") != topic] + new_cards
        console.print(f"  [green]✓[/green] {len(new_cards)} flashcards written")

    save(existing)
    console.print(
        Panel(
            f"[bold green]Saved to:[/bold green] {DATA_FILE}\n"
            f"Total flashcards in file: {len(existing)}",
            title="Flashcard Generation Complete",
        )
    )


if __name__ == "__main__":
    main()
