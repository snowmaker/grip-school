"""Use mapped upper components of buildings where a podium would otherwise hide the tower."""
import json
from corridor import *
parts=[]
for i,(ns,t)in ways.items():
 if t.get('building:part') and t.get('height') and len(ns)>3 and ns[0]==ns[-1]:
    p=sh.orient_polygons(Polygon(xy(i)))
    h=float(t['height'])
    if h<22 or p.area<100 or p.distance(route)>105:continue
    pack=np.rint(np.array(p.exterior.coords)[:-1]*10).astype(int).flatten().tolist()
    parts.append([i,round(route.project(p.centroid)),round(p.distance(route)),round(h*10),0,3,*pack])
path=Path('data/city.json')
city=json.loads(path.read_text())
city['upperParts']=parts
path.write_text(json.dumps(city,separators=(',',':')))
print(len(parts),[(x[0],x[1],x[2],x[3]*.1) for x in parts])
