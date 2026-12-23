# Ten additional seeds

Use the next 10 consecutive integers after 109 for both checkpoints.
Keep all 4 requests per model per seed in the original alternating schedule,
with a fresh start to the schedule for each 10-seed block. Each arm goes first
10 times per model. The only payload change from the same model, task and
arm at seed 41 is the seed value. Use the [original protocol](../plan/protocol.md)
and [frozen settings](../plan/settings.json) with the same Gemma override.
Run Qwen then Gemma, serially on local Ollama. Keep all 80 outputs.
Stop on an infrastructure failure. Score malformed or incorrect programs
under the existing rule with no repair or retry.

## Comparison

Show the 10 new seeds alone and the full 13 including the previous 3,
separately by model. Compare passes over 48 cases per seed, with 24 from
each task. Report spec minus brief in percentage points and the number
of seeds that improved, tied or declined. Report task totals, paired
case changes, token counts and elapsed generation times.

Measure sensitivity by omitting one entire seed at a time, including both
tasks and both arms. Report the smallest and largest resulting percentage
point changes. A positive pooled gain that stays positive in every omission
is robust to dropping any single seed. Check whether the direction also
holds on the 10 new seeds alone. These ranges are descriptive. The same
48 cases recur across seeds. No significance or population claims.
