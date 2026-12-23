"""Two independent sheets for Yerba Buena, Treasure Island and the East Bay hills.
After skyline.py run PYTHONPATH=work/map-deps:scripts python3 scripts/estuary.py,
then node scripts/pack-surfaces.mjs estuary=992x1664 oakland=576x1024.
"""
from horizon import survey,save,sunlight,sample,ramp,noise,smooth,encode,convert,src,root
from PIL import Image,ImageDraw,ImageFilter
from shapely import Polygon,LineString
import json,sys,math,re
from corridor import xyz
islands=(3050,-5080,2,992,1664)
ranges=(5300,-17700,40,576,1024)
import numpy as np
from pathlib import Path
def records():
 done=set()
 for place,box in [('yerba','-122.377,37.8022,-122.3538,37.834'),('cables','-122.388,37.7896,-122.369,37.805'),('span','-122.354,37.812,-122.318,37.824')]:
    d=survey(place,box)
    nodes={int(n.get('id')):(float(n.get('lon')),float(n.get('lat')))for n in d.iterfind('node')}
    for t in d.iterfind('way'):
        id=int(t.get('id'))
        if id in done:continue
        done.add(id)
        tags={q.get('k'):q.get('v')for q in t.iterfind('tag')}
        if not tags:continue
        pts=xyz([nodes[int(n.get('ref'))]for n in t.iterfind('nd')])
        yield id,tags,pts

def paint(a,b,t):
 return np.float32(a)+(np.float32(b)-np.float32(a))*t[:,:,None]
def colour(name,rgb,factor=2,shadow=None):
 rgb=np.clip(rgb,0,255)
 preview=Image.fromarray(rgb.astype('uint8'))
 preview.thumbnail((740,740))
 preview.save(root/(name+'-survey.jpg'),quality=94)
 tex=np.full((*rgb.shape[:2],4),255,'uint8')
 tex[:,:,:3]=np.clip(np.rint(convert(rgb)/factor)*factor,0,255).astype('uint8')
 if shadow is not None:tex[:,:,3]=shadow
 save(root/(name+'.raw'),tex.tobytes())
def terrain(frame,name,zoom):
 x0,z0,s,w,h=frame
 y=sample(frame,name,zoom)
 z,x=np.ogrid[z0:z0+s*h:s,x0:x0+s*w:s]
 return y,x,z
def colouring(y,scale):
 gz,gx=np.gradient(y,scale)
 factor=np.maximum(0,.326+.422*gx+.851*gz)/np.sqrt(1+gx*gx+gz*gz)
 return factor*sunlight(y,scale)
def eastern():
 y,x,z=terrain(ranges,'oakland',11)
 rng=np.random.default_rng(98337)
 W,H=ranges[-2:]
 ca,cr,twig=(noise(rng,k,W,H)for k in (16,6,1))
 # Leave the city edge continuous but wet the flats below the seawall.
 y=np.maximum(y-1.13,-6).astype('float32')
 y[y<-.4]=-5
 brightness=colouring(y,ranges[2])
 urban=(1-ramp(y+18*ca+8*cr,24,136))*(.885+.115*cr)
 tree=ramp(2*ca+cr-.003*y+.765*twig,-1.,1.)
 turf=paint([166,130,77],[52,77,69],tree)
 rgb=turf*(np.float32([.535,.62,.83])+np.float32([1.17,.865,.466])*brightness[:,:,None])
 city=paint([97,99,110],[220,190,158],np.clip(.48+.455*cr+.264*ca+.732*twig,0,1))
 rgb=rgb+(city-rgb)*urban[:,:,None]
 dust=np.clip(.418+.194*ramp(x,4500,23100)+.123*(1-ramp(y,18,398)),0,1)
 air=paint([136,157,184],[217,190,175],ramp(x+z*.111,5200,28000))
 rgb+=(air-rgb)*dust[:,:,None]
 rgb[y<0]=[115,132,148]
 colour('oakland',rgb,3)
 return {'bed':encode(y,ranges)}
