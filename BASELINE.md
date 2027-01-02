# Does a structured spec format improve generated code?

**The spec-first advantage did not hold across both models.** On the same 144 checks per arm, Qwen gained 30 passes (+20.83 percentage points) and Gemma lost 11 (−7.64 points). Gemma's brief alone passed 105/144, exceeding Qwen's 70/144 with a spec.

| Model | Ad hoc | Spec-first | Stock change | Held-out outages change | Pair wins / ties / losses |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Qwen 3.5 9B](results/summary.json) | 40/144 (27.78%) | 70/144 (48.61%) | +5/72 | +25/72 | 5 / 0 / 1 |
| [Gemma 4 12B](gemma/summary.json) | 105/144 (72.92%) | 94/144 (65.28%) | +4/72 | −15/72 | 2 / 1 / 3 |

## How much the seed mattered

Each cell gives brief → spec passes across 48 checks. Both models improved at the primary seed 41. Only Qwen improved at all 3 seeds.

| Seed | Qwen 3.5 9B | Gemma 4 12B |
| --- | ---: | ---: |
| 41 | 4 → 24 | 18 → 41 |
| 73 | 13 → 20 | 40 → 34 |
| 109 | 23 → 26 | 47 → 19 |

One [Gemma outage build](gemma/blind/outages/efe9bfc06e36e653.js) threw 22 exceptions at seed 109. Its paired brief passed all 24 checks. Dropping that pair would change Gemma's result from −11/144 to +11/120. All 6 pairs count in the headline.

As a separate sensitivity check, dropping each of the 6 pairs in turn left Qwen ahead by 19 to 38 passes out of 120. Gemma ranged from 27 fewer to 11 more. These are 6 recalculations per model, each subtracting 1 pair's net score from the full total. The 48 inputs repeat across 3 seeds, so these results describe the 2 tested tasks.

## Cost across models

Gemma spent 7,409 tokens versus 6,550 for the brief (+859) and 84.55 seconds versus 76.78 (+7.77). Qwen saved 2,190 tokens and 46.69 seconds, with 95.84% of token savings from 1 pair. Compare costs within each model. The same stock brief took 326 input tokens on Gemma and 325 on Qwen. Drafting time was unmeasured.

The [Gemma report](gemma/README.md) includes all 6 pairs, 8 case groups and replay commands. The [runner](experiment.py) checked all 12 Gemma requests against the saved Qwen requests with only the model name changed. Both runs used the same 48 cases and [blind judge](judge.py).

## Qwen 3.5 9B original run

Qwen still missed 74 of 144 checks with the spec.

The primary comparison used seed 41. Stock reservation went from 2/24 to 12/24 and held-out outage reporting from 2/24 to 12/24. The results below include all 3 seeds, including the lowest-scoring builds.

## Where it helped and where it lost

- **Stock reservation gained 5 passes in 72 checks.** Routine orders gained 5 and shortages gained 4. Boundary cases stayed at 9/18. Priority handling fell from 7/18 to 3/18.
- **Stock seed 109 lost 8 passes**, from 21/24 to 13/24. Five losses came from the 6 priority checks. In [jump](plan/stock/cases.json), the [spec build](results/blind/stock/22e0a1f7726cb90e.js) shipped order 2 first and listed it first. The [brief build](results/blind/stock/d52455e1755b0419.js) shipped the same order but returned IDs 1, 2 as required. Both left 1 unit. See the [actual outputs](results/verdicts.json).
- **Held-out outage reporting gained 25 passes in 72 checks**, accounting for 25 of the 30 net gains. The spec still missed 43/72. In [overlap](plan/outages/cases.json), the [seed 41 spec build](results/blind/outages/f9f7d03fe61776b7.js) counted 9 minutes instead of 7 by counting 2 minutes twice.
- **Two brief builds accounted for 46 execution errors.** Outage seed 41 threw exceptions on 22/24 cases. At seed 73 the [brief response](results/raw/b30831a57d4a6a59.json) hit 3,072 generated tokens and failed to parse on all 24 cases. All 144 spec attempts returned JSON, with 74 wrong answers. The [judge](judge.py) scored every error as a miss.

## What the spec cost

The stock request grew from 189 to 229 words and the outage request from 176 to 223. Across 6 requests per arm, the spec used 480 more input tokens and 2,670 fewer output tokens. The [raw responses](results/raw/) include the server counts and the client timings.

