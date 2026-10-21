Post-session retro. Extract what this session can teach the next one.

Review this conversation and answer concretely:

1. **What could have been faster?** Find the slowest stretches: repeated exploration a known fact would have skipped, a wrong turn from a missing constraint, tool friction, anything you had to be told twice. Name the cause, not the symptom.

2. **Could a hook have blocked it?** Ask this first, for every mistake. If a pattern match on the tool input would have caught it (a flag, a path, a command shape), it is a hook, not a rule — prose gets ignored, an exit 2 does not. Global shell mistakes go into `~/.claude/hooks/shell-guard.sh` with a block and an allow case in `shell-guard.test.sh` (run it); repo-specific ones go in that repo's `.claude/settings.json`. Precedent: six of `shell-notes.md`'s rules were mechanical and moved to `shell-guard.sh` in one pass.

3. **What should the rules learn?** Only what needs judgment. Propose specific additions, each routed to the file it belongs in:

   | Destination | For |
   |---|---|
   | `~/Documents/Projects/dotfiles/AI/rules/shell-notes.md` | Shell / tooling friction a hook cannot catch |
   | `~/Documents/Projects/dotfiles/AI/rules/infra-facts.md` | Infrastructure facts, deployment mechanisms, "don't guess X" |
   | `~/Documents/Projects/dotfiles/AI/rules/diagnosis-protocol.md` | Debugging-process corrections |
   | `~/.claude/CLAUDE.md` | Cross-project workflow, subagent and tool-routing policy |
   | `<project>/CLAUDE.md` | Facts true only for this repo |
   | memory (`type: feedback`) | A preference about how I should work, with the why |

   Every proposal must be something that would have changed **this** session, not generic advice, and must come with a probe — the behaviour a transcript would show if the rule worked (e.g. "lists hypotheses before naming a cause"). No observable probe, no rule. The probe goes in `~/Documents/Projects/dotfiles/AI/probes.md`, not the rules file: everything under `rules/` loads every session, and only a probe run reads probes. 0-4 proposals; quality over volume. If nothing qualifies, say "nothing worth adding" and stop — that is a valid outcome, and the most common one.

   Also check the other direction: if a rule was **wrong or stale** this session (its premise tested false), propose the edit or deletion. Deletion beats addition.

4. **Should anything become a skill or command?** If a prompt pattern appeared 2+ times this session, propose packaging it.

Then ask before applying anything. Show the diff per file. Do not edit without approval: every line added taxes every future session, so the human curates.

Match each destination file's existing style — those files state a rule, then the precedent that earned it.

Focus area if provided: $ARGUMENTS
