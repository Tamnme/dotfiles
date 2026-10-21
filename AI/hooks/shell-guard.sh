#!/usr/bin/env bash
# PreToolUse(Bash) guard. Deterministic replacements for rules that used to be
# prose in rules/shell-notes.md; each check names the precedent it came from.
# Exit 2 blocks the call and feeds stderr back to the model.
input=$(cat)
cmd=$(jq -r '.tool_input.command // empty' <<<"$input" | tr '\n' ' ')
bg=$(jq -r '.tool_input.run_in_background // false' <<<"$input")
block() { echo "shell-guard: $1" >&2; exit 2; }

# BSD sed needs an extension argument: sed -i '' ...
grep -qE "(^|[^[:alnum:]_-])sed[[:space:]][^|;&]*-i([[:space:]]+([^'\"[:space:]]|'[^']|\"[^\"])|[[:space:]]*$)" <<<"$cmd" &&
  block "macOS BSD sed: use sed -i '' (or -i.bak), not bare -i."

# zsh expands an unquoted glob in a flag value and aborts with 'no matches found' (cost 5 retries)
grep -qE "(--[[:alnum:]-]+=|[[:space:]]-i?name[[:space:]]+)[^'\"[:space:]]*\*" <<<"$cmd" &&
  block "quote glob patterns in flag values: --include='*.md', -name '*.md'."

# git add -A sweeps in untracked scratch dirs
grep -qE "git[^|;&]*[[:space:]]add[[:space:]][^|;&]*(-A|--all)([[:space:]]|$)" <<<"$cmd" &&
  block "stage explicit paths instead of git add -A/--all."

# backticks inside a double-quoted -m are command-substituted and silently vanish
grep -qE -- "-m[[:space:]]*\"[^\"\$]*\`" <<<"$cmd" &&
  block "backticks in a double-quoted -m get command-substituted; use single quotes or a quoted heredoc."

# backgrounding inside a run_in_background call: children die silently, zero-byte output
if [ "$bg" = true ]; then
  stripped=$(sed -E 's/&&|[0-9]*>&[0-9-]*|&>>?|\|&//g' <<<"$cmd")
  [[ $stripped == *'&'* ]] &&
    block "no '&' inside a run_in_background call; launch one background task per command."
fi

# /usr/bin/<x> prefixes that do not exist here (e.g. /usr/bin/cat exits 127)
for p in $(grep -oE '(^|[[:space:];|&(])/(usr/)?bin/[[:alnum:]_.-]+' <<<"$cmd" | grep -oE '/.*'); do
  [ -x "$p" ] || block "$p does not exist on this host; only prefix what rtk rewrites (git, grep)."
done
exit 0
