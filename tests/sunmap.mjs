import {packaged} from './packaged.mjs';
// Compare the baked projection to daylight rays without the view cull.
// The moving shadow camera hides the projection in the near field.
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {stage} from './stage.mjs';
const {cityLight,THREE,sectors,skyU,distantCity,pioneerHomes,coitLandmark,worldMaterial,curtainMaterial,districtSkin,P}=
 stage('cityLight,THREE,skyU,distantCity,pioneerHomes,coitLandmark,worldMaterial,curtainMaterial,districtSkin');
const {across:u,high:v,centre:o,size:dim,scale:k}=cityLight;
const axis=skyU.sun.value.clone().multiplyScalar(400);
axis.y+=42;axis.normalize();
assert(Math.abs(u.dot(axis))<1e-7&&Math.abs(v.dot(axis))<1e-7&&Math.abs(u.dot(v))<1e-7);
assert(worldMaterial.customProgramCacheKey().includes('district shading'));
assert(curtainMaterial.customProgramCacheKey().includes('district shading'));
assert(!districtSkin.customProgramCacheKey().includes('district shading'),'double shading outer street texture');
const entry=JSON.parse(readFileSync('data/fleet.json')).surfaces.find(e=>e.id==='sunmap');
const depth=gunzipSync(readFileSync(packaged(entry.path)));
assert.equal(entry.width,dim.x);assert.equal(entry.height,dim.y);
let edges=0,lit=0;
for(let i=0;i<depth.length;i+=4){
   if(depth[i]!==0)lit++;
   if((i/4)%dim.x>=dim.x-2||i+8*dim.x>=depth.length)continue;
   if(depth[i]!==depth[i+1])edges++;
   assert.equal(depth[i+4],depth[i+1]);
   assert.equal(depth[i+dim.x*4],depth[i+2]);
}
assert(lit>1e6&&edges>60000);
const ray=new THREE.Raycaster(),origin=new THREE.Vector3();
const shells=sectors.map(s=>s.mesh).filter(m=>m.userData.photoRadius||m.parent===distantCity||m.userData.prop==='Chestnut 1000');
const sources=Array.from(new Set([...shells,...pioneerHomes.plots,coitLandmark.shaftMesh]));
let hit=0,miss=0,interpolated=0;
function project(x,y,z){
   origin.set(x,y,z);
   ray.set(origin,axis);
   const s=(origin.dot(u)-o.x)*k.x-.5,t=(origin.dot(v)-o.y)*k.y-.5;
   const i=4*(Math.floor(t)*dim.x+Math.floor(s));
   assert(s>0&&s<dim.x-1&&t>0&&t<dim.y-1,'road outside chart');
   const h=depth.subarray(i,i+4);
   // At antialiased edges neighboring rays legitimately disagree.
   const clear=h.every(v=>v<=(y+1.45)*.8);
   const dark=h.every(v=>v>(y+3.21)*.8);
   if(!clear&&!dark){interpolated++;return;}
   const shadow=sources.some(m=>ray.ray.intersectsSphere(m.geometry.boundingSphere)&&ray.intersectObject(m,false).length>0);
   if(shadow===dark)hit++;else miss++;
}
for(let s=20;s<3200;s+=13.2){
   const p=P(s);project(p.x,p.y+1,p.z);
}
assert(hit>123&&miss<.05*hit,JSON.stringify({hit,miss}));
console.log(lit,'samples on walls and roofs.',hit,'route rays agree,',miss,'differ,',interpolated,'soft edges');
