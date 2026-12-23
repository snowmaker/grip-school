"""Verify the signal inventory using local OSM extracts or the offline subset.
Use --extract with the original two XML files to refresh the subset and JSON.
Only nodes shared by both intersecting named roads count.
"""
from pathlib import Path
import json
import xml.etree.ElementTree as ET
from collections import defaultdict
from argparse import ArgumentParser

parser = ArgumentParser(description=__doc__)
parser.add_argument('--extract', action='store_true')
args = parser.parse_args()
base = Path(__file__).resolve().parents[1]
locations = {
    'powell': [('Powell', 'Geary'), ('Powell', 'Post'), ('Powell', 'Sutter')],
    'russian': [('Hyde', 'Vallejo')],
}
inventory = base / 'data/signal-nodes.json'

source = base / 'work/map'
subset = base / 'data/signals'

def crossings(directory, name, pairs):
    xml = ET.parse(directory / (name + '.osm'))
    nodes = {node.get('id'): node for node in xml.iter('node')
             if node.find('tag[@k="highway"][@v="traffic_signals"]') is not None}
    # Several fragments of one street can end on a single signal node.
    # Check all fragments, including the direction of each one-way.
    longitude = {n.get('id'): float(n.get('lon')) for n in xml.iter('node')}
    directions = defaultdict(set)
    cross_names = {cross + ' Street' for _, cross in pairs}
    roads = defaultdict(dict)
    for way in xml.iter('way'):
        street = way.find("tag[@k='name']")
        if street is None or way.find("tag[@k='highway']") is None:
            continue
        for pt in way.iter('nd'):
            if pt.get('ref') in nodes:
                key, label = pt.get('ref'), street.get('v')
                roads[key][label] = int(way.get('id'))
                if label not in cross_names:
                    continue
                flow = way.find('tag[@k="oneway"]')
                side = 0
                if flow is not None and flow.get('v') in ('yes', 'true', '1', '-1'):
                    refs = [p.get('ref') for p in way.iter('nd')]
                    side = 1 if longitude[refs[0]] > longitude[refs[-1]] else -1
                    if flow.get('v') == '-1':
                        side = -side
                directions[key, label].add(side)
    for main, cross in pairs:
        names = [main + ' Street', cross + ' Street']
        matches = [key for key in roads if all(n in roads[key] for n in names)]
        assert len(matches) == 1, (main, cross, matches)
        key, = matches
        node = nodes[key]
        side, = directions[key, names[1]]
        yield dict(street=main, cross=cross, highway='traffic_signals', node=int(key),
                   lat=float(node.get('lat')), lon=float(node.get('lon')),
                   ways={n:roads[key][n] for n in names}, source=name+'.osm',
                   flow={1:'west', -1:'east', 0:'both'}[side])

def collect(directory):
    return [item for name, pairs in locations.items() for item in crossings(directory, name, pairs)]

def save_subset(name, records):
    # Preserve the surveyed ways on both sides of each light, with their
    # original node order and coordinates. Omit extraneous editor metadata.
    doc = ET.parse(source / (name + '.osm'))
    root = ET.Element('osm', version='0.6', generator='Grip School signal survey',
                      copyright='OpenStreetMap contributors',
                      attribution='https://www.openstreetmap.org/copyright',
                      license='https://opendatacommons.org/licenses/odbl/1-0/')
    signals = {str(r['node']): set(r['ways']) for r in records if r['source'] == name + '.osm'}
    ways, refs = [], set()
    for obj in doc.iter('way'):
        label = obj.find("tag[@k='name']")
        if label is None or obj.find("tag[@k='highway']") is None:
            continue
        path = [n.get('ref') for n in obj.iter('nd')]
        if any(label.get('v') in signals.get(key, ()) for key in path):
            refs.update(path)
            ways.append(obj)
    for obj in doc.iter('node'):
        if obj.get('id') not in refs:
            continue
        node = ET.SubElement(root, 'node', {k:obj.get(k) for k in ('id','lat','lon')})
        tag = obj.find("tag[@k='highway'][@v='traffic_signals']")
        if tag is not None:
            ET.SubElement(node, 'tag', tag.attrib)
    for obj in ways:
        way = ET.SubElement(root, 'way', id=obj.get('id'))
        for element in obj:
            if element.tag == 'nd' or element.get('k') in ('name','highway','oneway'):
                ET.SubElement(way, element.tag, element.attrib)
    ET.indent(root)
    ET.ElementTree(root).write(subset / (name + '.osm'), encoding='utf-8', xml_declaration=True)

if args.extract:
    result = collect(source)
    subset.mkdir(exist_ok=True)
    for name in locations:
        save_subset(name, result)
    assert result == collect(subset)
    inventory.write_text(json.dumps(result,indent=2)+'\n')
result = json.loads(inventory.read_text())
if all((source / (name+'.osm')).exists() for name in locations):
    assert result == collect(source)
    print('Verified against local OpenStreetMap XML')
assert result == collect(subset)
print('Verified against the archived crossing nodes and ways')
assert [(p['street'],p['cross']) for p in result] == sum(locations.values(), [])
assert len(set(p['node'] for p in result)) == 4
for p in result:
    assert p['highway'] == 'traffic_signals'
    assert p['flow'] in ('west', 'east', 'both')
    assert set(p['ways']) == {p['street']+' Street',p['cross']+' Street'}
    assert len(set(p['ways'].values())) == 2
    print(f"{p['street']} & {p['cross']}  https://www.openstreetmap.org/node/{p['node']}")
