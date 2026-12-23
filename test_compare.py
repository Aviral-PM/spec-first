import unittest
from unittest.mock import patch

import compare
import experiment as exp


class Extension(unittest.TestCase):
    def test_drop_whole_seeds(self):
        # Original margins by seed were 20, 7, 3 and 23, -6, -28.
        for model, wins, losses, median, low, high in [
                ("Qwen", 3, 0, 7, 10, 27), ("Gemma", 1, 2, -6, -34, 17)]:
            rows = compare.load_rows(compare.MODELS[model], [41, 73, 109])
            w, t, l, m, lo, hi = compare.sensitivity(rows)
            self.assertEqual((w, t, l, m), (wins, 0, losses, median))
            self.assertAlmostEqual(lo, low * 100 / 96)
            self.assertAlmostEqual(hi, high * 100 / 96)
            with self.assertRaises(ValueError):
                compare.sensitivity(rows[:-1])

    def test_requests(self):
        for model in (exp.MODEL, exp.GEMMA["model"]):
            with patch.object(exp, "MODEL", model), patch.dict(exp.CONFIG):
                exp.extend_schedule()
                schedule = list(exp.schedule())
                self.assertEqual(len(set(schedule)), 40)
                self.assertEqual({s for _, s, _ in schedule}, set(range(110, 120)))
                for task in ("stock", "outages"):
                    self.assertEqual(sum(t == task and a == "brief"
                                         for t, _, a in schedule[::2]), 5)
