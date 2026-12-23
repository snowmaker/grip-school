import {strict as assert} from 'node:assert';
import {localGame} from './local-game.mjs';
import {mountLocal,mountCast} from './import-local.mjs';
import {setupPose} from './poses.mjs';
const {glue:g,window:w,G,tick}=localGame({expose:'prepareCoach,useCoach,registerActor,actingSlots,driveCarriage,updateCast,body,coachPoint,get carriage(){return carriage},trainee,THREE,stageCompany'});
await mountLocal(g);await mountCast(g);
const V=g.THREE.Vector3;
const local=(object,offset=[0,0,0])=>g.body.worldToLocal(object.localToWorld(new V(...offset)));
const samples=[];
const pose=(t,p,f)=>{
 Object.assign(G.S,{t,grip:p,wheel:f});
 g.driveCarriage(G.S.s,t);g.updateCast(t);
 const who=g.actingSlots.find(o=>o.seat==='operator');
 assert.ok(who);assert(!g.trainee.mesh.visible);
 assert.equal(who.asset.id,'lou');assert.equal(who.asset.level,0);
 assert.equal(who.clip,'grip');
 const b=who.bones,n=g.carriage.nodes;
 for(const side of ['l','r']){
    const hand=b['hand_'+side],at=local(hand,hand.userData.grip);
    const bar=local(n['hand_grip_'+side.toUpperCase()]);
    const err=at.distanceTo(bar.add(new V(0,.021,-.011)));
    const error=local(b.foot_r,[0,-.107,-.111]).distanceTo(local(n.foot_wheel));
    samples.push({p,f,side,err,error});
 }
 return [b.head,b.hand_l,b.lowerarm_r,b.foot_r,b.index_03_l].flatMap(o=>local(o).toArray());
};
for(const name of ['market','crest','hands-start','steep-gloves','steep-pedal','driver-braking']){
 setupPose(name,w);tick(.016);
 for(const angle of [0,.45,1])for(let i=0;i<=72;i++)pose(11+i/16,i/72,angle);
 const old=pose(8.707,.559,.129);
 pose(16,.01,1);
 const again=pose(8.707,.559,.129);assert(old.every((x,i)=>Math.abs(x-again[i])<1e-6));
}
for(const k of ['err','error']){
 const worst=samples.sort((a,b)=>b[k]-a[k])[0];
 console.log(k==='err'?'palm offset':'sole offset',(worst[k]*1000).toFixed(3),'mm');
}
console.log(samples.length,'palm checks');
assert(samples.every(p=>p.err<.001&&p.error<.004));
// A new departure must restore the partial player mesh after any of the
// external views. The conductor remains available at the bell. This is an
// explicit LOD regression, not a mere count of loaded GLB files.
for(const name of ['market','grip-detail','controls','bell-pull','crest','hands-start','steep-pedal','market']){
 setupPose(name,w);tick(.016);
 const active=g.actingSlots.filter(who=>who.asset.id==='lou');
 const call=name==='bell-pull',own=name==='crest'||name==='market';
 assert.equal(active.length,1,'duplicate instructor in '+name);
 const actor=active[0];
 assert.equal(actor.asset.level,0,name);
 assert.equal(actor.seat,call?'rear':'operator',name);
 if(!call)assert.equal(actor.sleeves,own);
 assert.equal(g.trainee.mesh.visible,false);
 let count=0;
 actor.mesh.traverseVisible(o=>{if(o.isMesh)count+=o.geometry.index.count/3;});
 assert(count>2200);
 assert(own?count<actor.asset.triangles:count===actor.asset.triangles);
}
setupPose('market',w);
let highest=0,lowest=1;
for(let i=0;i<=60;i++){
 G.S.grip=i/60;
 tick(.016);
 g.body.updateMatrixWorld(true);g.camera.updateMatrixWorld(true);
 const handle=g.carriage.nodes.hand_grip_R.getWorldPosition(new V()).project(g.camera);
 const h=(1-handle.y)*.5;
 assert(handle.x>0&&handle.x<.41&&h>.48&&h<.752,JSON.stringify(handle));
 highest=Math.max(highest,h);lowest=Math.min(lowest,h);
}
console.log('Driver’s eye · handle height',lowest.toFixed(3),highest.toFixed(3));
for(const lod of [1,2]){
 g.stageCompany.get('lou')[lod-1]=null;
 setupPose('hands-start',w);tick(.016);
 assert.equal(g.actingSlots.find(p=>p.seat==='operator').asset.level,lod);
}
g.stageCompany.delete('lou');
setupPose('hands-start',w);tick(.016);
assert(g.trainee.mesh.visible);
console.log('Full-detail grip, pedal, cab and bell with both lower-detail levels and the emergency stand-in verified.');
