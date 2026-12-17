#!/usr/bin/env bash
# Offline installer. See BOOTSTRAP.md for dependencies. Never adopt or replace live files.
set -euo pipefail
AI=$(cd "$(dirname "$0")" && pwd -P)
: "${HOME:?HOME must be set}"
if (( $# > 1 )) || { (( $# == 1 )) && [[ $1 != --dry-run ]]; }; then
  echo 'Usage: install.sh [--dry-run]' >&2
  exit 2
fi

# Keep mapping and apply separate: a conflict anywhere blocks all planned links.
sources=() destinations=() requirements=()
link() {
  sources+=("$1")
  destinations+=("$2")
  requirements+=("${3:-$1}")
}
for f in agents skills commands hooks; do
  link "$AI/$f" "$HOME/.claude/$f"
done

pi="$HOME/.pi/agent"
link "$AI/commands" "$pi/prompts"
# Pi writes runtime state into these files. Copy once, never synchronize.
seeds=(settings.json asterisk-tui.json)
# Pi also owns local and package-installed items in these directories.
for f in implementer planner researcher scout spec-reviewer standards-reviewer writer; do
  link "$AI/pi/agents/$f.md" "$pi/agents/$f.md"
done
for f in rtk subagents-welcome; do
  link "$AI/pi/extensions/$f.ts" "$pi/extensions/$f.ts"
done
for f in docx-consulting-layout humanizer simple-english source-research vi-tech-doc-voice; do
  # Only absent sources are optional. Broken links and partial installs fail preflight.
  if [[ ! -e $AI/skills/$f && ! -L $AI/skills/$f && ! ( -L $pi/skills/$f && ! -e $pi/skills/$f ) ]]; then
    printf 'SKIP %s (optional source absent)\n' "$AI/skills/$f"
    continue
  fi
  link "$AI/skills/$f" "$pi/skills/$f" "$AI/skills/$f/SKILL.md"
done
link "$AI/skills/icm-architect" "$HOME/.agents/skills/icm-architect" "$AI/skills/icm-architect/SKILL.md"

link "$AI/commands" "$HOME/.omp/agent/commands"
link "$AI/skills" "$HOME/.omp/agent/skills"
for f in agents config.yml mcp.json; do
  link "$AI/omp/$f" "$HOME/.omp/agent/$f"
done

classify() {
  local src=$1 dst=$2 required=$3 parent=${2%/*}
  if [[ ! -e $required || ( $required != "$src" && ! -f $required ) ]]; then
    echo MISSING
  elif [[ -L $dst && $dst -ef $src ]]; then
    echo OK
  elif [[ -e $dst || -L $dst ]]; then
    echo CONFLICT
  else
    while [[ ! -d $parent ]]; do
      if [[ -L $parent || -e $parent || $parent == / || -z $parent ]]; then
        echo CONFLICT
        return
      fi
      parent=${parent%/*}
    done
    echo PENDING
  fi
}

blocked=0
pending_seeds=()
printf 'LOCAL %s\n' "$pi/mcp.json"
for f in "${seeds[@]}"; do
  if [[ -f $pi/$f ]]; then
    printf 'PRESERVED %s\n' "$pi/$f"
  elif [[ -e $pi/$f || -L $pi/$f ]]; then
    printf 'CONFLICT %s\n' "$pi/$f"
    blocked=1
  elif [[ ! -f $AI/pi/$f ]]; then
    printf 'MISSING %s\n' "$AI/pi/$f"
    blocked=1
  else
    pending_seeds+=("$f")
    printf 'PENDING %s (seed)\n' "$pi/$f"
  fi
done
for i in "${!sources[@]}"; do
  status=$(classify "${sources[i]}" "${destinations[i]}" "${requirements[i]}")
  printf '%s %s -> %s\n' "$status" "${destinations[i]}" "${sources[i]}"
  case $status in MISSING|CONFLICT) blocked=1 ;; esac
done
if (( blocked )); then
  echo 'Preflight blocked. No changes made.' >&2
  exit 1
fi
if [[ ${1:-} == --dry-run ]]; then exit 0; fi

for i in "${!sources[@]}"; do
  src=${sources[i]} dst=${destinations[i]}
  case $(classify "$src" "$dst" "${requirements[i]}") in
    OK) continue ;;
    PENDING) ;;
    *) echo "State changed; stopping at $dst" >&2; exit 1 ;;
  esac
  mkdir -p "${dst%/*}"
  [[ ! -e $dst && ! -L $dst ]] || { echo "Destination appeared: $dst" >&2; exit 1; }
  ln -s "$src" "$dst"
  echo "Linked $dst"
done

for f in ${pending_seeds[@]+"${pending_seeds[@]}"}; do
  [[ ! -e $pi/$f && ! -L $pi/$f ]] || { echo "Destination appeared: $pi/$f" >&2; exit 1; }
  (umask 077; set -C; cat "$AI/pi/$f" > "$pi/$f")
  echo "Seeded $pi/$f"
done
