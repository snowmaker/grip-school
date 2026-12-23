"""Generate a wrapping material for Hyde and Powell, no source photographs.

Channels are the two slopes of the relief, linear aggregate value and
perceptual roughness. Texels cover 4 millimetres at the nominal map scale.
The runtime uses a second low-frequency projection to mask tile repeats.
"""
from pathlib import Path
import math
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

N = 1920
size = (N, N)
rnd = np.random.default_rng(725901)
r = random.Random(497224)
def samples(u, v=None):
    v = u if v is None else v
    tile = rnd.standard_normal((v, u), dtype=np.float32)
    im = Image.fromarray(np.pad(tile, 2, mode="wrap"))
    method = Image.Resampling.BICUBIC
    return np.asarray(im.resize(size, method, box=(2, 2, u+2, v+2)), dtype=np.float32)

def clamp01(a):
    return np.clip(a,0,1)

def smooth(a,lo,hi):
    u = clamp01((a-lo)/(hi-lo))
    return u*u*(3-2*u)

def fault(a,b,detail,drift):
    # Long cracks meander at three scales. Every subdivision divides the
    # sway too, so the last few pixels have sharp little changes of angle.
    if detail == 0:
        return [a,b]
    x,y = a
    X,Y = b
    k = r.uniform(-drift,drift)
    p = ((x+X)/2+(Y-y)*k,(y+Y)/2-(X-x)*k)
    return fault(a,p,detail-1,drift*.918)[:-1]+fault(p,b,detail-1,drift*.918)

def wrap_line(canvas, pts, w, intensity):
    draw = ImageDraw.Draw(canvas)
    for i in (-N,0,N):
        for j in (-N,0,N):
            path = [(x+i,y+j) for x,y in pts]
            draw.line(path,fill=intensity,width=w,joint='curve')

def feather(canvas,rad=0):
    if rad:
        m = math.ceil(rad*4)
        pad = Image.fromarray(np.pad(np.asarray(canvas),m,mode="wrap"))
        canvas = pad.filter(ImageFilter.GaussianBlur(rad)).crop((m,m,m+N,m+N))
    return np.asarray(canvas,dtype=np.float32)/255

def defects():
    broken,repair = [Image.new("L",size,0) for i in range(2)]
    for j in range(19):
        x,y = r.uniform(0,N),r.uniform(0,N)
        angle = r.random()*math.tau
        length = r.uniform(175,560)
        p = fault((x,y),(x+length*math.cos(angle),y+length*math.sin(angle)),6,.31)
        seal = j%5==0
        if seal:
            wrap_line(repair,p,r.randrange(6,10),r.randrange(151,240))
        strength = r.randrange(128,234)
        wrap_line(broken,p,r.randrange(1,4),strength)
        for k in range(2+r.randrange(3)):
            x,y = p[r.randrange(10,59)]
            offset = angle+r.choice([-1,1])*r.uniform(.42,1.41)
            length2 = length*r.uniform(.1,.42)
            q = fault((x,y),(x+length2*math.cos(offset),y+length2*math.sin(offset)),4,.29)
            wrap_line(broken,q,1,strength//2)
    return feather(broken,.472),feather(repair,1),feather(broken,5)

def patch():
    # A slurry patch, two contrasting saw cuts and the remnants of bitumen.
    base,edge = [Image.new("L",size,0) for i in range(2)]
    for x,y,w,h in [(100,580,242,328),(486,861,72,398),(1110,124,394,508),(1250,1118,318,147)]:
        points=[(x,y),(x+w,y+1),(x+w,y+h),(x,y+h),(x,y)]
        ring=[]
        for a,b in zip(points,points[1:]):
            ring+=fault(a,b,6,.0095)[:-1]
        ImageDraw.Draw(base).polygon(ring,fill=r.randrange(67,162))
        ImageDraw.Draw(edge).line(ring+[ring[0]],fill=r.randrange(127,231),width=3)
    return feather(base,1.2),feather(edge,1.3)

def generate():
    grain=samples(N)
    scale=samples(898)
    chippings=smooth(scale+.22*grain,.13,1.28)
    fines=samples(276)
    roll=samples(61)
    clouds=samples(11)
    pit=smooth(-grain-.22*scale,1.22,2.44)
    joint,mastic,dust=defects()
    fill,edge=patch()
    mineral=clamp01(.52+.139*grain+.051*fines+.122*chippings-.177*pit)
    level=(mineral-.495)*1.02+.037*roll+.038*clouds+.043*samples(22,4)
    level-=.71*joint+.29*dust+.233*mastic+.269*fill+.524*edge
    level+=.033*samples(122)
    # Blade aggregate emerges from a slightly undulating bed. A thermal
    # patch has a relatively glossy tar rim and a more porous centre.
    height=(.173*grain+.24*chippings-.33*pit+.11*fines+.093*scale+.21*roll)
    height-=joint*.91+dust*.86+.42*edge-.35*mastic
    dx=(np.roll(height,1,axis=1)-np.roll(height,-1,axis=1))*.5
    dz=(np.roll(height,1,axis=0)-np.roll(height,-1,axis=0))*.5
    sheen=.819+.065*roll+.081*fines+.047*grain-.33*mastic-.285*edge-.102*fill
    # Centre normals at 128. Mips then average to the road normal rather
    # than a stronger tint, retaining surface colour in the distance.
    packed=np.empty((N,N,4),dtype=np.uint8)
    packed[:,:,0]=np.clip(np.rint(64+43*dx)*2,0,254)
    packed[:,:,1]=np.clip(np.rint(64+43*dz)*2,0,254)
    packed[:,:,2]=np.clip(np.rint(64+level*76)*2,0,254)
    packed[:,:,3]=np.clip(np.rint(sheen*63)*4,44,252)
    return packed

if __name__ == '__main__':
    root=Path("work/surfaces")
    root.mkdir(parents=True,exist_ok=True)
    tex=generate()
    (root/'asphalt.raw').write_bytes(tex.tobytes())
    print('asphalt',tex.shape,tex.mean(axis=(0,1)),tex.std(axis=(0,1)))
    val=tex[:,:,2]*.97+tex[:,:,1]*.49+tex[:,:,0]*.36-107
    image=Image.fromarray(np.clip(val,0,255).astype(np.uint8))
    image.resize((704,704)).save(root/'aggregate.jpg',quality=92)
    image.crop((805,60,1509,764)).save(root/'close.jpg',quality=92)
