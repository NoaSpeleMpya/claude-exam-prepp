---
description: Run a named Python script from scripts/ using uv run and report the output
argument-hint: "<script path relative to scripts/>"
---

Run the Python script at `scripts/$ARGUMENTS` using `uv run` from the `scripts/` directory.

Steps:
1. Verify the script exists at `scripts/$ARGUMENTS`.
2. Run it: `cd scripts && uv run python $ARGUMENTS`
3. Stream and display the full output.
4. If the script exits non-zero, report the error and suggest a fix.

If no argument is provided, list all runnable scripts in `scripts/` grouped by subfolder.
