"""Rebuild three static data bundles from pinned Taza repositories beside this checkout."""
import csv, json, subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sources={"dubai-home-running-costs":"2cabdb6fb48441bccea0735b34d28ecaf9afe175","dubai-climate":"f977508e8b3fce16d9433938e0bd4a431b3c3958","dubai-net-rental-yields":"ab17370480c0d32442c59d27bf37bdb4df4a0802",}
def read(repo,path):
    return subprocess.check_output(['git','-C',str(root.parent/repo),'show',sources[repo]+':'+path]).decode('utf-8-sig')
def write(name,data):
    (root/'demos'/name/'data.js').write_text('const DATA = '+json.dumps(data,separators=(',',':'),allow_nan=False)+';\n')
rules={}
for file in ['electricity','water','sewerage','housing_fee']:
    for item in json.loads(read('dubai-home-running-costs','rules/'+file+'.json'))['rules']:
        if (item.get('effective_from') or '')<='2026-12-15'<(item.get('effective_to') or '9999'):
            rules[item['id']]=item['value']
keys=['dewa.electricity_slabs','dewa.water_slabs','dewa.electricity_fuel_surcharge','dewa.water_fuel_surcharge','dewa.electricity_meter_service_charge','dewa.water_meter_service_charge','dewa.vat','dm.housing_fee','dm.sewerage_fee']
write('bill',{k.split('.')[1]:rules[k] for k in keys})
areas=list(csv.DictReader(read('dubai-net-rental-yields','data/areas.csv').splitlines()))
assert len(areas)==26 and {r['period'] for r in areas}=={'2025-12-01/2026-11-30'}
write('owner',[[r['area'],int(r['buildings'])]+[float(r['service_charge_'+n+'_aed_sqft'])for n in ['p25','median','p75']] for r in sorted(areas,key=lambda r:r['area'])])
hourly={}
for r in csv.DictReader(read('dubai-climate','data/comfort_by_decade_month_hour.csv').splitlines()):
    key=r['point']+'/'+r['decade']+'/'+r['month']
    slot=hourly.setdefault(key,[])
    assert len(slot)==int(r['hour'])
    slot.append([int(r['hours']),round(float(r['share_pleasant'])*1000),float(r['utci_median_c'])])
assert len(hourly)==432 and all(len(x)==24 for x in hourly.values())
write('weather',hourly)
