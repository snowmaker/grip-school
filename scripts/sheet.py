"""Lay out browser QA thumbnails for side-by-side inspection. Does not ship."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys
folder=Path('shots')/sys.argv[1]
names=sys.argv[2:] or ['market','powell','california','hyde-crest-hero','descent','beach-turntable','result','mobile']
files=[folder/(x+'.jpg') for x in names]
w=430; h=round(w*9/16); rows=(len(files)+1)//2
out=Image.new('RGB',(w*2,rows*(h+20)),'#161921')
pen=ImageDraw.Draw(out)
for idx,p in enumerate(files):
 if not p.is_file(): continue
 im=Image.open(p);im.thumbnail((w,h))
 x=(idx%2)*w; y=(idx//2)*(h+20)
 out.paste(im,(x,y)); pen.text((x+8,y+h+1),str(p.stem),'#eee')
out.save(folder/'review.jpg',quality=92)
