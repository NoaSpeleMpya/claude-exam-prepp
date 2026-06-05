# Claude Exam Prep — Project Guide for Claude Code

## What this repo is

Exam preparation tools for the **Claude Certified Architect – Foundations Certification**.
Combines a Next.js interactive quiz app (`app/`) with Python scripts (`scripts/`)
that demonstrate real Claude API patterns.

## Repo layout

```
app/          Next.js 14 App Router (TypeScript, CSS Modules)
scripts/      Python: API basics + multi-agent orchestration
.claude/      This directory — settings, skills, rules, hooks
```

## Environment variables

| Variable | Where used | Notes |
|----------|-----------|-------|
| `ANTHROPIC_API_KEY` | everywhere | Required. Never commit. |
| `NEXT_PUBLIC_APP_URL` | `app/` | Optional; defaults to http://localhost:3000 |

## General rules

- **ASCII only in all source files** — never use typographic punctuation in string literals, comments, or any generated code: use `-` not `–`/`—`, use `"` not `"`/`"`, use `'` not `'`/`'`, use `...` not `…`.

## Key conventions

### Python scripts
- Use `uv` for all package management — `uv sync`, `uv run`, never raw `pip` or `python -m venv`.
- Always set `cache_control` on large system prompts (prompt caching pattern).
- Agent SDK orchestrators live directly in `scripts/`.
- Run scripts from the **repo root**: `uv run python scripts/api_basics/simple_completion.py`.
- `pyproject.toml`, `uv.lock`, and `.python-version` live at the repo root (not in `scripts/`).

### Next.js app
- **App Router only** — no `pages/` directory.
- Server Actions in `app/src/app/**/actions.ts` call the Anthropic SDK directly on the server.
- CSS Modules only — no global utility classes except resets in `globals.css`.
- Streaming responses use a `ReadableStream` converted from the Anthropic stream.

## Skills

| Skill | Description |
|-------|-------------|
| `/quiz` | Generate a 5-question multiple-choice quiz on a topic |
| `/explain-concept` | Deep-dive explanation of any exam topic |
| `/run-script` | Run a named Python script from `scripts/` using `uv run` |

## Do not modify

- `app/.env.local` — local secrets (gitignored)
- `scripts/.env` — local secrets (gitignored)
- `.env` (repo root) — local secrets (gitignored)
