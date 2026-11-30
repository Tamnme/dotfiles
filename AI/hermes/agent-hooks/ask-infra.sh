#!/usr/bin/env bash
# Hermes pre_tool_call shell hook (matcher: terminal) — port of the Claude Code
# permissions.ask list in AI/settings.json. Hermes' built-in detector does not flag
# these infra mutations, so escalate them to the human-approval gate.
# Hard blocks (force-push to main, rm -rf ~, chmod -R 777, mkfs, dd) live in
# approvals.deny in ~/.hermes/config.yaml instead; they need no hook.
# Wire protocol: JSON payload on stdin; {"action":"approve",...} escalates, {} passes.
set -u
cmd=$(jq -r '.tool_input.command // empty' 2>/dev/null) || { printf '{}\n'; exit 0; }
[ -n "$cmd" ] || { printf '{}\n'; exit 0; }

# Strip an RTK prefix so `rtk kubectl delete ...` matches like `kubectl delete ...`.
norm=$(printf '%s' "$cmd" | sed -E 's/(^|[;&|(]\s*)rtk (proxy )?/\1/g')

reason=""
case "$norm" in
  *"kubectl delete"*)                     reason="kubectl delete" ;;
  *"kubectl patch"*)                      reason="kubectl patch" ;;
  *"helm upgrade"*)                       reason="helm upgrade" ;;
  *"terragrunt run --all"*|*"terragrunt run-all"*) reason="terragrunt run --all" ;;
  *"ansible-playbook"*)                   reason="ansible-playbook" ;;
esac
if [ -z "$reason" ] && printf '%s' "$norm" | grep -qE '(^|[;&|(]\s*|\s)(sudo)\s'; then
  reason="sudo"
fi
# Claude's "Bash(* apply*)": terraform/tofu/kubectl/terragrunt/pulumi-style apply subcommands.
if [ -z "$reason" ] && printf '%s' "$norm" | grep -qE '(^|[;&|(]\s*|\s--\s+|\s)(terraform|tofu|terragrunt|kubectl|kustomize|pulumi|helmfile|cdk|cdktf|argocd|flux|talosctl|oc)(\s+[^;&|]*)?\s+apply(\s|$)'; then
  reason="apply"
fi

if [ -n "$reason" ]; then
  jq -cn --arg r "$reason" --arg c "$cmd" \
    '{action: "approve", message: ("Infra/privileged command (" + $r + ") — confirm before running: " + ($c | .[0:200])), rule_key: ("dotfiles-ask:" + $r)}'
else
  printf '{}\n'
fi
