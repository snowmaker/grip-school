// Verify that small survey rings are culled once before the matching tall
// building is built and that both renderers can use the same facade sectors.
import {stage} from './stage.mjs';
import assert from 'node:assert/strict';
const {BAYDATA,FAR_ROOFS,coreLocations,skylineGroup,curtainMaterial,distantCity,sectors,THREE,scene,cullCity,P,ST}=
  stage('BAYDATA,FAR_ROOFS,coreLocations,skylineGroup,curtainMaterial,distantCity,THREE');
const {towers,omit}=BAYDATA.core;
assert.equal(coreLocations.size,towers.length);
assert(towers.length>=160);
assert.equal(new Set(omit).size,omit.length);
assert(omit.length>=160&&omit.every(i=>FAR_ROOFS[i]&&Number.isInteger(i)));
const profiles={24222973:['pyramid',260],431972186:['crown',326],445566153:['brace',244.4],
    288511106:['bays',226],1279505488:['drum',183],129142347:['steps',132.6]};
let bays=0;
for(const [id,x,y,z,h,floors,w,d,angle,ring] of towers){
   const {kind,mid,top,hi,lo,spans}=coreLocations.get(id);
   assert.deepEqual(mid,[x,y,z]);
   assert(Number.isFinite(hi+lo+angle+w+d)&&ring.length>=6&&ring.length%2===0);
   assert(h>=45&&floors>=1);
   assert(hi>=top-.51&&hi<=top+35&&lo<=y+5,id+' cut off at '+[lo,hi]+' instead of '+[y,top]);
   if(profiles[id])assert.deepEqual([kind,h],profiles[id]);else assert.equal(kind,'office');
   assert(spans>=2,id+' has no glazing');
   bays+=spans;
}
for(const id in profiles)assert(coreLocations.has(+id));
assert.equal(curtainMaterial.map.image.width,64);
assert(curtainMaterial.roughnessMap===curtainMaterial.metalnessMap&&curtainMaterial.fog);
const eyes=new THREE.PerspectiveCamera(58,16/9,.09,15000);
let triangles=0,glass=0;
for(const mesh of skylineGroup){
   assert.equal(mesh.parent,distantCity);
   assert(!mesh.castShadow&&!mesh.receiveShadow);
   assert(sectors.some(s=>s.mesh===mesh));
   if(mesh.material===curtainMaterial)glass++;
   const g=mesh.geometry;
   assert(g.attributes.position.array.every(Number.isFinite));
   triangles+=g.index.count/3;
}
assert(glass>=14);
scene.updateMatrixWorld();
let peak=0;
for(const s of [12,ST.Bush+12,ST.Pine,ST.California,ST.Lombard,ST.Chestnut]){
   const p=P(s);
   eyes.position.set(p.x,p.y+2.64,p.z);eyes.rotation.set(Math.atan(p.g),p.th,0,'YXZ');
   eyes.updateMatrixWorld();cullCity(eyes.position,eyes);
   peak=Math.max(peak,skylineGroup.reduce((n,g)=>n+(g.visible?g.geometry.index.count/3:0),0));
   cullCity(eyes.position,eyes,null,true);
   // The parent is culled by the live camera in fog (tests/visibility).
   // The geometric cull alone can retain a box intersecting the first 189 m.
   for(const g of skylineGroup)if(g.visible){
      assert(g.geometry.boundingBox.clone().applyMatrix4(eyes.matrixWorldInverse).max.z>=-189.01);
   }
}
assert(peak<60000);
console.log(towers.length,'towers,',omit.length,'overlapping lots removed,',bays,'window runs,',glass,'glass districts,',triangles,'triangles,',peak,'sampled peak in cab');
