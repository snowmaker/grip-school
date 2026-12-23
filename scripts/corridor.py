from osm_data import *
from elevation import elevation
from pyproj import Transformer
ORIGIN=Polygon(coords(197974389)).centroid
TERMINAL=Polygon(coords(197979144)).centroid
utm=Transformer.from_crs('EPSG:4326','EPSG:32610',always_xy=True)
zero=np.array(utm.transform(ORIGIN.x,ORIGIN.y))
def ut(coords):return np.asarray(utm.transform(*np.asarray(coords).T)).T-zero
north=ut(nodes[3984010666]);north/=np.linalg.norm(north)
right=np.array([north[1],-north[0]])
basis=np.array([right,-north]).T
def xyz(coords):return ut(coords)@basis
def ll(p):
  return utm.transform(*(zero+np.asarray(p)@basis.T),direction='INVERSE')
def xy(i):return xyz(coords(i))
ids=[680987100]+[i for i,role in relations[1959009][0]if not role]+[775883285,680987101]
track=[(0.,0.)]
for i in ids:
 for p in xy(i):
    if np.linalg.norm(p-track[-1])>.04:track.append(tuple(p))
track.append(tuple(xyz(TERMINAL.coords[0])))
route=LineString(track)
streetNames="Market|Ellis|O'Farrell|Geary|Post|Sutter|Bush|Pine|California|Sacramento|Clay|Washington|Jackson|Mason|Taylor|Jones|Leavenworth|Hyde|Pacific|Broadway|Vallejo|Green|Union|Filbert|Greenwich|Lombard|Chestnut|Francisco|Bay|North Point|Beach".split('|')
cross={n:[] for n in streetNames}
streets=[]
for i,(ns,t)in ways.items():
 if t.get('highway') in ('motorway','trunk','primary','secondary','tertiary','residential','unclassified','pedestrian','living_street','service') and 'name'in t:
    name=t['name'].replace(' Street','').replace(' Avenue','')
    ls=LineString(xy(i))
    streets.append((name,ls,t.get('highway')))
    if name in cross and name!='Market' and ls.distance(route)<12:
        from shapely.ops import nearest_points
        pt=nearest_points(route,ls)[0]
        cross[name].append((route.project(pt),ls.distance(route),i))
positions=[0]
for n in streetNames[1:]:
 c=sorted(cross[n], key=lambda item:item[1])
 if not c:print('Missing '+n);positions.append(-1);continue
 if n=='Jackson':x=(1221.55,0,0)
 elif n=='Hyde':x=(1947.6,0,0)
 elif n=='Broadway':x=(2148.2,0,0)
 else:x=c[0]
 positions.append(round(x[0],2))
if __name__=='__main__':
 print('length',route.length,'north',north,'terminal',track[-1])
 for n,d in zip(streetNames,positions):
    p=route.interpolate(d)
    print('%11s %7.1f  %7.1f %7.1f %6.1f'%(n,d,p.x,p.y,elevation(*ll([p.x,p.y]))),[(round(c[0],1),round(c[1],1))for c in sorted(cross[n])[:4]])
 print('start',np.round(track[:4],2),'end',np.round(track[-8:],2))
