"""Build a 4 x 4 atlas of curtain-wall sections, eight storeys per tile.
The fourth channel carries glass / metal response, unpacked during loading.
"""
import numpy as np
from pathlib import Path
from PIL import Image,ImageDraw
N,step=1024,256
# Frame colour, sunlit transom, two extremes of sky glass, horizontal and
# vertical offsets, spandrel height and opacity of the glass in specular.
tables=[
 ('828c91','d1d0c9','264251','7e9ea5',2,3,4,192),  # steel
 ('e5dfd4','fff4de','343d42','6c787e',4,4,3,112),  # pyramid
 ('75463b','b7785f','33282d','78564c',4,4,4,164),  # Carnelian
 ('b3c4c5','e4e5e1','36617b','82b3c6',1,2,4,199),  # silver
 ('c9c0b4','e4ddcc','343d45','666e72',2,6,7,167),
 ('4e4340','968275','362d2d','745e4e',2,3,2,183),
 ('b0a085','e0ceb1','2d3541','58686b',5,4,4,125),
 ('637786','c4ced2','133048','6d8ca3',1,1,3,195),
 ('5e6975','c7ced6','253650','658092',2,3,3,181),
 ('819087','c3c1ac','183b3f','7c9188',1,3,3,199),
 ('957865','cba47b','3d3637','8e7068',1,4,6,138),
 ('d4dadd','f7f5eb','8299ab','c5cfd4',1,3,1,115),
 ('af8464','ccaf8b','3d4243','796958',4,6,5,133),
 ('bfac94','f4e2bb','374755','6f7982',4,4,5,122),
 ('c6c9cb','fff7de','233445','59626f',1,3,7,167),
 ('535756','bdbfc5','41464b','808083',1,2,3,119)]
def convert(h):return np.asarray(tuple(bytes.fromhex(h)),np.float32)
def rgba(c,a=6,brightness=1):return tuple(np.clip(np.rint(c*brightness),0,255).astype(int))+(a,)
im=Image.new('RGBA',(N,N))
for slot,(a,b,c,d,u,v,s,m) in enumerate(tables):
    tile=Image.new('RGBA',(step,step),rgba(convert(a)))
    g=ImageDraw.Draw(tile)
    stone,trim,dark,sky=map(convert,[a,b,c,d])
    rng=np.random.default_rng(3072+slot)
    for j in range(8):
        y=j*32
        for i in range(8):
            x=i*32
            glow=rng.uniform(.81,1.11)
            h=(i+j*31+slot*13)
            if (h+8*slot)%16==2:glow*=.774
            depth=rng.uniform(.268,.759)
            rgb=dark*(1-depth)+sky*depth
            lit=rng.random()>.968 and slot!=11
            if lit:rgb=np.asarray([173.,141.,105.])*rng.uniform(.71,1.12)
            g.rectangle([x,y,x+31,y+31],rgba(stone,8 if slot in (1,2,6,13) else 53,glow))
            # The lower left in the image is the base of the storey.
            strip=trim*.321+stone*.679
            g.rectangle([x,y,x+31,y+s-1],rgba(strip,54,glow))
            g.line([x,y+s-1,x+31,y+s-1],fill=rgba(trim,41,glow))
            g.line([x,y+31,x+31,y+31],fill=rgba(stone,4,.51))
            for k in range(v,32-s):
                val=.771+.433*(k-v)/(32-s-v)
                if k>=32-s-2:val*=.616
                g.line([x+u,y+k,x+31-u,y+k],fill=rgba(rgb,44 if lit else m,val))
            g.line([x+u,y+v,x+u,y+31-s],fill=rgba(dark,85,.786))
            g.line([x+31-u,y+v,x+31-u,y+31-s],fill=rgba(stone,69,.95))
            if not lit and rng.random()>.71:
                bottom=y+int(rng.uniform(12,24))
                g.rectangle([x+u+2,bottom,x+29-u,y+30-s],rgba(trim*.47+rgb*.53,73,.81))
                g.line([x+u+2,bottom,x+29-u,bottom],fill=rgba(rgb,62,.76))
            if slot in (0,3,7,9,11,14):
                g.line([x+16,y+v,x+16,y+31-s],fill=rgba(trim,84,.76))
            if slot in (1,2,6,10,13):
                g.line([x+1,y,x+1,y+31],fill=rgba(trim,17,.899))
                g.line([x+31,y,x+31,y+30],fill=rgba(stone,18,.635))
            if slot==11:
                for r in range(2,30,4):
                    g.line([x,y+r,x+31,y+r],fill=rgba(trim,87,.93))
    im.paste(tile,(step*(slot%4),step*(slot//4)))
out=Path('work/surfaces');out.mkdir(exist_ok=True,parents=True)
tmp=out/'curtain.tmp'
tmp.write_bytes(im.tobytes());tmp.replace(out/'curtain.raw')
print('16 facade treatments on a 1024 square atlas')
