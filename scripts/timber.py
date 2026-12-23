"""Deck timbers for the Powell and Hyde turntables.

Twelve sawn lengths. R and G contain the relief, B stores wood value, and A
controls the transition between fresh cuts and silvered weathered timber.
"""
from pathlib import Path
import numpy as np
from PIL import Image
W,H,COUNT=112,1728,12
r=np.random.default_rng(277431)
y,x=np.indices((H,W),dtype=np.float32)
def sample(w,h):
    a=r.standard_normal((h,w),dtype=np.float32)
    return np.asarray(Image.fromarray(a).resize((W,H),Image.Resampling.BICUBIC))
def ramp(a,x,y):
    t=np.clip((a-x)/(y-x),0,1)
    return t*t*(3-2*t)

def board():
    fibre=sample(W,H)
    wood=sample(54,97)
    tone=sample(4,21)
    saw=sample(3,761)
    worn=sample(7,17)
    small=sample(21,138)
    long=sample(37,18)
    knots=np.zeros_like(x)
    bend=np.zeros_like(x)
    for j in range(r.integers(2,6)):
        dx=x-r.uniform(-40,152)
        dy=(y-r.uniform(42,H-42))*r.uniform(.36,.56)
        d=np.sqrt(dx*dx+dy*dy)/r.uniform(5,13)
        bend+=np.sign(dx)*np.exp(-d*.54)*17
        knots+=(1-ramp(d,.24,1.24))*(.38*np.sin(d*32)+.82)
    local=x+sample(3,5)*3.3+sample(5,28)*1.14+.43*sample(7,99)+small*.16-bend
    offset=local-r.uniform(-57,167)
    cut=np.sqrt(offset**2+(14+61*np.sin(y*r.uniform(.0007,.002)+1.83)+tone*2)**2)
    ridges=np.sin(cut*.85+.26*long+.074*fibre)
    winter=ramp(ridges,.5,.97)
    heart=sample(77,6)*.48+.69*long
    checks=ramp(heart+.42*wood+.19*small,1.35,2.56)
    pores=ramp(fibre+wood*.57,1.34,2.24)
    shade=.55+.011*saw+.032*small+.049*long+.051*fibre+.04*wood+.038*tone-.091*pores
    shade-=.156*winter+.23*checks+.31*knots
    edge=np.minimum(x,W-1-x)
    shade-=.136*(1-ramp(edge+.41*fibre,0,3))
    grain=.073*long+.147*winter+.072*wood+.034*small-.091*pores+.058*fibre-.32*checks+.083*knots
    dy,dx=np.gradient(grain)
    bleach=np.clip(.48+tone*.112+worn*.213+wood*.117+.09*r.normal(),0,1)
    rgba=np.stack((128-dx*184,128-dy*146,shade*255,bleach*255),axis=-1)
    return np.clip(np.rint(rgba/[3,3,2,5])*[3,3,2,5],0,255).astype(np.uint8)
if __name__=='__main__':
    path=Path('work/surfaces')
    path.mkdir(parents=True,exist_ok=True)
    a=np.concatenate([board() for i in range(COUNT)],axis=1)
    (path/'timber.raw').write_bytes(a.tobytes())
    print(a.shape,a.mean(axis=(0,1)))
    d=a.astype(np.float32)
    b=d[:,:,2]+.4*(d[:,:,0]-128)+.17*(d[:,:,1]-128)
    w=d[:,:,3]/255
    rgb=np.stack((b+16-11*w,b*.764+14*w+2,b*.594+27*w),axis=-1)
    Image.fromarray(np.clip(rgb,0,255).astype(np.uint8)).crop((36,524,856,1164)).save(path/'deck.jpg',quality=95)
