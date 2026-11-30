# AI/hermes — Hermes Agent layer

Hermes port of the Claude Code setup in `AI/`. Claude's files stay the source of truth for Claude;
this directory holds only what Hermes needs differently. `AI/install.sh` links it all in.

| Path | Linked to | Port of |
| --- | --- | --- |
| `SOUL.md` | `~/.hermes/SOUL.md` | `AI/CLAUDE.md` + `AI/rules/*.md`, plus a Claude→Hermes tool-name map |
| `skills/` | `skills.external_dirs` in `~/.hermes/config.yaml` | `AI/skills/*` and `.agents/skills/*` (symlinks) |
| `skills/consensus`, `skills/debate` | — | Hermes forks: `delegate_task` instead of Agent, no `agy --mode plan`/`--dir` |
| `skills/retro`, `skills/update-doc` | — | `AI/commands/*.md` (Hermes has no Claude-style commands; every skill is a `/slash` command) |
| `agent-hooks/ask-infra.sh` | `~/.hermes/agent-hooks/`, `hooks.pre_tool_call` | `permissions.ask` in `AI/settings.json` |
| `apply-deny.sh` | writes `approvals.deny` | the dangerous-bash `PreToolUse` guard in `AI/settings.json` |
| `plugins/rtk-rewrite/` | `~/.hermes/plugins/rtk-rewrite` | the `rtk hook claude` `PreToolUse` hook |
| `bin/agy-delegate` | `~/.local/bin/agy-delegate` | the antigravity plugin's `agy-delegate` (only on PATH inside Claude Code) |

Installed from upstream rather than copied: `planning-with-files` (its own `.hermes` plugin + skill),
`context7` (Hermes MCP catalog). `impeccable` and `humanizer` already ship with Hermes.

## Not ported, on purpose

- **superpowers**: `hermes plugins install obra/superpowers` is blocked by the install scanner
  (173 findings, mostly uninstall docs and test fixtures). Install with `--force` only after reviewing.
- **context-mode**: its MCP server fails to start under Claude too; Hermes uses `fats` instead.
- **Claude-only UI/runtime**: claude-hud, skins, savvy-progress, terminal-browser, statusLine, model/env
  overrides, Terax notification hooks, code-review-graph hooks (binary not installed).
- `AI/skills/{debug-issue,explore-codebase,refactor-safely,review-changes}`: named `skill.md` and depend
  on code-review-graph MCP tools; they do not load in Claude either.

## Keeping the copies in sync

Rules exist in three harness files: `AI/CLAUDE.md` + `AI/rules/`, `AI/agy/plugins/dotfiles-kit/rules/AGENTS.md`,
and `AI/hermes/SOUL.md`. The `retro` skill routes each new rule to all of them. SOUL.md is a protected
file in Hermes: writes to it need your approval at the prompt.

## After changing hooks or plugins

- New/changed `hooks:` entries need consent once: answer the prompt at the next `hermes chat`, or
  `hermes --accept-hooks chat`. `hermes hooks doctor` shows status.
- The systemd gateway (`hermes-gateway.service`) keeps old plugin code until restarted:
  `hermes gateway restart` from a normal shell (it refuses to run from inside a Hermes session).
