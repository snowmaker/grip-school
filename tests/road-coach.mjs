import assert from 'node:assert/strict';
import {drive} from './pilot.mjs';
import {rig} from './rig.mjs';
import {delayedReader} from './read-panel.mjs';

const g=rig();
function runUntil(ready,d,seconds){
   for(let i=0;i<10*seconds&&!g.S.done&&!ready();i++)g.sim(.1,d);
   assert(ready(),JSON.stringify([g.S.t,g.S.s,g.S.fail,g.signalCode().action,g.S.events]));
}
const results=[];
for(const seed of [7,8])for(const weather of ['golden','fog']){
   for(const ms of [80,120,185,245,315,395,480,550,620,640,700,750,820,930,1000]){
      g.start('L6',{seed,weather});
      const reader=delayedReader(g.keys,ms/1000),seen=new Set();
      g.sim(165,s=>{
         const {action}=g.signalCode();
         if(action)seen.add(action);
         const warning=g.routeBriefing();
         if(warning)seen.add(warning.title);
         reader(s.t,action);
      });
      const s=g.S,[a,b]=s.roadLog;
      assert(s.done&&g.passedRun()&&s.stopsMade===1&&s.roadLog.length===2);
      assert(!a.penalty&&!b.penalty&&a.off<=0&&b.off<=-2.2);
      if(ms<=640)assert.equal(s.score,100);
      assert(seen.has('Red light ahead')&&seen.has(seed===7?'Tourist on the tracks':'Truck on the tracks'));
      assert([...seen].some(t=>t.includes('↓'))&&[...seen].some(t=>t.includes('Space')));
      assert.equal(s.signalLog.filter(e=>e.kind==='clear'&&e.count===2).length,2);
      results.push([seed,weather,ms,a.off,b.off]);
   }
}
console.log(results.length,'sign-only drills, 80–1000 ms in both weathers. All safe with full points through 640 ms ✓');

// A driver who stops immediately on sight of a distant obstruction must
// get the same acknowledgement as one who waits for the closer warning.
for(const seed of [7,8])for(const ring of [true,false]){
   g.start('L6',{seed});
   const pilot=drive(g),e=g.S.events[1];
   runUntil(()=>g.S.roadIndex===1&&e.s-g.S.s<72,pilot,70);
   assert(g.S.locked&&g.S.grip>.95&&e.calledAt==null);
   const brake=s=>{
      g.keys.arrowup=false;g.keys.arrowdown=true;
      g.keys[' ']=s.v<1.2||s.grip<.025;
   };
   runUntil(()=>e.holdAt!=null,brake,12);
   const gap=e.s-g.S.s;
   assert(gap>50&&g.S.roadStep===3);
   if(ring)g.ringGong();
   runUntil(()=>e.doneAt!=null,brake,10);
   assert(g.S.roadLog.at(-1).reason.includes('Good eyes'));
   assert.equal(g.S.stopIdx,0);
   assert(g.S.roadGoAt&&!g.S.cleared);
   g.sim(130,pilot);
   assert(g.S.done&&g.passedRun()&&g.S.stopsMade===1);
}
console.log('An early stop over 50 m back clears both blockers, with and without the gong ✓');

for(const id of ['EX','SHIFT']){
 const plan=g.classPlan(id,false);
 const layouts=Array.from({length:50},(_,seed)=>g.roadPlan(plan,seed));
 const seed=layouts.findIndex(es=>id==='EX'?es.filter(e=>e.kind==='signal').length===2:
    ['truck','signal','tourist'].every(k=>es.some(e=>e.kind===k)));
 assert(seed>=0);
 assert(layouts.some(es=>es.every(e=>e.kind!=='signal')),'every run had the same red');
 g.start(id,{seed});
 const d=drive(g);
 const expected=id==='EX';
 let lights=0;
 for(const e of g.S.events){
    runUntil(()=>e.calledAt!=null,d,1000);
    assert(!g.routeBriefing(),'drill-only briefing in service');
    const cue=g.signalCode().action;
    if(expected)assert(cue.length&&!/↑|↓|Space/.test(cue),cue);
    else assert.equal(cue,'');
    if(e.kind==='signal'){
       assert.equal(g.S.subtitle==='Red ahead!'&&g.S.subUntil>g.S.t,lights===0);
       lights++;
    }else assert(g.S.subUntil>g.S.t&&/track|California|waving|SantaCon|robotaxi|coned|Scooter/i.test(g.S.subtitle),g.S.subtitle);
    g.sim(3.7,d);
    assert.equal(g.signalCode().action,'');
    runUntil(()=>e.doneAt!=null,d,35);
    assert.equal(g.S.signal.kind,'clear');
 }
 assert.equal(lights,expected?2:1);
 console.log(id,'seed',seed,expected?'second red without a second call, cues fade':'no coach instructions during road events, Lou calls each kind','✓');
}
