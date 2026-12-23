"""Print seed-level comparisons and the original metrics from the saved runs."""
from pathlib import Path
import statistics

from experiment import read
from report import change, cost, quality, table, totals

ROOT = Path(__file__).resolve().parent
EXT = ROOT / "extension"
MODELS = {"Qwen": ROOT / "results", "Gemma": ROOT / "gemma"}


def load_rows(folder, seeds):
    rows = read(folder / "summary.json")
    expected = [(s, t) for s in seeds for t in ("stock", "outages")]
    if [(r["seed"], r["task"]) for r in rows] != expected:
        raise ValueError(f"Unexpected schedule in {folder}")
    return rows


def passes(rows):
    counts = totals(rows)
    return counts["brief"]["passed"], counts["spec"]["passed"]


def sensitivity(rows):
    seeds = sorted({row["seed"] for row in rows})
    deltas = []
    for seed in seeds:
        group = [row for row in rows if row["seed"] == seed]
        if len(group) != 2 or {r["task"] for r in group} != {"stock", "outages"}:
            raise ValueError("Each seed needs one pair per task")
        a, b = passes(group)
        deltas.append(b - a)
    denominator = 48 * (len(seeds) - 1)
    omitted = [(sum(deltas) - x) * 100 / denominator for x in deltas]
    return (sum(x > 0 for x in deltas), deltas.count(0), sum(x < 0 for x in deltas),
            statistics.median(deltas), min(omitted), max(omitted))


def stability_line(label, rows):
    a, b = passes(rows)
    n = len(rows) * 24
    w, t, l, median, low, high = sensitivity(rows)
    return [label, f"{a}/{n}", f"{b}/{n}", change(a, b, n),
            f"{w} / {t} / {l}", f"{median:+g}", f"{low:+.2f} to {high:+.2f}"]


def details(model, rows):
    print(f"## {model} by task and seed\n")
    sets = [(f'{r["task"]} {r["seed"]}', [r]) for r in rows]
    sets += [(task, [r for r in rows if r["task"] == task]) for task in ("stock", "outages")]
    sets.append(("All", rows))
    table(["Task and seed", "Brief", "Spec", "Change (pp)", "Gains", "Losses", "Both pass", "Both fail"],
          [quality(label, group) for label, group in sets])
    print(f"## {model} case groups\n")
    lines = []
    for task, group in sets[-3:-1]:
        for key in group[0]["groups"]:
            a, b = map(sum, zip(*(r["groups"][key] for r in group)))
            n = 6 * len(group)
            lines.append([task + " " + key, f"{a}/{n}", f"{b}/{n}", change(a, b, n)])
    table(["Group", "Brief", "Spec", "Change (pp)"], lines)
    print(f"## {model} generation cost\n")
    table(["Task and seed", "Input", "Output", "Total tokens", "Extra", "Seconds",
           "Source bytes", "Extra tokens per net gain", "Flag"],
          [cost(label, group) for label, group in sets])


def main():
    original = read(ROOT / "plan/settings.json")["seeds"]
    extra = read(EXT / "seeds.json")
    if len(set(original + extra)) != 13 or len(extra) != 10:
        raise ValueError("Expected 13 distinct seeds")
    runs = {}
    for model, baseline in MODELS.items():
        initial = load_rows(baseline, original)
        added = load_rows(EXT / model.lower(), extra)
        runs[model] = {"First 3": initial, "New 10": added, "All 13": initial + added}

    print("# Results across 13 seeds\n")
    print("Changes are spec minus brief in percentage points (pp). Each seed combines "
          "24 stock and 24 outage checks. Median is the change in passes out of 48. "
          "The last column drops one entire seed at a time, keeping both tasks together.\n")
    table(["Model and seeds", "Brief", "Spec", "Change (pp)", "Seed wins / ties / losses",
           "Median passes gained", "Omit one seed (pp)"],
          [stability_line(model + " " + label, rows)
           for model, batches in runs.items() for label, rows in batches.items()])
    print("## Change by seed\n")
    per_seed = []
    for seed in original + extra:
        line = [seed]
        for batches in runs.values():
            a, b = passes([r for r in batches["All 13"] if r["seed"] == seed])
            line.extend([f"{a} / {b}", f"{b-a:+d}"])
        per_seed.append(line)
    table(["Seed", "Qwen brief / spec", "Net passes", "Gemma brief / spec", "Net passes"], per_seed)
    print("## Tasks by batch\n")
    table(["Model, seeds and task", "Brief", "Spec", "Change (pp)", "Gains", "Losses",
           "Both pass", "Both fail"],
          [quality(f"{model} {label} {task}", [r for r in rows if r["task"] == task])
           for model, batches in runs.items() for label, rows in batches.items()
           for task in ("stock", "outages")])
    print("## Generation by batch\n")
    print("Paired cost cells show brief / spec. The flag marks more tokens with no net gain. "
          "Client seconds exclude warm-up, judging and drafting. A negative token cost per "
          "net gain indicates savings. The detail tables below include all 13 seeds.\n")
    table(["Model and seeds", "Input", "Output", "Total tokens", "Extra", "Seconds",
           "Source bytes", "Extra tokens per net gain", "Flag"],
          [cost(model + " " + label, rows)
           for model, batches in runs.items() for label, rows in batches.items()])
    for model, batches in runs.items():
        details(model, batches["All 13"])
    print("Reproduce these tables with `python3 -B compare.py` from the repo root. "
          "See the [10-seed comparison plan](protocol.md).")


if __name__ == "__main__":
    main()
