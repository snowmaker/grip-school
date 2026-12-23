"""Bake an original, tileable strip of ridged bark using wrapped noise fields.
R,G encode tangent slopes, B is the exposed wood, A is pale lichen."""
from pathlib import Path
import numpy as np
from PIL import Image

W,H=768,1536
noise=np.random.default_rng(40719)
def field(w,h):
    a=noise.standard_normal((h,w),dtype=np.float32)
    image=Image.fromarray(np.pad(a,2,mode="wrap"))
    return np.asarray(image.resize((W,H),Image.Resampling.BICUBIC,box=(2,2,w+2,h+2)))
def smooth(a,left,right):
    x=np.clip((a-left)/(right-left),0,1)
    return x*x*(3-2*x)
def map_bark():
    yy,xx=np.indices((H,W),dtype=np.float32)
    dust=field(W,H)
    fine=field(533,411)
    ripple=field(197,128)
    split=field(62,16)
    warp=field(9,9)*6.15+field(17,24)*3.35+field(37,35)*1.57+.43*ripple+.14*dust
    swell=field(27,13)
    u=np.mod(xx+warp,W)
    v=np.mod(yy+field(16,19)*9+field(34,69)*3+ripple,H)
    def press(w,h,n):
        a=field(w,h)
        j=u.astype(np.int32)
        i=v.astype(np.int32)
        fx,fy=u-j,v-i
        k=(j+1)%W
        l=(i+1)%H
        return n*((a[i,j]*(1-fx)+a[i,k]*fx)*(1-fy)+(a[l,j]*(1-fx)+a[l,k]*fx)*fy)
    grooves=press(121,24,1)+press(59,7,.8)
    raised=press(243,58,.55)
    fibre=press(423,108,.55)
    pattern=grooves+raised*.55+.146*ripple
    edge=1-smooth(abs(pattern-.025),.035,.385)
    deep=(.66*edge+.78*smooth(-pattern,.7,1.68))*smooth(split+.29*fine+.29,-1,.4)
    fleck=field(21,27)+field(65,133)*.32+ripple*.28+.18*fine
    lichen=smooth(fleck+.5*field(8,7),1.1,1.5)*smooth(.72-deep,-.08,.7)
    bark=.385*swell+.223*split+.252*grooves+.158*ripple-.99*deep+.15*fibre+.095*dust+.31*lichen
    dx=np.roll(bark,1,1)-np.roll(bark,-1,1)
    dy=np.roll(bark,1,0)-np.roll(bark,-1,0)
    level=.48+.058*swell+.051*split+.081*grooves+.083*ripple+.102*raised+.11*fibre-.37*deep+.07*fine+.066*dust
    result=np.stack((128+dx*70,128+dy*77,np.clip(level,.075,1)*255,lichen*250),axis=-1)
    return np.clip(np.rint(result/3)*3,0,255).astype(np.uint8)
if __name__=='__main__':
    root=Path('work/surfaces')
    root.mkdir(parents=True,exist_ok=True)
    packed=map_bark()
    (root/'bark.raw').write_bytes(packed.tobytes())
    print('Bark',packed.shape,packed.mean(axis=(0,1)),packed.std(axis=(0,1)))
    a=packed.astype(np.float32)
    v=.23*a[:,:,0]+.28*a[:,:,1]+a[:,:,2]-69
    rgb=np.stack((v*1.12+8,v*.934+9,v*.796+11),axis=-1)
    coat=a[:,:,3:4]*.0029
    lit=(1-coat)*rgb+coat*np.array([174,177,146])
    Image.fromarray(np.clip(lit,0,255).astype(np.uint8)).resize((402,804)).save(root/'trunk.jpg',quality=94)
