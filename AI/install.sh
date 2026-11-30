#!/usr/bin/env bash
# Link authored AI harness config (Claude Code, Pi) from this repo into $HOME.
# Offline and idempotent. Third-party packages/plugins/skills are installed via AI/BOOTSTRAP.md.
# First run on a machine with existing real config adopts it into the repo if the repo has no copy,
# otherwise moves it aside to *.pre-dotfiles.<ts>.
# Also stages Antigravity (agy) plugins and Hermes extras.
# Pass --agy-only to skip network `claude plugin install`; --refresh-marketplace to re-copy marketplace-kit skills.
set -euo pipefail
AI="$(cd "$(dirname "$0")" && pwd)"
REPO="$(dirname "$AI")"
AGY_ONLY=0
REFRESH_MK=0
for arg in "$@"; do
  case "$arg" in
    --agy-only) AGY_ONLY=1 ;;
    --refresh-marketplace) REFRESH_MK=1 ;;
  esac
done

link() { # link <src> <dst>
  local src="$1" dst="$2"
  if [ -e "$dst" ] && [ ! -L "$dst" ]; then
    if [ -e "$src" ]; then mv "$dst" "$dst.pre-dotfiles.$(date +%s)"
    else mv "$dst" "$src"; fi
  fi
  ln -sfn "$src" "$dst"
  echo "linked $dst -> $src"
}

latest_ver_dir() { # latest_ver_dir <base_dir> [use_mtime]
  local base="$1" mode="${2:-semver}"
  [ -d "$base" ] || return 1
  if [ "$mode" = "mtime" ]; then
    ls -td "$base"/*/ 2>/dev/null | head -n 1 | sed 's:/$::'
  else
    ls -1d "$base"/*/ 2>/dev/null | sed 's:/$::' | sort -V | tail -n 1
  fi
}

mkdir -p "$HOME/.claude"
for f in agents skills commands hooks; do
  link "$AI/$f" "$HOME/.claude/$f"
done

mkdir -p "$HOME/.pi/agent"
link "$AI/commands" "$HOME/.pi/agent/prompts"
link "$AI/skills" "$HOME/.pi/agent/skills"
for f in settings.json mcp.json asterisk-tui.json extensions agents; do
  link "$AI/pi/$f" "$HOME/.pi/agent/$f"
done

# --- Stage & link Antigravity (agy) plugins ---
CACHE="$HOME/.claude/plugins/cache"

# 1. Backfill missing Matt Pocock skills (grilling, domain-modeling) from Claude cache if available
MP_DIR="$(latest_ver_dir "$CACHE/claude-plugins-official/mattpocock-skills" || true)"
if [ -n "$MP_DIR" ]; then
  if [ -d "$MP_DIR/skills/productivity/grilling" ] && [ ! -d "$REPO/.agents/skills/grilling" ]; then
    cp -R "$MP_DIR/skills/productivity/grilling" "$REPO/.agents/skills/grilling"
    ln -sfn ../../.agents/skills/grilling "$AI/skills/grilling"
  fi
  if [ -d "$MP_DIR/skills/engineering/domain-modeling" ] && [ ! -d "$REPO/.agents/skills/domain-modeling" ]; then
    cp -R "$MP_DIR/skills/engineering/domain-modeling" "$REPO/.agents/skills/domain-modeling"
    ln -sfn ../../.agents/skills/domain-modeling "$AI/skills/domain-modeling"
  fi
fi

# 2. Wire shared unchanged skills into dotfiles-kit via relative symlinks
DK_SKILLS="$AI/agy/plugins/dotfiles-kit/skills"
mkdir -p "$DK_SKILLS"
ln -sfn ../../../../skills/fatsearch "$DK_SKILLS/fatsearch"
for s in no-mistakes unlazy find-skills codebase-design tdd grilling domain-modeling \
         prototype to-prd handoff decision-mapping teach writing-great-skills setup-matt-pocock-skills; do
  if [ -d "$REPO/.agents/skills/$s" ]; then
    ln -sfn "../../../../../.agents/skills/$s" "$DK_SKILLS/$s"
  fi
done

