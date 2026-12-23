"""Cache the city's public roof and road layers west of the corridor.
No on-demand requests from the game. Previously fetched tiles are reused.
"""
from pathlib import Path
import json, time
import requests
import os
from collections import Counter
root=Path('work/map')
def cache(key,resource,where,fields,order):
    file=root/(key+'.geojson')
    if not file.is_file() or file.stat().st_size<50:
        for attempt in range(3):
            try:
                r=requests.get('https://data.sf.gov/resource/'+resource+'.geojson',
                    params={'$where':where,'$select':fields,'$order':order,'$limit':25000},timeout=75)
                r.raise_for_status()
                features=r.json()['features']
                assert 40<len(features)<25000,(key,len(features))
                file.with_suffix('.new').write_bytes(r.content)
                file.with_suffix('.new').replace(file)
                break
            except (ValueError,requests.RequestException) as e:
                if attempt==2:raise
                print('retry',key,str(e)[:106],flush=True)
                time.sleep(2**attempt)
    return file
def roofs():
    for key,box in [
      ('lombard','37.811,-122.441,37.7895,-122.42'),
      ('heights','37.808,-122.462,37.786,-122.4396'),
      ('fillmore','37.791,-122.459,37.7715,-122.4185'),
      ('lake','37.807,-122.491,37.770,-122.4575')]:
        yield cache('western-'+key,'ynuv-fyni','within_box(shape,'+box+')',
           'shape,sf16_bldgid,hgt_median_m,hgt_maxcm','sf16_bldgid')
def roads():
    return cache('western-roads','3psu-pn9h',
           'date_dropped IS NULL AND within_box(line,37.8113,-122.491,37.7709,-122.418)',
           'cnn,streetname,st_type,layer,classcode,line','cnn')
if __name__=='__main__':
    root.mkdir(parents=True,exist_ok=True)
    for p in [roads(),*roofs()]:
        print(p,len(json.loads(p.read_text())['features']),flush=True)
