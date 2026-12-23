"""Pacific Heights to the Marina. Render survey roofs in the near and
middle distance. Paint their shadows and the far roofs on the terrain.
Run with PYTHONPATH=work/map-deps:scripts OPENBLAS_NUM_THREADS=1.
"""
from pathlib import Path
import json,struct,base64
from collections import Counter
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from corridor import xyz
from horizon import src,save,sample,root,encode,sunlight,ramp,noise,smooth,convert
from pacific_sources import roofs,roads
from avenues import compiled
X,Z,S,W,H=frame=(-6790,-2920,5,1152,704)
cut=(-6160,-1190,-1900,270)

def uv(a):
    return np.rint((a-[X,Z])/S).astype(int).ravel().tolist()

def flow():
    sheet=Image.new('L',(W,H))
    pen=ImageDraw.Draw(sheet)
    streets=json.loads(roads().read_text())['features']
    for wide in [True,False]:
        for e in streets:
            if e['geometry'] is None:continue
            a=e['properties']
            p=xyz(e['geometry']['coordinates'])
            if p.ndim!=2 or len(p)<2:continue
            line=uv(p)
            main=a.get('classcode') in ('1','2','3')
            alley=a.get('st_type') in ('PL','ALY','LN','ROW')
            dx=3 if main else 1 if alley else 2
            pen.line(line,fill=100 if wide else 180 if not main else 227,width=dx+(2 if wide else 0))
    return np.asarray(sheet)

def footprint(a):
    d=np.diff(a,axis=0)
    x,y=d[np.argmax(d[:,0]**2+d[:,1]**2)]
    theta=np.arctan2(y,x)
    c,s=np.cos(theta),np.sin(theta)
    up=np.array([[c,-s],[s,c]])
    local=a@up
    low,high=local.min(axis=0),local.max(axis=0)
    p,q=(.5*(low+high))@up.T
    w,l=high-low
    if w<l:
        w,l=l,w
        theta+=np.pi*.5
    return p,q,w,l,theta

def districts():
    zbuf=Image.new('F',(W,H),0)
    pen=ImageDraw.Draw(zbuf)
    plots=[];seen=set()
    existing=json.loads(Path('data/backdrop.json').read_text())
    skip={(int(x),int(z))for x,z,*_ in existing if x<-1150}
    for source in roofs():
        for entry in json.loads(source.read_text())['features']:
            a=entry['properties'];gid=a['sf16_bldgid']
            if gid in seen or entry.get('geometry') is None:continue
            seen.add(gid)
            h=float(a.get('hgt_median_m')or 0.)or float(a.get('hgt_maxcm')or 0)*.01
            if not 2.91<h<149:continue
            for polygon in entry['geometry']['coordinates']:
                if not polygon:continue
                pts=xyz(polygon[0])
                if len(pts)<4:continue
                x,z,w,d,theta=footprint(pts)
                if x>=-1168 or z<-2735 or z>454 or d<3:continue
                pen.polygon(uv(pts),fill=h)
                if (round(x),round(z)) in skip:continue
                if x>-1268 and z<-2416:continue
                if x>-1310 and z>-2745:
                    # An overlapping data tile fills the western 190 m
                    # of the existing downtown mesh. Keep the old polygon.
                    continue
                if z<-2446 and x>-5400:continue
                if w*d<43 or w>211 or d>166:continue
                if x<-4950 and h<23 or x<-3610 and h<13 and w*d<295:continue
                if z>70 and (h<29 or x<-3350):continue
                # Thin fragments on the west edge are part of an adjacent
                # property's footprint. Only retain substantial roof planes.
                area=abs(np.sum(pts[:-1,0]*pts[1:,1]-pts[1:,0]*pts[:-1,1]))*.5
                shape=max(.686,min(.991,np.sqrt(area/(w*d))))
                plots.append((x,z,w*shape,d*shape,theta,h))
    print(len(plots),'roof volumes from',len(seen),'SF building IDs',flush=True)
    return np.array(zbuf),plots

