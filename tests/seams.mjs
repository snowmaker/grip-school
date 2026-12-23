import {localGame} from './local-game.mjs';
import {mountLocal,mountCast} from './import-local.mjs';
import {setupPose} from './poses.mjs';
import {strict as assert} from 'node:assert';
const {glue:g,window:w,G,tick}=localGame({expose:'prepareCoach,useCoach,registerActor,actingSlots,driveCarriage,updateCast,body,coachPoint,get carriage(){return carriage},trainee,THREE,stageCompany,drawScene,eye,down(p,y=0){lookPitch=-p;lookYaw=y;}'});
await mountLocal(g);await mountCast(g);
const V=g.THREE.Vector3;
setupPose('market',w);tick(.016);
const person=g.actingSlots.find(a=>a.seat==='operator'),seam=[];
person.mesh.traverse(o=>{
 if(o.isSkinnedMesh&&o.visible){
   const geo=o.fullMesh;
   const counts=new Int32Array(geo.attributes.position.count),all=counts.slice();
   for(const i of geo.index.array)all[i]++;
   for(const i of o.geometry.index.array)counts[i]++;
   const targets=[];
   for(let i=0;i<counts.length;i++)if(counts[i]&&counts[i]<all[i]&&/^(upperarm|clavicle|spine)/.test(o.skeleton.bones[geo.attributes.skinIndex.getX(i)].name))targets.push(i);
   if(targets.length)seam.push({targets,o});
 }
});
assert(seam.some(s=>s.targets.length));
const p=new V(),probe=new V(),pv=new g.THREE.Matrix4();
let exposures=0,frames=0;
const yaws=[-.28,.28,-.56,.56,-.93,.93,-1.25,1.25,-1.57,1.57,-1.93,1.93,2.32,-2.32,2.82,-2.82,3.15];
const angles=[.116,.25,.38,.45,.58,.72,.84,1,1.26];
const max=angles.map(()=>-10);
for(let k=0;k<=10;k++){
 G.S.grip=k/10;
 const row=angles.map((angle,i)=>{
  g.down(angle);g.drawScene(11+k,.016,"drive");
  g.body.updateMatrixWorld(true);g.camera.updateMatrixWorld(true);
  let z=-1e4;const samples=[];
  for(const {o,targets} of seam)for(const j of targets){
    o.getVertexPosition(j,p);
    samples.push(o.localToWorld(p).clone());
    g.body.worldToLocal(p);
    // margin at bottom of the frame
    const back=g.eye.position.z-p.z;
    const height=g.eye.position.y-p.y;
    const diff=back-height/Math.tan(angle+.116+33*Math.PI/180);
    z=Math.max(z,diff);
  }
  for(const yaw of yaws){
    g.down(angle,yaw);g.drawScene(11+k,.016,'drive');g.camera.updateWorldMatrix(true,false);
    pv.multiplyMatrices(g.camera.projectionMatrix,g.camera.matrixWorldInverse);
    frames++;
    for(const v of samples){
       probe.copy(v).applyMatrix4(pv);
       if(Math.abs(probe.x)<1&&Math.abs(probe.y)<1&&Math.abs(probe.z)<1)exposures++;
    }
  }
  max[i]=Math.max(max[i],z);return Math.round(z*1000);
 });
 assert(row.every(Number.isFinite));
}
assert(Math.max(...max)<0,"Visible shoulder edge");
console.log("99 poses, closest sleeve cut",(-1000*Math.max(...max)).toFixed(1),"mm past the view plane.");
console.log(frames,'side and rear camera positions, exposed shoulder vertices',exposures);
assert.equal(exposures,0);
