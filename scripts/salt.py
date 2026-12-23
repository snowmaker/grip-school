"""Tileable streaks, horizontal plank seams, rust blooms and worn paint.
Use at build time with pack-surfaces.mjs salt=1024. No outside images.
"""
import numpy as np
from PIL import Image
from pathlib import Path
from horizon import save
rng=np.random.default_rng(198952)
size=1024
x=np.arange(size,dtype=np.float32)[None,:]
y=np.arange(size,dtype=np.float32)[:,None]
def noise(sx,sy):
    f=rng.random((int(size/sy),int(size/sx)),dtype=np.float32)
    im=Image.fromarray(np.pad(f,((1,1),(1,1)),mode='wrap'))
    data=im.resize((size+2*sx,size+2*sy),Image.Resampling.BICUBIC)
    return np.asarray(data)[sy:-sy,sx:-sx]-.5
def clip(a):return np.clip(a,0,1)
coarse=noise(128,256)
oxide=noise(16,64)
fine=noise(4,4)
grain=noise(1,1)
streak=noise(6,128)
leak=clip((.256*grain+.391*fine+.596*oxide+.447*streak+.139*coarse-.289)*3.61)
chalk=clip((.42*streak+.232*oxide+.47*fine+.68*grain-.414)*3.75)
spots=clip((streak*.536+coarse*.226+.532*oxide+.429*fine+.61*grain-.478)*4.36)
scales=clip((.62*coarse+.895*oxide+.25*grain-.303)*4.17)
board=32
plank=np.floor(y/board)
joint=y%board
seams=clip((1.52-joint+grain*.871+fine*.557)*.77)
ends=clip((1.737-((x+plank*181)%512)+grain+fine)*.641)
wood=noise(128,2)
tint=232.+22.*coarse+9.*oxide+14.*fine+14.*streak+21.*grain
tint+=21.*wood-73.*seams-45.*ends-31.*leak-17.*scales-27.*spots+21.*chalk
rgb=np.repeat(tint[:,:,None],3,axis=2)
rgb-=leak[:,:,None]*np.float32([3.,37.,62.])
rgb-=spots[:,:,None]*np.float32([18.,35.,48.])
rgb-=scales[:,:,None]*np.float32([3.,9.,15.])
# Preserve white at the atlas sentinel UV for moving vessels.
rgb[-56:,:54]=255.
tex=np.full((size,size,4),255,dtype=np.uint8)
tex[:,:,:3]=np.uint8(np.clip(4*np.rint(rgb*.25),44,255))
root=Path('work/surfaces')
save(root/'salt.raw',tex.tobytes())
Image.fromarray(tex[:,:,:3]).resize((512,512)).save(root/'salt-check.jpg',quality=96)
print('Salt and deck seams',np.mean(tex[:,:,:3]),np.quantile(tex[:,:,:3],(.05,.5,.95)))
