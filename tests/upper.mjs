// Check the selected cross streets after making all the buildings. Both
// curtain geometry and signs use the same position as the parent parcel.
import {stage} from './stage.mjs';
import assert from 'node:assert/strict';
const {ST,P,crossShops,upperFaces,sectors,roomGlass,fasciaSkin,wallFinishes}=stage(
   'crossShops,upperFaces,roomGlass,fasciaSkin,wallFinishes');
const centre=P(ST.Broadway);
const business=crossShops.filter(q=>Math.abs(q.x-centre.x)<130&&Math.abs(q.z-centre.z)<54);
const repeated=[];
for(let i=0;i<business.length;i++){
 const a=business[i];
 for(const b of business.slice(i+1)){
   const d=Math.hypot(a.x-b.x,a.z-b.z);
   if(d<48&&a.id===b.id&&!(a.main&&b.main))
     repeated.push([a.id,Math.round(d),Math.round(a.x),Math.round(a.z),Math.round(b.x),Math.round(b.z)]);
 }
}
console.log(upperFaces,crossShops.length,'units,',business.length,'around Broadway, repeats',JSON.stringify(repeated.slice(0,6)));
assert(upperFaces.bays>=5&&upperFaces.rooms>440&&upperFaces.sashes>1000);
assert(business.length>=4);
assert(!repeated.length,'same close storefront twice on Broadway');
const mats=new Set([roomGlass,fasciaSkin,...[...wallFinishes.values()].map(a=>a.material)]);
let points=0,max=0;
for(const row of sectors)if(mats.has(row.mesh.material)){
   const {position:p,uv}=row.mesh.geometry.attributes;
   for(const a of [p.array,uv.array])assert(a.every(Number.isFinite));
   points+=p.count;max=Math.max(max,row.mesh.geometry.boundingSphere.radius);
}
assert(points>110000&&max<225);
console.log(points,'wall, glass and sign coordinates, maximum radius',max.toFixed(1),'m');
