"""Survey the tall buildings in the far view. After scripts/town.py."""
from horizon import survey,save,src,root
from pioneer import metre
from corridor import xyz,route
from shapely import Polygon,Point,STRtree
from shapely.geometry.polygon import orient
import json,math,sys,numpy as np
from pathlib import Path
def zone():
    for place,bbox in [
      ('pyramid','-122.4067,37.7912,-122.3986,37.79651'),
      ('transit','-122.4015,37.784,-122.3934,37.7919'),
      ('union','-122.413,37.786,-122.40431,37.7931'),
      ('embarcadero','-122.4005,37.7907,-122.392,37.79998')]:
        yield survey(place,bbox)
def buildings():
    done=set()
    for doc in zone():
        nodes={int(t.get('id')):(float(t.get('lon')),float(t.get('lat')))for t in doc.iterfind('node')}
        for way in doc.iterfind('way'):
            uid=int(way.get('id'))
            if uid in done:continue
            t={e.get('k'):e.get('v')for e in way.iterfind('tag')}
            if not t.get('building')or t.get('building')=='no':continue
            floors=round(metre(t.get('building:levels')))
            height=metre(t.get('height'))
            if height<3:height=floors*3.71+3.
            if height<45:continue
            points=[nodes.get(int(n.get('ref')))for n in way.iterfind('nd')]
            if None in points or len(points)<4:continue
            lot=Polygon(xyz(points))
            if lot.area<171 or not lot.is_valid or lot.distance(route)<201:continue
            done.add(uid)
            yield uid,lot,height,floors,t.get('name')or''
def survey_sky():
    bundle=json.loads(src.read_text())
    homes=json.loads(Path('data/backdrop.json').read_text())
    def shape(home):
        x,z,w,d,h,p,y=home
        return Polygon([(x+u*.5,z+v*.5)for u,v in zip(p[::2],p[1::2])]).buffer(0)
    surveys=[shape(row)for row in homes];index=STRtree(surveys)
    grid=np.load('work/map/town.npz')
    X,Z,S,W,H=grid['span'];heights=grid['h']
    towers=[];skip=set();names={}
    for uid,p,h,n,title in buildings():
        e=p.minimum_rotated_rectangle
        a,b,c=list(e.exterior.coords)[:3]
        width=math.dist(a,b);depth=math.dist(b,c)
        if depth>width+1:
            a,b=b,c;width,depth=depth,width
        angle=math.atan2(b[1]-a[1],b[0]-a[0])
        while angle>math.pi/2:angle-=math.pi
        while angle< -math.pi/2:angle+=math.pi
        x,z=round(e.centroid.x,2),round(e.centroid.y,2)
        y=max(3.,float(heights[round((z-Z)/S),round((x-X)/S)]))
        for ref in index.query(p):
            a=surveys[ref]
            if a.area<1:continue
            match=p.intersection(a).area/min(a.area,p.area)
            if match>.144 or p.buffer(.91).contains(a.centroid):skip.add(int(ref))
        points=list(orient(p.simplify(.85,preserve_topology=True),sign=-1).exterior.coords)[:-1]
        ring=[v for a,b in points for v in [round((a-x)*10),round((b-z)*10)]]
        if uid in (24222973,431972186,288511106,445566153,588355355,1279505488,260520160,129142347)or h>181:
            print(uid,title,x,z,round(y,1),round(h,1),n,round(width,1),round(depth,1),round(angle,3))
        towers.append([uid,x,round(y,1),z,round(h,1),n or round(h/3.78),round(width,2),round(depth,2),round(angle,4),ring])
        names[uid]=title
    print(len(towers),'towers',len(skip),'replaced survey rings')
    assert {24222973,431972186,288511106,445566153,588355355,1279505488}<=set(names)
    bundle['core']={'towers':towers,'omit':sorted(skip)}
    save(root/'vertical.json' if '--stage' in sys.argv else src,json.dumps(bundle,separators=(',',':')).encode())
    save(root/'tower-names.json',json.dumps(names).encode())
if __name__=='__main__':survey_sky()
