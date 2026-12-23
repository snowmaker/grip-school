"""Alcatraz at 2 m spacing, an illuminated half-metre relief, and real
paths, ruins and seawalls. Uses only the cached OSM extract and bay DEM.

Run after landmark-samples.py. Then run
node scripts/pack-surfaces.mjs island=1152x1024
"""
from pathlib import Path
from xml.etree import ElementTree as ET
import base64, json
import numpy as np
from PIL import Image,ImageFilter,ImageDraw

src = Path('data/bay.json')
data = json.loads(src.read_text())
rng = np.random.default_rng(20751)
doc = ET.parse('work/map/alcatraz.xml')
nodes = {int(n.get('id')): [float(n.get('lon')),float(n.get('lat'))] for n in doc.iterfind('node')}
ways = {int(w.get('id')): (np.asarray([nodes[int(n.get('ref'))] for n in w.iterfind('nd')]),
       {t.get('k'):t.get('v') for t in w.iterfind('tag')}) for w in doc.iterfind('way')}
# Register local longitude and latitude to the 135 saved shoreline
# stations. No user fields, changesets or other metadata are carried over.
shore=np.asarray(data['shore']).reshape(-1,2)/10
control=ways[295140461][0]
mid=control.mean(axis=0)
transform=np.linalg.lstsq(np.column_stack([control-mid,np.ones(len(shore))]),shore,rcond=None)[0]
def points(i):
    lonlat=ways[i][0]
    return np.column_stack([lonlat-mid,np.ones(len(lonlat))]) @ transform
assert np.abs(points(295140461)-shore).max()<.071

x0,z0=-907,-5072
W,H=1152,1024
x=np.arange(W,dtype=np.float32)[None,:]*.5+x0
z=np.arange(H,dtype=np.float32)[:,None]*.5+z0
def sat(v):return np.clip(v,0.,1.)
def blend(u,l,h):
    q=sat((u-l)/(h-l))
    return q*q*(3-2*q)
def noise(d,e=None):
    tmp=rng.random((int(H/(e or d))+1,int(W/d)+1),dtype=np.float32)
    return np.asarray(Image.fromarray(tmp).resize((W,H),Image.Resampling.BICUBIC))-.5
def stroke(poly):return (np.rint((poly-[x0,z0])*2).astype(int)).ravel().tolist()
def pack(poly):return np.rint(poly*10).astype(int).ravel().tolist()
def gray(layer,r=0):
    if r:layer=layer.filter(ImageFilter.GaussianBlur(r))
    return np.asarray(layer,dtype=np.float32)/255
def blank():return Image.new('L',(W,H))
land=blank()
sketch=ImageDraw.Draw(land)
sketch.polygon(stroke(shore),255)
sketch.polygon(stroke(points(1455782153)),145)
walk=blank()
paths=ImageDraw.Draw(walk)
walls=[]
shoreworks=[]
trees=[]
for i,(_,t) in ways.items():
    if t.get('highway'):
        width={'service':8,'track':4,'steps':4}.get(t['highway'],3)
        paths.line(stroke(points(i)),fill=235,width=width,joint='curve')
    if t.get('barrier') in ('retaining_wall','wall','fence'):
        walls.append([{'retaining_wall':0,'wall':1,'fence':2}[t['barrier']],pack(points(i))])
    if t.get('man_made')=='pier' or t.get('building')=='ruins' or i in (985656043,396629347):
        shoreworks.append([i,pack(points(i))])
    if t.get('natural')=='tree_row':trees.append(pack(points(i)))
    if t.get('leisure')=='garden':paths.polygon(stroke(points(i)),81)
pave=gray(walk,.88)
# The original DEM has 7 m spacing. Interpolate across cliff edges,
# taper towards the actual high-water line, then add fractured rock.
ox,oz,cell,nx,nz,Y=data['areas'][3]
dem=np.float32(Y).reshape(nz,nx)
u=np.clip((x-ox)/cell,0,nx-1.001)
v=np.clip((z-oz)/cell,0,nz-1.001)
a=u.astype(int);b=v.astype(int)
u=u-a.astype(np.float32);v=v-b.astype(np.float32)
y=(dem[b,a]*(1-u)+dem[b,a+1]*u)*(1-v)+(dem[b+1,a]*(1-u)+dem[b+1,a+1]*u)*v
wet=gray(land,4.8)
fringe=blend(gray(land,1.72),.188,.826)
field=noise(62,46)
streak=noise(9,22)
small=noise(3)
rubble=noise(1)
bands=noise(39,25)
erode=blend(y,5,28)
# A few blocky cuts in the cliff face, particularly near the western tip.
seam=(x*.175+z*.058+2.4*field+.3*streak)
joints=np.exp(-((seam-np.round(seam))/.069)**2)
variation=2.73*bands+1.84*streak+.44*small-.438*joints
y+=variation*(1-.7*pave)*(1-erode*.51)
y=np.maximum(y,1.75+2.1*(wet-.5)+1.31*small)
# Model the scree slope above the tidal cuts. The coarse DEM still
# reads 10–16 m at several waterline stations. Distribute the break
# inland along the surveyed coast, and cut small gullies in the talus.
bank=gray(land,19.3)
under=blend(bank+.097*bands+.061*streak,.436,.931)
y=y*(.183+.817*under)+(1.35+.54*small)*(1-under)
y=y*fringe-2.8*(1-fringe)
y=y.astype(np.float32)
# Keep the two survey marks used for photos and the roof profiles.

