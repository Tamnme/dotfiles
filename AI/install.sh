#!/usr/bin/env bash
# Link Claude Code, Pi, and Antigravity (agy) config from this repo into $HOME, then install plugins/packages.
# Idempotent. First run on a machine with existing real config adopts it into
# the repo if the repo has no copy, otherwise moves it aside to *.pre-dotfiles.
set -euo pipefail
AI="$(cd "$(dirname "$0")" && pwd)"
REPO="$(dirname "$AI")"

link() { # link <src> <dst>
  local src="$1" dst="$2"
  if [ -e "$dst" ] && [ ! -L "$dst" ]; then
    if [ -e "$src" ]; then mv "$dst" "$dst.pre-dotfiles.$(date +%s)"
    else mv "$dst" "$src"; fi
  fi
  ln -sfn "$src" "$dst"
  echo "linked $dst -> $src"
}

mkdir -p "$HOME/.claude"
for f in CLAUDE.md RTK.md settings.json agents rules tools skills commands hooks; do
  link "$AI/$f" "$HOME/.claude/$f"
done
mkdir -p "$HOME/.pi/agent"
link "$AI/commands" "$HOME/.pi/agent/prompts"
link "$AI/skills" "$HOME/.pi/agent/skills"
for f in settings.json mcp.json asterisk-tui.json models.json extensions agents; do
  link "$AI/pi/$f" "$HOME/.pi/agent/$f"
done
if command -v pi >/dev/null; then
  jq -r '.packages[]' "$AI/pi/settings.json" |
    while read -r pkg; do pi install "$pkg" || true; done
else
  echo "pi not on PATH; skipping packages"
fi
link "$REPO/.agents" "$HOME/.agents" # skills CLI installs; ~/.claude/skills/* link here relatively

if command -v claude >/dev/null; then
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
else
  echo "claude not on PATH; skipping plugins"
fi

# --- Antigravity (agy) ---
AGY_CFG="$HOME/.gemini/config"
AGY_CLI="$HOME/.gemini/antigravity-cli"
mkdir -p "$AGY_CFG" "$AGY_CLI"

for f in GEMINI.md CLAUDE.md RTK.md rules hooks tools agents; do
  link "$AI/$f" "$AGY_CFG/$f"
done

jq -n --arg path "$AI/skills" '{entries:[{path:$path}]}' > "$AGY_CFG/skills.json"
echo "wrote $AGY_CFG/skills.json -> $AI/skills"

merge_json() { # merge_json <base_file> <overlay_file> <jq_filter>
  local dst="$1" overlay="$2" filter="$3" tmp
  tmp=$(mktemp)
  if [ -s "$dst" ]; then
    jq -s "$filter" "$dst" "$overlay" > "$tmp" && mv "$tmp" "$dst"
  else
    cp "$overlay" "$dst"
  fi
}

merge_json "$AGY_CFG/hooks.json" "$AI/agy/hooks.json" '.[0] * .[1]'
echo "merged $AGY_CFG/hooks.json"

merge_json "$AGY_CFG/mcp_config.json" "$AI/agy/mcp_config.json" '.[0] * {mcpServers: ((.[0].mcpServers // {}) + (.[1].mcpServers // {}))}'
echo "merged $AGY_CFG/mcp_config.json"

merge_json "$AGY_CLI/settings.json" "$AI/agy/settings.json" '
  .[0] as $base | .[1] as $add |
  $base * {
    permissions: (
      ($base.permissions // {}) + {
        allow: (((($base.permissions.allow // []) + ($add.permissions.allow // [])) | unique)),
        ask: (((($base.permissions.ask // []) + ($add.permissions.ask // [])) | unique))
      }
    )
  }'
echo "merged $AGY_CLI/settings.json"

AGY_BIN=$(command -v agy || echo "$HOME/.local/bin/agy")
if [ -x "$AGY_BIN" ]; then
  "$AGY_BIN" plugin import claude || true
  if [ -f "$AGY_CFG/plugins/context-mode/server.mjs" ]; then
    jq -n --arg srv "$AGY_CFG/plugins/context-mode/server.mjs" \
      '{mcpServers:{"context-mode":{command:"node",args:[$srv,"--agent","gemini"]}}}' \
      > "$AGY_CFG/plugins/context-mode/mcp_config.json"
  fi
  for p in claude-hud antigravity; do
    "$AGY_BIN" plugin disable "$p" || true
  done
else
  echo "agy not found; skipping plugin import"
fi
