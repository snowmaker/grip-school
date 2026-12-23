// Extra end-to-end release check. The last passenger checkpoint must precede
// a failed red, and a fresh page must see the same light on the second try.
import {rig} from './rig.mjs';
import {drive} from './pilot.mjs';
import assert from 'node:assert/strict';
const find=rig(),plan=find.classPlan('EX',true);
const seeds=Array.from({length:100},(_,i)=>i).filter(i=>find.roadPlan(plan,i).some(e=>e.kind==='signal')).slice(0,10);
assert.equal(seeds.length,10);
for(const seed of seeds){
   const store=new Map();
   const disk={getItem:key=>store.get(key),setItem:(key,v)=>store.set(key,v),removeItem:key=>store.delete(key)};
   const g=rig(Date,disk);
   g.start('EX',{seed,book:true});
   const e=g.S.events.find(e=>e.kind==='signal');
   assert(e?.name==='Vallejo');
   const pilot=drive(g);
   g.sim(1200,s=>{
      pilot(s);
      if(e.s-s.s<=33&&e.s-s.s>=-2)Object.assign(g.keys,{arrowup:true,arrowdown:false,' ':false});
   });
   assert(g.S.done&&g.S.failCode==='red');
   assert.equal(g.S.roadLog.at(-1).grade,'D');
   assert.equal(g.S.stopIdx,16);
   const q=rig(Date,disk);
   assert(q.start('EX',{resume:true}));
   assert.deepEqual(q.S.gradeTrail,g.S.gradeTrail);
   assert(q.L.book&&q.S.seed===seed&&q.S.stopIdx===16);
   assert.equal(q.S.resumeFrom,'Pacific');
   assert.equal(q.S.v,0);
   assert.equal(q.S.grip,0);
   // A crowd or scooter at Broadway may precede this red on the same leg.
   const restored=q.S.events.slice(q.S.roadIndex).find(o=>o.kind==='signal');
   assert.equal(restored.s,e.s);
   assert.equal(restored.kind,'signal');
   assert.equal(restored.yellowAt,undefined);
   assert(!q.S.roadLog.some(m=>m.penalty));
   q.sim(1200,drive(q));
   assert(q.S.done&&q.passedRun()&&q.S.stopIdx===21);
   assert(q.S.roadLog.some(m=>m.kind==='signal'&&m.name===e.name&&m.grade==='A'));
   assert.equal(q.S.roadLog.length,q.S.events.length);
   assert(!q.S.roadLog.some(m=>m.penalty));
   console.log('seed',seed,'red at',e.name,'→ fail → restored 16 marks at',q.S.resumeFrom,'→ pass',q.S.lessonGrade);
}
