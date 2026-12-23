# Gemma 4 12B replication

Across 6 pairs, the spec gained 30 passes and lost 41. The net result was 11 fewer passes in 144 checks, with 859 more tokens and 7.77 more seconds of generation. In 3 of 6 pairs, the spec used more tokens for the same or fewer passes. See the [paired outcomes](summary.json) and [request timings](raw/).

## What changed by seed

- **41**. The [stock brief](blind/stock/5f46875ff623c851.js) omitted order IDs and passed only 1/24 checks. The [spec](blind/stock/318c664760de1f37.js) included IDs but returned rush orders first, passing 17/24. For outages the spec passed 24/24 versus 17/24.
- **73**. Stock fell from 23/24 to 17/24. Both outage builds passed 17/24, with 5 gains and 5 losses. They agreed on 12 passes and 2 misses.
- **109**. Stock again fell from 23/24 to 17/24. The [outage spec build](blind/outages/efe9bfc06e36e653.js) treated a single interval as a list of intervals. It tried to unpack each numeric endpoint as a pair. [22 of 24 checks](verdicts.json) threw exceptions. The [brief](blind/outages/c185c481cc86034f.js) passed 24/24. The judge retained both submissions without edits.

## Paired scores

A gain means only the spec passed. A loss means only the brief passed. Change is in percentage points. Seed 41 is the primary pair for each task.

| Task and seed | Brief | Spec | Change | Gains | Losses | Both pass | Both fail |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| stock 41 | 1/24 | 17/24 | +66.67 | 16 | 0 | 1 | 7 |
| stock 73 | 23/24 | 17/24 | -25.00 | 1 | 7 | 16 | 0 |
| stock 109 | 23/24 | 17/24 | -25.00 | 1 | 7 | 16 | 0 |
| outages 41 | 17/24 | 24/24 | +29.17 | 7 | 0 | 17 | 0 |
| outages 73 | 17/24 | 17/24 | 0.00 | 5 | 5 | 12 | 2 |
| outages 109 | 24/24 | 2/24 | -91.67 | 0 | 22 | 2 | 0 |
| stock | 47/72 | 51/72 | +5.56 | 18 | 14 | 33 | 7 |
| outages | 58/72 | 43/72 | -20.83 | 12 | 27 | 31 | 2 |
| Pooled | 105/144 | 94/144 | -7.64 | 30 | 41 | 64 | 9 |

## Case groups

Each seed column gives brief / spec passes out of 6. Totals are out of 18.

| Group | 41 | 73 | 109 | Total | Change (pp) |
| --- | ---: | ---: | ---: | ---: | ---: |
| stock boundaries | 1 / 4 | 5 / 4 | 5 / 4 | 11 / 12 | +5.56 |
| stock priority | 0 / 1 | 6 / 1 | 6 / 1 | 12 / 3 | -50.00 |
| stock routine | 0 / 6 | 6 / 6 | 6 / 6 | 12 / 18 | +33.33 |
| stock shortage | 0 / 6 | 6 / 6 | 6 / 6 | 12 / 18 | +33.33 |
| outages coverage | 2 / 6 | 2 / 6 | 6 / 0 | 10 / 12 | +11.11 |
| outages ordering | 6 / 6 | 6 / 4 | 6 / 0 | 18 / 10 | -44.44 |
| outages quiet | 4 / 6 | 4 / 2 | 6 / 0 | 14 / 8 | -33.33 |
| outages window | 5 / 6 | 5 / 5 | 6 / 2 | 16 / 13 | -16.67 |

## Generation cost

Paired cells give brief / spec. Extra tokens are spec minus brief. The last column flags more tokens with no net gain. Seconds measure serial client requests and exclude the single warm-up.

| Task and seed | Input | Output | Total tokens | Extra | Seconds | Source bytes | Extra tokens per net gain | Flag |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| stock 41 | 326 / 405 | 517 / 522 | 843 / 927 | +84 | 11.32 / 10.62 | 1585 / 1625 | 5.25 | no |
| stock 73 | 326 / 405 | 537 / 574 | 863 / 979 | +116 | 7.97 / 8.77 | 1590 / 1960 | n/a | yes |
| stock 109 | 326 / 405 | 517 / 605 | 843 / 1010 | +167 | 7.74 / 8.87 | 1578 / 1999 | n/a | yes |
| outages 41 | 325 / 399 | 565 / 1269 | 890 / 1668 | +778 | 9.54 / 23.02 | 1689 / 3930 | 111.14 | no |
| outages 73 | 325 / 399 | 554 / 716 | 879 / 1115 | +236 | 8.03 / 11.10 | 1592 / 2219 | n/a | yes |
| outages 109 | 325 / 399 | 1907 / 1311 | 2232 / 1710 | -522 | 32.18 / 22.18 | 6180 / 4242 | n/a | no |
| stock | 978 / 1215 | 1571 / 1701 | 2549 / 2916 | +367 | 27.03 / 28.26 | 4753 / 5584 | 91.75 | no |
| outages | 975 / 1197 | 3026 / 3296 | 4001 / 4493 | +492 | 49.75 / 56.29 | 9461 / 10391 | n/a | yes |
| Pooled | 1953 / 2412 | 4597 / 4997 | 6550 / 7409 | +859 | 76.78 / 84.55 | 14214 / 15975 | n/a | yes |

## Reproduction

Commit `a3ce81c` pinned the [checkpoint](environment.json) and checked all 12 requests against the [Qwen originals](../results/raw/). Only the model field changed. The [runner](../experiment.py) checked 740 local files including 737 model layers. Commit `30d8a8b` saved 12 [anonymous submissions](blind/) and 288 [blind verdicts](verdicts.json) before the [key](key.json) was joined. The [original protocol](../plan/protocol.md) and [settings](../plan/settings.json) still name Qwen. The replication uses the Gemma checkpoint override.

Replay both runs and print the tables from the repo root with Python 3.9.6 and Node v26.13.0. Replay needs 0 model calls.

```sh
python3 -B experiment.py replay results
python3 -B experiment.py replay gemma --gemma
python3 -B report.py results
python3 -B report.py gemma
git diff --exit-code 8ce7080 -- plan judge.py run.js test_experiment.py
```

For 12 new builds with local Ollama 0.40.17 and the pinned Gemma model already installed, use an unused directory. Keep the original Qwen archive available for the 12 request comparisons. The runner disables cloud use. The 3 seeds are fixed, but outputs and timings may vary.

```sh
mkdir -p scratch
python3 -B experiment.py generate scratch/gemma1 --gemma
python3 -B experiment.py score scratch/gemma1 --gemma
python3 -B experiment.py reveal scratch/gemma1 --gemma
python3 -B experiment.py replay scratch/gemma1 --gemma
python3 -B report.py scratch/gemma1
```
