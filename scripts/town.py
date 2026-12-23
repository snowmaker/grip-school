"""Distant street surfaces and survey outlines. Run at build time only.
Set OPENBLAS_NUM_THREADS=1, then python3 scripts/town.py and
node scripts/pack-surfaces.mjs town=1664x1696.
"""
from pathlib import Path
from collections import Counter
from PIL import Image,ImageDraw,ImageFilter
import json,sys
import numpy as np
from shapely import Polygon,Point,box,STRtree
from shapely.geometry.polygon import orient
from corridor import xyz,route
from horizon import sample,encode,src,root,save,ramp,smooth,sunlight,noise,convert
from city_lines import streets,additional
X,Z,S,W,H=frame=(-1260,-3020,2,1664,1696)
xmax,zmax=X+W*S,Z+H*S
# Rectangle corners lie on the coarse city's 70 m grid.
x0,x1,z0,z1=cut=(-1190,1960,-2880,270)
def xy2(points):
    return [(round((x-X)/S),round((z-Z)/S)) for x,z in points]
def plates():
    seen=set()
    for source in [Path('work/map/roofs.geojson'),Path('work/map/downtown.geojson'),*additional()]:
        for entry in json.loads(source.read_text())['features']:
            a=entry['properties'];gid=a.get('sf16_bldgid')
            if gid and gid in seen:continue
            if gid:seen.add(gid)
            if not entry.get('geometry'):continue
            h=float(a.get('hgt_median_m')or 0.)or float(a.get('hgt_maxcm')or 0)*.01
            if not 2.7<h<372:continue
            for polygons in entry['geometry']['coordinates']:
                if not polygons:continue
                a=xyz(polygons[0])
                if len(a)<4:continue
                p=Polygon(a)
                if not p.is_valid or p.area<33:continue
                center=p.centroid
                if X-70<center.x<xmax+70 and Z-70<center.y<zmax+70:
                    yield p,h
