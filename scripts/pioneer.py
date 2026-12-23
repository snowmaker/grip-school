"""Register the Observatory, Pioneer Park and surrounding roofs to the Hyde line.
PYTHONPATH=work/map-deps:scripts python3 scripts/pioneer.py
node scripts/pack-surfaces.mjs pioneer=576
"""
import json,math,sys,re
from pathlib import Path
from collections import Counter
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
from shapely import Polygon,Point,STRtree,box
from shapely.geometry.polygon import orient
from horizon import save,sample,sunlight,encode,convert,root,src,noise,ramp,smooth,survey
from corridor import xyz
X,Z,STEP,W,H=frame=(208,-2200,1,576,576)
SW,NE,SN,SS=limits=(280,770,-2180,-1690)
zone=box(SW,SN,NE,SS)
def get_polys():
    doc=survey('pioneer','-122.410,37.799,-122.3988,37.8064')
    nodes={int(t.get('id')):(float(t.get('lon')),float(t.get('lat'))) for t in doc.iterfind('node')}
    for w in doc.iterfind('way'):
        pts=[nodes.get(int(t.get('ref')))for t in w.iterfind('nd')]
        if not pts or None in pts:continue
        tags={t.get('k'):t.get('v')for t in w.iterfind('tag')}
        if not tags:continue
        yield int(w.get('id')),tags,xyz(pts)
def survey_heights():
    outlines=[];heights=[]
    for f in json.loads(Path('work/map/roofs.geojson').read_text())['features']:
        if not f.get('geometry'):continue
        a=f['properties']
        for part in f['geometry']['coordinates']:
            pt=xyz(part[0])
            if not (SW-145<pt[0,0]<NE+145 and SN-145<pt[0,1]<SS+145):continue
            p=Polygon(pt)
            if p.is_empty or not p.is_valid or p.area<10:continue
            h=float(a.get('hgt_median_m')or 0) or float(a.get('hgt_maxcm')or 0)*.01
            if not 3<h<130:continue
            outlines.append(p);heights.append(h)
    return outlines,heights,STRtree(outlines)
def metre(t):
    m=re.search(r'[0-9]+(?:[.][0-9]+)?',str(t))
    if not m:return 0
    return float(m[0])*(.3048 if ('ft' in str(t) or "'" in str(t)) else 1)