def centre(p):
 c=Polygon(p).centroid
 return round(c.x,2),round(c.y,2)
def place():
 raw,x,z=terrain(islands,'estuary',14)
 X,Z,S,W,H=islands
 coast=[]
 routes=Image.new('L',(W,H));g=ImageDraw.Draw(routes)
 cover=Image.new('L',(W,H));area=ImageDraw.Draw(cover)
 land=Image.new('L',(W,H));rim=ImageDraw.Draw(land)
 piers=[];lots=[];bridge={}
 for id,t,p in records():
    if id in (432712476,432712477,432712478,432712479,236374789,237735191):bridge[id]=centre(p)
    if id==8921938:bridge[id]=p[::-1].round(2).tolist()
    if id in (236348361,237731428):bridge[id]=p
    pix=((p-[X,Z])/S).ravel().tolist()
    if id==29399800:
       coast=p;rim.polygon(pix,fill=255);continue
    if np.any(p[:,0]<X)or np.any(p[:,0]>=X+W*S)or np.any(p[:,1]<Z)or np.any(p[:,1]>=Z+H*S):continue
    if 'highway' in t and not any(k in t for k in ('tunnel','bridge')):
       q=t['highway'];w={'footway':1,'path':1,'track':1,'residential':4,'secondary':6,'motorway_link':7,'cycleway':1,'service':2}.get(q,3)
       g.line(pix,fill=146 if w<3 else 220,width=w,joint='curve')
    if t.get('landuse')in ('grass','forest','meadow') or t.get('natural')in ('wood','scrub'):
       area.polygon(pix,fill=255 if t.get('natural')=='wood' else 150)
    if t.get('man_made')=='pier' and len(p)>1:
       a=LineString(p)
       if not a.is_ring and a.length>11:
          piers.append(np.rint(p[[0,-1]]).astype(int).ravel().tolist())
    if 'bridge:support' not in t and t.get('building') not in (None,'no','roof') and len(p)>3:
       poly=Polygon(p).buffer(0)
       if not poly.is_valid or poly.area<69 or poly.geom_type!='Polygon':continue
       box=poly.minimum_rotated_rectangle
       a,b,c=np.asarray(box.exterior.coords)[:3];u,v=b-a,c-b
       w,d=np.linalg.norm(u),np.linalg.norm(v)
       if w*d<66:continue
       ang=math.atan2(u[1],u[0])
       h=float(re.match('[0-9.]+',t.get('height','0'))[0])if re.match('[0-9.]+',t.get('height','0'))else 0
       if h<2:
          count=t.get('building:levels','')
          h=int(count)*3.4 if count.isdigit()else 7.8 if w*d>435 else 5.6
       lots.append([round(box.centroid.x),round(box.centroid.y),round(w,1),round(d,1),round(ang,3),round(h,1)])
       g.polygon(pix,fill=199)
 water=np.asarray(land)==0
 # DEM samples at this scale average the waterline down into the bay.
 y=np.maximum(raw-.35,1.87).astype('float32');y[water]=-4
 rng=np.random.default_rng(87748)
 ca,cr,tree,twig=(noise(rng,k,W,H)for k in (54,18,4,1))
 road=np.asarray(routes,'float32')/255.
 high=np.clip(.85*ramp(y+ca*8,5,33)+np.asarray(cover,'float32')/255.,0,1)
 lush=np.clip(high+.687*ca+.77*cr+.516*tree-.134,0,1)*(1-road)
 # Randomize the sun-facing and shaded tips at the edge of the canopy.
 treeform=np.maximum(0,lush+tree*.35+twig*.23)
 texture=np.maximum(y+(3.62+tree+twig)*treeform,y)
 bright=colouring(texture,2)
 grass=paint([90,100,78],[183,144,103],np.clip(.421+.431*ca-.178*cr+.453*tree+.447*twig,0,1))
 forest=paint([34,56,54],[113,120,71],np.clip(.312+.312*ca+.34*cr+.616*tree+.338*twig,0,1))
 paving=paint([112,111,108],[193,182,156],np.clip(.442+.487*twig+.32*cr,0,1))
 rgb=grass+(forest-grass)*lush[:,:,None]
 rock=(1-ramp(y+cr,2.,3.72))*ramp(z,-3090,-2730)
 rgb+=(paving*.691-rgb)*rock[:,:,None]
 rgb+=(paving-rgb)*road[:,:,None]
 rgb*=np.float32([.58,.63,.746])+np.float32([1.077,.93,.501])*bright[:,:,None]
 rgb+=np.float32([14,16,13])
 air=.222+.04*(1-ramp(y,0,80))
 rgb+=(np.float32([149,169,194])-rgb)*air[:,:,None]
 rgb[water]=[84,97,112]

 west=[bridge[i] for i in (432712476,432712477,236374789,432712478,432712479)]
 lanes=[bridge[237731428],bridge[236348361][::-1]]
 # Construct a centerline on the bridge deck by averaging the two
 # carriageways, which have different numbers of control points.
 a,b=map(LineString,lanes)
 east=[]
 for u in np.linspace(0,1,130):
    q=b.interpolate(u,normalized=True)
    r=a.interpolate(a.project(q))
    east.append([(q.x+r.x)/2,(q.y+r.y)/2])
 east=LineString([[4211,-2253],[4352,-2373],[4468,-2464],[4576,-2538]]+east)
 eastern=np.asarray(east.simplify(1.1).coords).round(2).tolist()
 print(len(lots),'island buildings,',len(piers),'piers,',len(eastern),'bridge sections,',west)
 print('East suspension',bridge[237735191],eastern[:8])
 # The alpha channel covers a second, wider area. It holds a chart of
 # bridge shadows and the drop in sky light near the island and piers.
 scale=np.array([W/7936,H/6656])
 offset=np.array([1200,-5312])
 chart=Image.new('L',(W,H));p=ImageDraw.Draw(chart)
 def chartpos(locs):return ((np.array(locs)-offset)*scale)
 p.polygon(chartpos(coast).ravel().tolist(),fill=189)
 for line in [bridge[8921938],eastern]:
    l=chartpos(line)
    # Project through the same low sun used for the cab.
    drop=np.maximum(.21,np.minimum(1.,1-(np.asarray(line)[:,0]-5193)/2800))
    cast=l+drop[:,None]*scale*np.array([87,179])
    p.line(l.ravel().tolist(),fill=63,width=8)
    p.line(cast.ravel().tolist(),fill=179,width=6)
 for loc in west+[bridge[237735191]]:
    l=chartpos([loc])[0]
    p.ellipse([*(l-[4,8]),*(l+[4,8])],fill=255)
    p.line([*l,*(l+scale*[197,415])],fill=107,width=4)
 blurred=np.float32(chart.filter(ImageFilter.GaussianBlur(1.3)))
 halo=np.float32(chart.filter(ImageFilter.GaussianBlur(7.4)))
 long=np.float32(chart.filter(ImageFilter.GaussianBlur(21)))
 shadow=np.clip(np.rint((.516*blurred+.316*halo+.4*long)/5)*5,0,255)
 colour('estuary',rgb,3,shadow)
 return {'bed':encode(texture,islands),'lots':lots,'quays':piers,'towers':west,
         'tower':bridge[237735191],'approaches':bridge[8921938],'skyway':eastern}
def bake():
 d=json.loads(src.read_text())
 d['estuary']=place()
 d['oakland']=eastern()
 save(root/'estuary.json' if '--stage' in sys.argv else src,json.dumps(d,separators=(',',':')).encode())
if __name__=='__main__':bake()
