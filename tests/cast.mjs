import {localGame} from './local-game.mjs';
import {mountLocal,mountCast} from './import-local.mjs';
import {setupPose} from './poses.mjs';
import {strict as assert} from 'node:assert';
const {glue:g,window:w,G,tick}=localGame({expose:'prepareCoach,useCoach,registerActor,redraw,actingSlots,updateCast,crewLog,get carriage(){return carriage},driveCarriage,riders,seatPlayers,coachPoint,THREE,stageCompany,contacts27,offsetPoint,footprints,drawScene,places,get plan(){return L},BERTH'});
await mountLocal(g);await mountCast(g);
assert.equal(w.__fleet().people.length,11);
let skins=0,coats=0,lenses=0;
for(const [id,lods] of g.stageCompany){
 for(const data of lods)data.root.traverse(o=>{
   if(!o.isMesh)return;
   const m=o.material;
   if(m.name==='Skin'&&data.level<2){
      assert(m.isMeshPhysicalMaterial&&m.ior<1.44);
      assert(m.map&&m.metalness===0);
      if(data.level===0)assert(m.normalMap&&m.roughnessMap);
      const test={fragmentShader:'#include <lights_physical_pars_fragment>'};
      m.onBeforeCompile(test);
      assert.match(test.fragmentShader,/float back = pow/);
      skins++;
   }
   if(m.name==='Cloth'&&data.level<2){
      assert(m.isMeshPhysicalMaterial);
      if(id==='lou'&&data.level===0)assert(m.roughnessMap&&m.metalnessMap);
      if(!m.roughnessMap)assert(m.roughness>.68&&m.sheen>0);
      coats++;
   }
   if(m.name==='Crystal'){
      assert(!o.castShadow&&!m.depthWrite&&m.transparent);
      lenses++;
   }
 });
 assert.equal(lods.length,3);
 assert(lods[2].triangles<lods[1].triangles&&lods[1].triangles<lods[0].triangles);
}
console.log('Lighting on',skins,'skin and',coats,'cloth materials,',lenses,'pairs of clear lenses');
assert.equal(skins,22);assert.equal(coats,22);assert.equal(lenses,2);
const capture=name=>{
 setupPose(name,w);tick(.016);
 assert(!G.S?.done,name+" ended the test run");
 const crew=w.__crew();
 console.log(name,crew.map(a=>a.seat+' '+a.id+' '+a.lod+' '+a.clip).join(', '));
 for(const act of g.actingSlots){
    for(const b of Object.values(act.bones))assert(b.matrixWorld.elements.every(Number.isFinite));
 }
 return crew;
};
let detail=capture('market');
assert(detail.length>0);
detail=capture('bell-pull');
assert(detail.find(a=>a.id==='lou'&&a.clip==='bell_pull'));
console.log('signal',detail[0],G.S.t,G.S.pulseAt,g.carriage.ringRest-g.carriage.nodes.signal_ring.position.y);
g.updateCast(G.S.pulseAt+.105);
assert(g.carriage.nodes.signal_ring.position.y<g.carriage.ringRest-.077);
// The pull ring's tube centre is 58 mm below its pivot. Compare in the
// actual car so that both the signal travel and the arm clip are tested.
const V=g.THREE.Vector3,base=g.carriage.coach;
const contact=actor=>{
 const hand=actor.bones.hand_l;
 return base.worldToLocal(hand.localToWorld(new V().fromArray(hand.userData.grip)));
};
let pullGap=0;
for(let i=0;i<=24;i++){
 g.updateCast(G.S.pulseAt+i*.27/24);
 base.updateWorldMatrix(true,true);
 const actor=g.actingSlots.find(p=>p.asset.id==='lou');
 const rim=base.worldToLocal(g.carriage.nodes.signal_ring.getWorldPosition(new V()));
 rim.y-=.058;
 pullGap=Math.max(pullGap,contact(actor).distanceTo(rim));
}
console.log('25 samples on the signal ring, maximum error',(pullGap*1000).toFixed(2),'mm');
assert(pullGap<.0025);
detail=capture('boarding');
assert(detail.some(a=>a.seat==='on0'&&a.clip==='idle_stand'));
assert(detail.some(a=>a.seat==='off0'&&a.clip==='alight'));
detail=capture('riders');
assert(detail.find(a=>a.id==='jean'));assert(detail.find(a=>a.id==='walt'));
const seen=new Set();
let largest=0,touched=0;
for(let j=0;j<41;j++){
  G.S.bumpAt=2;G.S.bump=-2.55;
  g.updateCast(1.91+j/15);
  for(const h of g.actingSlots){
    const board=h.mesh.parent;
    if(!board.userData.handhold||!h.hand)continue;
    seen.add(board.name);
    const bone=h.bones.hand_l;
    assert(bone.userData.grip);
    const p=bone.localToWorld(new g.THREE.Vector3().fromArray(bone.userData.grip));
    g.carriage.coach.worldToLocal(p);
    const ref=board.userData.handhold;
    const delta=Math.hypot(p.x-ref[0],p.z-ref[2]);
    largest=Math.max(largest,delta);touched++;
  }
}
console.log(touched,'palm/post comparisons',Array.from(seen),largest*1000,'mm maximum');
assert(touched>=123);assert(largest<.004);
const at=t=>{g.updateCast(t);return g.actingSlots.map(p=>[p.asset.id,p.clip,...p.bones.head.quaternion.toArray()]);};
G.S.bumpAt=2;G.S.bump=-2.6;
const first=at(2.39);
assert(first.some(x=>x[1]==='sit_lurch_fwd')&&first.some(x=>x[1]==='lurch_back'));
const tail=at(4.9);assert(!tail.some(x=>x[1].includes('lurch')));
assert.deepEqual(at(2.39),first);
G.S.bump=2.9;
assert(at(2.39).some(x=>x[1]==='sit_lurch_back'));
// Verify the imported clips keep their individual timing in the live mixer.
// Measure each head from its own starting rotation, independent of seat side.
const trace=new Map(),peaks=[];
G.S.bumpAt=9;G.S.bump=-2.96;
for(let j=0;j<=53;j++){
  g.updateCast(9+j/60);
  for(let person of g.actingSlots){
     if(!/lurch/.test(person.clip))continue;
     const name=person.asset.id,head=person.bones.head.quaternion;
     if(!trace.has(name))trace.set(name,{start:head.clone(),peak:0,time:j});
     const record=trace.get(name),angle=record.start.angleTo(head);
     if(angle>record.peak){record.peak=angle;record.time=j;}
  }
}
for(const [name,{peak,time}] of trace){
   if(peak>.01)peaks.push(time);
}
console.log('Individual head reactions at 60 Hz',Object.fromEntries(Array.from(trace,([k,v])=>[k,v.time])));
assert(peaks.length>=3);
assert(new Set(peaks).size>=3,'crowd reacted in unison');
G.S.bumpAt=-12;G.S.bump=0;
for(const name of ['alight','climb-aboard']){
   const step=capture(name);
   assert(step.some(a=>a.clip===(name==='alight'?'alight':'board')));
   assert(step.some(a=>a.seat===(name==='alight'?'on0':'off0')&&a.clip==='idle_stand'));
}
// In transit the hand slides up the real pole until the weight is on the
// running board. Leave the reaching and releasing keyframes unconstrained.
let stepGap=0,crossings=0,space=10;
for(let i=0;i<=100;i++){
 G.S.boardT=G.S.boardDur*(1-i*.01);
 g.updateCast(22+i*.037);base.updateWorldMatrix(true,true);
 const crossing=g.actingSlots.filter(p=>['off0','on0'].includes(p.seat));
 if(crossing.length===2){
    const [a,b]=crossing.map(p=>p.bones.pelvis.getWorldPosition(new V()));
    space=Math.min(space,Math.hypot(a.x-b.x,a.z-b.z));
 }
 for(const rider of g.actingSlots){
    if(!['alight','board'].includes(rider.clip)||rider.mesh.position.length()>.0001)continue;
    const progress=rider.phase/1.55;
    if((rider.clip==='board'?progress:1-progress)<.48)continue;
    const p=contact(rider),target=rider.mesh.parent.userData.handhold;
    stepGap=Math.max(stepGap,Math.hypot(p.x-target[0],p.z-target[2]));crossings++;
 }
}
console.log(crossings,'travelling palm comparisons, maximum error',(stepGap*1000).toFixed(3),'mm');
assert(crossings>32&&stepGap<.003);
console.log('Minimum passing distance',space.toFixed(3),'m');
assert(space>.62&&space<1.6);
detail=capture('turn-beach');
assert(detail.find(a=>a.id==='lou'&&a.clip==='push_turntable'));
console.log('Crew ramp, 33 files, reverse seek, lurch directions, boarding, bell and turning ✓');
// The passenger is positioned in the same local frame as the car. Drive
// the trucks through the actual change of grade while tracking the waiting
// rider from a fixed roadside camera. A full 3D inverse is needed here.
let waitFrames=0,drift=0;
for(const station of [g.BERTH.Pine,g.BERTH.California,g.BERTH.Chestnut,g.BERTH.Geary]){
 w.__lesson('EX');
 const plan=w.__state().lesson;
 const stops=g.plan.stops;
 const stopIdx=stops.findIndex(a=>Math.abs(a.s-station)<.0001);
 assert(plan==='EX'&&stopIdx>=0);
 const expected=g.offsetPoint(station-4.19-g.places[0][1]+.352,3.55,.008);
 const up=new V(0,1,0);
 for(const gap of [54,39,25,21,16,12,9,7,6,5,4,3,2,1,.25]){
    const s=station-gap;
    Object.assign(G.S,{s,stopIdx,state:'running',lastMark:s,t:9,cleared:true,boardT:0,dwelling:false});
    w.__setCam({name:'sole',pos:g.offsetPoint(station-4,1.4,1.45),look:[expected[0],expected[1]+.825,expected[2]],s,fov:46});
    g.drawScene(110,.016,"drive");
    const extra=g.actingSlots.find(a=>a.seat==='waiting0');
    assert(extra,'Missing passenger at '+station+" gap "+gap);
    const here=extra.mesh.getWorldPosition(new V());
    drift=Math.max(drift,here.distanceTo(new V(...expected)));
    assert(new V(0,1,0).transformDirection(extra.mesh.matrixWorld).dot(up)>.99999);
    // Only the delivered actor's two contacts should be visible.
    assert(g.footprints[8].visible&&g.footprints[9].visible);
    for(const j of [0,4,5])assert(!g.footprints[j].visible);
    waitFrames++;
 }
}
console.log(waitFrames,'waiting poses on Powell and Hyde, drift',(drift*1000).toFixed(3),'mm');
assert(drift<.00001);

