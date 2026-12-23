"""Sample a low-resolution relief mesh and matching Bay geography, offline."""
from corridor import *
import json
file=root/'alcatraz.xml'
if not file.exists():
    import requests
    r=requests.get('https://api.openstreetmap.org/api/0.6/map',params={'bbox':'-122.427,37.8239,-122.41936,37.8292'},headers={'User-Agent':'GripSchool/1.0 offline classroom visualization'},timeout=55)
    r.raise_for_status()
    file.write_bytes(r.content)
doc=ET.parse(file).getroot()
loc={int(n.get('id')):xyz((float(n.get('lon')),float(n.get('lat')))) for n in doc.iterfind('node')}
w={}
for el in doc.iterfind('way'):
    a=np.array([loc[int(n.get('ref'))]for n in el.iterfind('nd')]);t={n.get('k'):n.get('v') for n in el.iterfind('tag')}
    if 'building'in t or t.get('natural')=='coastline' or 'man_made'in t or 'place'in t:
        w[el.get('id')]=(a,t)
        if t.get('name') or t.get('natural')=='coastline' or 'man_made'in t:
            print(el.get('id'),len(a),np.round(a.mean(0)),t.get('name',''),t.get('man_made',''),t.get('building',''),t.get('natural',''))
def demgrid(x0,z0,x1,z1,step,zoom):
    a=[x0,z0,step]
    w=round((x1-x0)/step)+1;h=round((z1-z0)/step)+1
    Y=[]
    for j in range(h):
        row=[]
        for i in range(w):
            x=x0+i*step;z=z0+j*step
            y=elevation(*ll((x,z)),zoom)
            row.append(round(max(y,-8)))
        Y.extend(row)
    print('region',x0,z0,w,h,min(Y),max(Y))
    return a+[w,h,Y]
spans=[
    (-16300,-19300,12400,-3200,180,10),
    (-7200,-10900,5600,-3650,80,11),
    (-6160,-3580,4000,600,70,12),
    (-910,-5060,-290,-4570,7,14),
]
out=dict(areas=[demgrid(*p)for p in spans])
out['island']={i:[np.rint(lll*10).astype(int).flatten().tolist(),t] for i,(lll,t)in w.items()}
(root/'bay-samples.json').write_text(json.dumps(out,separators=(',',':')))
# Strip usernames, metadata and unrelated tags before distribution.
clean={'areas':out['areas'],'shore':out['island']['295140461'][0],
 'roofs':[[int(i),a] for i,(a,t) in out['island'].items()if 'building'in t and len(a)>=8 and t.get('building')!='ruins']}
terrain=Path('data/bay.json');terrain.write_text(json.dumps(clean,separators=(',',':')))
