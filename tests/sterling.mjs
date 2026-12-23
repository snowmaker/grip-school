// Surveyed bounds, a level playing surface and coverage of the gap that
// showed through from the west running board below Lombard.
import assert from 'node:assert/strict';
import {stage} from './stage.mjs';
const {THREE,sectors,sterlingSurvey:ss,P,ST,nearestStation}=stage('THREE,sterlingSurvey,nearestStation');
const park=sectors.find(s=>s.mesh.userData.prop==='George Sterling Park').mesh;
const bank=sectors.find(s=>s.mesh.userData.prop==='Sterling bank').mesh;
assert(!bank.receiveShadow&&!bank.castShadow);
const fence=sectors.find(s=>s.mesh.userData.prop==='Court fence').mesh;
const ray=new THREE.Raycaster();
function contacts(x,z){
    ray.set(new THREE.Vector3(x,115,z),new THREE.Vector3(0,-1,0));
    return ray.intersectObjects([park,bank],false);
}
let min=Infinity,ground=0,paint=0;
for(const mesh of [park,bank,fence]){
   const p=mesh.geometry.getAttribute('position');
   for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),q=P(nearestStation(x,z));
      assert(Number.isFinite(p.getY(i)));
      min=Math.min(min,Math.hypot(x-q.x,z-q.z));
   }
}
assert(min>11);
assert.equal(ss.tennis.length,4);
for(const corners of ss.tennis){
    const x=(corners[0]+corners[4])/20,z=(corners[1]+corners[5])/20;
    for(const dx of [-3.75,3.75])for(const dz of [-11,-2.2,2.2,11]){
       const hits=contacts(x+dx,z+dz);
       assert(hits.length>0);
       assert(Math.abs(hits[0].point.y-97.486)<.002);
       assert.equal(hits.filter(v=>Math.abs(v.point.y-97.46)<.002).length,1,'two overlapping aprons');
       paint++;
    }
}
for(let x=-750;x>=-795;x-=3)for(let z=-2043;z<=-1973;z+=2){
    const hits=contacts(x,z);
    assert(hits.length&&hits[0].point.y>85.7,'uncovered park at '+[x,z]);
    ground++;
}
console.log('Alice Marble · '+paint+' court samples · '+ground+' bank and terrace rays · '+min.toFixed(2)+' m from centreline');
