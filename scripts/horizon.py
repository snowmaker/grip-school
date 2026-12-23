"""Build-time Mapzen terrain and directional colour for the north shore.
Run after landmark-samples.py, then pack-surfaces.mjs marin=2304x1536.
The play build contains a sparse 20 m mesh and a 5 m relief texture.
"""
import base64,json,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageFilter,ImageDraw
X,Z=-8660,-11320
step=5
W,H=2304,1536
root=Path('work/surfaces')
root.mkdir(exist_ok=True,parents=True)
src=Path('data/bay.json')
def save(path,data):
    path=Path(path);path.parent.mkdir(exist_ok=True,parents=True)
    tmp=path.with_suffix('.part')
    tmp.write_bytes(data);tmp.replace(path)

def sample(frame=(X,Z,step,W,H),name='horizon',zoom=14):
    """Register UTM coordinates to Web Mercator on a coarse grid.
    Bilinear sampling uses centres so contour lines meet at tile seams.
    """
    from corridor import basis,zero,utm
    from elevation import tile
    X,Z,step,W,H=frame
    assert W%32==0 and H%32==0
    cache=Path('work/map/'+name+'.npz')
    if cache.exists():
        with np.load(cache) as rec:
            if list(rec['span'])==[X,Z,step,W,H]:return rec['h']
    x=X+np.arange(W//32+1,dtype=float)[None,:]*step*32
    z=Z+np.arange(H//32+1,dtype=float)[:,None]*step*32
    ll=utm.transform(zero[0]+x*basis[0,0]+z*basis[0,1],
        zero[1]+x*basis[1,0]+z*basis[1,1],direction='INVERSE')
    pixels=256*(2**zoom)
    a=(ll[0]+180)*pixels/360-.5
    b=(1-np.arcsinh(np.tan(np.radians(ll[1])))/np.pi)*pixels*.5-.5
    x0,x1=int(a.min())//256,int(a.max()+1)//256
    y0,y1=int(b.min())//256,int(b.max()+1)//256
    allmap=np.zeros((256*(y1-y0+1),256*(x1-x0+1)),np.float32)
    for ty in range(y0,y1+1):
        for tx in range(x0,x1+1):
            i=(tx-x0)*256;j=(ty-y0)*256
            r,g,d=np.asarray(tile(zoom,tx,ty),dtype=np.float32).transpose(2,0,1)
            allmap[j:j+256,i:i+256]=r*256+g+d/256-32768
        print('Elevation',ty,'of',y1,flush=True)
    def bilinear(im,u,v):
        i=u.astype(np.int32);j=v.astype(np.int32)
        du=(u-i).astype(np.float32);dv=(v-j).astype(np.float32)
        return ((1-dv)*((1-du)*im[j,i]+du*im[j,i+1])
            +dv*((1-du)*im[j+1,i]+du*im[j+1,i+1])).astype(np.float32)
    U=np.arange(W,dtype=np.float32)[None,:]/32
    V=np.arange(H,dtype=np.float32)[:,None]/32
    y=bilinear(allmap,bilinear(a-x0*256,U,V),bilinear(b-y0*256,U,V))
    assert y.max()>(300 if name=='horizon' else 0) and np.isfinite(y).all()
    tmp=cache.with_suffix('.part.npz')
    np.savez_compressed(tmp,span=[X,Z,step,W,H],h=y);tmp.replace(cache)
    return y
if __name__=='__main__' and '--sample' in sys.argv:
    a=sample()
    print(a.shape,float(a.min()),float(a.max()),np.count_nonzero(a>1))
    raise SystemExit

def survey(place,bounds):
    import requests
    from xml.etree import ElementTree as ET
    file=Path('work/map/'+place+'.xml')
    if not file.exists():
        req=requests.get('https://api.openstreetmap.org/api/0.6/map',params={'bbox':bounds},
          headers={'User-Agent':'GripSchool/2.0 offline classroom visualization'},timeout=45)
        req.raise_for_status()
        assert ET.fromstring(req.content).tag=='osm'
        save(file,req.content)
    return ET.parse(file).getroot()

def angel():
    return survey('angel','-122.447,37.849,-122.414,37.873')
if __name__=='__main__' and '--paths' in sys.argv:
    import collections
    doc=angel()
    print('Angel Island',len(doc),collections.Counter(t.get('k')for way in doc.iterfind('way') for t in way.iterfind('tag')).most_common(16))
    raise SystemExit

def trails():
    from corridor import xyz
    paths=Image.new('L',(W,H))
    draw=ImageDraw.Draw(paths)
    doc=angel()
    nodes={int(n.get('id')):(float(n.get('lon')),float(n.get('lat'))) for n in doc.iterfind('node')}
    buildings=[]
    for way in doc.iterfind('way'):
        tags={t.get('k'):t.get('v') for t in way.iterfind('tag')}
        if not ('building' in tags or 'highway' in tags or 'man_made' in tags):continue
        pts=xyz([nodes[int(n.get('ref'))] for n in way.iterfind('nd')])
        centre=pts.mean(axis=0)
        if not (-2130<centre[0]<562 and -9880<centre[1]<-7530):continue
        pixel=((pts-[X,Z])/step).ravel().tolist()
        if 'highway' in tags:
            density={'path':59,'track':118,'footway':68,'service':171}.get(tags['highway'],108)
            draw.line(pixel,fill=density,width=1,joint='curve')
        if 'building' in tags:
            draw.polygon(pixel,fill=208)
            a=pts[:-1]
            if len(a)<3:continue
            d=np.roll(a,-1,axis=0)-a
            m=d[np.argmax(np.linalg.norm(d,axis=1))]
            angle=np.arctan2(m[1],m[0])
            C,S=np.cos(angle),np.sin(angle)
            rot=np.array([[C,-S],[S,C]])
            local=a@rot
            lo,hi=local.min(axis=0),local.max(axis=0)
            w,l=hi-lo
            p,q=(.5*(lo+hi))@rot.T
            if w*l>85 and min(w,l)>4.8:
                floors=tags.get('building:levels','')
                h=float(floors)*3.38 if floors.isdigit() else 8 if w*l>338 else 4.95
                buildings.append([round(p),round(q),round(w),round(l),round(angle,3),round(h,1)])
    return np.asarray(paths,dtype=np.float32)/255.,buildings

def ramp(x,a,b):
    p=np.clip((x-a)/(b-a),0.,1.)
    return p*p*(3.-2.*p)
def noise(rng,k,W=W,H=H):
    q=rng.random((H//k+2,W//k+2),dtype=np.float32)
    return np.asarray(Image.fromarray(q).resize((W,H),Image.Resampling.BICUBIC))-.5
def smooth(a,k):
    H,W=a.shape
    w,h=W//k,H//k
    tiny=Image.fromarray(a.astype(np.float32)).resize((w,h),Image.Resampling.BILINEAR)
    return np.asarray(tiny.resize((W,H),Image.Resampling.BICUBIC))
def convert(col):
    # Approximate inverse of the game's ACES fit at the golden-hour exposure.
    # Store in sRGB so mip filtering and framebuffer recovery stay consistent.
    m=np.float32([[.64304,.31119,.04578],[.05927,.93144,.00929],[.00596,.06393,.93012]])
    n=np.float32([[1.76474,-.67578,-.08896],[-.14703,1.16025,-.01322],[-.03634,-.01322,1.19877]])
    x=np.clip((np.maximum(0,col/255.)**2.2)@m.T,.001,.929)
    a=1.-.983729*x
    b=.0245786-.432951*x
    y=(np.sqrt(b*b+4*a*(.238081*x+.000090537))-b)/(2*a)
    linear=np.maximum(0,(y@n.T)*(.60/1.18))
    return 255*np.where(linear<.0031308,linear*12.92,1.055*np.power(linear,1/2.4)-.055)
def sunlight(y,step=step):
    # Propagate a horizon along the game's actual sun direction. Each row is
    # 5 m farther south, with an extra rise of 1.92 m required for sunlight.
    H,W=y.shape
    hit=y.copy()
    amt=.422/.851
    decline=step*.326/.851
    for j in range(1,H):
        prev=hit[j-1]
        hit[j,1:]=np.maximum(y[j,1:],amt*prev[:-1]+(1-amt)*prev[1:]-decline)
    return 1.-ramp(hit-y,.04,2.37)

def encode(y,frame=(X,Z,step,W,H)):
    X,Z,step,W,H=frame
    assert y.shape==(H,W)
    # Runs of ocean use one negative length. Positive half-metre heights
    # include a small amount of submerged rock under the sea plane.
    a=np.int16(np.rint(np.clip(y[::4,::4],-4,1000)*2)+8).ravel()
    words=[]
    pos=0
    for i in np.flatnonzero(a):
        while pos<int(i):
            n=min(i-pos,32000)
            words.append(-n);pos+=int(n)
        words.append(a[i]);pos+=1
    return [X,Z,step*4,W//4,H//4,base64.b64encode(np.asarray(words,dtype='<i2').tobytes()).decode()]

def bake():
    raw=sample()
    paths,buildings=trails()
    x=X+np.arange(W,dtype=np.float32)[None,:]*step
    z=Z+np.arange(H,dtype=np.float32)[:,None]*step
    # Alcatraz uses its own high-resolution coast, closer to Hyde.
    rock=(x>-1090)&(x<-144)&(z>-5230)&(z<-4410)
    y=raw.copy()
    y[rock]=-8
    y=np.maximum(y-.47,-6.)
    water=y<-.1
    rng=np.random.default_rng(8578)
    big,middle,copses,tree,leaf=(noise(rng,size) for size in [75,20,9,3,1])
    dz,dx=np.gradient(smooth(y,2),step)
    slope=np.hypot(dx,dz)
    valley=smooth(y,17)-y
    aspect=np.clip(1.48*dz-.42*dx,-.56,.64)
    # Dense live oak in concave ravines. Dry grasses and chaparral
    # extend over the more exposed flanks. Bare rock breaks the shore.
    canopy=ramp(.46*big+.31*middle+.43*copses+.47*tree+.29*leaf+aspect+.047*valley,-.33,.31)
    angel=(x>-2380)&(x<600)&(z<-7560)
    # Wind pruning keeps the sun-exposed face low and uneven. Leave the
    # windward folds tawny, with small dark stands following each drainage.
    shelter=ramp(.40*big+.83*middle+.52*copses+.74*tree+.30*leaf+.068*valley,-.36,.42)
    canopy=np.maximum(canopy+.15*angel,shelter*(.44+.53*angel))
    canopy=ramp(canopy,.052,1.0)*(1.-ramp(slope,.66,1.08))
    canopy*=ramp(y,1.,17.)*(1.-ramp(paths,0,.57))
    crowns=canopy*(7.81+5.24*tree+4.35*leaf+1.44*middle)
    height=y+crowns+(tree*2.6+1.66*leaf+copses)*ramp(y,2,11)
    zt,xt=np.gradient(height,step)
    direct=np.clip((.422*xt+.851*zt+.326)/np.sqrt(1+xt*xt+zt*zt),0,1)
    sun=sunlight(height)
    shadow=sunlight(y)
    incidence=direct**.77*sun
    dry=np.clip(.51+big*.75+middle*.43+tree*.16,0,1)
    def paint(a,b,k):
        return np.array(a,np.float32)+(np.array(b,np.float32)-np.array(a,np.float32))*k[:,:,None]
    grass=paint([103,111,84],[184,141,85],dry)
    forest=paint([32,53,55],[105,124,69],np.clip(.382+.232*big+.22*copses+.51*tree+.36*leaf,0,1))
    ground=grass+(forest-grass)*canopy[:,:,None]
    stone=paint([80,81,80],[141,115,96],np.clip(.67+.3*tree+.35*copses+.4*leaf,0,1))
    granite=np.maximum(1.-ramp(y+middle*10+leaf*4,3,17),ramp(slope+.42*leaf,.53,.98))
    ground+=(stone-ground)*granite[:,:,None]
    ground+=(np.float32([197,184,159])-ground)*paths[:,:,None]
    ambient=np.clip(.459+.096*shadow-.015*valley+.118*leaf-.146*canopy,.29,.68)
    # Cool ambient contribution in shadow, warm direct light on low ridges.
    rgb=ground*(ambient[:,:,None]*np.float32([.91,1.,1.192])+incidence[:,:,None]*np.float32([1.14,.909,.513]))
    rgb+=np.float32([10,14,26])+np.clip(32.-.07*y,0,26)[:,:,None]*np.float32([.39,.54,.65])
    rgb+=np.maximum(0.,tree+leaf-.43)[:,:,None]*np.float32([83,66,47])*canopy[:,:,None]
    dist=np.hypot(x+736,z+2370)
    forward=np.clip((-.422*(x+736)-.851*(z+2370))/dist,0,1)
    mist=np.clip(.203+.285*ramp(dist,2980,9900)+.082*(1.-ramp(y,0,65))+.075*forward**6,.189,.726)
    air=paint([162,184,208],[201,185,175],forward**6)
    rgb+=(air-rgb)*mist[:,:,None]
    rgb[water]=[88,108,121]
    area=(slice(216,721),slice(1248,1900))
    Image.fromarray(np.clip(rgb[area],0,255).astype(np.uint8)).save(root/'marin-check.jpg',quality=94)
    tex=np.empty((H,W,4),np.uint8)
    tex[:,:,:3]=np.uint8(np.clip(2*np.rint(convert(rgb)*.5),0,255));tex[:,:,3]=255
    save(root/'marin.raw',tex.tobytes())
    data=json.loads(src.read_text())
    data['marin']={'bed':encode(height),'buildings':buildings}
    payload=json.dumps(data,separators=(',',':')).encode()
    save(root/'bay-marin.json',payload)
    if '--stage' not in sys.argv:save(src,payload)
    print('Shore relief',len(data['marin']['bed'][-1]),'characters,',len(buildings),'structures,',
        np.count_nonzero(~water),'mapped texels,',round(float(height.max()),1),'m crest')
if __name__=='__main__':bake()
