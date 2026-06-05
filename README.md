# Claude Exam Prep -- Claude Certified Architect: Foundations

Exam preparation tools for the **Claude Certified Architect - Foundations Certification**. The repo has two main components: a Next.js 15 web app with a quiz, flashcards, and statistics UI; and Python scripts that generate the quiz and flashcard content by calling the Claude API. The scripts write structured JSON into `app/src/data/`, which the web app consumes statically -- no API calls happen at runtime in the browser.

## Repo structure

| Folder | Purpose |
|--------|---------|
| `app/` | Next.js 15 web app -- quiz, flashcards, and statistics UI |
| `scripts/` | Python scripts for content generation (`generate_quiz.py`, `generate_flashcards.py`) and multi-agent course-overview updates (`update_overview_sdk.py`) -- demonstrates prompt caching, tool use, and multi-agent orchestration |
| `.claude/` | Claude Code project config -- custom skills, rules, and hooks |

## Quick start

### Web app

```bash
cd app
cp .env.local.example .env.local   # add your ANTHROPIC_API_KEY
npm install
npm run dev
# open http://localhost:3000
```

### Python scripts

```bash
cp .env.example .env               # add your ANTHROPIC_API_KEY
uv sync                            # creates .venv and installs all deps
uv run python scripts/generate_quiz.py
```

## Exam topics covered

- Messages API (basic, prompt caching)
- Tool use / function calling & the agentic loop
- Multi-agent orchestration (orchestrator + subagent patterns)
- Context window management strategies
- Model selection and cost trade-offs
- Safety, trust boundaries, and responsible use

## Claude Code skills

| Skill | What it does |
|-------|-------------|
| `/quiz <topic>` | Generate a 5-question MCQ quiz on any exam topic |
| `/explain-concept <concept>` | Structured deep-dive explanation of any exam concept |
| `/run-script <script>` | Run a named Python script from `scripts/` using `uv run` |
