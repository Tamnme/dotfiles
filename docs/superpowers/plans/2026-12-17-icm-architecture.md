# Git-backed ICM pilot implementation plan

Approved for the isolated pilot. No automatic publication or live adapter changes. [Intent](../../intent/icm-architecture.md) · [Specification and acceptance criteria](../specs/2026-12-17-icm-architecture.md)

Goal: demonstrate a cross-agent handoff in the AI domain of dotfiles, using Markdown, Git and existing checks. Work from the repository root. Do not change PR #11 or rely on an unmerged installer.

## Current handoff

Scope: `feat/icm-context-pilot`, based on `fc2c58c` (PR #11 merged).
The previous base had no project entry or isolated installer test. The
[deployment guide](../../../AI/CONTEXT.md) now describes per-item Pi links.
The installer fixture suite passed. The owner authorized the review commit.
Next: run the step 3 fresh-clone walk test and compare answers in the PR.

## 1. Establish the baseline and publication boundary

- [x] Confirm the pilot branch and base revision with `git status -sb` and `git rev-parse HEAD`. Use a separate clean worktree. Check whether PR #11 is present before describing its behavior.
- [x] Inspect `git ls-files -- AGENTS.md AI/AGENTS.md AI/CONTEXT.md AI/policies docs` and `git check-ignore -v docs/intent/icm-architecture.md`. Check existing entry points and live symlinks before proposing new files.
- [x] Record a baseline answer to: “Which file controls Pi skill links, what check can run without touching my home, and what is the next unfinished step?” Record missing answers rather than supplying chat history.
- [x] Review these three drafts for public disclosure. With approval, copy them into the pilot worktree and use `git add -f --` with just the three exact paths linked here, including this plan. Verify `git diff --cached --name-only` and `git diff --cached --check`. Leave the broad `docs` ignore rule intact. Do not commit or push without an explicit request.

## 2. Review the minimum routing changes

- [x] Propose a path map before creating structure: `AI/policies/icm.md` for the shared maintenance policy, root `AGENTS.md` for repository routing, and `AI/CONTEXT.md` only if existing `AI/BOOTSTRAP.md` cannot cover ownership. Respect any entry already present. Get approval for the exact paths.
- [x] Add the approved AI route without taking over unrelated dotfiles domains. Point to the existing installer, bootstrap, tests and this plan rather than duplicating their contents. For a base containing PR #11, identify `bash AI/install.test.sh` as the isolated check. Never run the live installer as a walk test.
- [x] Check every referenced path against the proposed Git tree and compare line counts with the specification. If a route depends on ignored files or an absolute home path, correct it before proceeding.

## 3. Test handoff behavior before changing global configuration

- [ ] In a disposable worktree, simulate an internal refactor, a changed documented command and a paused task. Verify respectively: no context change, one authoritative correction, and a concise replacement handoff in the existing plan. Do not publish the simulated edits.
- [ ] After an explicitly authorized review commit, clone that exact revision in an isolated location. Give fresh Pi, Claude Code and Codex sessions the same baseline question from step 1. Supply no chat history. First try default discovery; if it fails, explicitly request `AGENTS.md` and record the difference.
- [ ] Compare each answer against the revision, not the other agents. Record the revision, harness, paths read, next action, check, approximate context size and pass/fail in the review. Mark unavailable harnesses untested. If answers disagree, fix the routing or stale handoff and repeat the affected check.

## 4. Integrate only proven gaps

- [ ] Present any necessary personal adapter changes separately. Show the actual target of each symlink, preserve unrelated rules and back up originals. Do not apply until approved. Keep the canonical policy in one location and verify any proposed reference mechanism on the target harness.
- [ ] Repeat the discovery check after approved adapter changes. If a harness loses existing instructions, restore its backup and report the failed check. For project changes, revert only pilot-owned edits, never unrelated working-tree files.
- [ ] Review the final diff for private paths, secrets, redundant status files and generated logs. Report open checks and request review before expanding to a second project.
