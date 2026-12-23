"""Render the predeclared metrics from the revealed pairs. No model required."""
import json
import sys
from pathlib import Path


def totals(rows):
    return {arm: {key: sum(r[arm][key] for r in rows)
                  for key in ("passed", "tokens", "prompt", "output", "wall_ns", "source_bytes")}
            for arm in ("brief", "spec")}


def change(a, b, n):
    return f"{100*(b-a)/n:+.2f}" if a != b else "0.00"


def table(head, lines):
    print("| " + " | ".join(head) + " |")
    print("| --- |" + " ---: |" * (len(head)-1))
    for line in lines:
        print("| " + " | ".join(map(str, line)) + " |")
    print()


def quality(label, rows):
    sums = totals(rows)
    n = len(rows)*24
    a, b = (sums[k]["passed"] for k in ("brief", "spec"))
    counts = [sum(len(r["changes"][c]) for r in rows)
              for c in ("gain", "loss", "both_pass", "both_fail")]
    assert counts[0]+counts[2] == b and counts[1]+counts[2] == a and sum(counts) == n
    return [label, f"{a}/{n}", f"{b}/{n}", change(a, b, n), *counts]


def cost(label, rows):
    sums = totals(rows)
    a, b = sums["brief"], sums["spec"]
    delta = b["tokens"]-a["tokens"]
    gain = b["passed"]-a["passed"]
    def both(key):
        if key == "wall_ns":
            return f'{a[key]/1e9:.2f} / {b[key]/1e9:.2f}'
        return f'{a[key]} / {b[key]}'
    return [label, both("prompt"), both("output"), both("tokens"), f"{delta:+d}",
            both("wall_ns"), both("source_bytes"), f"{delta/gain:.2f}" if gain > 0 else "n/a",
            "yes" if delta > 0 and gain <= 0 else "no"]


def report(rows):
    tasks = {name: [r for r in rows if r["task"] == name] for name in ("stock", "outages")}
    sets = [(f'{task} {r["seed"]}', [r]) for task, group in tasks.items() for r in group]
    sets += list(tasks.items()) + [("Pooled", rows)]
    print("## Paired scores\n")
    print("A gain means only the spec passed. A loss means only the brief passed. "
          "Change is in percentage points. Seed 41 is the primary pair for each task.\n")
    table(["Task and seed", "Brief", "Spec", "Change", "Gains", "Losses", "Both pass", "Both fail"],
          [quality(label, group) for label, group in sets])
    print("## Case groups\n")
    print("Each seed column gives brief / spec passes out of 6. Totals are out of 18.\n")
    groups = []
    for task, group in tasks.items():
        for key in group[0]["groups"]:
            scores = [r["groups"][key] for r in group]
            a, b = map(sum, zip(*scores))
            groups.append([task + " " + key, *[f"{x} / {y}" for x, y in scores],
                           f"{a} / {b}", change(a, b, 18)])
    table(["Group", "41", "73", "109", "Total", "Change (pp)"], groups)
    print("## Generation cost\n")
    print("Paired cells give brief / spec. Extra tokens are spec minus brief. "
          "The last column flags more tokens with no net gain. "
          "Seconds measure serial client requests and exclude the single warm-up.\n")
    table(["Task and seed", "Input", "Output", "Total tokens", "Extra", "Seconds",
           "Source bytes", "Extra tokens per net gain", "Flag"],
          [cost(label, group) for label, group in sets])


if __name__ == "__main__":
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("results")
    report(json.loads((folder / "summary.json").read_text()))
