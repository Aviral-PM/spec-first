# Does a structured spec format improve generated code?

This tests two prompt formats that carry the same product rules: a short brief and a five-section spec. It does not test whether writing a spec helps a team find missing requirements.

[![Tests and evaluations](https://github.com/Aviral-PM/spec-first/actions/workflows/evals.yml/badge.svg?branch=main)](https://github.com/Aviral-PM/spec-first/actions/workflows/evals.yml)

**In short.** I tested whether giving a local coding model a structured spec instead of a short brief improves the code it writes, using two models, two tasks and 13 seeds. Across all 13 seeds the spec helped Gemma 4 12B by about 20 percentage points and did nothing for Qwen 3.5 9B (−1.12 points), but both effects had the opposite sign in the first 3 seeds, so those seeds alone pointed the wrong way for both models. A product team should not assume spec-first is better: measure it per model, on enough seeds, before mandating a format.

> **Limits**
> - Two small models (12B and 9B) run locally. The results may not carry over to larger or hosted models.
> - The same 48 test cases recur across all 13 seeds, so the results describe these 2 tasks only.
> - One author, one machine (macOS on arm64 in all four environment records), one Ollama version.
> - This README says commits `8ce7080`, `cdb1a4b` and `5c6dea5` locked the prompts, cases, judge and seeds before generation. Git shows the order of those commits, and CI confirms the locked files have not changed since. It does not prove the commit dates are true, because an author can set them, or that no generation run happened earlier. Treat the order as the author's record, not independent evidence.
> - Scores come from a deterministic test harness that compares output to expected JSON. There are no human or model graders.
> - The ranges below measure sensitivity to dropping one seed. They do not establish statistical significance.

The [saved outputs and scores](extension/results.md) can be replayed without model credentials. Each model produced 52 builds across 13 paired seeds, two tasks and two prompt styles.

Exact figures: spec-first helped Gemma 4 12B by 19.71 percentage points and changed Qwen 3.5 9B by −1.12 points. Only Gemma stayed ahead every time one seed was dropped. Both estimates changed sign from the [first 3 seeds](BASELINE.md).

| Model | Ad hoc | Spec-first | Net passes | Change | Seeds won / tied / lost |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gemma 4 12B | 382/624 (61.22%) | 505/624 (80.93%) | +123 | +19.71 pp | 9 / 1 / 3 |
| Qwen 3.5 9B | 301/624 (48.24%) | 294/624 (47.12%) | −7 | −1.12 pp | 5 / 0 / 8 |

The [full tables](extension/results.md) count each of 48 cases once per seed and arm. Each seed includes 24 stock reservation cases and 24 held-out outage cases. The same 48 inputs recur across 13 seeds, so the results describe these 2 tasks and 2 checkpoints.

## How much the seeds mattered

| Model | First 3 | New 10 | All 13 | Range after dropping 1 of 13 |
| --- | ---: | ---: | ---: | ---: |
| Gemma | −7.64 pp | +27.92 pp | +19.71 pp | +14.41 to +26.22 pp |
| Qwen | +20.83 pp | −7.71 pp | −1.12 pp | −5.21 to +1.74 pp |

Gemma gained 134 passes on the 10 new seeds (277 to 411 out of 480). Qwen lost 37 (261 to 224). The [comparison](compare.py) omits both tasks and both arms for each seed in turn. The ranges above summarize 13 recalculations per model. They measure sensitivity to a single seed. They do not establish statistical significance.

## Where the scores changed

| Model | Stock, out of 312 | Held-out outages, out of 312 |
| --- | ---: | ---: |
| Gemma | 183 → 242 (+59) | 199 → 263 (+64) |
| Qwen | 201 → 186 (−15) | 100 → 108 (+8) |

Gemma's 123 extra passes came from 66 fewer execution errors (92 to 26) and 57 fewer incorrect JSON results (150 to 93). Qwen had 52 fewer execution errors (52 to 0) but 59 more incorrect JSON results (271 to 330). Each count represents an individual case. A single syntax error can lose all 24 cases for a build. The [original judge](judge.py) kept every submission, including 19 case timeouts in the new Gemma brief arm.

| Verdicts | First 3 seeds | New 10 seeds |
| --- | --- | --- |
| Gemma | [288 checks](gemma/verdicts.json) | [960 checks](extension/gemma/verdicts.json) |
| Qwen | [288 checks](results/verdicts.json) | [960 checks](extension/qwen/verdicts.json) |

## Cost

Gemma used 34,747 tokens with the spec versus 32,172 with the brief, or 20.93 extra tokens per additional pass. Generation took 387.23 versus 385.65 seconds. Qwen used 28,531 versus 32,054 tokens and took 284.13 versus 376.15 seconds while losing 7 passes. [Per-build costs](extension/results.md#generation-by-batch) exclude warm-up, judging and drafting.

## What stayed fixed

The [spec format](plan/format.md) has 5 sections. Both prompts contain the same product rules. The comparison measures how 2 presentations of those rules affect one-shot code generation. It does not measure the work of finding missing requirements.

| Task | Brief | Spec | Fixed cases |
| --- | --- | --- | --- |
| Stock reservation | [189 words](plan/stock/brief.md) | [229 words](plan/stock/spec.md) | [24](plan/stock/cases.json) |
| Outage reporting | [176 words](plan/outages/brief.md) | [223 words](plan/outages/spec.md) | [24](plan/outages/cases.json) |

- Commit `8ce7080` locked the 4 prompts, [system instruction](plan/system.txt), [settings](plan/settings.json), 48 expected answers and [judge](judge.py). Each request used temperature 0.4, an 8,192-token context and a 3,072-token output cap.
- Commit `cdb1a4b` set [seeds 110–119](extension/seeds.json) and the [comparison plan](extension/protocol.md) before generation. The [runner](experiment.py) matched all 80 new requests against the same model's seed 41 request, allowing only the seed value to change.
- Commit `5c6dea5` recorded 80 anonymous outputs and 1,920 test-harness verdicts before the labels were joined. The 24 previous outputs were reused. The full comparison covers 104 builds and 2,496 verdicts.

| Archive | Requests and responses | Anonymous code | Labels | Paired results |
| --- | --- | --- | --- | --- |
| Gemma, first 3 | [Raw](gemma/raw/) | [Code](gemma/blind/) | [Key](gemma/key.json) | [Pairs](gemma/summary.json) |
| Gemma, new 10 | [Raw](extension/gemma/raw/) | [Code](extension/gemma/blind/) | [Key](extension/gemma/key.json) | [Pairs](extension/gemma/summary.json) |
| Qwen, first 3 | [Raw](results/raw/) | [Code](results/blind/) | [Key](results/key.json) | [Pairs](results/summary.json) |
| Qwen, new 10 | [Raw](extension/qwen/raw/) | [Code](extension/qwen/blind/) | [Key](extension/qwen/key.json) | [Pairs](extension/qwen/summary.json) |

## Replay the saved builds

Run from the repo root with Python 3.9.6 and Node v26.13.0. Replay makes 0 model calls. Exact timings can vary, including outcomes close to the 1-second case timeout in [run.js](run.js).

```sh
set -e
python3 -B -m unittest -v
node --check run.js
git diff --exit-code 8ce7080 -- plan judge.py run.js test_experiment.py
python3 -B experiment.py replay results
python3 -B experiment.py replay gemma --gemma
python3 -B experiment.py replay extension/qwen --extra
python3 -B experiment.py replay extension/gemma --extra --gemma
python3 -B compare.py
```

## Generate 80 new builds locally

Use Ollama 0.40.17 and both installed checkpoints in the [Qwen](extension/qwen/environment.json) and [Gemma](extension/gemma/environment.json) records. The runner uses a temporary loopback server with cloud disabled. Keep the original 3-seed archives for prompt verification. Choose an unused directory for each new run. The 10 seeds are fixed, but local sampling and timings can vary.

```sh
set -e
mkdir -p scratch
python3 -B experiment.py generate scratch/qwen10 --extra
python3 -B experiment.py generate scratch/gemma10 --extra --gemma
python3 -B experiment.py score scratch/qwen10 --extra
python3 -B experiment.py score scratch/gemma10 --extra --gemma
python3 -B experiment.py reveal scratch/qwen10 --extra
python3 -B experiment.py reveal scratch/gemma10 --extra --gemma
```

The 2 new summaries are in `scratch/qwen10/summary.json` and `scratch/gemma10/summary.json`. The [baseline report](BASELINE.md) and [Gemma replication](gemma/README.md) preserve the original 3-seed commands.
