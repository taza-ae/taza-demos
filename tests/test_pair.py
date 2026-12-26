"""Control points from the four published tables behind the two tools."""
import json
import unittest
from pathlib import Path

root = Path(__file__).resolve().parents[1]


def data(name):
    text = (root / 'demos' / name / 'data.js').read_text(encoding='utf-8')
    return json.loads(text.split(' = ', 1)[1].strip().rstrip(';'))


class Pair(unittest.TestCase):
    def test_atlas(self):
        cells = data('atlas')
        by_id = {row[0]: row for row in cells}
        self.assertEqual(len(cells), 5226)
        self.assertEqual(len(by_id), len(cells))
        for row in cells:
            self.assertEqual(len(row), 9)
            self.assertRegex(row[0], r'^E\d{3}N\d{4}$')
            self.assertTrue(all(v >= 0 for v in row[3:]))
        self.assertEqual(by_id['E326N2787'][3:], [12.51, 18.72, 40.18, 40.55, 357.6, 307.9])
        self.assertEqual([max(row[k] for row in cells) for k in (4, 6, 8)], [90.09, 71.18, 309.2])

    def test_budget(self):
        prices = data('family')
        self.assertEqual([len(prices[k]) for k in ('grade', 'curriculum', 'rent')], [15, 8, 4])
        self.assertEqual(prices['curriculum'][0], ['UK', 83, 48607])
        tuition = sum(prices['grade'][i][2] for i in (3, 7))
        self.assertEqual(tuition, 62053)
        self.assertEqual([r[2] + tuition for r in prices['rent']], [106053, 127053, 152053, 210053])
