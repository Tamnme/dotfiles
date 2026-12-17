# Portable project context: technical specification

Approved for the dotfiles pilot. [Confirmed intent](../../intent/icm-architecture.md) · [Rollout plan](../plans/2026-12-17-icm-architecture.md)

## Decision and alternatives

Use Git for current project knowledge and selective handoffs. Architecture alone leaves a new agent guessing why work stopped. Full session logs add noise, can expose private data, and go stale. A short update to the existing plan preserves decisions and blockers that the code cannot explain.

Adopt this incrementally. Start with `dotfiles/AI` as the pilot domain. Do not impose a directory layout on other projects. The installer in PR #11 distributes the architect skill; an existing project must remain readable without that skill.

## Ownership and reading order

| Owner | Authoritative location | What belongs there |
|---|---|---|
| Dotfiles maintainer | Proposed `AI/policies/icm.md` | Shared rules for discovery, maintenance, approval and handoff |
| Project | Root `AGENTS.md` | Project purpose, task-to-path routing, essential constraints and checks |
| Domain maintainer | Existing domain guide or optional `CONTEXT.md` | Boundaries, dependencies, inputs, outputs and local verification |
| Feature owner | Existing branch plan or spec | Scope, outstanding decisions, current blocker and next check |
| Harness owner | Personal instructions and settings | Tool discovery, permissions, model choice and local paths |

Read the root entry, then only the relevant guide and task artifact. For a small project, a single entry can suffice. A new reader should find the next action and its check in the entry plus at most two more reads. Reading implementation files to perform the work is separate.

Use repository-relative paths. Link to existing sources rather than copying commands or policies. If several plans could apply, use the requested task and branch to narrow the choice. Ask if still ambiguous. If no work is active, report that rather than inventing a task.

## Harness integration

Expose the same project entry to all agents. Use native discovery where verified. Otherwise supply a short instruction to read the entry, or have the user open it explicitly. Do not assume every harness expands imports or follows links automatically. Test discovery separately from comprehension.

Keep global instructions outside project routing. In this checkout `AI/CLAUDE.md` also serves as live personal configuration. Do not replace it with a project pointer. For the pilot, route from the repository root to the AI domain. Avoid a second `AGENTS.md` in that domain unless a verified discovery gap warrants one. Preserve unrelated global rules and require approval before editing live adapters.

## Maintenance contract

Automatic maintenance means an agent edits relevant existing files as part of the requested change. It does not mean a background process, hook, or automatic commit.

| Trigger | Expected action |
|---|---|
| Documented command, interface or ownership changes | Correct its authoritative description and affected links in the same review |
| Internal refactor or routine fix with unchanged guidance | No context edit |
| Verified milestone or handoff | Update the existing plan in place; keep unfinished checks explicit |
| Missing hierarchy, oversized guide, proposed move or archive | Explain the gap and request approval before changing structure |
| Accepted architectural decision changes | Preserve the original rationale and follow the project’s existing decision process |

A handoff names the branch or scope, last verified result, remaining blocker, next action and check. Point to evidence. Do not mark a pending test as passed. On resume, compare the handoff with Git and current files. Report discrepancies before relying on stale claims. Never include secrets, credentials, private transcripts or machine-specific setup in shared context.

## Reading budgets

Soft targets: 100–150 lines for global instructions, at most 60 for project `AGENTS.md`, 100 per `CONTEXT.md`, 30 per handoff, and roughly 8,000 tokens of relevant context per task. Shorter is fine. Count the files actually loaded, including adapter overhead. If token measurement is unavailable, label estimates. When over budget, remove duplication first. Explain exceptions; never discard a safety rule to meet a count.

## Acceptance

1. From a fresh clone of the published branch, a new reader can locate the authoritative files, next action and verification without personal dotfiles or chat history.
2. Pi, Claude Code and Codex agree on those answers for the same revision. Record automatic versus explicit entry loading and any unavailable harness separately.
3. A routine internal change yields no context diff. A changed documented command yields one authoritative correction. A handoff replaces prior status without an activity log.
4. A clean checkout contains every required routing target. No global instructions are overwritten, and no automatic commits or new trackers are introduced.
