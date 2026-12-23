"""Trowelled pavement, aggregate, control joints and spalling, in metres.
Generated RG tangent normal / B reflectance / A pale cement flecks.
The first pixel of every course is at the kerb-side saw cut.
"""
from pathlib import Path
import numpy as np
from PIL import Image
N=1024
rng=np.random.default_rng(2388643)
path=Path('work/surfaces')
path.mkdir(exist_ok=True,parents=True)
def tile(w,h=None):
    if h is None:h=w
    a=rng.standard_normal((h,w),dtype=np.float32)
    t=Image.fromarray(np.pad(a,2,mode='wrap'))
    return np.asarray(t.resize((N,N),Image.Resampling.BICUBIC,box=(2,2,w+2,h+2)))
def step(a,b,c):
    t=np.clip((c-a)/(b-a),0,1)
    return t*t*(3-2*t)
def u8(x):
    return np.clip(x+.5,0,255).astype(np.uint8)
def make(name,w,h,height,light,wash):
    dx=(np.roll(height,1,1)-np.roll(height,-1,1))*(N/(w*2000))
    dy=(np.roll(height,1,0)-np.roll(height,-1,0))*(N/(h*2000))
    mag=np.sqrt(1+dx**2+dy**2)
    img=u8(np.dstack((127.5+dx/mag*127.5,127.5+dy/mag*127.5,light,wash)))
    img.tofile(path/(name+'.raw'))
    # A low raking sun for checking height and continuity across tiling.
    albedo=light*(.92+(.65*dx+.37*dy)/mag)
    Image.fromarray(u8(albedo)).resize((640,640),Image.Resampling.LANCZOS).save(path/(name+'-detail.jpg'),quality=95)
y,x=np.indices((N,N),dtype=np.float32)
I=x.astype('i')//256
J=y.astype('i')//256
def per_slab():
    return rng.standard_normal((4,4),dtype=np.float32)[J,I]
# Four squares to a row, each with its own casting depth, broom marks
# and small differences in the colour of the aggregate as it cured.
micro=tile(N)
pebbles=tile(511)
cloud=tile(11)
fine=tile(185)
surface=tile(23)
exposure=step(1.02,2.39,pebbles+fine*.391+micro*.46)
chips=step(1.23,2.16,tile(326)+micro*.745+surface*.346+per_slab()*.265)
pits=step(2.15,2.87,pebbles+micro*.67+cloud*.319)
spall=step(1.86,3.29,tile(88)+.66*surface+.56*pebbles+.494*cloud)
rubber=step(.94,1.92,.62*tile(7)+.541*tile(15)+.29*surface+.19*fine)
grain=np.where(per_slab()<0,tile(31,721),tile(805,24))
casting=per_slab()
a=np.minimum((x+.5)%256,256-(x+.5)%256)
b=np.minimum((y+.5)%256,256-(y+.5)%256)
edge=np.minimum(a,b)
seam=np.maximum(np.minimum(a,b)-.26*fine-.371*pebbles-.468*surface-1.718*spall,0.)
worn=step(5.33,1.22,seam)*step(1.28,2.31,.32*cloud+surface+.77*tile(165))
big=np.where((((x+2)%512)<4)|(((y+2)%512)<4),.12,0.)
joint=step(2.11+big,.39,seam)
rim=step(4.54,1.71,seam)
broom=step(10.5,13.6,edge)
broom*=step(1.88,0.,per_slab()*.41+casting*.11)
border=step(1.92,.04,abs(edge-11.77))
# Fine curing cracks. An open fracture must meet a seam and taper into
# the panel. Vary both the seed and the path instead of stamping diagonals.
mark=np.zeros((N,N),dtype=np.float32)
for j,i,slope in [(2,1,.653),(3,0,-.591),(0,3,.29)]:
    xx=x[0,:256]
    origin=rng.uniform(78,189)
    def displacement(length,rough):
        return np.interp(xx,np.linspace(0,255,length),rng.standard_normal(length))*rough
    d=origin+slope*xx+displacement(9,6.61)+displacement(28,2.52)+displacement(141,.973)
    g=np.abs(y[:256,:256]-d)
    sl=(slice(j*256,256+j*256),slice(i*256,256+i*256))
    mark[sl]=step(.97,.03,g)*step(196,81,xx)
    d2=d*.42+d[43]*.58-.731*(xx-43)
    arm=step(.831,.04,np.abs(y[:256,:256]-d2))*step(43,47,xx)*step(162,66,xx)
    mark[sl]=np.maximum(mark[sl],arm*.787)
height=2.56*casting+micro*.129+pebbles*.178+fine*.134+grain*broom*.145+cloud*.634
height+=.456*exposure-1.116*chips-1.47*spall-1.91*pits
height-=6.424*joint+1.612*rim+4.145*worn+.639*border+2.45*mark
light=206+casting*7.71+per_slab()*3.73+micro*6.37+grain*broom*3.95+pebbles*4.96+cloud*4.35+surface*3.42
light+=exposure*24-rubber*20-31*chips-18*spall-49*pits
light-=joint*98+rim*16+worn*44+border*10+mark*93
wash=step(1.021,2.18,pebbles+micro*.32)*56
make('concrete',4.65,3.84,height,light,wash)
