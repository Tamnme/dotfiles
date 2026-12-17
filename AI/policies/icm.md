# Shared project context policy

Use the Interpretable Context Methodology (ICM) to make work resumable from
project files. An agent can follow these rules without installing a skill.

## Find the task

- Use the project's existing entry point. Prefer `AGENTS.md` for new routing.
  Follow only the relevant links. Start with one file on small projects.
- Use `icm-architect`, if available, for workspace design, navigation audits
  and repeatable workflows. Do not run an audit for routine changes.
- Keep discovery settings, tool permissions and local paths in the harness.
  If automatic discovery fails, ask the agent to read the entry explicitly.

## Maintain the source of truth

- When a change invalidates a command, interface, path or ownership rule,
  correct the authoritative text and affected links in the same review.
  Leave accurate guidance alone. Do not append activity logs.
- Reuse the existing spec, plan or decision record. Preserve decision rationale.
  Keep transcripts, credentials, machine state and scratch work out of Git.
- Audit existing projects read-only first. Obtain approval before creating a
  hierarchy, moving, splitting, archiving or deleting files. Never commit or
  push automatically.

## Resume and hand off

Check the branch and actual artifacts against the task plan. Report conflicts
or stale claims. If no active task is identifiable, say so rather than guessing.
At a meaningful pause, replace the handoff in the existing plan: scope, last
verified result, blocker, next action and check. Distinguish unverified work
from a passing result. A fresh clone sees only published branch content.

## Keep reading small

Aim for 100–150 lines of global guidance or less, 60 for the project entry,
100 per domain guide, 30 per handoff and roughly 8,000 tokens per task.
These are soft limits. Remove duplication before proposing a split.
Preserve safety guidance even if it exceeds a budget.

Test with a reader who has no chat history. The entry plus at most two more
reads should identify the next action and check. Verify discovery separately.