def collect():
    roofs=[];counts=Counter()
    heights=Image.new('F',(W,H),0)
    brush=ImageDraw.Draw(heights)
    for p,h in plates():
        coords=list(p.exterior.coords)[:-1]
        brush.polygon(xy2(coords),fill=float(h))
        if p.distance(route)<201:continue
        c=p.centroid;x,z=round(c.x),round(c.y)
        if 280<x<770 and -2180<z<-1690:continue
        a,b,r,d=p.bounds
        if r-a<3 or d-b<3:continue
        shape=orient(p.simplify(.78 if h>32 else 1.27,preserve_topology=True),sign=-1.)
        ring=[]
        for u,v in list(shape.exterior.coords)[:-1]:
            q=(round((u-x)*2),round((v-z)*2))
            if len(ring)<2 or (ring[-2],ring[-1])!=q:ring.extend(q)
        if len(ring)>3 and ring[0:2]==ring[-2:]:ring=ring[:-2]
        if len(ring)<6:continue
        # Screen out tiny detached roof fragments left by the height survey.
        if (len(ring)>56 and h<20)or len(ring)>224:
            ring=[]
            for u,v in list(orient(shape.minimum_rotated_rectangle,sign=-1.).exterior.coords)[:-1]:
               ring.extend([round((u-x)*2),round((v-z)*2)])
        roofs.append([x,z,round(r-a),round(d-b),round(h),ring])
        counts[len(ring)//2]+=1
    print(len(roofs),'rooftops',counts.most_common(7),sum(len(r[-1])//2 for r in roofs),'edges')
    return roofs,np.array(heights,dtype=np.float32)

def traces():
    byways=[];ridgelines=[]
    crossings={}
    for line in streets():
        fields=line['properties']
        if fields['layer'] not in ['STREETS','PRIVATE','STREETS_PEDESTRI','FREEWAYS']:continue
        name=fields.get('streetname')or''
        cls=int(fields['classcode'] or 5)
        if fields.get('st_type')=='TUNL' or 'TUNNEL' in name:continue
        a=xyz(line['geometry']['coordinates'])
        q=xy2(a)
        if len(q)<2:continue
        width=11 if cls<=2 else 7 if cls==3 else 6 if cls==4 else 4
        if fields.get('st_type')in('ALY','LN','PL','CT') or fields['layer']=='PRIVATE':width=2
        if fields['layer']=='STREETS_PEDESTRI':width=2
        if name.startswith(('BROADWAY','VAN NESS AV','EMBARCADERO','MARKET ST','COLUMBUS AV')):width=10
        byways.append((q,width,name))
        if width>=6:
            for pt in [q[0],q[-1]]:
                crossings[pt]=crossings.get(pt,0)+1
            ridgelines.append((q,width))
    road=Image.new('L',(W,H),0);buf=ImageDraw.Draw(road)
    for q,w,n in byways:buf.line(q,120,width=w+3,joint='curve')
    for q,w,n in byways:buf.line(q,200,width=w,joint='curve')
    for q,w in ridgelines:
        if w>=8:buf.line(q,217,width=1)
    for (x,y),n in crossings.items():
        if n>=3:buf.ellipse([x-4,y-4,x+4,y+4],fill=188)
    print(len(byways),'roads',len(ridgelines),'arterials')
    return np.asarray(road)

def bake():
    roads=traces()
    roofs,heights=collect()
    dem=sample(frame,'town').astype(np.float32)
    bundle=json.loads(src.read_text())
    ax=np.arange(X,xmax,S,dtype=np.float32)[None,:]
    az=np.arange(Z,zmax,S,dtype=np.float32)[:,None]
    # Join to the surrounding 70 m relief. Give the new sheet an apron
    # under its neighbours so the day and mist variants meet at every angle.
    ox,oz,k,w,h,elev=bundle['areas'][2]
    u,v=(ax-ox)/k,(az-oz)/k
    i,j=np.int32(u),np.int32(v)
    u-=i;v-=j
    base=np.asarray(elev,dtype=np.float32).reshape(h,w)
    base=np.where(base<2,-6,base-.8)
    edge=(base[j,i]*(1-u)+base[j,i+1]*u)*(1-v)+(base[j+1,i]*(1-u)+base[j+1,i+1]*u)*v
    clearance=np.minimum(np.minimum(ax-x0,x1-ax),np.minimum(az-z0,z1-az))
    outer=ramp(clearance,0,56)
    # Keep the outer shore below the harbour and pier meshes.
    dem=np.where(dem<1.45,-4,np.maximum(1.16,dem-.82))
    dem=dem*outer+(edge-ramp(-clearance,0,12)*5.)*(1-outer)
    ground=dem.copy()
    for roof in roofs:
        x,z=roof[:2]
        level=ground[max(0,min(H-1,round((z-Z)/S))),max(0,min(W-1,round((x-X)/S)))]
        roof.append(round(max(2.8,float(level)+.82)*10))
    # Primary road and Pioneer Park have finer grids. The inner band
    # slopes below their boundary, conserving fill rate behind the driver.
    for left,right,north,south in [(-1020,380,-2760,240),(280,770,-2180,-1690)]:
        inside=np.minimum(np.minimum(ax-left,right-ax),np.minimum(az-north,south-az))
        dem-=ramp(inside,-31,9)*15
        dem[inside>=13]=-4
    dem[(ax<-1190)&(az<-1910)]=-4
    # Do not light a road from underneath a roof. Direct and diffuse
    # occlusion are accumulated separately onto the ground below.
    blocked=sunlight((ground+heights).astype(np.float32),S)
    shadow=smooth(blocked,2)
    mass=smooth(heights,6)
    bounce=1.-ramp(mass,.08,11)
    north,east=np.gradient(ground)
    wallLight=np.clip((.326+.21*east+.425*north)/np.sqrt(1+east*east*.25+north*north*.25),0,1)
    rng=np.random.default_rng(78334)
    grain=noise(rng,24,W,H)*19+noise(rng,4,W,H)*13+noise(rng,1,W,H)*11
    parks=(mass<.12)&(roads==0)
    green=(parks&(noise(rng,18,W,H)>-.17))
    pavement=roads==120
    pigment=np.zeros((H,W,3),np.float32)
    pigment[:]=[148,132,118]
    pigment[green]=[106,119,84]
    pigment[pavement]=[163,157,149]
    pigment[roads>=188]=[109,107,107]
    pigment[roads==217]=[127,121,117]
    pigment[heights>1]=[106,99,90]
    pigment[ground<1.48]=[87,89,91]
    light=(.75+.25*bounce)*(.647+(.247+wallLight*.268)*shadow)
    color=(pigment+grain[...,None])*light[...,None]+[4.,8.,13.]
    # Quantisation keeps the atlas below the delivery budget, including
    # the full colour profiles and all three cast resolutions.
    out=np.empty((H,W,4),dtype=np.uint8)
    for y in range(0,H,96):
        rows=slice(y,y+96)
        out[rows,:,:3]=np.clip(np.round(convert(color[rows])/5)*5,0,255).astype(np.uint8)
    out[ground<.25,:3]=[52,58,66]
    out[:,:,3]=255
    save(root/'town.raw',out.tobytes())
    bundle['town']={'bed':encode(dem,frame),'cut':cut}
    main='--stage' not in sys.argv
    save(src if main else root/'town.json',json.dumps(bundle,separators=(',',':')).encode())
    save('data/backdrop.json' if main else root/'roofs.json',json.dumps(roofs,separators=(',',':')).encode())
    print('Grid',W,H,'surface pixels',np.count_nonzero(roads),'street pixels')
if __name__=='__main__':bake()
