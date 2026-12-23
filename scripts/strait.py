"""Bring both Golden Gate tower surveys into the same frame as Powell."""
from pathlib import Path
from horizon import save,survey
from corridor import xyz
import json,numpy as np
from collections import Counter

def load():
    doc=survey('gate','-122.483,37.804,-122.473,37.836')
    coords={int(n.get('id')):(float(n.get('lon')),float(n.get('lat')))for n in doc.iterfind('node')}
    shapes={}
    for w in doc.iterfind('way'):
        tags={n.get('k'):n.get('v')for n in w.iterfind('tag')}
        if 'bridge:support' not in tags:continue
        a=xyz([coords[int(n.get('ref'))]for n in w.iterfind('nd')])
        if np.array_equal(a[0],a[-1]):a=a[:-1]
        shapes[int(w.get('id'))]=(a,tags)
    A,B=[shapes[i][0].mean(axis=0)for i in [1329971884,1330832681]]
    axis=(B-A)/np.linalg.norm(B-A)
    print('Centers',A.round(3),B.round(3),'main span',np.linalg.norm(B-A))
    assert 1279<np.linalg.norm(B-A)<1281
    towers=[[],[]]
    for way,(p,t) in shapes.items():
        c=p.mean(axis=0)
        d=[np.linalg.norm(c-a) for a in [A,B]]
        if min(d)>23:continue
        k=int(d[1]<d[0])
        z=float(t.get('min_height',0))
        h=float(t.get('height',0))
        if h<=z:continue
        towers[k].append([way,z,h,np.rint(p*100).astype(int).ravel().tolist()])
    print('Tower elements',list(map(len,towers)),[Counter(k[2]for k in t) for t in towers])
    for t in towers:assert len(t)>=18
    return dict(south=A.round(3).tolist(),north=B.round(3).tolist(),towers=towers)
if __name__=='__main__':
    import sys
    src=Path('data/bay.json')
    bundle=json.loads(src.read_text())
    bundle['gate']=load()
    payload=json.dumps(bundle,separators=(',',':')).encode()
    save('work/surfaces/bay-gate.json',payload)
    if '--stage' not in sys.argv:save(src,payload)
