// Captured after six stops in the v2.1 release (126-qa), using that
// release's rig and controllers. Never charge for an event in the past.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {drive} from './pilot.mjs';
import {rig} from './rig.mjs';
import {localGame} from './local-game.mjs';
const store=new Map(),disk={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
for(const id of ['EX','SHIFT']){
   const key='grip_checkpoint_v21_'+id;
   const input=readFileSync('tests/fixtures/v21-'+id+'.json','utf8');
   const old=JSON.parse(input),last=old.stops.at(-1);
   store.set(key,input);
   const g=rig(Date,disk);
   assert(g.start(id,{resume:true,seed:9123}));
   assert.equal(g.S.resumeAt,last.t);
   assert.equal(g.S.seed,old.stats.seed);
   assert.deepEqual(g.S.notes,old.notes);
   assert.deepEqual(g.S.gradeTrail,old.stops.map(n=>n.grade));
   assert.equal(g.S.roadLog.length,0);
   const prior=g.S.events.filter(e=>e.s<last.s);
   assert(prior.length>0&&prior.every(e=>e.legacy===true&&e.doneAt===0));
   assert.equal(g.S.roadIndex,prior.length);
   assert(g.S.v===0&&g.S.grip===0);
   const pilot=drive(g);
   for(let i=0;i<1600&&!g.S.done&&g.S.stopIdx===6;i++)g.sim(.2,pilot);
   assert(g.S.stopIdx===7);
   const next=rig(Date,disk);
   assert(next.start(id,{resume:true}),'migrated save must remain resumable');
   assert.deepEqual(next.S.gradeTrail,g.S.gradeTrail);
   next.sim(1500,drive(next));
   assert(next.S.done&&next.passedRun());
   assert(next.S.roadLog.every(m=>m.t>last.t&&!m.penalty));
   assert.equal(next.S.roadLog.length,next.S.events.length-prior.length);
   if(id==='SHIFT')assert.equal(next.S.shift.onTime,next.L.stops.length);
   console.log(id,'v2.1 save at',last.label,'→ v2.3 stop seven → pass',next.S.lessonGrade);
}
store.set('grip_best',JSON.stringify({L1:98,L2:95,L3:94,L4:95,L5:92,EX:98}));
const {glue:g}=localGame({store,expose:'unlocked,nextClass,latestCheckpoint'});
assert(g.unlocked('L6')&&g.unlocked('EX')&&g.unlocked('SHIFT'));
assert.equal(g.nextClass().id,'L6');
assert(g.latestCheckpoint().last.t>0);
console.log('Existing certificates retain exam, shift and checkpoint access. Red Ahead is offered in the school ✓');

// From the archived 131-qa fixed-step game. Those Chestnut stripes used
// to be inside the intersection. Keep the earned GPA and the road log.
for(const id of ['EX','SHIFT'])for(const book of [false,true]){
 const key='grip_checkpoint_v21_'+id,source=readFileSync('tests/fixtures/v22-'+id+(book?'-book':'')+'.json','utf8');
 const old=JSON.parse(source);
 store.set(key,source);
 const game=rig(Date,disk);
 assert(game.start(id,{resume:true}));
 const n=old.stops.length;
 assert.deepEqual(game.S.gradeTrail,old.stops.map(m=>m.grade));
 assert.deepEqual(game.S.roadLog,old.road.log);
 assert.equal(game.S.s,game.L.stops[n-1].s);assert(!game.blockingCrossing(game.S.s));
 assert.equal(game.S.gpa,game.courseAverage(game.S.gradeTrail,game.S.roadLog).gpa);
 const pilot=drive(game);
 for(let i=0;i<2000&&!game.S.done&&game.S.stopIdx===n;i++)game.sim(.1,pilot);
 assert.equal(game.S.stopIdx,n+1);
 const migrated=rig(Date,disk);
 assert(migrated.start(id,{resume:true}));
 assert.deepEqual(migrated.S.gradeTrail,game.S.gradeTrail);
 assert.deepEqual(migrated.S.roadLog,game.S.roadLog);
 migrated.sim(450,drive(migrated));
 assert(migrated.S.done&&migrated.passedRun());
 console.log(id,book?'Rulebook':'standard','v2.2 → v2.3 → reload →',migrated.S.lessonGrade);
}
