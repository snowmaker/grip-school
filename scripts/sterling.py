"""Extract the Hyde and Lombard recreation grounds from the local survey.
Run with PYTHONPATH=work/map-deps:scripts after scripts/fetch-map.py.
© OpenStreetMap contributors, ODbL 1.0, https://openstreetmap.org/copyright.
"""
import json
from corridor import xy, Path, np
layers = {
    'park': 93703754,
    'fence': 344176671,
    'club': 93703728,
    'line': 1164817496,
    'tennis': [846977292, 846977291, 1122862050, 1122862051],
    'practice': 344176672,
    'basketball': 93703698,
    'hedges': [1122951298, 1122951299, 1122951300, 1122951301, 1122951302],
    'footways': [420012048, 420012051, 420012053, 851729440, 851729442,
                  856208652, 1122861742, 1122861744, 1263585868, 1578126026],
    'steps': [47108593, 420012046, 856208651]
}
def compact(way):
    return np.rint(xy(way) * 10).astype(int).ravel().tolist()
def pack(value):
    return [compact(way) for way in value] if isinstance(value, list) else compact(value)
out = Path('src/sterling-survey.js')
with out.open('w') as data:
    data.write('// George Sterling Park · OSM contributors · ODbL · scripts/sterling.py\n')
    data.write('const sterlingSurvey={\n')
    for key,ids in layers.items():
        data.write(' '+key+':'+json.dumps(pack(ids), separators=(',', ':'))+',\n')
    data.write('};\n')
