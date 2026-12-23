import {stage} from './stage.mjs';
import assert from 'node:assert/strict';
const {pioneerGrid,easternSlopes,pioneerHomes,pioneer,coitLandmark,demAt,bayGroup,reliefLibrary,THREE,distantCity,color3}=
  stage('pioneerGrid,easternSlopes,pioneerHomes,pioneer,coitLandmark,demAt,bayGroup,reliefLibrary,THREE,distantCity,color3');
const [x0,y0,z0]=pioneer.centre;
const {shaftMesh,vaults}=coitLandmark;
assert.equal(shaftMesh.parent,bayGroup);
const bounds=new THREE.Box3().setFromObject(shaftMesh);
assert(Math.abs(bounds.max.y-y0-64.6176)<.001);
assert(Math.abs(demAt(pioneerGrid,x0,z0)-y0)<.21);
assert.equal(pioneer.baseplan.length,29);
const ray=new THREE.Raycaster();
let open=0;
for(const [angle,base,top]of vaults){
 const d=new THREE.Vector3(Math.sin(angle+.104),0,Math.cos(angle+.104));
 ray.set(new THREE.Vector3(x0,y0+.5*(base+top),z0).addScaledVector(d,10),d.negate());
 ray.far=5;
 assert.equal(ray.intersectObject(shaftMesh,false).length,0,'filled arch');
 if(base>59){
    ray.far=20;
    assert.equal(ray.intersectObject(shaftMesh,false).length,0,'occluded gallery');
    open++;
 }
 ray.ray.origin.y=y0+top+.22;ray.far=5;
 assert(ray.intersectObject(shaftMesh,false).length>0,'gap in lintel');
}
assert.equal(open,16);assert.equal(vaults.length,24);
assert(pioneerHomes.faces>=1500&&pioneerHomes.spires>80);
assert(pioneer.trees.length>=310&&pioneer.homes.length>430);
for(const [x,z,h]of pioneer.trees){
 assert(Math.hypot(x-x0,z-z0)>19.95);
 assert(h>=4&&demAt(pioneerGrid,x,z)>4.2);
}
const [X,Z,S,W,H,Y]=pioneerGrid;
const tops=new Map();
for(const o of easternSlopes){
 assert.equal(o.material.map,reliefLibrary.pioneer);
 assert.equal(o.parent,bayGroup);
 const p=o.geometry.attributes.position;
 for(let i=0;i<p.count;i++){
    const u=(p.getX(i)-X)/S,v=(p.getZ(i)-Z)/S;
    assert(u>=0&&v>=0&&u<W&&v<H);
    if(p.getY(i)===-12)continue;
    assert.equal(p.getY(i),Y[v*W+u]);tops.set(v*W+u,p.getY(i));
 }
}
assert(tops.size>20100);
const yellow=color3('#e7be69');
let examined=0,nested=0;
// The western neighbourhoods now sit inside a Group. Walk through it so
// the paint audit covers both the original skyline and the new terrain.
distantCity.traverse(o=>{
 if(o.isGroup)return;
 assert(o.isMesh&&o.geometry?.attributes?.color,'missing city vertex colours on '+o.name);
 const c=o.geometry.attributes.color;
 if(o.parent!==distantCity)nested+=c.count;
 for(let i=0;i<c.count;i++){
    assert(Math.max(Math.abs(c.getX(i)-yellow[0]),Math.abs(c.getY(i)-yellow[1]),Math.abs(c.getZ(i)-yellow[2]))>.0002,
         'old yellow stripe on California east of Powell');
    examined++;
 }
});
assert(examined-nested>60000);
assert(nested>0,'nested neighbourhoods were not checked');
console.log('Pioneer Park',tops.size,'vertices,',pioneer.homes.length,'roof plans,',pioneerHomes.faces,'window walls,',pioneer.trees.length,'trees');
console.log('Coit',vaults.length,'arched openings and',open,'unobstructed views. Paint checked on',examined,'vertices including',nested,'in nested groups.');
