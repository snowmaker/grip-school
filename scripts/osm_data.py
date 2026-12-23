"""Collect only OSM geometries and public attributes used for the scene."""
from pathlib import Path
import xml.etree.ElementTree as ET
from collections import Counter
from math import *
import numpy as np
import shapely as sh
from shapely.geometry import LineString, Point, Polygon
root=Path('work/map')
nodes={};ways={};relations={};stops=[]; trees=[]
for path in sorted(root.glob('*.osm')):
    doc=ET.parse(path).getroot()
    def tags(el):return {t.get('k'):t.get('v') for t in el.iterfind('tag')}
    for n in doc.iterfind('node'):
        tag=tags(n); i=int(n.get('id')); nodes[i]=[float(n.get('lon')),float(n.get('lat'))]
        if 'railway' in tag or 'public_transport' in tag:stops.append((i,tag))
        if tag.get('natural')=='tree':trees.append(i)
    for w in doc.iterfind('way'):
        ways[int(w.get('id'))]=([int(n.get('ref'))for n in w.iterfind('nd')],tags(w))
    for r in doc.iterfind('relation'):
        tg=tags(r)
        if 'route' in tg or 'building' in tg:relations[int(r.get('id'))]=([(int(n.get('ref')),n.get('role'))for n in r.iterfind('member') if n.get('type')=='way'],tg)
def coords(i):
    return np.asarray([nodes[j]for j in ways[i][0] if j in nodes])
if __name__=='__main__':
    print(len(nodes),len(ways),sum('building'in t for nd,t in ways.values()),len(trees))
    print('routes',[(i,t.get('name'),len(a))for i,(a,t)in relations.items() if t.get('route')=='tram' and ('Powell' in t.get('name','') or 'Hyde' in t.get('name',''))])
    for i,(ns,t)in ways.items():
        if t.get('railway') in ['tram','turntable'] and t.get('gauge')!='1435':
            a=coords(i)
            print(i,len(ns),ns[0],ns[-1],a[0].round(5),a[-1].round(5),t.get('railway'),t.get('service',''),t.get('name',''))
