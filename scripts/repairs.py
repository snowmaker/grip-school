"""Generate the outer asphalt course in street coordinates.

32 samples per metre. The aggregate comes from pave.py. This longer strip
adds cracks that follow a trench, its swaged edges, isolated patches and
changes to the binder at the four tyre paths. The two sides of the street
share no mirror axis. No lines of coloured paint are in this material.
"""
from pathlib import Path
import math
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W,H=640,4096
size=W,H
r=random.Random(812743)
g=np.random.default_rng(3680)

def noise(m,n):
    v=g.standard_normal((n,m),dtype=np.float32)
    return np.asarray(Image.fromarray(np.pad(v,2,mode="wrap")).resize(
        size,Image.Resampling.BICUBIC,box=(2,2,m+2,n+2)))

def displaced(a,b,amount,steps=6):
    p=[a,b]
    for i in range(steps):
        tmp=[]
        for u,v in zip(p,p[1:]):
            x,y=u[0]-v[0],u[1]-v[1]
            w=r.uniform(-amount,amount)*(.655+i*.218)
            tmp.extend([u,((u[0]+v[0])/2+y*w,(u[1]+v[1])/2-x*w)])
        p=tmp+[p[-1]]
    return p

def poly(base,ring,level,outline=None,width=1):
    top=min(y for x,y in ring)
    bottom=max(y for x,y in ring)
    for delta in ([0,-H] if bottom>=H-3 else [0,H] if top<3 else [0]):
        line=[(x,y+delta)for x,y in ring]
        if base is not None:
            ImageDraw.Draw(base).polygon(line,fill=level)
        if outline:
            ImageDraw.Draw(outline).line(line,level if base is None else 190,width=width,joint='curve')

def blur(im,rad=0):
    if rad:
        im=Image.fromarray(np.pad(np.asarray(im),12,mode='wrap')).filter(ImageFilter.GaussianBlur(rad))
        im=im.crop((12,12,W+12,H+12))
    return np.asarray(im,dtype=np.float32)/255

