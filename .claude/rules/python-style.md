# Python style rules for this project

## Package management
- Always use `uv` — never `pip install`, `python -m venv`, or `virtualenv` directly.
- Install deps: `uv sync` (from `scripts/`).
- Run scripts: `uv run python <script>` (from `scripts/`).
- Add a dependency: `uv add <package>` (updates `pyproject.toml` and `uv.lock`).

## Environment files
- Never commit `.env` or `.env.local` files — they contain secrets.
- Use `.env.example` / `.env.local.example` as templates (committed, no real keys).

## Code style
- Line length: 100 characters (configured in `pyproject.toml` via ruff).
- Import order: stdlib → third-party → local (enforced by `ruff`).
- Type annotations required on all function signatures (`mypy --strict`).
- Docstrings only on public functions; one-line max for internal helpers.

## Anthropic SDK conventions
- Always pass `api_key=os.environ["ANTHROPIC_API_KEY"]` explicitly (no implicit env lookup).
- Attach `cache_control: {"type": "ephemeral"}` to the last content block of the system array when the system prompt exceeds ~800 tokens.
- Use `client.messages.stream()` context manager for streaming (preferred over raw SSE).
