"""Generate clusters of cypress on exposed western slopes.
The underlying relief already includes the road and roof masks.
Use the exact green pixels of that bake. No downloads or runtime samples.
"""
from pathlib import Path
import json, struct, base64
import numpy as np

def plant():
    raw=Path('work/surfaces/pacific.raw')
    data=Path('data/bay.json')
    atlas=json.loads(data.read_text())
    x0,z0,step,w,h,_=atlas['pacific']['bed']
    assert (step,w,h)==(20,288,176)
    rgb=np.frombuffer(raw.read_bytes(),np.uint8).reshape(4*h,4*w,4).astype('int16')
    r,g,b=rgb[:,:,0],rgb[:,:,1],rgb[:,:,2]
    meadow=(g-r>=6)&(g-b>=6)&(g>33)
    # A 3 by 3 neighbourhood rejects edges of buildings and asphalt.
    wide=np.zeros(meadow.shape,dtype='int8')
    for dy in [-1,0,1]:
        for dx in [-1,0,1]:
            wide+=np.roll(meadow,(dy,dx),axis=(0,1))
    rng=np.random.default_rng(632677)
    points=[]
    used=set()
    for v in range(108,500,2):
        for u in range(4,973,2):
            q=v+int(rng.integers(0,2))
            p=u+int(rng.integers(0,2))
            x,z=x0+5*p,z0+5*q
            if not meadow[q,p] or wide[q,p]<7:continue
            forest=x< -3190 and -2170<z< -1180
            if not forest and x< -3860:continue
            if not forest and z> -925:continue
            if (x//11,z//11) in used:continue
            # In heavily shaded groups the older trees have the highest crowns.
            deep=(int(g[q,p])-int(r[q,p]))/21
            chance=(.23+.23*deep) if forest else .124
            if rng.random()>chance:continue
            height=min(31,max(8,round(rng.normal(11+9*deep if forest else 11,3.12))))
            used.add((x//11,z//11))
            points.append((x,z,height))
    points.sort(key=lambda a:(a[0]//730,a[1]//620))
    packed=bytearray()
    for x,z,h in points:
        packed+=struct.pack('<I',int((x-x0)//5)|int((z-z0)//5)<<11|h<<21)
    print('Tree sites',len(points),'bytes',len(packed))
    assert 950<len(points)<14500
    atlas['pacific']['groves']=base64.b64encode(packed).decode()
    data.write_text(json.dumps(atlas,separators=(',',':')))

if __name__=='__main__':plant()
