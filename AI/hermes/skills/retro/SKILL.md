---
name: retro
description: Post-session retrospective to extract reusable lessons from friction, retries, debugging traps, or workflow patterns and route proposed one-line rules to the dotfiles rule files and project instruction files. Use via /retro or when asked for a session retro.
---

# Session Retro (Hermes)

<!-- Hermes port of AI/commands/retro.md (Claude) and AI/agy/plugins/dotfiles-kit/skills/retro (agy). -->

Extract what this session can teach the next one. If the user named an area to focus on, focus there.

1. **What could have been faster?** Find the slowest stretches: repeated exploration a known fact would have skipped, a wrong turn from a missing constraint, tool friction, anything you had to be told twice. Name the cause, not the symptom.

2. **What should the rules learn?** Propose specific one-line additions, each routed to where it belongs. The same rule lives in up to three harness files — propose the edit for each one that applies:

   | Destination | For |
   | --- | --- |
   | `~/Documents/dotfiles/AI/rules/shell-notes.md` + "Shell and git notes" in `AI/hermes/SOUL.md` | Shell / git / tooling friction that cost a retry |
   | `~/Documents/dotfiles/AI/rules/infra-facts.md` + "Infrastructure facts" in `AI/hermes/SOUL.md` | Infrastructure facts, deployment mechanisms, "don't guess X" |
   | `~/Documents/dotfiles/AI/rules/diagnosis-protocol.md` + "Diagnosis protocol" in `AI/hermes/SOUL.md` | Debugging-process corrections |
   | `~/Documents/dotfiles/AI/CLAUDE.md` + `AI/hermes/SOUL.md` | Cross-project workflow, subagent and tool-routing policy |
   | `AI/agy/plugins/dotfiles-kit/rules/AGENTS.md` | Any of the above, when it should also reach agy |
   | `<project>/AGENTS.md` (or its existing `CLAUDE.md` / `.hermes.md`) | Facts true only for this repo |

   `AI/hermes/SOUL.md` is `~/.hermes/SOUL.md` (symlink). It is a protected agent-instruction file: Hermes asks for approval before writing it, so the user must answer that prompt.

   Every proposal must be something that would have changed **this** session, not generic advice. 0–4 proposals; quality over volume. If nothing qualifies, say "nothing worth adding" and stop — that is a valid outcome, and the most common one.

3. **Should anything become a skill or hook?** If a prompt pattern appeared 2+ times this session, propose packaging it as a skill (`skill_manage`). If a mistake was procedural rather than a judgment call, propose the guard that would have blocked it: a `pre_tool_call` shell hook in `~/.hermes/config.yaml` (scripts in `AI/hermes/agent-hooks/`) or an `approvals.deny` glob.

Then **ask before applying anything**. Show the proposed diff per file. Never edit rule files without explicit user approval: every line added taxes every future session, so the human curates. Match each destination file's existing style — state the rule, then the concrete precedent that earned it.
