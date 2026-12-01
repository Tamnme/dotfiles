#!/usr/bin/env bash
# Link authored AI harness config (Claude Code, Pi, OMP) from this repo into $HOME.
# Offline and idempotent. Third-party packages/plugins/skills are installed via AI/BOOTSTRAP.md.
# First run on a machine with existing real config adopts it into the repo if the repo has no copy,
# otherwise moves it aside to *.pre-dotfiles.<ts>.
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
for f in agents skills commands hooks; do
  link "$AI/$f" "$HOME/.claude/$f"
done

mkdir -p "$HOME/.pi/agent"
link "$AI/commands" "$HOME/.pi/agent/prompts"
link "$AI/skills" "$HOME/.pi/agent/skills"
for f in settings.json mcp.json asterisk-tui.json extensions agents; do
  link "$AI/pi/$f" "$HOME/.pi/agent/$f"
done

mkdir -p "$HOME/.omp/agent"
link "$AI/commands" "$HOME/.omp/agent/commands"
link "$AI/skills" "$HOME/.omp/agent/skills"
for f in agents config.yml mcp.json; do
  link "$AI/omp/$f" "$HOME/.omp/agent/$f"
done