# 3. Populate docs-and-diagrams plugin from claude.ai synced skills (if present locally)
DD_SKILLS="$AI/agy/plugins/docs-and-diagrams/skills"
mkdir -p "$DD_SKILLS"
SYNCED_SRC="$(ls -td "$AI/skills/synced"/*/ 2>/dev/null | head -n 1 | sed 's:/$::' || true)"
if [ -n "$SYNCED_SRC" ]; then
  for s in pdf docx pptx xlsx architecture-diagram prompt-master; do
    if [ -d "$SYNCED_SRC/$s" ] && [ ! -d "$DD_SKILLS/$s" ]; then
      cp -R "$SYNCED_SRC/$s" "$DD_SKILLS/$s"
    fi
  done
  # Deduplicate 1.2 MB OOXML XSD schemas across docx/pptx/xlsx
  for s in pptx xlsx; do
    if [ -d "$DD_SKILLS/docx/scripts/office/schemas" ] && [ -d "$DD_SKILLS/$s/scripts/office/schemas" ] && [ ! -L "$DD_SKILLS/$s/scripts/office/schemas" ]; then
      rm -rf "$DD_SKILLS/$s/scripts/office/schemas"
      ln -sfn "../../../../docx/scripts/office/schemas" "$DD_SKILLS/$s/scripts/office/schemas"
    fi
  done
fi

# 4. Populate marketplace-kit plugin from Claude plugin cache (if missing or --refresh-marketplace)
MK_SKILLS="$AI/agy/plugins/marketplace-kit/skills"
mkdir -p "$MK_SKILLS"
rm -rf "$MK_SKILLS/outline" # renamed to ast-grep-outline to match frontmatter name

