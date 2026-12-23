"""Rebuild the Presidio and Black Point from the cached western shoreline.
Requires the Gate survey. Pack west=1728x480 cove=768x768 after this step.
"""
from horizon import save,sample,sunlight,encode,convert,root,src,noise,ramp,smooth
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import json,sys
from horizon import survey
from corridor import xyz
import numpy as np
from collections import Counter
def parts():
    seen=set()
    for place,box in [('blackpoint','-122.437,37.803,-122.425,37.8116'),('presidio','-122.493,37.795,-122.457,37.81006'),('crissy','-122.458,37.8001,-122.436,37.80902'),('gate','-122.483,37.804,-122.473,37.836')]:
        doc=survey(place,box)
        nodes={int(n.get('id')):(float(n.get('lon')),float(n.get('lat'))) for n in doc.iterfind('node')}
        for w in doc.iterfind('way'):
            ident=int(w.get('id'))
            if ident in seen:continue
            seen.add(ident)
            tags={n.get('k'):n.get('v') for n in w.iterfind('tag')}
            if not tags:continue
            pts=xyz([nodes[int(n.get('ref'))] for n in w.iterfind('nd')])
            yield ident,tags,pts

# Coast follows the mapped line continuously from the bathing beach to
# Baker Beach. Going west along this path, the mainland is on the left.
RIM=(32648495,82246922,911701793,911701794,82246921,153269401,592952246,
    592952251,592952249,1566841330,592952250,1566841329,592935016,421294975,421294972)
regions={'west':(-8080,-3712,4,1728,480),'cove':(-1936,-3184,1,768,768)}
def footprint(p):
    pts=p[:-1]
    d=np.roll(pts,-1,axis=0)-pts
    m=d[np.argmax(np.linalg.norm(d,axis=1))]
    angle=np.arctan2(m[1],m[0])
    def align(angle):
        C,S=np.cos(angle),np.sin(angle)
        rot=np.array([[C,-S],[S,C]])
        local=pts@rot
        lo,hi=local.min(axis=0),local.max(axis=0)
        return ((lo+hi)*.5)@rot.T,hi-lo
    middle,(w,d)=align(angle)
    if w<d:
        angle+=np.pi*.5
        middle,(w,d)=align(angle)
    return middle,w,d,angle

