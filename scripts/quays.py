"""Build-time survey of Aquatic Park, Hyde Street Pier and the adjacent harbour."""
from horizon import survey,save
from pathlib import Path
import json,numpy as np
from PIL import Image,ImageDraw
from corridor import xyz
import shapely as sh
from shapely.geometry import Polygon,LineString,Point
doc=survey('aquatic','-122.429,37.8058,-122.4146,37.8128')
nodes={int(n.get('id')):(float(n.get('lon')),float(n.get('lat')))for n in doc.iterfind('node')}
data={}
for w in doc.iterfind('way'):
    a={t.get('k'):t.get('v')for t in w.iterfind('tag')}
    pts=xyz([nodes[int(nd.get('ref'))] for nd in w.iterfind('nd')])
    data[int(w.get('id'))]=a,pts
def selected(w,a,p):
    if a.get('natural') in ('beach','coastline'):return a['natural']
    if a.get('man_made')in ('pier','breakwater'):return a['man_made']
    if a.get('building') and p[:,1].min()<-2714:return 'facade'
    if a.get('historic')=='ship':return 'ship'
def mapshot():
    import collections
    colors=dict(facade='#945850',pier='#ccb17a',coastline='#345438',breakwater='#afaf8c',beach='#c99671',ship='#f1f1f1')
    ids=collections.Counter()
    image=Image.new('RGB',(1130,574),'#263f53')
    draw=ImageDraw.Draw(image)
    for k,(a,p) in data.items():
        kind=selected(k,a,p)
        if not kind:continue
        ids[kind]+=1
        c=colors[kind]
        xy=(p+[1288,3170]).ravel().tolist()
        pos=p[:-1].mean(axis=0)
        if np.all(p[0]==p[-1]):draw.polygon(xy,fill=c,outline='black')
        else:draw.line(xy,fill=c,width=2)
        if a.get('name') or kind in ['ship','coastline','breakwater','beach']:
            print(k,a.get('name',kind)[:27],len(p),p.min(axis=0).round().astype(int).tolist(),p.max(axis=0).round().astype(int).tolist())
        if kind=='pier':
            draw.text(tuple(pos+[1288,3170]),str(ids[kind]),fill='#ffffff')
    for x in [-1100,-950,-850,-779,-730,-708,-620,-540,-440,-320]:
        draw.text((x+1288,15),str(x),'#fff3cc')
    for z in range(-3100,-2649,50):
        draw.text((19,z+3170),str(z),'#fff3cc')
    for x,z in [(-780,-2847),(-707,-2859),(-730,-2842),(-735,-2656)]:
        u=x+1288;v=z+3170
        draw.ellipse((u-3,v-3,u+3,v+3),fill='#fa3039')
    image.save('work/surfaces/piers68.jpg',quality=93)
    print(ids)
if __name__=='__main__':mapshot()

def pack(pts):return np.rint(pts*10.).astype(int).ravel().tolist()
def outline(centre,angle,length,beam):
    c,s=np.cos(angle),np.sin(angle)
    corners=np.array([[-1,-1],[1,-1],[1,1],[-1,1]])*np.array([beam,length])*.5
    return Polygon(corners@np.array([[c,-s],[s,c]])+centre)
def moorings():
    rng=np.random.default_rng(156283)
    piers={
        'municipal':82206919,'hyde':456528981,'east':1255058987,
        'fortySeven':456529232,'mole':324836244}
    ring={name:np.round(data[k][1],1) for name,k in piers.items()}
    faces={k:sh.make_valid(Polygon(v))for k,v in ring.items()}
    finger=[]
    for k,(a,p) in data.items():
        x,z=p[:-1].mean(axis=0)
        if a.get('man_made')!='pier' or np.array_equal(p[0],p[-1]):continue
        if -889<x<-632 and -3035<z<-2806:
            w=2.3 if k in [23605132,23605133,23605134,1295699457,587550550]else 1.05
            line=LineString(p).simplify(.33)
            finger.append((w,np.round(np.asarray(line.coords),1)))
    solids=list(faces.values())+[LineString(p).buffer(w*.5)for w,p in finger]
    dry=sh.union_all(solids[:5])
    # Seek a safe berth parallel to the eastern face of the pier.
    # The historical fleet is represented by two period silhouettes.
    for kind,centre,angle,length,beam in [
        ('ferry',[-756,-2895],.654,71,19.8),
        ('schooner',[-791,-2850],.631,90,15.6)]:
        options=[]
        for u in range(-21,22):
            for v in range(-24,25):
                location=np.array(centre)+[u,v]
                shape=outline(location,angle,length,beam)
                if shape.distance(faces['hyde'])>14.:continue
                if shape.distance(dry)<1.5:continue
                if any(shape.distance(g)<1.4 for g in solids[5:]):continue
                cost=.69*u*u+.93*v*v+1.96*(shape.distance(faces['hyde'])-4.6)**2
                options.append((cost,location,shape))
        err,location,shape=min(options,key=lambda row:row[0])
        print(kind,location,'clearance',round(shape.distance(faces['hyde']),2))
        solids.append(shape)
        if kind=='ferry':ferry=location.tolist()+[angle]
        else:schooner=location.tolist()+[angle]
    craft=[]
    # Pair adjacent survey fingers to locate a berth. Respect both the
    # timber edges and all vessels already assigned to a slip.
    strips=[]
    for w,p in finger:
        if w>1.4:continue
        u=p[0];v=p[-1]
        if np.linalg.norm(v-u)<6.6:continue
        strips.append((u,v))
    for i,(u,v) in enumerate(strips):
        direction=(v-u)/np.linalg.norm(v-u)
        for a,b in strips[i+1:]:
            if np.linalg.norm(a-u)>18 or np.linalg.norm(b-v)>19:continue
            if abs(np.dot(direction,(b-a)/np.linalg.norm(b-a))-1.)>.044:continue
            sep=abs((a[0]-u[0])*direction[1]-(a[1]-u[1])*direction[0])
            if sep<7.6 or sep>17.4:continue
            for q in ([.29,.71] if sep>10.4 else [.5]):
                if len(craft)>2 and rng.random()<.126:continue
                length=min(np.linalg.norm(v-u)+.91,9.2+rng.uniform(0,6.7))
                beam=min(sep*.326,length*(.232+.061*rng.random()))
                midpoint=(1.-q)*u+q*a
                c=midpoint+direction*(length*.5+2.05)
                c=np.round(c,2)
                angle=np.arctan2(direction[0],direction[1])
                if rng.random()<.42:angle+=np.pi
                shape=outline(c,angle,length,beam)
                if any(shape.distance(g)<.23 for g in solids):continue
                craft.append([*c,round(angle,4),round(length,2),round(beam,2)])
                solids.append(shape)
    print('Moorings',len(craft),'boats by',len(finger),'dock sections')
    assert len(craft)>20
    return dict(decks={name:pack(p)for name,p in ring.items()},
        slips=[[w,pack(p)]for w,p in finger],ferry=ferry,schooner=schooner,craft=craft)
def bake():
    src=Path('data/bay.json')
    db=json.loads(src.read_text())
    db['wharf']=moorings()
    payload=json.dumps(db,separators=(',',':')).encode()
    save('work/surfaces/bay-piers.json',payload)
    if '--stage' not in sys.argv:save(src,payload)
if __name__=='__main__':
    import sys
    bake()