- **Stock cost 445 extra tokens for 5 net passes**, or 89 tokens per pass. At seed 73, 3 extra passes cost 353 tokens and 4.58 seconds. At seed 109 the spec saved 11 tokens but lost 8 passes. Zero of 6 pairs used more total tokens without a gain.
- **One pair accounted for 2,099 of the 2,190 tokens saved (95.84%).** As a sensitivity check, excluding both outage builds at seed 73 leaves 5,475 brief tokens versus 5,384 spec tokens, a saving of 91. The primary tables retain all 6 pairs.
- **Generation took 113.47 seconds for briefs and 66.78 for specs.** The 46.69 seconds saved exclude drafting, warm-up and evaluation. No drafting times were recorded. There is no measured end-to-end time saving or break-even value for a pass.

## Paired scores

A gain means only the spec passed. A loss means only the brief passed. Change is in percentage points. Seed 41 is the primary pair for each task.

| Task and seed | Brief | Spec | Change | Gains | Losses | Both pass | Both fail |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| stock 41 | 2/24 | 12/24 | +41.67 | 10 | 0 | 2 | 12 |
| stock 73 | 13/24 | 16/24 | +12.50 | 3 | 0 | 13 | 8 |
| stock 109 | 21/24 | 13/24 | -33.33 | 0 | 8 | 13 | 3 |
| outages 41 | 2/24 | 12/24 | +41.67 | 10 | 0 | 2 | 12 |
| outages 73 | 0/24 | 4/24 | +16.67 | 4 | 0 | 0 | 20 |
| outages 109 | 2/24 | 13/24 | +45.83 | 11 | 0 | 2 | 11 |
| stock | 36/72 | 41/72 | +6.94 | 13 | 8 | 28 | 23 |
| outages | 4/72 | 29/72 | +34.72 | 25 | 0 | 4 | 43 |
| Pooled | 40/144 | 70/144 | +20.83 | 38 | 8 | 32 | 66 |

## Case groups

Each seed column gives brief / spec passes out of 6. Totals are out of 18.

| Group | 41 | 73 | 109 | Total | Change (pp) |
| --- | ---: | ---: | ---: | ---: | ---: |
| stock boundaries | 1 / 3 | 3 / 3 | 5 / 3 | 9 / 9 | 0.00 |
| stock priority | 0 / 1 | 1 / 1 | 6 / 1 | 7 / 3 | -22.22 |
| stock routine | 1 / 6 | 6 / 6 | 6 / 6 | 13 / 18 | +27.78 |
| stock shortage | 0 / 2 | 3 / 6 | 4 / 3 | 7 / 11 | +22.22 |
| outages coverage | 0 / 2 | 0 / 1 | 0 / 2 | 0 / 5 | +27.78 |
| outages ordering | 0 / 1 | 0 / 0 | 0 / 4 | 0 / 5 | +27.78 |
| outages quiet | 0 / 4 | 0 / 0 | 0 / 4 | 0 / 8 | +44.44 |
| outages window | 2 / 5 | 0 / 3 | 2 / 3 | 4 / 11 | +38.89 |

## Generation cost

Paired cells give brief / spec. Extra tokens are spec minus brief. The last column flags more tokens with no net gain. Seconds measure serial client requests and exclude the single warm-up.

| Task and seed | Input | Output | Total tokens | Extra | Seconds | Source bytes | Extra tokens per net gain | Flag |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| stock 41 | 325 / 405 | 640 / 663 | 965 / 1068 | +103 | 11.96 / 11.15 | 2211 / 2428 | 10.30 | no |
| stock 73 | 325 / 405 | 426 / 699 | 751 / 1104 | +353 | 6.31 / 10.89 | 1517 / 2574 | 117.67 | no |
| stock 109 | 325 / 405 | 761 / 670 | 1086 / 1075 | -11 | 11.80 / 9.90 | 2746 / 2495 | n/a | no |
| outages 41 | 316 / 396 | 1258 / 620 | 1574 / 1016 | -558 | 22.17 / 10.12 | 4964 / 2257 | -55.80 | no |
| outages 73 | 316 / 396 | 3072 / 893 | 3388 / 1289 | -2099 | 49.69 / 14.02 | 10902 / 3145 | -524.75 | no |
| outages 109 | 316 / 396 | 783 / 725 | 1099 / 1121 | +22 | 11.54 / 10.69 | 2588 / 3149 | 2.00 | no |
| stock | 975 / 1215 | 1827 / 2032 | 2802 / 3247 | +445 | 30.07 / 31.94 | 6474 / 7497 | 89.00 | no |
| outages | 948 / 1188 | 5113 / 2238 | 6061 / 3426 | -2635 | 83.40 / 34.83 | 18454 / 8551 | -105.40 | no |
| Pooled | 1923 / 2403 | 6940 / 4270 | 8863 / 6673 | -2190 | 113.47 / 66.78 | 24928 / 16048 | -73.00 | no |

