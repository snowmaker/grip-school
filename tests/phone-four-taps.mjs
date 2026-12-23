// A distracted player may watch the bay instead of ringing, tap the green
// plate instead of dragging and go straight to the red pedal at the prompt.
// Check this simpler first ride as well as the full gesture sequence.
import assert from 'node:assert/strict';
import {phoneRig,runTrip} from './phone-core.mjs';
const driver=phoneRig();
const waits=[.16,.42,.64,.96,1.28,1.76,2.1];
let attempts=0,maxTime=0,short=Infinity,long=-Infinity;
const marks=new Set();
for(const read of [0.32,8]){
 for(const first of waits)for(const second of waits){
   const pauses=[read,first,read,second];
   const plan=['go','brake','go','brake'];
   let at=null,position=-1;
   const taps=[];
   const ride=runTrip(driver,'L4',0,{actions:[],tweak:(g,t,cue)=>{
     if(cue!==plan[taps.length])return;
     if(at===null){
       if(cue==='go')position=g.s.s;
       at=t+pauses[taps.length];
     }
     if(cue==='go'){
       assert.equal(g.s.s,position,'car moved before the next tap');
       assert.equal(g.s.v,0);
     }
     if(t>=at-1e-7){
       taps.push(cue);
       g.act(cue);
       at=null;
     }
   }});
   const context=JSON.stringify({pauses,taps,ride});
   assert.deepEqual(taps,plan,context);
   assert(ride.complete&&ride.sec<83&&ride.resets===0&&ride.gongs===0,context);
   assert(!driver.s.fail&&driver.s.stopsMade===2&&!driver.s.lurches,context);
   assert(ride.marks.length===2&&ride.offsets.every(v=>Math.abs(+v)<=4),context);
   assert(ride.gpa>=2,context);
   maxTime=Math.max(maxTime,ride.sec);
   short=Math.min(short,...ride.offsets);long=Math.max(long,...ride.offsets);
   for(const mark of ride.marks)marks.add(mark);
   attempts++;
 }
}
assert(marks.has('A+')&&marks.has('C'));
console.log(attempts+' one-thumb simulations. Grip, Brake, Grip, Brake. No gong or separate coast tap.');
console.log('Independent brake delays from 160 to 2100 ms. Up to 8 s to read before each departure.');
console.log('Both stops in the zone, no lurch or reset. Longest run '+maxTime+' s. Offsets '+short+' to +'+long+' m. Marks ranged from A+ to C.');
