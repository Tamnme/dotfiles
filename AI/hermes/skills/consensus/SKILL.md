---
name: consensus
description: Use when a question has a factual or best-practice answer but a single response might hallucinate, or when the user asks to "get consensus", "sanity check this", or "check this with multiple agents". Samples the same question across Hermes subagents AND Gemini via agy-delegate, then tallies by model family.
---

# Cross-Model Consensus (Hermes)

<!-- Hermes fork of AI/skills/consensus. Keep the procedure in sync; only the dispatch mechanics differ. -->

One answer is a sample. Five are a distribution. But five samples from *one* model share its priors: a hallucinated API name appears five times, not once. Persona prompting decorrelates weakly. A second model family decorrelates properly.

## Procedure

1. **Fix the question.** Compress it to one self-contained prompt with all context inlined — subagents and agy see nothing else. Every sampler gets the identical question.

2. **Sample the session model — 3 subagents in one batch:**
   ```
   delegate_task(tasks=[
     {"goal": "<question> End with a line: ANSWER: <one line>", "context": "Answer as a skeptical staff engineer. Read-only: touch no files."},
     {"goal": "<question> End with a line: ANSWER: <one line>", "context": "Answer as a maintainer who will own this for 5 years. Read-only: touch no files."},
     {"goal": "<question> End with a line: ANSWER: <one line>", "context": "Read-only: touch no files."}
   ])
   ```
   The personas vary; the question never does. If `delegate_task` is not in your tool list, answer once yourself and say the in-family sample is n=1.

3. **Sample Gemini — 2 calls via `terminal`:**
   ```bash
   agy-delegate --tier flash --digest "<question>. Do not use tools. End with a line: ANSWER: <one line>"
   agy-delegate --tier pro   --digest "<question>. Do not use tools. End with a line: ANSWER: <one line>"
   ```
   Do **not** pass `--mode plan` or `--dir`: headless agy denies the read_file permission plan mode wants (exit 15, PERMISSION_DENIED) and `--dir` has returned empty with exit 0. Inline any code in the prompt instead. Treat empty output, a nonzero exit, or a missing `ANSWER:` line as a failed sample — say so and report the tally without it. Never silently degrade to single-model and call it consensus.

4. **Require structured answers.** Every sampler ends with `ANSWER: <one line>`. Unparseable answers are discarded, not interpreted.

5. **Tally, grouped by model family.** Group equivalent answers; count within each family separately.

## Report

- **Consensus**: the majority answer, split shown per family — `4/5 (session model 3/3, Gemini 1/2)`.
- **Cross-model disagreement is the headline.** A unanimous session-model answer that Gemini contradicts is a yellow light, not a green one — that is exactly the shape of a shared-prior hallucination. Say so and name the primary source to verify against.
- **Outliers**: every minority answer verbatim, one line on why it diverged. Flag any outlier citing something specific the majority ignored.
- **Confidence**: unanimous across both families = act on it. Split within one family = the question was underspecified; say what is missing. Split across families = verify against a primary source before acting.

Cost: 3 subagents plus 2 agy calls. Use when being wrong costs more than the sampling.
