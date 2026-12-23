// Verify that the swept car envelope has clear space through every mapped building.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
const map=JSON.parse(readFileSync('data/city.json'));
const {P}=rig();
const paths=map.buildings.filter(b=>b[2]<15).map(([id,s,d,h,n,k,...a])=>({id,s,a:a.map(q=>q*.1)}));
function distance(p,a){
 let best=Infinity;
 for(let j=0;j<a.length;j+=2){
   const dx=a[(j+2)%a.length]-a[j],dz=a[(j+3)%a.length]-a[j+1];
   const x=p.x-a[j],z=p.z-a[j+1];
   const t=Math.max(0,Math.min(1,(dx*x+dz*z)/((dx*dx+dz*dz)||1)));
   best=Math.min(best,(x-dx*t)**2+(z-dz*t)**2);
 }
 return Math.sqrt(best);
}
let closest={clearance:Infinity},minRadius=Infinity;
for(let d=0;d<map.turn;d+=1){
 const p=P(d),a=P(d-3),b=P(d+3);
 minRadius=Math.min(minRadius,6/Math.abs(a.th-b.th));
 for(const row of paths){
   if(Math.abs(row.s-d)>90)continue;
   const raw=distance(p,row.a),clearance=raw-1.33;
   if(clearance<closest.clearance)closest={clearance,s:d,id:row.id};
 }
}
assert(closest.clearance>1.15,'car shell would clip '+JSON.stringify(closest));
console.log('Minimum static clearance to building footprint',closest.clearance.toFixed(2),'m at',closest.s,'m');
console.log('Tightest radius across a 6 m truck span',minRadius.toFixed(2),'m');
