from pathlib import Path
import json, unittest

def read(app):
    src = Path(__file__).resolve().parents[1] / 'demos' / app / 'data.js'
    return json.loads(src.read_text().split(' = ',1)[1].strip().rstrip(';'))

class Trio(unittest.TestCase):
    def test_tariffs(self):
        d=read('bill')
        self.assertEqual([i['up_to_kwh'] for i in d['electricity_slabs']], [2000,4000,6000,None])
        self.assertEqual([i['up_to'] for i in d['water_slabs']], [27,54,None])
        self.assertEqual((d['electricity_fuel_surcharge'],d['water_fuel_surcharge']),(.06,1.1))

    def test_climate(self):
        d=read('weather')
        self.assertEqual(len(d),432)
        for cells in d.values():
            self.assertEqual(len(cells),24)
            self.assertTrue(all(n>0 and 0<=freq<=1000 for n,freq,t in cells))

    def test_areas(self):
        rows=read('owner')
        self.assertEqual(len({row[0] for row in rows}),26)
        self.assertTrue(all(lo<=median<=hi and n>0 for area,n,lo,median,hi in rows))
