import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
import {details} from './pilot.mjs';
// Unit check the internal control recommendations, including the hidden
// states used to dimension the gauge. tests/student exercises visible text
// separately for L1 and L2. The exam must not display these recommendations.
const g=rig();
for(const weather of ['golden','fog'])for(const id of ['L1','L2','L3','L4','L5','L6','EX','EX-book','SHIFT','SHIFT-book','DAILY']){
 let low=101,high=0,max=0,err=0;
 for(let delay of [.12,.19,.23,.31,.4]){
   g.start(id.replace('-book',''),{book:id.includes('book'),weather});
   let next=0;
   g.sim(1450,s=>{
     if(s.t<next)return;next=s.t+delay;
     const cmd=g.drivingCue(),k=g.keys;
     k.arrowup=['pull','tighten','creep','hillGrip'].includes(cmd);k.arrowdown=['open','brake','wait'].includes(cmd);
     k[' ']=['holdBrake','brake','wait','sandBrake','hillGrip'].includes(cmd);
     k.x=cmd==='sand'||cmd==='sandBrake';
   });
   const r=details(g);
   low=Math.min(low,r.score);high=Math.max(high,r.score);max=Math.max(max,...r.offs.map(Math.abs));
   if(!r.done||r.fail||r.made!==r.target||r.score<70){err++;console.log(id,delay,JSON.stringify(r).slice(0,460));}
 }
 console.log(weather,id,'cue score',low+'–'+high,'worst stop',max,'m');
 assert.equal(err,0);
}
