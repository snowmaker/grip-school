import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
import {drive} from './pilot.mjs';
const g=rig();
g.start('L1');
g.sim(3500);
const at=g.tape;
assert(at.used>1&&at.used<=25600);
assert(at.period>=20);
assert(at.bytes<=2.3e6);
for(let t of [0,1.6,50,1000,1800,2680,3120,3486,3499]){
 const f=g.read(t);
 assert(Math.abs(f.t-t)<.001);
 assert.equal(f.grip,0);
 assert.equal(f.s,8);
 assert.equal(f.v,0);
}
g.start('EX');
assert.equal(g.tape.used,1);
g.sim(1200,drive(g));
assert(g.S.done);
assert.equal(g.tape.period,10);
const end=g.read(g.S.t);
assert(Math.abs(end.s-g.S.s)<.001);
console.log('Long replay kept within',at.bytes,'bytes.',g.tape.used,'frames in a complete exam. End position exact to 1 mm.');

// A tick containing a note can also board passengers, clear a road hold
// or apply sand. At that exact time, seek to the completed tick. Check
// every sample, including the far side of a seek in reverse order.
let checked=0;
for(const level of ['L4','L5','EX','SHIFT']){
   const frames=[];
   g.start(level,{book:false,seed:28504});
   const pilot=drive(g);
   g.sim(1800,s=>{
      pilot(s);
      if(Math.round(s.t*120)%10===0){
         const {t,v,s:front,grip,state,exchanges,boardT,stopIdx,roadStep}=s;
         frames.push({t,v,s:front,grip,state,exchanges,boardT,stopIdx,roadStep});
      }
   });
   assert(g.S.done&&!g.S.fail);
   for(const frame of frames.reverse()){
      const f=g.read(frame.t);
      for(const field of ['state','exchanges','stopIdx','roadStep'])assert.equal(f[field],frame[field],level+' at '+frame.t+' '+field);
      for(const field of ['s','v','grip','boardT'])assert(Math.abs(f[field]-frame[field])<.0003,level+' at '+frame.t+' '+field);
      checked++;
   }
}
console.log(checked,'exact seeks covering boarding, sand, street events and resumed motion ✓');