# Compute a soft sun occlusion field including the actual roof outlines.
structures=blank()
structure=ImageDraw.Draw(structures)
roof_heights={128245373:56.1,24433437:50,24617219:26,128245367:49,99202294:72,660870452:59,
   1056707165:51,24433389:21,24433395:26,27996721:28}
for i,ring in data['roofs']:
    footprint=np.array(ring).reshape(-1,2)/10
    a,b=np.rint((footprint[:-1].mean(axis=0)-[x0,z0])*2).astype(int)
    top=roof_heights.get(i,y[b,a]+9.4)
    structure.polygon(stroke(footprint),int(top*3))
roof=gray(structures)*85
opaque=np.maximum(y,roof)
dz,dx=np.gradient(y,.5)
slope=np.hypot(dx,dz)
lit=sat((dx*.422+dz*.851+.326)/np.sqrt(1+slope*slope))
# Relief masking from the upper left. Nearest samples keep the
# small retaining walls distinct from shadows of the cell house.
shadow=np.zeros_like(y);cavity=np.zeros_like(y)
for unit in [1,2,3,4,5,6,8,11,14,17,21,25,30,37,45,54,64,77,91,108,125,149,178,208,248,297]:
    height=np.roll(opaque,(unit,round(unit*.496)),(0,1))-.19154*unit
    shadow=np.maximum(shadow,blend(height-y,.22,1.32+unit*.032))
for unit in (3,9,27):
    for axis in (0,1):
        rise=np.roll(opaque,unit,axis)+np.roll(opaque,-unit,axis)-2*y
        cavity+=sat((rise-.07)/(unit*.72))*.22
shade=sat(1-cavity)
scrub=blend(field*.75+bands*.75+small*.48+streak*.604+.54,.26,.73)
grass=blend(y,3.2,9)*blend(slope,1.53,.26)*sat(.88+scrub*.44+streak*.523)
brush=blend(field+streak*.3+bands*.5+small*.21,.04,.377)*blend(y,5.,9.6)
pebbles=12*small+9*rubble+9*field
luminance=pebbles+12*streak+23*bands-17*joints+8*np.sin(y*1.794+streak)
def tint(color,illum):return np.float32(color)+illum[:,:,None]
def tone(a,b,f):
    u=sat(f)[:,:,None]
    return a*(1-u)+b*u
rock=tint([156,141,120],luminance)
rock=tone(rock,tint([96,90,81],luminance),1-blend(y,.36,4.5))
olive=tone(tint([155,137,82],pebbles*1.6),tint([79,95,61],pebbles*2.26),scrub)
color=tone(rock,olive,grass*.92)
color=tone(color,tint([51,67,48],pebbles*1.95),brush*.843)
color=tone(color,tint([202,182,149],pebbles),pave)
indirect=(.642+.227*shade+.071*field)[:,:,None]*[.875,.953,1.026]
direct=(lit*(1-.847*shadow))[:,:,None]*[.898,.651,.358]
rgb=color*(indirect+direct)*(.717+.283*shade[:,:,None])
rgb+=np.float32([16,19,23])
base=blend(y,.43,14)
rgb*=np.float32([.904,.811,.756])*(.655+.345*base[:,:,None])
# Quantise just below the noise floor of the final image for compact
# delivery. Fully submerged pixels are collapsed into a single colour.
out=np.empty((H,W,4),dtype=np.uint8)
out[:,:,:3]=np.minimum(255,np.round(np.maximum(rgb,0)/2)*2)
out[:,:,3]=255
out[y<-2,:3]=[62,76,74]
def atomic(file,payload):
    f=Path(file)
    f.parent.mkdir(exist_ok=True,parents=True)
    tmp=f.with_suffix('.part')
    tmp.write_bytes(payload);tmp.replace(f)
atomic('work/surfaces/island.raw',out.tobytes())
Image.fromarray(out).convert('RGB').resize((576,512)).save('work/surfaces/island-check.jpg',quality=94)
# Two-metre vertices resolve the coastline at the long-lens scale.
height=np.clip(np.rint((y[::4,::4]+3.)*5),0,255).astype(np.uint8)
data['rock']={'bed':[x0,z0,2,W//4,H//4,base64.b64encode(height.tobytes()).decode()],
  'walls':walls,'works':shoreworks,'trees':trees,'little':pack(points(1455782153))}
payload=json.dumps(data,separators=(',',':')).encode()
atomic('work/surfaces/bay-island.json',payload)
if __name__=='__main__':
    import sys
    if '--stage' not in sys.argv:atomic(src,payload)
    print('Alcatraz',W,H,'path area',round(pave.sum()*.25),'m²,',len(walls),'wall sections,',
      len(shoreworks),'historical structures,',np.count_nonzero(height>15),'land samples')