## Experiment design

The same single-turn coding agent produced 12 JavaScript functions with 1 local Qwen3.5 9B checkpoint. Each pair used the same product rules, [system prompt](plan/system.txt), seed, 8,192-token context, temperature 0.4 and 3,072-token output cap. Each build had a fresh conversation, 0 tools and 0 retries. The spec went first in 3 of 6 pairs. See the [protocol](plan/protocol.md), [settings](plan/settings.json) and [run order](results/key.json).

| Task | Informal request | Written spec | Judge cases |
| --- | --- | --- | --- |
| Reserve whole orders, rush first | [189 words](plan/stock/brief.md) | [229 words](plan/stock/spec.md) | [24](plan/stock/cases.json) |
| Group outage alerts and count downtime | [176 words](plan/outages/brief.md) | [223 words](plan/outages/spec.md) | [24](plan/outages/cases.json) |

1. Commit `fe24a51` froze the [5-section format](plan/format.md) and stock prompts before selection of the second task. Outage reporting used the same 5 sections with 0 changes to the format.
2. Commit `8ce7080` froze all 4 task prompts, 48 literal answers, [judge](judge.py) and [JS adapter](run.js) before generation. [Independent tests](test_experiment.py) check the 48 answers using inventory counters and minute sets.
3. Commit `c4acdaa` fixed checkpoint identification before the first build. Ollama 0.40.17 reported the nested manifest `d63f830f…` inside the pinned wrapper `80bf5246…`. The [runner](experiment.py) verified 789 files and matched 786 model layers. Both full digests are in the [environment record](results/environment.json).
4. Commit `e0b30d7` saved [12 anonymous sources](results/blind/) and [288 verdicts](results/verdicts.json) before the [key](results/key.json) was joined. The deterministic judge received 0 arm labels. It ran each case in a fresh context and required exact JSON equality except for object key order. Each case carried 1 point.

The 144 checks per arm repeat 48 inputs across 3 seeds. They are correlated. This measures presenting the same requirements in 2 forms with different wording and length. It cannot separate formatting from length or estimate the value of discovering missing rules. The 2 tasks and 1 model support no population estimate.

## Reproduce the results

The recorded run used Python 3.9.6 and Node v26.13.0 on arm64 Darwin. Replay uses 0 model calls. Run from the repo root without Python optimization.

```sh
python3 -B -m unittest -v
node --check run.js
python3 -B experiment.py replay results
python3 -B report.py results
git diff --exit-code 8ce7080 -- plan judge.py run.js test_experiment.py
```

Replay re-executes all 288 verdicts and verifies the 12 source hashes, saved requests, reply extraction and paired summary. The [report script](report.py) prints the 3 numeric tables above. Each opaque ID joins a request and response under `results/raw` to the corresponding source under `results/blind/<task>` and its 24 verdicts.

To run one recorded submission with a new input, use its source file with the same adapter.

```sh
python3 -B - <<'PY'
from pathlib import Path
from judge import run
source = Path("results/blind/stock/d52455e1755b0419.js").read_text()
order = {"id": "1", "rush": False, "items": [["A", 2]]}
print(run(source, [{"stock": {"A": 3}, "orders": [order]}]))
PY
```

For 12 fresh generations, use the recorded Ollama version and the same installed checkpoint under `~/.ollama/models`. Choose an unused output directory. The runner starts 1 temporary loopback server with cloud disabled and downloads 0 models. The 3 seeds are fixed. New IDs are random and generated bytes and timings can vary.

```sh
mkdir -p scratch
python3 -B experiment.py generate scratch/run1
python3 -B experiment.py score scratch/run1
python3 -B experiment.py reveal scratch/run1
python3 -B experiment.py replay scratch/run1
python3 -B report.py scratch/run1
```
