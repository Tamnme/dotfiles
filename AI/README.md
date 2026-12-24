# AI Harness Configuration

Git-managed configuration for **Pi** (primary) and **Claude Code** (secondary).

## Design Principles

- **Git owns only custom assets:** custom skills, agents, prompts, hooks, Pi extensions, and baseline seed configs.
- **Third-party skills & packages stay out of git:** listed in `AI/BOOTSTRAP.md` (and `AI/pi/settings.json`) so the agent installs them during first-time setup.
- **Per-item symlinks, never whole directories:** `AI/install.sh` links individual tracked files/skills into `~/.pi/agent/` and `~/.claude/`. Runtime state and third-party skills live directly in those home directories without dirtying git.
- **Never adopt or overwrite live files:** `AI/install.sh` runs a full preflight check first and aborts with zero changes on any conflict.

## Folder Structure

```text
AI/
├── README.md                   # This guide
├── BOOTSTRAP.md                # Agent-driven setup prompt & third-party manifest
├── install.sh                  # Offline per-item symlink installer (--dry-run supported)
├── install.test.sh             # Fixture test suite for install.sh
├── agents/                     # Shared/Claude Code custom agents
│   ├── architect.md
│   ├── engineering-devops-automator.md
│   ├── engineering-git-workflow-master.md
│   ├── engineering-prompt-engineer.md
│   └── implementer.md
├── commands/                   # Shared slash commands / prompt templates
│   ├── retro.md
│   └── update-doc.md
├── hooks/                      # Shared shell/tool guard hooks
│   ├── context-mode-cache-heal.mjs
│   ├── shell-guard.sh
│   └── shell-guard.test.sh
├── pi/                         # Pi-specific adapter
│   ├── agents/                 # Pi subagents (implementer, planner, researcher, scout, spec-reviewer, standards-reviewer, writer)
│   ├── extensions/             # Pi extensions (rtk.ts, subagents-welcome.ts)
│   ├── settings.json           # Seeded once into ~/.pi/agent/settings.json if absent
│   ├── asterisk-tui.json       # Seeded once into ~/.pi/agent/asterisk-tui.json if absent
│   └── mcp.json                # Reference template (configure ~/.pi/agent/mcp.json locally)
└── skills/                     # Custom skills + pinned submodules ONLY
    ├── consensus/              # Custom skill
    ├── debate/                 # Custom skill
    ├── diagram-style/          # Custom skill (architecture diagram styling)
    ├── docx-consulting-layout/ # Custom skill (run `npm ci` here before generating .docx)
    ├── icm-architect/          # Git submodule (pinned)
    ├── prd-and-plan/           # Custom skill
    └── vi-tech-doc-voice/      # Custom skill (Vietnamese technical doc voice)
```

### Symlink Mapping (`AI/install.sh`)

| Repo Source | Target | Mode |
|---|---|---|
| `AI/agents/<file>` | `~/.claude/agents/<file>` | Per-file symlink |
| `AI/commands/<file>` | `~/.claude/commands/<file>` & `~/.pi/agent/prompts/<file>` | Per-file symlink |
| `AI/hooks/<file>` | `~/.claude/hooks/<file>` | Per-file symlink |
| `AI/skills/<skill>` (7 tracked) | `~/.claude/skills/<skill>` | Per-skill symlink |
| `AI/pi/agents/<file>` | `~/.pi/agent/agents/<file>` | Per-file symlink |
| `AI/pi/extensions/<file>` | `~/.pi/agent/extensions/<file>` | Per-file symlink |
| `AI/skills/{diagram-style,docx-consulting-layout,vi-tech-doc-voice}` | `~/.pi/agent/skills/<skill>` | Per-skill symlink (bundled) |
| `AI/skills/{humanizer,simple-english,source-research}` | `~/.pi/agent/skills/<skill>` | Per-skill symlink (optional; `SKIP` if absent) |
| `AI/skills/icm-architect` | `~/.agents/skills/icm-architect` | Per-skill symlink |
| `AI/pi/{settings.json,asterisk-tui.json}` | `~/.pi/agent/<file>` | Seed once (copied only if absent) |

## Install Guide

### 1. Fresh machine setup

Run from the `dotfiles` repository root:

```bash
# 1. Initialize pinned skill submodule
git submodule update --init AI/skills/icm-architect

# 2. Preview all planned links and seeds (makes no changes)
bash AI/install.sh --dry-run

# 3. Apply symlinks and initial Pi seeds
bash AI/install.sh

# 4. (Optional) Install Node dependencies for .docx generation
(cd AI/skills/docx-consulting-layout && npm ci)
```

### 2. Install third-party packages, skills, and MCP servers

Hand `AI/BOOTSTRAP.md` to your AI coding agent (or follow its steps manually):
- **Pi packages:** `jq -r '.packages[]' AI/pi/settings.json | while read -r p; do pi install "$p"; done`
- **Third-party skills & MCPs:** see the tables in `AI/BOOTSTRAP.md` (installed into `~/.pi/agent/`, `~/.agents/skills/`, or `~/.claude/skills/` — never committed to this repo).
- **Local secrets & MCP config:** configure `~/.pi/agent/mcp.json` and API keys locally; never commit secrets.

### 3. Upgrading from legacy whole-directory symlinks

If an older machine has directory symlinks at `~/.claude/{agents,commands,hooks,skills}` or `~/.pi/agent/prompts`, `AI/install.sh --dry-run` will report `CONFLICT`. Unlink those legacy directory symlinks once, then re-run:

```bash
unlink ~/.claude/agents ~/.claude/commands ~/.claude/hooks ~/.claude/skills ~/.pi/agent/prompts
bash AI/install.sh --dry-run
bash AI/install.sh
```

## Verification

```bash
bash AI/install.test.sh
bash AI/hooks/shell-guard.test.sh
```