def render():
    rng=np.random.default_rng(90809)
    bundle=json.loads(src.read_text())
    dem=sample(frame,'coit').astype(np.float32)
    ay,ax=np.mgrid[Z:Z+H,X:X+W]
    # At the four cut lines join the existing 70 m sheet. A narrow apron
    # passes below it outside the cut so quantisation cannot open a crack.
    x0,z0,k,w,h,a=bundle['areas'][2]
    u,v=(ax-x0)/k,(ay-z0)/k
    i,j=np.int32(u),np.int32(v)
    base=np.asarray(a,dtype=np.float32).reshape(h,w)
    base[:,(np.arange(w)*k+x0<284)&(np.arange(w)*k+x0>-1020)]-=11.6
    base=np.where(base<2,-6,base-.8)
    back=(base[j,i]*(1-u+i)+base[j,i+1]*(u-i))*(1-v+j)+(base[j+1,i]*(1-u+i)+base[j+1,i+1]*(u-i))*(v-j)
    distance=np.minimum.reduce([ax-SW,NE-ax,ay-SN,SS-ay])
    influence=ramp(distance,-1,41)
    dem=dem*influence+(1-influence)*(back-2.5*ramp(-distance,0,9))
    # The tower and the base of the rotunda occupy one flat podium.
    cx,cz=469.37,-1909.65
    radius=np.hypot(ax-cx,ay-cz);plaza=ramp(radius,14.5,23)
    dem=(91.8*(1-plaza)+dem*plaza).astype(np.float32)
    park,paths,road,build,green=[Image.new('L',(W,H),0)for _ in range(5)]
    def grid(p):
        return [(round(x-X),round(z-Z))for x,z in p]
    def at(x,z):
        return float(dem[int(round(np.clip(z-Z,0,H-1))),int(round(np.clip(x-X,0,W-1)))])
    outlines,heights,tree=survey_heights()
    print(len(heights),'registered lidar roofs')
    homes=[];counts=Counter();baseplan=[]
    def stamp(p,h,source):
        if not (3<=h<=142):return
        p=orient(p.simplify(.55,preserve_topology=True),sign=-1.)
        coords=list(p.exterior.coords)[:-1]
        if not 3<=len(coords)<=64 or p.area<16:return
        gd=grid(coords)
        if min(x for x,z in gd)<0 or max(x for x,z in gd)>=W or min(z for x,z in gd)<0 or max(z for x,z in gd)>=H:return
        boundary=[]
        for x,z in coords:boundary.extend([round((x-cx)*10),round((z-cz)*10)])
        ImageDraw.Draw(build).polygon(gd,max(1,min(254,round(h*2))))
        homes.append([round(h*10),boundary]);counts[source]+=1
    for num,tags,pts in get_polys():
        g=grid(pts)
        if len(g)<2:continue
        if num==28824850:
            baseplan=[[round(x,2),round(z,2)]for x,z in pts[:-1]]
            continue
        if num==224941774:
            ImageDraw.Draw(park).polygon(g,255);continue
        if tags.get('natural') in ('wood','scrub') or tags.get('landuse') in ('grass','forest'):
            ImageDraw.Draw(green).polygon(g,255)
        if 'highway' in tags:
            hw=tags['highway']
            if hw in ('footway','path','steps','pedestrian','cycleway','track'):
                ImageDraw.Draw(paths).line(g,255 if hw=='steps' else 207,width=2 if hw!='pedestrian' else 5)
            else:
                try:lanes=int(tags.get('lanes','2'))
                except ValueError:lanes=2
                width=4 if hw=='service' else max(7,min(25,lanes*3+3))
                ImageDraw.Draw(road).line(g,255,width=width)
        if len(pts)<4 or not tags.get('building') or num==28824850:continue
        p=Polygon(pts)
        if not (p.is_valid and zone.contains(p.centroid)) or p.area<16:continue
        h=metre(tags.get('height'))
        source='height'
        if h<3:
            source='lidar'
            matches=[(p.intersection(outlines[l]).area/heavy,heights[l])for l in tree.query(p)for heavy in [max(outlines[l].area,p.area)]]
            if matches and max(matches)[0]>.12:h=max(matches)[1]
            else:
                source='floors';h=metre(tags.get('building:levels'))*3.17+.8
                if h<3:
                    source='estimate';h=rng.uniform(6.9,12.9)
        stamp(p,h,source)
    print(len(homes),dict(counts))
    # Retain surveyed roofs missing from this OSM extract without doubling
    # houses whose mapped parcels are slightly displaced from the survey.
    mapped=np.asarray(build)>0
    for idx,p in enumerate(outlines):
        c=p.centroid
        if not zone.contains(c) or c.distance(Point(cx,cz))<23 or p.area<40:continue
        gx,gz=grid([(c.x,c.y)])[0]
        if mapped[gz,gx]:continue
        trial=Image.new('L',(W,H),0)
        ImageDraw.Draw(trial).polygon(grid(list(p.exterior.coords)),1)
        m=np.asarray(trial)>0
        if np.sum(m&mapped)<.21*m.sum():stamp(p,heights[idx],'supplement')
    print('buildings',len(homes),dict(counts))
    arr=lambda a:np.asarray(a,dtype=np.float32)/255.
    trees=[];garden=arr(park);canopy=arr(green);trails=arr(paths);streets=arr(road)
    mass=np.asarray(build,dtype=np.float32)*.5
    # Clear paths through the tree canopy. Garden trees are shorter than
    # the hillside stands and tend to grow individually in the back yards.
    density=np.maximum(garden,canopy)
    occ=mass.copy()
    low=np.asarray(build.filter(ImageFilter.MaxFilter(5)))
    for _ in range(17000):
        i,j=map(int,rng.integers(6,W-6,2))
        if distance[j,i]<8 or radius[j,i]<20 or dem[j,i]<6:continue
        dense=density[j,i]>.4
        if not dense and rng.random()<.917:continue
        if streets[j,i]+trails[j,i]>.6 or low[j,i]>0:continue
        if np.max(occ[j-4:j+5,i-4:i+5])>.1:continue
        h=float(rng.uniform(6.7,16.4) if dense else rng.uniform(4.3,9.1))
        trees.append([X+i,Z+j,round(h,1)])
        yy,xx=np.mgrid[-5:6,-5:6]
        patch=occ[j-5:j+6,i-5:i+6]
        np.maximum(patch,h*np.sqrt(np.clip(1-(xx*xx+yy*yy)/(h*.354)**2,0,1)),out=patch)
    print(len(trees),'trees')
    occ[radius<11]=6.7;occ[radius<6.5]=64.62
    light=sunlight(dem+occ,1)
    ao=1-ramp(smooth(occ,7),.02,5.42)
    dz,dx=np.gradient(dem)
    sun=np.clip((.33+.422*dx+.851*dz)/np.sqrt(1+dx*dx+dz*dz),0,1)
    rng=np.random.default_rng(28824850)
    grit=noise(rng,1,W,H)*9+noise(rng,4,W,H)*18+noise(rng,18,W,H)*22
    tone=lambda a,b,v:np.asarray(a)+(np.asarray(b)-a)*v[...,None]
    soil=tone([169,154,125],[124,132,85],np.clip(density+grit*.009,0,1))
    rock=ramp(np.hypot(dx,dz),.51,1.12)
    soil=tone(soil,[160,142,128],rock)
    soil=tone(soil,[114,110,111],streets)
    soil=tone(soil,[196,177,148],trails)
    soil=tone(soil,[170,153,127],1-ramp(radius,17,22))
    detail=(.817+ao*.183)*(.651+light*(.311+sun*.299))
    rgb=(soil+grit[...,None])*detail[...,None]+[4,9,17]
    tex=np.empty((H,W,4),dtype=np.uint8);tex[:,:,:3]=np.clip(convert(rgb),0,255);tex[:,:,3]=255
    save(root/'pioneer.raw',tex.tobytes())
    assert len(baseplan)>=24
    bundle['pioneer']=dict(bed=encode(dem,frame),limits=limits,centre=[cx,91.8,cz],baseplan=baseplan,homes=homes,trees=trees)
    dest=root/'east.json' if '--stage' in sys.argv else src
    save(dest,json.dumps(bundle,separators=(',',':')).encode())
    print(dest,'min/max',dem.min(),dem.max())
if __name__=='__main__':render()
