#!/usr/bin/env bash
set -euo pipefail
root=$(mktemp -d)
trap 'rm -rf -- "$root"' EXIT
export HOME="$root/test home"
ai="$root/AI"
mkdir -p "$HOME" "$ai"/{agents,commands,hooks,skills,pi/{agents,extensions}}
cp "$(dirname "$0")/install.sh" "$ai/"
for skill in consensus debate diagram-style docx-consulting-layout humanizer icm-architect prd-and-plan simple-english source-research vi-tech-doc-voice; do
  mkdir -p "$ai/skills/$skill"
  touch "$ai/skills/$skill/SKILL.md"
done
touch "$ai"/agents/{architect,engineering-devops-automator,engineering-git-workflow-master,engineering-prompt-engineer,implementer}.md
touch "$ai"/commands/{retro,update-doc}.md
touch "$ai"/hooks/{context-mode-cache-heal.mjs,shell-guard.sh}
touch "$ai"/pi/{settings.json,mcp.json,asterisk-tui.json}
touch "$ai"/pi/agents/{implementer,planner,researcher,scout,spec-reviewer,standards-reviewer,writer}.md
touch "$ai"/pi/extensions/{rtk,subagents-welcome}.ts
run() { bash "$ai/install.sh" "$@" > "$root/log" 2>&1; }
blocked() {
  if run "$@"; then echo 'unexpected success'; exit 1; fi
  [[ ! -e "$HOME/.claude/commands/retro.md" ]]
}
run --dry-run
[[ -z $(ls -A "$HOME") ]] || { echo 'dry run changed HOME'; exit 1; }
grep -q PENDING "$root/log"
blocked --typo
pi="$HOME/.pi/agent"
claude="$HOME/.claude"
mkdir -p "$pi/agents" "$pi/extensions" "$pi/skills" "$claude/skills"
echo local > "$pi/extensions/local.ts"
echo thirdparty > "$claude/skills/third-party.txt"
echo live > "$pi/agents/writer.md"
blocked --dry-run
grep -q 'CONFLICT.*writer.md' "$root/log"
blocked
[[ $(<"$pi/agents/writer.md") == live ]]
mv "$pi/agents/writer.md" "$root/backup"
ln -s "$root/missing" "$pi/prompts"
blocked
unlink "$pi/prompts"
ln -s "$ai/hooks" "$pi/prompts"
blocked
unlink "$pi/prompts"
ln -s "$ai/hooks" "$claude/hooks"
blocked
unlink "$claude/hooks"
mv "$ai/skills/icm-architect/SKILL.md" "$root/skill"
blocked
grep -q 'MISSING.*icm-architect' "$root/log"
mv "$root/skill" "$ai/skills/icm-architect/SKILL.md"
echo baseline > "$ai/pi/settings.json"
echo custom > "$pi/asterisk-tui.json"
unlink "$ai/pi/mcp.json"
run --dry-run || { echo 'local configuration blocked preview'; exit 1; }
[[ ! -e "$pi/settings.json" ]]
run
[[ ! -L "$pi/settings.json" && $(<"$pi/settings.json") == baseline ]]
[[ $(<"$pi/asterisk-tui.json") == custom && ! -e "$pi/mcp.json" ]]
echo local > "$pi/settings.json"
echo private > "$pi/mcp.json"
[[ -L "$pi/agents/writer.md" && -L "$pi/extensions/rtk.ts" && -L "$pi/skills/humanizer" && -L "$pi/prompts/retro.md" ]]
[[ -L "$HOME/.agents/skills/icm-architect" && -L "$claude/hooks/shell-guard.sh" && -L "$claude/skills/consensus" ]]
[[ $(<"$pi/extensions/local.ts") == local && ! -L "$pi/extensions" ]]
[[ $(<"$claude/skills/third-party.txt") == thirdparty && ! -L "$claude/skills" ]]
run
if grep -q PENDING "$root/log"; then exit 1; fi
[[ $(<"$pi/settings.json") == local && $(<"$pi/mcp.json") == private ]]
[[ $(<"$ai/pi/settings.json") == baseline ]]
unlink "$pi/asterisk-tui.json"
run
[[ -f "$pi/asterisk-tui.json" && ! -L "$pi/asterisk-tui.json" ]]
export HOME="$root/fresh"
for skill in humanizer simple-english source-research; do
  mv "$ai/skills/$skill" "$root/$skill"
done
run || { echo 'absent optional skills blocked installation'; exit 1; }
[[ $(grep -c '^SKIP ' "$root/log") == 3 && -L "$HOME/.agents/skills/icm-architect" && -L "$HOME/.pi/agent/skills/diagram-style" && -L "$HOME/.claude/skills/diagram-style" ]]
mkdir "$ai/skills/humanizer"
if run --dry-run; then echo 'incomplete local skill accepted'; exit 1; fi
touch "$ai/skills/humanizer/SKILL.md"
run
[[ -L "$HOME/.pi/agent/skills/humanizer" ]]
unlink "$HOME/.pi/agent/skills/humanizer"
mkdir "$HOME/.pi/agent/skills/humanizer"
if run --dry-run; then echo 'existing optional target accepted'; exit 1; fi
echo 'Installer fixture checks passed'
