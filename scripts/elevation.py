"""One-time DEM lookup at intersections, used by bake-map.py."""
import math
from pathlib import Path
from functools import lru_cache
from PIL import Image
import requests
from io import BytesIO
@lru_cache(None)
def tile(z,x,y):
 filename=Path(f'work/map/dem-{z}-{x}-{y}.png')
 if not filename.exists():
    r=requests.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',timeout=25)
    r.raise_for_status()
    assert Image.open(BytesIO(r.content)).size==(256,256)
    filename.write_bytes(r.content)
 return Image.open(filename).convert('RGB')
def elevation(lon,lat,z=14):
 n=2**z
 x=(lon+180)/360*n
 y=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)*.5*n
 data=tile(z,int(x),int(y))
 r,g,b=data.getpixel((int(x*256)%256,int(y*256)%256))
 return r*256+g+b/256-32768
if __name__=='__main__':
 for lon,lat in [(-122.4196,37.80197),(-122.4077,37.78474),(-122.40918,37.79205),(-122.42055,37.80657),(-122.4184,37.7963),(-122.4115,37.7955),(-122.4186,37.798)]:
    print(lon,lat,elevation(lon,lat))
