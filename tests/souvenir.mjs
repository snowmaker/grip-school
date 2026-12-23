// Four riders see the bay. Measure the animation on the real curved route.
// A long wait, backward scrub or changing speed should leave the shutter
// in the same place. Driving controls never read this clock back.
import {localGame} from './local-game.mjs';
import {mountLocal,mountCast} from './import-local.mjs';
import {setupPose} from './poses.mjs';
import {rig} from './rig.mjs';
import {drive} from './pilot.mjs';
import assert from 'node:assert/strict';
const m=rig();
for(const lesson of ['L1','L4','EX','SHIFT']){
   m.start(lesson);
   const times=new Set(),pilot=drive(m);
   let location=null;
   m.sim(2400,s=>{
      if(s.bayAt){
         times.add(s.bayAt);location??=s.s-m.ST.Lombard;
      }
      pilot(s);
   });
   assert(m.S.done&&m.passedRun(),lesson);
   if(lesson==='L1'){
      assert.equal(times.size,0);continue;
   }
   const at=m.S.bayAt;
   assert.equal(times.size,1);
   assert(location>=4.32&&location<4.39,location);
   assert.equal(m.read(at-1.41).bayAt,0);
   for(const dt of [15.14,.43,6.023,2.08,11.1,2.08]){
      assert(Math.abs(at-m.read(at+dt).bayAt)<.0001);
   }
   console.log(lesson,'crest trigger',location.toFixed(3),'m, t',at.toFixed(2));
}
const {glue:g,window:w,G,tick}=localGame({expose:'prepareCoach,useCoach,registerActor,actingSlots,updateCast,pictureDelay,get carriage(){return carriage},THREE'});
await mountLocal(g);await mountCast(g);
const V=g.THREE.Vector3;
const loc=joint=>joint.getWorldPosition(new V());
let polls=0,contact=0,count=0,shock=0;
for(const [name,k,clip] of [['visitor',7,'sit_photo'],['west-board',4,'photo'],['courier',0,'photo'],['emiphone',1,'sit_photo']]){
   setupPose(name,w);tick(.016);
   const start=G.S.bayAt+g.pictureDelay[k];
   function sample(t){
       g.updateCast(start+t);
       g.carriage.coach.updateWorldMatrix(true,true);
       const act=g.actingSlots.find(a=>a.seat===k);
       assert(act,'rider missing in '+name+' at '+t);
       return act;
   }
   function grip(act){
       const hand=act.bones.hand_l;
       const target=act.mesh.parent.userData.handhold;
       if(!target)return;
       const pt=g.carriage.coach.worldToLocal(hand.localToWorld(new V().fromArray(hand.userData.grip)));
       const gap=Math.hypot(pt.x-target[0],pt.z-target[2]);
       contact=Math.max(contact,gap);count++;
   }
   let prev=null,jump=0;
   for(let i=-30;i<264;i++){
       const t=i/60,act=sample(t);
       if(t>.05&&t<3.85)assert.equal(act.clip,clip);
       if(t<-.02||t>3.94)assert(!act.clip.endsWith('photo'),'stuck at '+t);
       const now=loc(act.bones.hand_r);
       if(prev)jump=Math.max(jump,prev.distanceTo(now));
       prev=now;
       grip(act);polls++;
   }
   const pose=sample(2.034);
   const wrist=loc(pose.bones.hand_r);
   const phone=pose.bones.phone;
   assert(phone&&phone.scale.length()>1);
   const position=loc(phone);
   assert(wrist.distanceTo(position)<.35);
   sample(4.13);sample(-.38);
   assert(loc(sample(2.034).bones.phone).distanceTo(position)<.0001,name+' seek changed photograph');
   G.S.bumpAt=start+1.66;G.S.bump=-2.182;
   let last=loc(sample(1.61).bones.hand_r);
   for(let i=0;i<96;i++){
      const act=sample(1.61+i/60),p=loc(act.bones.hand_r);
      if(i===26)assert(act.clip.includes('lurch'));
      shock=Math.max(shock,p.distanceTo(last));last=p;grip(act);
   }
   assert.equal(sample(3.36).clip,clip);
   console.log(name,pose.asset.id,clip,'largest hand step',jump.toFixed(4),'m');
   assert(jump<.096,'clip discontinuity '+name+' '+jump);
}
console.log(polls,'animation checks,',count,'pole grips, maximum error',(1000*contact).toFixed(3),'mm. Peak hand motion under braking',shock.toFixed(4),'m/frame');
assert(contact<.004&&count>=700&&shock<.22);