def develop():
    fresh,hot,cold,patch,mend,cut,drips=[Image.new('L',size,0)for _ in range(7)]
    # Paving installed in different years, with rough parallel seams where
    # an edge of one pour was left against the next. The rail beds use a
    # separate concrete aggregate and cover this sheet.
    for x in [47,108,172,232,343,409,465,511,603]:
        j=r.randrange(-471,0)
        while j<H-200:
            l=int(r.uniform(225,1288))
            w=r.randrange(15,88)
            edge=x+r.uniform(-13,14)
            line=displaced((edge,j),(edge+r.uniform(-8,8),j+l),.0035,7)
            if r.random()<.61:
                points=line+[(a+w,b)for a,b in line[::-1]]
                poly(fresh,points,r.randrange(39,211))
            if r.random()<.64:
                poly(None,line,r.randrange(55,161),cold,r.choice([1,2]))
            j+=r.randrange(67,219)+l
    # Saw-cut utility repairs. A narrow joint wraps each cut. Some old
    # patches are lighter than their surroundings, others still oily.
    for k in range(97):
        x=r.uniform(57,503);y=r.uniform(0,H)
        if k<7:
            w=r.randrange(117,312);h=r.randrange(14,56)
        elif k<17:
            w=r.randrange(16,53);h=r.randrange(93,369)
        else:
            w=r.randrange(11,74);h=r.randrange(14,90)
        if x<120 and k<16:x+=56
        pts=[(x,y),(x+w,y+r.uniform(-2,3)),(x+w,y+h),(x,y+h)]
        ring=[]
        for u,v in zip(pts,pts[1:]+pts[:1]):
            ring+=displaced(u,v,.0125,5)[:-1]
        ring+=[ring[0]]
        level=r.choice([r.randrange(52,163),r.randrange(141,237)])
        poly(patch,ring,level,cut,r.choice([1,1,1,2]))
        if k%4==1:
            poly(None,ring[:r.randrange(18,len(ring))],r.randrange(140,253),hot,2)
    # Tar, settling fractures, secondary branches and alligator cracks.
    for k in range(123):
        x=r.uniform(42,521)
        y=r.uniform(-10,H)
        L=r.uniform(56,217)
        angle=r.uniform(-.38,.38)+(math.pi*.5 if k%3 else 0)
        p=displaced((x,y),(x+math.cos(angle)*L,y+math.sin(angle)*L),.108,5)
        if k%4==0:
            poly(None,p,r.randrange(112,242),hot,r.randrange(2,4))
        poly(None,p,r.randrange(107,226),cold,1)
        for i in range(r.randrange(1,5)):
            u,v=r.choice(p)
            length=r.uniform(9,.32*L+14)
            e=angle+r.choice([-1,1])*r.uniform(.329,1.161)
            t=displaced((u,v),(u+math.cos(e)*length,v+math.sin(e)*length),.174,4)
            poly(None,t,r.randrange(58,190),cold,1)
    for k in range(580):
        x=r.choice([150,221,385,431])+r.gauss(0,18);y=r.uniform(0,H)
        v=r.random()**4*3+.23
        count=r.randrange(2,9)
        for i in range(count):
            u=x+r.gauss(0,1.55*v);t=y+r.gauss(0,v*3.11)
            h=v*r.uniform(.3,1.61);w=v*r.uniform(.35,1.39)
            ImageDraw.Draw(drips).ellipse((u-w,t-h,u+w,t+h),fill=r.randrange(38,200))
    for i in range(16):
        x=r.choice([143,255,387,440])+r.gauss(0,7)
        y=r.uniform(0,H)
        a=r.uniform(8,18);b=r.uniform(9,24)
        ring=[]
        for k in range(28):
            theta=k*math.tau/28
            v=.862+r.random()*.38
            ring.append((x+math.cos(theta)*a*v,y+math.sin(theta)*b*v))
        poly(mend,ring+[ring[0]],r.randrange(101,223),cut)
    new=blur(fresh,1.44);seal=blur(hot,.405)
    hair=blur(cold,.39);chip=blur(mend,.37)
    join=blur(cut,.47);slab=blur(patch,.51)
    oil=blur(drips,.79)
    # Dense longitudinal wear, including curved scuffs and feathered ends.
    u=np.arange(W,dtype=np.float32)/32-10
    x=u[None,:]+.096*noise(3,14)+.026*noise(13,43)
    coat=np.zeros(size[::-1],np.float32)
    long=noise(26,17);wake=noise(116,41)
    for p in [-5.56,-3.94,-2.12,-.65,1.26,2.87,4.45,6.13]:
        w=.27+np.clip(.062*long,-.125,.136)
        z=(x-p)/w
        energy=np.exp(-z*z)+.22*np.exp(-z*z*.21)
        coat+=energy*(.71+.22*long+.19*wake)
    coat=np.clip(coat,0,1.5)
    broad=noise(12,39)
    cloud=noise(76,317)
    # Rough slabs and polished tar. A trace of the old edge shows through.
    halo=blur(cut,3.16)+blur(hot,3.69)
    line=blur(cold,1.73)
    value=1.+.069*broad+.042*cloud+.037*long+.02*wake
    value-=.171*coat+.117*new+.245*oil
    value+=np.where((slab>.128)&(slab<.475),.083,0)
    value-=np.where(slab>.475,(slab-.29)*(.382+.069*broad),0)
    value-=.455*join+.183*chip+.462*seal+.396*hair+.136*halo+.12*line
    height=.67*join+.55*hair-.38*seal+.33*slab+.43*chip+.294*line
    exposure=.2*join+.16*seal+.071*coat+.091*oil+.057*new+.031*slab
    packed=np.zeros((H,W,4),np.uint8)
    for j in range(2):
        s=np.roll(height,1,1-j)-np.roll(height,-1,1-j)
        packed[:,:,j]=np.clip(np.rint(32+s*17.86),0,63)*4
    packed[:,:,2]=np.clip(np.rint(32*value),4,54)*4
    packed[:,:,3]=np.clip(np.rint((.5-exposure)*32),1,31)*8
    return packed

if __name__=='__main__':
    result=develop()
    root=Path('work/surfaces')
    root.mkdir(parents=True,exist_ok=True)
    (root/'repairs.raw').write_bytes(result.tobytes())
    print(result.shape,result.mean(axis=(0,1)),result.std(axis=(0,1)))