def bake():
    bundle=json.loads(src.read_text())
    raw=sample(frame,'pacific')
    r=np.random.default_rng(1422467)
    road=flow()
    roof,plans=districts()
    ax=X+np.arange(W,dtype=np.float32)[None,:]*S
    az=Z+np.arange(H,dtype=np.float32)[:,None]*S
    # The 70 m city survey continues south of the playable line. Blend
    # its border, then slip below the meshes on the other three edges.
    x0,x1,z0,z1=cut
    ox,oz,k,w,h,elev=bundle['areas'][2]
    u,v=np.clip((ax-ox)/k,0,w-1.001),np.clip((az-oz)/k,0,h-1.001)
    i,j=np.int32(u),np.int32(v)
    u-=i;v-=j
    base=np.asarray(elev,dtype=np.float32).reshape(h,w)
    base=np.where(base<2,-6,base-.81)
    edge=(base[j,i]*(1-u)+base[j,i+1]*u)*(1-v)+(base[j+1,i]*(1-u)+base[j+1,i+1]*u)*v
    street=np.maximum(1.06,raw-.83)
    clearance=np.minimum(x1-ax,z1-az)
    outer=ramp(clearance,0,61)
    fit=street*outer+(edge-ramp(-clearance,0,22)*5.)*(1-outer)
    terrain=fit.copy()
    terrain[ax.repeat(H,0)>-1134]=-4
    # Preserve the OSM shore, harbours and wooded edge of the Presidio.
    # A narrow overlap along the slope prevents daylight in the joint.
    coast=-2051-228*ramp(ax,-5650,-3800)+37*noise(r,7,W,H)
    terrain-=18*(1-ramp(az-coast,-10,137))
    terrain[az<coast]=-4
    terrain-=ramp(z0-az,0,188)*ramp(-ax,3530,4340)*8.5
    # The DEM does not include buildings. Bake shadowing from every
    # footprint, even the roofs near the horizon drawn only on the ground.
    mass=smooth(roof,6)
    margin=ramp(mass,2.5,6.5)
    medium,patch,grain=[noise(r,k,W,H)for k in (22,5,1)]
    green=(road<21)&(roof<1)
    crowns=green*ramp(.47*medium+.51*patch+.134*grain,-.26,.25)*(1-margin*.686)
    plots,avenues=compiled()
    trees=Image.new('F',(W,H),0.)
    spots=ImageDraw.Draw(trees)
    for x,z,height,shape in plots:
        if x<X or x>X+W*S:continue
        i,j=round((x-X)/S),round((z-Z)/S)
        radius=max(1,round(.32*height/S))
        spots.ellipse((i-radius,j-radius,i+radius,j+radius),fill=height)
    wood=np.array(trees)
    height=fit+np.maximum(roof,np.maximum(crowns*11.77,wood))
    terrain+=crowns*(4.423+grain*3.2)*ramp(terrain,1.,8.)
    den=np.where(terrain<0,-4,terrain)
    shadow=sunlight(height,S)
    softened=smooth(shadow,2)
    ny,nx=np.gradient(smooth(height,2),S)
    light=(.422*nx+.851*ny+.326)/np.sqrt(1.+nx*nx+ny*ny)
    wall=np.clip(light,.0,.98)
    selected=(road>=113)
    pigment=np.zeros((H,W,3),np.float32)
    pigment[:]=[151,141,132]
    pigment[road==100]=[172,163,156]
    pigment[selected]=[102,100,97]
    pigment[roof>1]=[164,150,137]
    pigment[green]=[121,124,91]
    forest=np.zeros_like(pigment);forest[:]=[49,71,53]
    pigment+=(forest-pigment)*crowns[:,:,None]
    pigment+=((grain*34+patch*21+medium*19)[:,:,None])
    irradiance=.573+.272*shadow+.432*wall+.095*softened
    rgb=pigment*irradiance[:,:,None]
    rgb[:,:,[1,2]]+=(1-shadow[:,:,None])*[5.3,12.93]
    rgb[selected]*=[.958,.947,.915]
    rgb-=smooth(wood,1)[:,:,None]*.879
    dist=np.hypot(ax+721,az+1750)
    fog=.039+.092*ramp(dist,364,2294)+.23*ramp(dist,2400,5700)
    rgb+=([171,177,190]-rgb)*fog[:,:,None]
    rgb[den<0]=[116,120,124]
    Image.fromarray(np.uint8(np.clip(rgb,0,255))).save(root/'pacific-check.jpg',quality=90)
    sheet=np.full((H,W,4),255,np.uint8)
    for j in range(0,H,96):
        slab=slice(j,j+96)
        sheet[slab,:,:3]=np.clip(np.round(convert(rgb[slab])/6)*6,0,255).astype(np.uint8)
    save(root/'pacific.raw',sheet.tobytes())
    shapes=bytearray();count=Counter()
    for x,z,w,d,theta,h in sorted(plans,key=lambda o:(int(o[0]//347),int(o[1]//318))):
        if x<X+3 or z<Z+3:continue
        j,l=round((x-X)/S),round((z-Z)/S)
        y=max(1.5,float(fit[l,j]+.55))
        # Primary roof ridge, pitch of the property, lit edge and grade.
        tint=round(np.clip(.51+.39*shadow[l,j]+.084*wall[l,j],.41,1.)*255)
        block=min(round(255*(theta%np.pi)/np.pi),255)
        shapes+=struct.pack('<hhHHBBHB',round(x*2),round(z*2),round(w*4),round(d*4),block,
                     min(255,round(h*1.5)),round(y*5),tint)
        count[round(-x//1000)]+=1
    bundle['pacific']={'trees':avenues,'bed':encode(den,frame),'rows':base64.b64encode(shapes).decode(),'cut':cut}
    print(len(shapes)//13,'footprints;',count,'raster',den.shape,'height',float(den.max()),flush=True)
    save(src,json.dumps(bundle,separators=(',',':')).encode())

if __name__=='__main__':bake()
