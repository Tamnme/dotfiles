# omp-antigravity-bridge

Thin, TOS-clean OMP extension wrapping Google's official Antigravity CLI (`agy`):

- **`antigravity` provider (`agy acp`)**: runs the unmodified `agy acp` server in your workspace. `agy` keeps its own native agent loop, tools, and conversation state; OMP acts purely as a third-party ACP UI wrapper. No `excludeDefaultComponents: true`, no custom `--agent`, no parked-MCP loop bounce.
- **`AskAntigravity` tool (`agy -p`)**: delegates self-contained tasks to `agy` in headless mode from any OMP model.
- **`/antigravity-bridge-doctor`**: verifies `agy`, sign-in, ACP server info, and discovered models without spending tokens.

## Test locally

```bash
cd AI/omp/extensions/antigravity-bridge
bun install
bun run check

# Discover models
omp models antigravity --no-extensions -e ./src/index.ts

# Run interactively
omp --no-extensions -e ./src/index.ts --model antigravity/gemini-4-neon
```

## Install as an OMP plugin

```bash
omp plugin install ./AI/omp/extensions/antigravity-bridge
```

## Environment variables

- `AGY_BIN`: override path to `agy` (default: `agy` on `PATH`, then `~/.local/bin/agy`).
- `OMP_AGY_SKIP_PERMISSIONS=1`: pass `--dangerously-skip-permissions` to `agy acp` / `agy -p` (off by default; ACP permission requests reject fail-closed when off).
