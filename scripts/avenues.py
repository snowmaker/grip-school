"""Compress the street tree census to a 1 m grid in the west and north.
Only the position and crown description are shipped. No address records.
"""
from pathlib import Path
import requests,json,base64,struct,math
import numpy as np
from corridor import xyz
from shapely.geometry import Point
from corridor import route
from horizon import src,save
from collections import Counter
def inventory():
    root=Path('work/map')
    for edge,other in [(-122.471,-122.439),(-122.439,-122.418),(-122.418,-122.394)]:
        box=f"latitude between 37.771 and 37.81 AND longitude between {edge} and {other}"
        file=root/f"avenue{edge}.json"
        if not file.exists():
            req=requests.get('https://data.sf.gov/resource/tkzw-k3nq.json',
               params={'$select':'treeid,longitude,latitude,planttype,mapdbh,species,legalstatus',
                '$where':box+" AND planttype='Tree'",'$limit':49999,'$order':'treeid'},timeout=65)
            req.raise_for_status()
            assert 200<len(req.json())<49999
            file.with_suffix('.new').write_bytes(req.content)
            file.with_suffix('.new').replace(file)
        yield from json.loads(file.read_text())
if __name__=='__main__':
    entries=list(inventory())
    print(len(entries),'recorded trees',Counter(a.get('legalstatus') for a in entries))
    print(Counter(a.get('species')for a in entries).most_common(8))

def layout():
    entries=list(inventory())
    coords=xyz([(float(p['longitude']),float(p['latitude']))for p in entries])
    seen=set()
    rng=np.random.default_rng(942136)
    for (x,z),tree in zip(coords,entries):
        # The player streets have hero trees and explicit clearance tests.
        # Keep the coastline and the planted Coit Tower study independent.
        x,z=round(x),round(z)
        if not(-4080<=x<=1415 and -2415<z<61):continue
        if x>383 and z<-2200:continue
        if 280<x<770 and -2180<z<-1690:continue
        species=tree.get('species','')
        if any(s in species.lower()for s in ('vacant','stump','basin','palm')):continue
        group=(x//4,z//4)
        if group in seen:continue
        if route.distance(Point(x,z))<178:continue
        mm=tree.get('mapdbh')
        try:
            dbh=float(mm)
        except (ValueError,TypeError):
            dbh=10
        height=round(2.9+math.sqrt(max(dbh,2))*1.91+rng.uniform(-1.27,1.7))
        if x<-2290 and height<11:continue
        if x<-2900 and height<13:continue
        if height<9 and rng.uniform()<.37:continue
        width=rng.choice([0,3,5,7])if species.startswith(('Ficus','Platanus')) else rng.choice([2,6])if species.startswith(('Pinus','Cupressus')) else rng.choice([0,1,3,4,5,7])
        seen.add(group)
        yield x,z,min(20,max(4,height)),int(width)

def compiled():
    plots=sorted(layout(),key=lambda a:(a[0]//354,a[1]//342))
    records=bytearray()
    for x,z,h,i in plots:
        records+=struct.pack('<hhB',x,z,h*8+i)
    print(len(plots),'tree crowns with street coordinates',len(records),'bytes',flush=True)
    return plots,base64.b64encode(records).decode('ascii')
