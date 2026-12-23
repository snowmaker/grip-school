"""Active road centre lines in the wider east-facing view."""
import json
from pathlib import Path
def streets():
    p=Path('work/map/city-streets.geojson')
    if not p.exists():
        import requests
        r=requests.get('https://data.sf.gov/resource/3psu-pn9h.geojson',
             params={'$where':'date_dropped IS NULL AND within_box(line,37.812,-122.432,37.7775,-122.3884)',
                     '$select':'cnn,streetname,st_type,layer,classcode,line',
                     '$order':'cnn','$limit':20000},timeout=45)
        r.raise_for_status()
        lines=r.json()['features']
        assert 1000<len(lines)<20000,len(lines)
        p.with_suffix('.new').write_bytes(r.content);p.with_suffix('.new').replace(p)
    return json.loads(p.read_text())['features']
if __name__=='__main__':
    from collections import Counter
    groups=streets()
    print(len(groups),'segments')
    for field in ['layer','classcode','st_type']:
        print(Counter(n['properties'][field]for n in groups).most_common(12))

def additional():
    import requests
    places={
     'northeast':'37.80855,-122.4052,37.8009,-122.389',
     'downtownrow':'37.8013,-122.392,37.782,-122.384',
     'southmarket':'37.7827,-122.4275,37.7787,-122.393',
     'polkwest':'37.8073,-122.4285,37.7822,-122.4237'
    }
    for tag,bounds in places.items():
        p=Path('work/map/'+tag+'.geojson')
        if not p.exists():
            r=requests.get('https://data.sf.gov/resource/ynuv-fyni.geojson',
                  params={'$where':'within_box(shape,'+bounds+')',
                    '$select':'shape,sf16_bldgid,hgt_median_m,hgt_maxcm',
                    '$limit':15000},timeout=45)
            r.raise_for_status()
            features=r.json()['features']
            assert len(features)<15000
            p.with_suffix('.new').write_bytes(r.content);p.with_suffix('.new').replace(p)
        yield p
if __name__=='__main__':
    for p in additional():print(p,len(json.loads(p.read_text())['features']))
