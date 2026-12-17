# Intent: Git-backed project context

Confirmed by the owner. The Interpretable Context Methodology (ICM) uses small, linked files to help an agent find the knowledge it needs.

I want to switch between Pi, Claude Code, Codex, and future agents without reconstructing the project from chat. A fresh clone should tell me where to start, what work is still open, and how to verify the next step. This applies to work published on the relevant branch. A clone cannot recover uncommitted work.

- Keep the shared standard in dotfiles. Keep project knowledge in the project it describes. A reader must not need my dotfiles or a particular model.
- Start at `AGENTS.md`. Route to existing documentation, plans, specifications, and architecture decision records. Keep one authoritative source for each fact.
- Maintain existing guidance in place when it becomes inaccurate. Preserve useful handoffs without duplicating Git history. Require approval for structural changes.
- Keep the reading burden and review noise low. Test this with a fresh agent that has no conversation history.

Out of scope: chat transcripts, automatic commits or pushes, mandatory folder trees, a new task tracker, and centralized agent memory.

See the [technical specification](../superpowers/specs/2026-12-17-icm-architecture.md) for budgets and acceptance checks.
