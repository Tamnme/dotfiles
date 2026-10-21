#!/usr/bin/env bash
# Self-check for shell-guard.sh: bash hooks/shell-guard.test.sh
g="$(dirname "$0")/shell-guard.sh"; fail=0
t() { # expected-exit bg command
  local out; out=$(jq -n --arg c "$3" --argjson b "$2" '{tool_input:{command:$c,run_in_background:$b}}' | bash "$g" 2>&1)
  local rc=$?; [ "$rc" = "$1" ] || { echo "FAIL want=$1 got=$rc: $3 :: $out"; fail=1; }
}
# block
t 2 false "sed -i 's/a/b/' f.txt"
t 2 false "sed -i -e 's/a/b/' f.txt"
t 2 false "grep -rn foo --include=*.md ."
t 2 false "find . -name *.py"
t 2 false "git add -A"
t 2 false "/usr/bin/env git add --all && git commit"
t 2 false 'git commit -m "use `--flag` here"'
t 2 true  "sleep 5 & sleep 6 & wait"
t 2 false "/usr/bin/cat foo"
# allow
t 0 false "sed -i '' 's/a/b/' f.txt"
t 0 false "sed -i.bak 's/a/b/' f.txt"
t 0 false "sed -n '1,5p' f.txt"
t 0 false "grep -rn foo --include='*.md' ."
t 0 false "find . -name '*.py'"
t 0 false "git add src/a.py docs/b.md"
t 0 false "git commit -m 'use \`--flag\` here'"
t 0 false 'git commit -m "$(cat <<'"'"'EOF'"'"'
use `--flag` here
EOF
)"'
t 0 true  "make build > log 2>&1 && echo ok"
t 0 false "sleep 5 & wait"
t 0 false "/usr/bin/env git status; /usr/bin/grep -n x f; /bin/ls"
t 0 false "ls"
[ $fail = 0 ] && echo "shell-guard: all checks pass"; exit $fail
