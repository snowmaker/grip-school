"""Optional, small one-time extracts. The normal HTML build is entirely offline."""
import requests, time
from pathlib import Path
from xml.etree import ElementTree as ET
root=Path('work/map');root.mkdir(parents=True,exist_ok=True)
# City blocks adjoining the two cable corridors and the connecting street. One request at a time.
bounds={
    'powell':(-122.41200,37.78235,-122.40549,37.79001),
    'nob':(-122.4134,37.78995,-122.40599,37.79685),
    'jackson':(-122.4198,37.79325,-122.41335,37.79748),
    'russian':(-122.42150,37.79746,-122.41499,37.80006),
    'hyde':(-122.422,37.800,-122.416,37.805),
    'beach':(-122.42285,37.80495,-122.4165,37.80780)
}
for name,box in bounds.items():
 target=root/(name+'.osm')
 if target.exists():continue
 address='https://api.openstreetmap.org/api/0.6/map'
 result=requests.get(address,params={'bbox':','.join(map(str,box))},headers={'User-Agent':'GripSchool/1.0 offline classroom visualization'},timeout=65)
 result.raise_for_status()
 doc=ET.fromstring(result.content)
 assert doc.tag=='osm' and len(doc)>350,name
 print(name,len(doc),len(result.content),flush=True);target.write_bytes(result.content)
 time.sleep(2)
# Supplement missing heights from SF's 2016 LiDAR roof measurements.
target=root/'roofs.geojson'
if not target.exists():
 r=requests.get('https://data.sf.gov/resource/ynuv-fyni.geojson',params={'$where':'within_box(shape, 37.8085, -122.424, 37.782, -122.4045)','$limit':16000,'$select':'shape,sf16_bldgid,hgt_median_m,gnd_mediancm,hgt_maxcm,peak_1st_m'},timeout=90)
 r.raise_for_status()
 print(len(r.json()['features']),'DataSF roof samples')
 target.write_bytes(r.content)
# A narrow additional strip, seen down the California Street tracks.
target=root/'downtown.geojson'
if not target.exists():
 r=requests.get('https://data.sf.gov/resource/ynuv-fyni.geojson',params={'$where':'within_box(shape, 37.8016, -122.40565, 37.782, -122.3904)','$limit':12000,'$select':'shape,sf16_bldgid,hgt_median_m,hgt_maxcm'},timeout=90)
 r.raise_for_status()
 count=len(r.json()['features'])
 assert 250 < count < 12000, count
 print(count,'DataSF downtown roof samples')
 target.write_bytes(r.content)
