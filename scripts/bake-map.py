"""Rebuild data/city.json with python3, numpy, pyproj, shapely, pillow and requests.
Call scripts/fetch-map.py only if regenerating the source extracts. No network in game.
Map features © OpenStreetMap contributors (ODbL 1.0), https://openstreetmap.org/copyright.
Height supplements from DataSF Building Footprints https://data.sf.gov/d/ynuv-fyni
Terrain model based on Mapzen Terrarium (USGS 3DEP). All dimensions in metres.
"""
from corridor import *
from shapely.ops import polygonize,unary_union
from collections import defaultdict
import json,re
dest=Path('data');dest.mkdir(exist_ok=True)
def pack(points,scale=10):return np.rint(np.asarray(points)*scale).astype(int).flatten().tolist()
def num(s,default=0):
 try:return float(re.findall('[0-9.]+',str(s))[0])
 except:return default

# A measured reference profile. Retain the two headline grades across flat landings.
profile=[]
for n,d in zip(streetNames,positions):
 p=route.interpolate(d);profile.append(round(elevation(*ll([p.x,p.y])),1))
profile[7]=round(profile[6]+(positions[7]-positions[6]-20)*.17,2)
profile[26]=round(profile[25]-(positions[26]-positions[25]-20)*.21,2)
profile[27]=49.6
profile[28]=32.2
profile[29]=20.7
# The split lanes at Broadway and surface/underpass are separately mapped.
profile[20]=69.1
profile[19]=66.2
profile[16]=87.4
# Both of the mapped bends extend beyond the central 20 m box.
print('route length',route.length)
city=dict(track=pack(track,100),stops=positions,heights=profile,turn=round(route.length,2),tables=[pack(xy(i),100) for i in [197974389,197979144]])
print('Elevations',profile)
# Keep other cable tracks where they interact with the player's alignment.
rails=[]
for i,(ns,t) in ways.items():
 if t.get('railway')!='tram' or t.get('gauge')!='1067' or i in ids:continue
 if t.get('service')=='siding' and i not in [30029674,504821814,504821815,144801048]:continue
 line=LineString(xy(i));p=line.intersection(route.buffer(160,quad_segs=2))
 for q in sh.get_parts(p):
    if q.geom_type=='LineString' and q.length>1:
        rails.append([i,pack(q.coords,100)])
city['rails']=rails
# Union exterior ways on multipolygon buildings (including the Flood Building and the Fairmont).
footprints=[]
def addFootprint(i,geom,t):
 if not geom.is_valid:geom=geom.buffer(0)
 for p in sh.get_parts(geom):
    if p.geom_type!='Polygon' or p.area<15 or p.distance(route)>206:continue
    if t.get('building') in ['roof','construction','no','collapsed','shed','greenhouse'] or t.get('location')=='underground' or t.get('layer','').startswith('-'):continue
    if t.get('amenity')=='parking' and t.get('parking')=='underground':continue
    footprints.append((i,p,t))
part_ids=set()
for i,(parts,t) in relations.items():
 if 'building' not in t:continue
 members=[j for j,role in parts if role!='inner' and j in ways]
 if not members:continue
 for poly in polygonize([LineString(xy(j)) for j in members]):
    part_ids.update(members);addFootprint(-i,poly,t)
for i,(ns,t) in ways.items():
 if i in part_ids or 'building' not in t or len(ns)<4 or ns[0]!=ns[-1]:continue
 addFootprint(i,Polygon(xy(i)),t)
# Spatial join only to supplement missing heights. Never send the whole input file to the client.
sfdata=[];sfpolys=[]
for f in json.loads((root/'roofs.geojson').read_text())['features']:
 if not f.get('geometry'):continue
 pr=f['properties']
 for part in f['geometry']['coordinates']:
    pp=Polygon(xyz(part[0]))
    if pp.is_valid and pp.area>10:
        sfpolys.append(pp);sfdata.append([num(pr.get('hgt_median_m')),num(pr.get('gnd_mediancm'))*.01,num(pr.get('hgt_maxcm'))*.01])
sfindex=sh.STRtree(sfpolys)
def lidar(p):
 choices=sfindex.query(p)
 if not len(choices):return 0,0
 i=max(choices,key=lambda i:p.intersection(sfpolys[i]).area)
 if p.intersection(sfpolys[i]).area<min(22,p.area*.26):return 0,0
 h,ground,maxh=sfdata[i]
 return (h if h>=2.4 else maxh),ground

# Facade tags. A frontage gets extra 3D detail if it faces the tracks or the nearest side road.
buildingRows=[];counts=Counter();named={}
for i,poly,t in footprints:
 d=poly.distance(route)
 h0=t.get('height',t.get('building:height',''))
 h=num(h0)
 if 'ft'in h0 or "'" in h0: h*=.3048
 floors=num(t.get('building:levels'))
 source='OSM height'
 if not h and floors:
    source='OSM levels';h=floors*3.2+.85
 if not h:
    source='DataSF height'
    h,_=lidar(poly)
 if h<2.4:
    source='estimated';h=(10.2 if d<30 else 9.9)+((i*739)%4-1)*2.6
 s=route.project(poly.centroid)
 if poly.distance(route)<2.25 and poly.area>35:
    print('On track, excluding underground or canopy',i,t.get('name'),poly.area);continue
 # Keep concavity on large landmarks, erase tiny sub-metre survey noise.
 p=sh.orient_polygons(poly.simplify(.20 if d<32 else .52))
 f=pack(list(p.exterior.coords)[:-1])
 if len(f)<6:continue
 counts[source]+=1
 name=t.get('name','')
 if name and d<35:named[str(i)]=name
 cat=t.get('building')
 style=1 if cat in ['church','chapel','cathedral','temple','religious'] else 2 if cat in ['garage','garages','parking'] else 3 if cat in ['retail','office','commercial','hotel','shop','public','hospital'] else 0
 buildingRows.append([i,round(s),round(d),round(h*10),int(floors),style,*f])
buildingRows.sort(key=lambda row:row[1])
city['buildings']=buildingRows
city['counts']=dict(counts)
# Major street centrelines near the corridor. Includes the switchbacks on Lombard.
roadRows=[]
area=route.buffer(195,quad_segs=3)
for n,ls,k in streets:
 if k=='service' or not area.intersects(ls):continue
 for q in sh.get_parts(ls.intersection(area)):
    if q.geom_type=='LineString' and q.length>5:roadRows.append([n,k,pack(q.coords)])
city['roads']=roadRows
city['trees']=pack([xyz(nodes[j]) for j in sorted(set(trees))if Point(xyz(nodes[j])).distance(route)<75])
# Quantised terrain under side streets, supplied in the same local frame as the track.
def sample(x,z):
 return int(round(elevation(*ll([x,z]))*10))
loX,loZ=-992,-2880
cell=16;W,H=81,195
grid=[sample(loX+i*cell,loZ+j*cell) for j in range(H)for i in range(W)]
city['terrain']=[loX,loZ,cell,W,H,grid]
(dest/'city.json').write_text(json.dumps(city,separators=(',',':')))
(root/'named.json').write_text(json.dumps(named,indent=2))
print('buildings',len(buildingRows),counts,'trees',len(city['trees'])//2,'other rails',len(rails),'streets',len(roadRows),'bytes',(dest/'city.json').stat().st_size)