// Use actual anchors, joint orientation and both supplied clips. The shots
// should survive random access, and the driver's braking must interrupt them.
capture('bench-pair');
const seated=(s)=>g.actingSlots.find(p=>p.seat===s);
const eyes=p=>['eye_l','eye_r'].map(id=>p.bones[id].getWorldPosition(new V())).reduce((a,b)=>a.add(b)).multiplyScalar(.5);
const faceToFace=()=>{
 let jean=seated(2),walt=seated(3);
 return [jean,walt].map((p,i)=>{
   const destination=eyes(i?jean:walt);
   return ['eye_r','eye_l'].map(n=>{
      const b=p.bones[n];
      // The imported eye's viewing axis is its local minus Z.
      const axis=b.getWorldDirection(new V()).negate();
      return destination.clone().sub(b.getWorldPosition(new V())).angleTo(axis)*180/Math.PI;
   });
 });
};
let paired=0;
for(const start of [11.26,37.515,89.88,116.135]){
   g.updateCast(start+1.275);
   const jean=seated(2),walt=seated(3);
   assert.equal(jean.clip,'sit_laugh');assert.equal(walt.clip,'sit_look_around');
   assert(Math.abs(jean.phase-1.275)<.00001&&Math.abs(walt.phase-.92)<.00001);
   const angles=faceToFace().flat();
   assert(Math.max(...angles)<.65,'eye line drift at the supplied moment');
   console.log('Eye line errors in degrees at',start,angles.map(n=>n.toFixed(2)).join(', '));
   for(let j=-8;j<=8;j++){
      g.updateCast(start+1.275+j/60);
      const offset=jean.phase-walt.phase;
      assert(Math.abs(offset-.355)<1e-5);paired++;
   }
}
const meetTime=38.79;
const still=at(meetTime);
G.S.bumpAt=meetTime;G.S.bump=-2.8;
const closeView=()=>{
   const jean=seated(2),walt=seated(3);
   return [jean,walt].map(p=>p.bones.head.getWorldQuaternion(new g.THREE.Quaternion()));
};
const previous=closeView();
g.updateCast(meetTime+.00001);
const shifted=closeView();
for(let i=0;i<2;i++)assert(previous[i].angleTo(shifted[i])<.002,'cut on lurch input');
g.updateCast(meetTime+.24);
assert(seated(2).clip.includes('lurch'));
G.S.bumpAt=-12;G.S.bump=0;
g.updateCast(0);
const resume=at(meetTime);
for(const seat of ['jean','walt']){
   const found=resume.find(p=>p[0]===seat),was=still.find(p=>p[0]===seat);
   assert.equal(found[1],was[1]);
   for(let j=2;j<6;j++)assert(Math.abs(was[j]-found[j])<1e-6,'seek drift');
}
console.log(paired,'matched looks, interruption and backwards seek');

// The photograph follows the axles instead of tilting with a world-space
// reference. Confirm the pair stays inside frame as the track pitches.
let previousPhoto=null;
for(const s of [G.ST.Bush+48,G.ST.Lombard+33,G.ST.California,G.ST.Jackson]){
  G.S.s=s;G.S.t=meetTime;g.redraw();tick(.016);
  if(previousPhoto)assert(g.camera.position.distanceTo(previousPhoto)>2);
  previousPhoto=g.camera.position.clone();
  g.updateCast(meetTime);
  assert.equal(w.__state().view,'photo');
  for(const n of [2,3]){
     const uv=eyes(seated(n)).project(g.camera);
     assert(Math.abs(uv.x)<.79&&Math.abs(uv.y)<.74,'portrait out of frame at '+s+' '+uv.toArray());
  }
}
console.log('Both pairs of eyes inside the bench camera through two grades and two intersections.');
