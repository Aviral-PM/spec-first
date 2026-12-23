"""Cross-check the frozen literal answers with independent small-input oracles."""
import collections
import unittest

import experiment as exp
import judge


def stock(data):
    balance = collections.Counter(data["stock"])
    by_id = {}
    for order in sorted(data["orders"], key=lambda o: not o["rush"]):
        need = collections.Counter()
        for sku, units in order["items"]:
            need[sku] += units
        short = need - balance
        if not short:
            balance.subtract(need)
        by_id[order["id"]] = dict(id=order["id"], status="waiting" if short else "shipped",
                                  short=dict(short))
    return dict(results=[by_id[o["id"]] for o in data["orders"]], remaining=dict(balance))


def outages(data):
    window = set(range(*data["window"]))
    coverage = collections.defaultdict(set)
    for name, start, end in data["alerts"]:
        coverage[name].update(window.intersection(range(start, end)))
    rows = []
    for service, minutes in coverage.items():
        last = None
        for minute in sorted(minutes):
            if last is None or minute - last - 1 > data["gap"]:
                rows.append(dict(service=service, start=minute, down=0))
            rows[-1]["down"] += 1
            rows[-1]["end"] = minute + 1
            last = minute
    return sorted(rows, key=lambda r: (r["start"], r["service"], r["end"]))


class Experiment(unittest.TestCase):
    def test_answers(self):
        for task, oracle in [("stock", stock), ("outages", outages)]:
            cases = judge.read(exp.PLAN / task / "cases.json")
            self.assertEqual(len({c["id"] for c in cases}), 24)
            self.assertEqual(len({judge.canonical(c["input"]) for c in cases}), 24)
            self.assertEqual(sorted(collections.Counter(c["group"] for c in cases).values()), [6]*4)
            for c in cases:
                with self.subTest(task=task, case=c["id"]):
                    self.assertEqual(oracle(c["input"]), c["expected"])

    def test_matching(self):
        order = list(exp.schedule())
        self.assertEqual(len(order), 12)
        self.assertEqual(sum(a == "spec" for _, _, a in order[::2]), 3)
        for task in exp.CONFIG["tasks"]:
            for seed in exp.CONFIG["seeds"]:
                requests = [exp.request(t, s, a) for t, s, a in order if (t, s) == (task, seed)]
                self.assertEqual(len(requests), 2)
                self.assertNotEqual(*[r["messages"].pop()["content"] for r in requests])
                self.assertEqual(*requests)

    def test_fence(self):
        reply = dict(message=dict(content="```js\nlet x = 1;\n```"))
        self.assertEqual(exp.extract(reply), "let x = 1;\n")

    def test_judge(self):
        cases = [dict(id="x", group="g", input=0, expected={"a": 1, "b": False})]*2
        good = "let n=0; function solve(){return {b:false, a:++n}}"
        self.assertEqual([r["passed"] for r in judge.score(good, cases)], [True, True])
        for source in ["function solve(){return {a:1,b:0}}", "function solve(){throw 1}", "??"]:
            self.assertFalse(any(r["passed"] for r in judge.score(source, cases)))
