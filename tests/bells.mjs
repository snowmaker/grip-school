import {rig} from './rig.mjs';
import {drive} from './pilot.mjs';
import assert from 'node:assert/strict';
const g=rig();
g.start('L1');
assert.match(g.S.subtitle,/coffee/);
g.sim(1.4);assert.equal(g.S.bellsRung,1);assert.equal(g.S.cleared,false);
g.sim(.3);assert.equal(g.S.bellsRung,2);assert.equal(g.S.state,'running');assert.equal(g.S.cleared,true);
for(const book of [false,true]){
 g.start('L1',{book});g.sim(2.1);
 const base=g.S.signalLog.length;
 for(let n=1;n<=4;n++){
    for(let j=0;j<n;j++){g.ringGong();g.sim(.158);}g.sim(.48);
    assert.equal(g.S.signalLog.length,base);assert.equal(g.S.v,0);assert.equal(g.S.s,g.L.start);
    assert.equal(g.S.score,100);assert.equal(g.S.notes.length,0);
 }
 assert.equal(g.S.gongs,10);assert.equal(g.S.stopNow,false);
 g.sim(4,s=>g.keys.arrowup=s.grip<.38||s.locked);
 g.requireStop();assert.equal(g.S.bells,3);
 g.sim(6,s=>{g.keys.arrowup=false;g.keys.arrowdown=true;g.keys[' ']=true;});
 assert(!g.S.stopNow);assert.ok(g.S.v<.04);assert(!g.S.fail);
}
g.start('EX');g.sim(1400,drive(g));
const go=g.S.signalLog.filter(entry=>entry.kind==='go'),next=g.S.signalLog.filter(entry=>entry.kind==='request');
assert.equal(go.length,11);assert.equal(next.length,11);assert.equal(g.S.done,true);
console.log('One, two, three, unscored gong in both modes, clearance after second ding and 11 exam requests ✓');
// The same stop stripe is visible between the rails and on the lower ruler.
// Check the instructions Lou actually gives at speed in both game modes.
for(const book of [false,true]){
 for(const [id,name,line] of [['L1','Ellis',/One bell for Ellis.*stripe in the green zone/],['SHIFT','Sutter',/Sutter.*stripe/]]){
   g.start(id,{book});
   const control=drive(g);
   let heard=0;
   g.sim(id==='L1'?36:180,s=>{
      control(s);
      if(s.subUntil>s.t&&s.subtitle.includes(name)){
         assert.match(s.subtitle,line);
         assert.equal(g.L.stops[s.stopIdx].label,name);
         assert.equal(s.bells,1);
         heard++;
      }
      assert.doesNotMatch(s.subtitle,/yellow (bar|line|stripe)/i);
   });
   assert(heard>120,id+' '+name+' rider line too short');
 }
}
console.log('Ellis and Sutter use the stop stripe in both service plans ✓');
