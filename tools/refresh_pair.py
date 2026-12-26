"""Rebuild the atlas and school planner with the four Taza checkouts in a sibling directory."""
import csv,json,subprocess
from pathlib import Path

base = Path(__file__).resolve().parents[1]
revisions = {"dubai-from-space":"9ffb5812b3eb086680a4c7961601af6eb6b03f72","dubai-night-lights":"07d2b2999b0aa4444827d6234b26b02a77fcb8fa","dubai-school-fees":"db1e28d9070273d34164d87d2e1599949d0ec5db","dubai-rent-and-salary":"bd36de02a71ef9071b0d245d818328623277f1db"}
def rows(repo, name):
    folder=base.parent/repo
    file='data/'+name+'.csv'
    data=subprocess.check_output(['git','-C',str(folder),'show',revisions[repo]+':'+file])
    return list(csv.DictReader(data.decode('utf-8-sig').splitlines()))

def put(app,x):
    (base/'demos'/app/'data.js').write_text('const DATA = '+json.dumps(x,ensure_ascii=False,separators=(',',':'))+';\n', encoding='utf-8')

def grid(repo,name):
    items=rows(repo,'grid/'+name)
    result={r['cell']:r for r in items}
    assert len(items)==len(result)==5226
    return result

land='dubai-from-space'
lights='dubai-night-lights'
a=grid(land,'cells')
b=grid(lights,'cells')
layers=[grid(land,'green_ha_by_year'),grid(land,'built_ha_by_epoch'),grid(lights,'viirs_radiance_by_year')]
assert all(t.keys()==a.keys() for t in layers+[b])
atlas=[]
for key,c in a.items():
    assert all(float(c[k])==float(b[key][k]) for k in ('lat','lon','region_ha'))
    atlas.append([key,float(c['lon']),float(c['lat'])]+[float(t[key][y]) for t in layers for y in ('2015','2020')])
put('atlas',atlas)
family={}
for kind,col in [('grade','level_name'),('curriculum','curriculum')]:
    family[kind]=[[r[col],int(r['schools']),int(r['fee_median'])] for r in rows('dubai-school-fees','fees_by_'+kind) if r['school_year']=='2024-25']
family['rent']=[[r['size'],int(r['contracts']),int(r['median_aed_year'])] for r in rows('dubai-rent-and-salary','city_rents') if (r['period_start'],r['period_end'])==('2025-12-01','2026-11-30')]
assert [len(v)for v in family.values()]==[15,8,4]
put('family',family)