SP_DIR="$(latest_ver_dir "$CACHE/claude-plugins-official/superpowers" || true)"
if [ -n "$SP_DIR" ] && [ -d "$SP_DIR/skills" ]; then
  for sdir in "$SP_DIR/skills"/*; do
    [ -d "$sdir" ] || continue
    sname="$(basename "$sdir")"
    if [ "$REFRESH_MK" -eq 1 ] || [ ! -d "$MK_SKILLS/$sname" ]; then
      rm -rf "$MK_SKILLS/$sname"
      cp -R "$sdir" "$MK_SKILLS/$sname"
    fi
  done
  if [ -f "$AI/agy/overrides/antigravity-tools.md" ] && [ -d "$MK_SKILLS/using-superpowers/references" ]; then
    cp "$AI/agy/overrides/antigravity-tools.md" "$MK_SKILLS/using-superpowers/references/antigravity-tools.md"
  fi
fi

FD_DIR="$(latest_ver_dir "$CACHE/claude-plugins-official/frontend-design" || true)"
if [ -n "$FD_DIR" ] && [ -d "$FD_DIR/skills/frontend-design" ]; then
  if [ "$REFRESH_MK" -eq 1 ] || [ ! -d "$MK_SKILLS/frontend-design" ]; then
    rm -rf "$MK_SKILLS/frontend-design"
    cp -R "$FD_DIR/skills/frontend-design" "$MK_SKILLS/frontend-design"
  fi
fi

AG_DIR="$(latest_ver_dir "$CACHE/ast-grep-marketplace/ast-grep" || true)"
if [ -n "$AG_DIR" ] && [ -d "$AG_DIR/skills" ]; then
  for sdir in "$AG_DIR/skills"/*; do
    [ -d "$sdir" ] || continue
    sname="$(basename "$sdir")"
    [ "$sname" = "outline" ] && sname="ast-grep-outline"
    if [ "$REFRESH_MK" -eq 1 ] || [ ! -d "$MK_SKILLS/$sname" ]; then
      rm -rf "$MK_SKILLS/$sname"
      cp -R "$sdir" "$MK_SKILLS/$sname"
    fi
  done
fi

HM_DIR="$(latest_ver_dir "$CACHE/humanizer/humanizer" || true)"
if [ -n "$HM_DIR" ] && [ -f "$HM_DIR/SKILL.md" ]; then
  if [ "$REFRESH_MK" -eq 1 ] || [ ! -d "$MK_SKILLS/humanizer" ]; then
    rm -rf "$MK_SKILLS/humanizer"
    mkdir -p "$MK_SKILLS/humanizer"
    cp "$HM_DIR/SKILL.md" "$MK_SKILLS/humanizer/SKILL.md"
    [ -d "$HM_DIR/scripts" ] && cp -R "$HM_DIR/scripts" "$MK_SKILLS/humanizer/scripts"
  fi
fi

PWF_DIR="$(latest_ver_dir "$CACHE/planning-with-files/planning-with-files" || true)"
if [ -n "$PWF_DIR" ] && [ -d "$PWF_DIR/.gemini/skills/planning-with-files" ]; then
  if [ "$REFRESH_MK" -eq 1 ] || [ ! -d "$MK_SKILLS/planning-with-files" ]; then
    rm -rf "$MK_SKILLS/planning-with-files"
    cp -R "$PWF_DIR/.gemini/skills/planning-with-files" "$MK_SKILLS/planning-with-files"
  fi
fi

IMP_DIR="$(latest_ver_dir "$CACHE/impeccable/impeccable" || true)"
if [ -n "$IMP_DIR" ] && [ -d "$IMP_DIR/skills/impeccable" ]; then
  if [ "$REFRESH_MK" -eq 1 ] || [ ! -d "$MK_SKILLS/impeccable" ]; then
    rm -rf "$MK_SKILLS/impeccable"
    cp -R "$IMP_DIR/skills/impeccable" "$MK_SKILLS/impeccable"
  fi
fi

SC_DIR="$(latest_ver_dir "$CACHE/claude-plugins-official/skill-creator" mtime || true)"
if [ -n "$SC_DIR" ] && [ -d "$SC_DIR/skills/skill-creator" ]; then
  if [ "$REFRESH_MK" -eq 1 ] || [ ! -d "$MK_SKILLS/skill-creator" ]; then
    rm -rf "$MK_SKILLS/skill-creator"
    cp -R "$SC_DIR/skills/skill-creator" "$MK_SKILLS/skill-creator"
  fi
fi

mkdir -p "$HOME/.gemini/config/plugins"
for p in dotfiles-kit marketplace-kit docs-and-diagrams; do
  if [ -d "$AI/agy/plugins/$p" ]; then
    link "$AI/agy/plugins/$p" "$HOME/.gemini/config/plugins/$p"
  fi
done

[ "$AGY_ONLY" -eq 1 ] && exit 0

# --- Hermes Agent (skipped when hermes is not installed) ---
# SOUL.md = Hermes port of CLAUDE.md + rules/; skills = AI/hermes/skills (symlinks into AI/skills and
# .agents/skills, plus Hermes forks of consensus/debate and retro/update-doc). See AI/hermes/README.md.
if command -v hermes >/dev/null; then
  HH="${HERMES_HOME:-$HOME/.hermes}"
  mkdir -p "$HH/agent-hooks" "$HH/plugins" "$HOME/.local/bin"
  link "$AI/hermes/SOUL.md" "$HH/SOUL.md"
  link "$AI/hermes/agent-hooks/ask-infra.sh" "$HH/agent-hooks/ask-infra.sh"
  link "$AI/hermes/bin/agy-delegate" "$HOME/.local/bin/agy-delegate"
  hermes config set skills.external_dirs "[\"$AI/hermes/skills\"]"
  hermes config set hooks.pre_tool_call '[{"matcher":"terminal","command":"~/.hermes/agent-hooks/ask-infra.sh","timeout":10}]'
  "$AI/hermes/apply-deny.sh"
  # rtk's own `rtk init -g --agent hermes` adapter rewrites by in-place mutation; use the dotfiles fork
  # that returns Hermes' documented modify directive instead (see the plugin docstring).
  link "$AI/hermes/plugins/rtk-rewrite" "$HH/plugins/rtk-rewrite"
  hermes plugins enable rtk-rewrite || true
  hermes plugins install OthmanAdi/planning-with-files/.hermes/plugins/planning-with-files --enable || true
  hermes skills install OthmanAdi/planning-with-files/.hermes/skills/planning-with-files --yes || true
  hermes mcp install context7 || true
  echo "hermes: approve the ask-infra.sh hook once at the first 'hermes chat' prompt (or run: hermes --accept-hooks chat)"
fi

command -v claude >/dev/null || { echo "claude not on PATH; skipping Claude marketplace install"; exit 0; }
# Anthropic's sample mods (blast-radius) sit in a repo subfolder, so settings.json
# registers that marketplace as a local directory source pointing into this clone.
pg="$HOME/.claude/plugins/local/claude-code-playground"
[ -d "$pg" ] || git clone -q --depth 1 https://github.com/anthropics/claude-code-playground.git "$pg"
# Directory sources carry an absolute path; rebase /Users/<name> onto this $HOME.
{ echo anthropics/claude-plugins-official
  jq -r '.extraKnownMarketplaces[].source | .repo // (.path | sub("^/Users/[^/]+"; env.HOME))' "$AI/settings.json"; } |
  while read -r repo; do claude plugin marketplace add "$repo" || true; done
jq -r '.enabledPlugins | to_entries[] | select(.value) | .key' "$AI/settings.json" |
  while read -r p; do claude plugin install "$p" || true; done
