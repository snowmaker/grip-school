"""Far scenery behind the 206 m OSM buffer, built from the same cached DataSF sample."""
from corridor import *
import json
roofs=[]
def buildings():
 seen=set()
 for file in ['roofs.geojson','downtown.geojson']:
    for f in json.loads((root/file).read_text())['features']:
       b=f['properties'].get('sf16_bldgid')
       if b and b in seen:continue
       seen.add(b)
       yield f
for f in buildings():
 if not f.get('geometry'):continue
 props=f['properties']
 for part in f['geometry']['coordinates']:
    poly=Polygon(xyz(part[0]))
    if not poly.is_valid or poly.area<42 or poly.distance(route)<201:continue
    bounds=poly.bounds
    x1,z1,x2,z2=bounds
    width=round(x2-x1);depth=round(z2-z1)
    if width<3 or depth<3:continue
    x,z=round((x1+x2)/2),round((z1+z2)/2)
    try:h=round(float(props.get('hgt_median_m',0)) or float(props.get('hgt_maxcm',0))*.01)
    except:h=9
    if h<3 or abs(x-473)+abs(z+1912)<48:continue
    roofs.append([x,z,width,depth,h])
print(len(roofs),'distant building bounds')
Path('data/backdrop.json').write_text(json.dumps(roofs,separators=(',',':')))
