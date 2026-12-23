// Verify that a fresh driver can complete every route after the handoff.
// The helper has access only to the same keys and time steps as the pilot.
import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
import {drive} from './pilot.mjs';
import {drills,takeApproach} from '../scripts/short-runs.mjs';

const g=rig();
for(const q of drills){
   function driveIn(){
      g.start(q.id,{seed:q.seed,book:false,weather:'golden'});
      const s=takeApproach(g,q,drive);
      assert(!s.done&&!s.fail&&s.wet===(q.id==='L5'||q.id==='SHIFT'),q.key);
      assert(!s.stopNow&&!s.roadStep&&!s.dwelling,q.key);
      assert.equal(s.seed,q.seed);
      const event=s.events[s.roadIndex];
      if(['flag','scooter','santa','crossing','robotaxi'].includes(q.key)){
         assert.equal(event.kind,q.key);
         assert(event.calledAt==null&&event.s-s.s>35);
         if(q.key==='robotaxi')assert(event.cone);
      }
      if(q.key==='hill'){
         assert(s.hillStart&&s.v===0&&s.grip===0&&s.wheel===1);
      }else{
         assert(s.locked&&Math.abs(s.v-4.247)<.001&&s.grip===1);
         if(q.key==='paint')assert(s.wheel>.5&&g.P(s.s).g<-.20);
         if(q.key==='sand')assert(s.sand===8&&s.sandM===0);
      }
      return [s.t,s.s,s.stopIdx,s.roadIndex,s.gradeTrail.slice(),s.roadLog.map(e=>e.s)];
   }
   const before=driveIn();
   assert.deepEqual(driveIn(),before);
   const run=g.sim(1700,drive(g));
   assert(run.done&&!run.fail&&g.passedRun(),q.key+' '+run.fail);
   assert(run.roadLog.every(e=>!e.penalty),q.key);
   assert.equal(run.gradeTrail.length,g.L.stops.length);
   assert.deepEqual(run.gradeTrail.slice(0,before[2]),before[4]);
   console.log(q.key,before[1].toFixed(2)+' m',run.lessonGrade,run.gradeTrail.length,'regular stops and',run.roadLog.length,'road entries');
}
