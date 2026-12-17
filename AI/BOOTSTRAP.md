# AI Harness Bootstrap Prompt

Feed this file to any coding agent (Pi, Claude Code, Antigravity, Codex, Cursor, OpenCode, etc.) on a new machine or a new harness to set up this dotfiles workspace.

## Instructions for the Agent

You are setting up the user's AI coding environment from `dotfiles/AI/`.

### 1. Link authored config (already in this repo)

From the repository root, initialize the pinned skill with `git submodule update --init AI/skills/icm-architect`. Preview with `bash AI/install.sh --dry-run`, then run `bash AI/install.sh`. Resolve conflicts manually; the installer does not replace existing files.

The installer links Claude and OMP assets, individual Pi agents and extensions, and the shared ICM skill. It copies Pi settings and TUI defaults only when absent. Configure Pi MCP locally.

Optional Pi skills are not bundled. Missing sources print SKIP and leave independently installed skills alone. To use the managed links, put each trusted skill under `AI/skills/<name>/SKILL.md` and rerun the installer:
- `humanizer`: upstream `blader/humanizer` (see below).
- `simple-english`, `source-research`, `vi-tech-doc-voice`, `docx-consulting-layout`: supply separately from your own trusted copies. Restore the layout skill’s package dependencies before generating documents.

A successful base install does not guarantee those writing workflows are available. An incomplete source or dangling Pi link blocks preflight.

If you are running on a **different harness** not covered by `AI/install.sh`, inspect your harness's config directory and symlink or adapt the shared `AI/` assets (`CLAUDE.md`/`AGENTS.md`, `commands/` -> prompts, `skills/` -> skills, `rules/`, `tools/`) without duplicating files.

### 2. Install third-party packages, skills, and MCP servers

Use your harness's native installer when supported. If a package is not natively packaged for your harness, fetch its skills/MCP from the upstream repo and wire it into your harness's equivalent mechanism. Skip items that are specific to another harness.

#### Core workflow & coding skills
| Source | Purpose |
|---|---|
| `github.com/obra/superpowers` | Core engineering workflow skills (brainstorming, planning, TDD, debugging, verification) |
| `npm:@dietrichgebert/ponytail` / `DietrichGebert/ponytail` | Minimalist/YAGNI coding mode & over-engineering review |
| `npm:pi-matt-pocock-skills` / `mattpocock/skills` | Grilling, PRD, TDD, domain modeling, code review skills |
| `addyosmani/agent-skills` | Multi-axis engineering, spec, review, and simplification skills |
| `anthropics/skills` | Document skills (`docx`, `pdf`, `pptx`, `xlsx`) and `skill-creator` |
| `blader/humanizer` | Remove AI-sounding prose tells |
| `hardikpandya/stop-slop` | Strip AI writing patterns |
| `AminBlg/SimpleEnglish` | Plain / ASD-STE100 simplified technical English |
| `Leonxlnx/unlazy` | Completion discipline & acceptance gates for long tasks |
| `vercel-labs/skills` | `find-skills` discovery skill |
| `ast-grep/agent-skill` | Structural AST code search skill |

#### Context, web, and diagrams
| Source | Purpose |
|---|---|
| `npm:context-mode` / `mksglu/context-mode` | Output compression & SQLite FTS5 indexing MCP |
| `npm:donsetch` | Live web search, fetch, crawl, and screenshot MCP |
| `fatsearch/fatsearch` (`fats mcp`) | Token-efficient single-page web reader |
| `npx @next-ai-drawio/mcp-server@latest` | Live draw.io diagram creation/editing MCP |
| `github.com/cathrynlavery/diagram-design` | Architecture & technical diagram design skill |
| `Agents365-ai/drawio-skill` | Draw.io diagram skill |

#### Pi-only packages
| Source | Purpose |
|---|---|
| `npm:omniroute-pi-ext-integration` | OmniRoute integration for Pi |
| `git:github.com/No-World/pi-asterisk-tui` | Asterisk TUI skin for Pi |
| `npm:@cortexkit/pi-openai-auth` | OpenAI auth provider for Pi |
| `npm:@estebanforge/pi-antigravity-bridge` | Antigravity bridge for Pi |

#### Claude Code-only plugins
Add marketplaces from `AI/settings.json` (`extraKnownMarketplaces`) and install `enabledPlugins` (including `claude-hud`, `codex@openai-codex`, `understand-anything`, `blast-radius`, `impeccable`, `skins`, `terminal-browser`, `planning-with-files`, `savvy-progress`).

### 3. Harness-specific install commands

- **Pi**: `jq -r '.packages[]' AI/pi/settings.json | while read -r p; do pi install "$p"; done`
- **OMP (Oh My Pi)**: `AI/install.sh` links `commands/`, `skills/`, and `AI/omp/{agents,config.yml,mcp.json}` into `~/.omp/agent/`. Install the local Antigravity bridge (`cd AI/omp/extensions/antigravity-bridge && bun install && omp plugin install "$(pwd)"`) and `donsetch` (`brew tap dondai44423/donsetch && brew install donsetch`). For Context7 MCP auth, set `CONTEXT7_API_KEY` or store it in macOS Keychain: `security add-generic-password -U -s context7-api-key -a "$USER" -w "<key>"`.
- **Claude Code**: register marketplaces from `AI/settings.json` with `claude plugin marketplace add`, then install each enabled plugin with `claude plugin install`. (Clone `https://github.com/anthropics/claude-code-playground.git` to `~/.claude/plugins/local/claude-code-playground` for `blast-radius`.)
- **Antigravity (`agy`)**: `agy plugin import claude` (disable `claude-hud` and `antigravity` if imported).
- **Other harnesses**: use `npx skills add <owner/repo>` for Agent Skills repositories, and register MCP servers (`context-mode`, `donsetch`, `drawio`, `fats`) in your harness's MCP config.

### 4. Verify & do not commit secrets

- Confirm symlinks resolve and installed skills/MCPs load cleanly.
- Never commit credentials or machine-local state (`auth.json`, `models.json` with keys, `models-store.json`, `trust.json`, `settings.local.json`, `sessions/`).
