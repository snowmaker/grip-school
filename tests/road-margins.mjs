// Additional release check for first-time drivers who respond to yellow,
// coast from farther out, or already have the wheel brake on as they let go.
import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
import {delayedReader} from './read-panel.mjs';
const g=rig(),signals=new Map();
for(const id of ['L6','EX','SHIFT'])for(const book of [false,true]){
   const p=g.classPlan(id,book);
   for(let seed=0;seed<50;seed++){
      for(const e of g.roadPlan(p,seed))if(e.kind==='signal')signals.set(e.name,e);
   }
}
assert.equal(signals.size,4);
let samples=0,minimum=Infinity,held=Infinity;
const marks={A:0,B:0};
for(const [name,entry] of signals){
   for(const [open,brake] of [[.105,.601],[.64,.12],[.46,.64],[.64,.64]]){
      for(const style of ['coach','yellow','pedal','coast']){
         const start=entry.s-48,light={...entry};
         g.start('L6',{seed:8,book:false});
         const s=g.S;
         s.events=[light];g.L.stops=[{s:light.s+90,label:'Passenger'}];
         Object.assign(s,{s:start,lastMark:start,v:4.247,lastV:4.247,locked:true,grip:1,
            bitten:true,settle:4,state:'running',boardT:0,cleared:true,dwelling:false});
         const read=delayedReader(g.keys,words=>words.includes('↓')?open:brake);
         let next=0;
         while(s.t<28&&!s.done&&!light.doneAt){
            g.sim(.05,s=>{
               if(s.t<next)return;
               next=s.t+.03;
               let words=g.signalCode().action;
               if(style==='yellow'&&light.yellowAt&&!s.roadStep)words='↓';
               if(style==='pedal'&&light.yellowAt&&s.roadStep<2)words+=' Space';
               if(style==='coast'&&!s.roadStep&&s.s>=light.s-24)words='↓';
               read(s.t,words);
            });
         }
         const m=s.roadLog[0],where=[name,style,open,brake].join(' ');
         assert(m&&m.off<=0&&!m.penalty&&!s.fail&&light.holdAt<light.greenAt,where);
         assert.equal(s.signalLog.filter(e=>e.kind==='clear'&&e.count===2).length,1);
         assert.equal(s.stopIdx,0);
         assert(['A','B'].includes(m.grade));
         marks[m.grade]++;samples++;
         minimum=Math.min(minimum,-m.off);
         held=Math.min(held,light.greenAt-light.holdAt);
      }
   }
}
assert.equal(samples,64);
console.log(samples,'signal stops across four intersections, four approaches and four timing pairs.');
console.log(marks.A,'A and',marks.B,'B. No incursions. Closest margin',minimum.toFixed(3),'m, shortest hold',held.toFixed(3),'s ✓');