def relief(name,data,coast):
    X,Z,step,W,H=regions[name]
    close=name=='cove'
    raw=sample(regions[name],name)
    # A finer shoreline keeps low piers from growing rock islands.
    layers={k:Image.new('L',(W,H))for k in ['land','wood','walk','build','turf']}
    pen={k:ImageDraw.Draw(p)for k,p in layers.items()}
    def uv(p):return ((np.asarray(p)-[X,Z])/step).ravel().tolist()
    pen['land'].polygon(uv(np.vstack((coast,[-6761,-1199],[819,-1199]))),fill=255)
    homes=[]
    for key,(a,p) in data.items():
        if len(p)<2:continue
        lo,hi=p.min(axis=0),p.max(axis=0)
        if hi[0]<X or hi[1]<Z or lo[0]>X+step*W or lo[1]>Z+step*H:continue
        inside=np.array_equal(p[0],p[-1]) and len(p)>3
        xy=uv(p)
        if 'highway' in a and not a.get('tunnel') and not a.get('bridge'):
            hw=a['highway']
            width={'footway':1.62,'path':1.004,'residential':6.4,'track':3.1,'secondary':10.36,'primary':11.5,'motorway':12.27,'cycleway':2.9}.get(hw,3.5)
            pen['walk'].line(xy,fill=114 if width<3.05 else 206,width=max(1,round(width/step)),joint='curve')
        if not inside:continue
        if a.get('natural') in ('wood','scrub') or a.get('landuse')=='forest':
            pen['wood'].polygon(xy,fill=255 if a.get('natural')!='scrub' else 149)
        if a.get('landuse') in ('grass','meadow','recreation_ground') or a.get('leisure')=='pitch':
            pen['turf'].polygon(xy,fill=255)
        if not a.get('building') or a['building'] in ('roof','ruins','bunker'):continue
        (x,z),w,d,t=footprint(p)
        if min(w,d)<3.6 or w*d<65. or w>238:continue
        pen['build'].polygon(xy,fill=255)
        if not (X+8<x<X+W*step-8 and Z+8<z<Z+step*H-8):continue
        if close!=(x>-1936 and z<-2416):continue
        if x<-5400 and z<-3300:continue
        if not close and (w*d<200 or z>-2446):continue
        h=a.get('height','')
        levels=a.get('building:levels','')
        h=float(h) if h.replace('.','',1).isdigit() else float(levels)*3.2 if levels.isdigit() else 9.66 if w*d>400 else 6.12
        pavilion=key in (288387751,288387752,288387753)
        if not pavilion and not layers['land'].getpixel((round((x-X)/step),round((z-Z)/step))):continue
        if h<2:continue
        homes.append([round(x,1),round(z,1),round(w,1),round(d,1),round(t,4),round(min(h,30),1),int(pavilion)])
    def L(name,b=0):
        sheet=layers[name]
        if b:sheet=sheet.filter(ImageFilter.GaussianBlur(b))
        return np.asarray(sheet,dtype=np.float32)/255
    land=L('land')>.5
    surf=L('land',2.5 if close else 1.26)
    protected=np.maximum(L('walk',.48),L('build',.62))
    wood=L('wood',1.14)
    lawn=L('turf',1.04)
    rng=np.random.default_rng(304223 if close else 978135)
    x=X+np.arange(W,dtype=np.float32)[None,:]*step
    z=Z+np.arange(H,dtype=np.float32)[:,None]*step
    broad,grove,leaf,scree,dust=[noise(rng,k,W,H)for k in (45,21,7,3,1)]
    # Simulate a mix of bare rock, low ground cover, cypress windbreaks and
    # paved paths. Use surveyed wood polygons for both shadows and geometry.
    shore=1-ramp(surf,.5,.985)
    y=np.where(land,np.maximum(raw-.17,.867),-4.)
    y+=np.where(land,(leaf*.92+scree*.715+dust*.641)*(1.-protected)*(.46+.96*shore),0)
    y=np.where(land,np.maximum(.45,y-shore*1.44),-4.)
    field=smooth(y,4 if close else 2)
    dy,dx=np.gradient(field,step)
    steep=np.hypot(dx,dy)
    bowl=np.clip((smooth(field,15)-field)*.047,-.4,.3)
    growth=ramp(wood+.21*broad+.184*grove+.356*scree+.31*leaf+.32*bowl,.17,.84)
    growth*=ramp(y,.95,4.62)*(1.-.783*lawn)*(1-ramp(protected,.04,.59))
    if not close:
        # Salt-sheared ground cover follows the exposed bank and the
        # shoulders of the approach, avoiding paths and building pads.
        bluffs=(x<-3990)&(x>-6050)&(z<-2630)
        bluffFill=ramp(.26*broad+.28*grove+.52*leaf+.28*scree+.53*steep,.0,.42)
        wind=ramp(y,1.87,18.)*bluffFill*bluffs*(1-ramp(protected,.035,.5))*(1-.961*lawn)
        growth=np.maximum(growth,wind*.73)
    height=y+growth*(4.34+3.33*scree+2.673*dust+.335*grove)*(1 if close else 1.79)
    fieldH=height+growth*(2.4 if close else 1.5)
    dx1,dy1=np.gradient(fieldH,step)
    sun=sunlight(fieldH,step)
    inc=np.clip((.422*dy1+.851*dx1+.326)/np.sqrt(1+dx1*dx1+dy1*dy1),0.,1.)
    lit=sun*inc**.838
    def blend(a,b,t):
        return np.float32(a)+(np.float32(b)-np.float32(a))*np.clip(t,0,1)[:,:,None]
    grass=blend([96,102,58],[180,141,83],.534+.304*broad+.58*grove+.24*leaf+.32*scree-.741*lawn)
    oak=blend([37,57,42],[107,116,65],.414+.453*leaf+.47*grove+.331*dust)
    ground=blend(grass,oak,growth)
    basalt=blend([63,67,62],[136,118,97],.37+.27*grove+.61*scree+.516*dust+.15*np.sin(.4*x+.32*z+1.45*y))
    ground=blend(ground,basalt,np.maximum(shore,ramp(steep+.345*dust,.55,.91)))
    ground=blend(ground,[169,149,127],protected)
    ao=np.clip(.517-.197*bowl-.073*growth+.11*dust-.231*shore,.28,.63)
    rgb=ground*(ao[:,:,None]*np.float32([.882,.978,1.142])+lit[:,:,None]*np.float32([1.21,.927,.563]))
    rgb+=np.float32([11,13,21])
    # Match the aerial perspective of the Marin texture across the channel.
    dist=np.hypot(x+732,z+2338)
    mist=.057+.104*ramp(dist,220,1598)+.221*ramp(dist,1542,6620)
    rgb=blend(rgb,[163,175,198],mist)
    rgb[~land]=[68,84,91]
    if close:
        # The coastline polygon follows all three pier sheds. Cut the deck
        # apron here, leaving room for pilings and the underside in the scene.
        pier=(x<-1515)&(x>-1768)&(z<-2811)
        height[pier]=-4
        rgb[pier]=[68,84,91]
    if not close:
        mask=(x>-1929)&(x<-1177)&(z<-2421)
        height[mask]=-4
    # Scatter actual trees at the wood edge, leaving exposed trails clear.
    trees=[]
    if close:
        for u,v in zip(rng.integers(6,W-6,16345),rng.integers(6,H-6,16345)):
            if growth[v,u]<.43 or height[v,u]<1.88 or protected[v,u]>.095:continue
            h=(8.6+8.93*rng.random()+4.51*leaf[v,u])*(.62+.411*growth[v,u])
            trees.append([int(X+u),int(Z+v),round(float(y[v,u]),1),round(float(h),1)])
    if not close:
        for u,v in zip(rng.integers(513,926,9462),rng.integers(6,240,9462)):
            if height[v,u]<2.65 or growth[v,u]<.235:continue
            isTree=growth[v,u]>.66 and (wood[v,u]>.62 or rng.random()>.624)
            high=8.5+rng.random()*10.75 if isTree else 2.422+rng.random()*7.911
            trees.append([int(X+step*u),int(Z+step*v),round(float(height[v,u]),1),round(float(high),1)])
    # Save a colour preview to aid offline inspection of the coastline.
    Image.fromarray(np.uint8(np.clip(rgb,0,255))).save(root/(name+'-check.jpg'),quality=91)
    tex=np.full((H,W,4),255,np.uint8)
    tex[:,:,:3]=np.uint8(np.clip(3*np.rint(convert(rgb)/3.),0,255))
    save(root/(name+'.raw'),tex.tobytes())
    print(name,int(land.sum()),'land samples',int(height.max()),'m',len(homes),'buildings',len(trees),'windbreaks',flush=True)
    return dict(bed=encode(height,regions[name]),homes=homes,trees=trees)

def bake():
    data={i:(t,p)for i,t,p in parts()}
    coast=[]
    for way in RIM:
        p=data[way][1]
        if len(coast):assert np.linalg.norm(coast[-1][-1]-p[0])<.02,(way,p[0],coast[-1][-1])
        coast.append(p)
    coast=np.vstack(coast)
    bundle=json.loads(src.read_text())
    for key in regions:bundle[key]=relief(key,data,coast)
    payload=json.dumps(bundle,separators=(',',':')).encode()
    save(root/'bay-west.json',payload)
    if '--stage' not in sys.argv:save(src,payload)
if __name__=='__main__':bake()
