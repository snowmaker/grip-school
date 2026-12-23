// Alternate between two independent instances of the fixed step simulator.
// They have only their string-based storage in common.
import {strict as assert} from 'node:assert';
import {rig} from './rig.mjs';
import {drive} from './pilot.mjs';
const memory=new Map();
const disk={
  setItem(key,value){memory.set(key,String(value));},
  getItem(key){return memory.get(key)??null;},
  removeItem(key){memory.delete(key);}
};
let a=rig(Date,disk),b=rig(Date,disk),hillChecks=0,levelChecks=0;
for(const id of ['EX','SHIFT'])for(const book of [false,true]){
 a.start(id,{book});
 const total=a.L.stops.length;
 let count=0;
 for(let i=1;i<=total;i++){
   const d=drive(a);
   while(!a.S.done&&a.S.stopIdx<i&&a.S.t<1600)a.sim(.2,d);
   const state=a.S,mark=state.stopLog.at(-1);
   assert.equal(state.stopIdx,i);
   assert.equal(state.missed,0);
   if(i===total)break;
   const location=mark.label, checkpoint=JSON.parse(disk.getItem('grip_checkpoint_v21_'+id));
   assert.equal(checkpoint.stops.at(-1).label,location);
   assert(b.start(id,{resume:true,book:!book}),location);
   assert.equal(b.S.s,mark.s);assert.equal(b.S.t,mark.t);
   assert.equal(b.S.v,0);assert.equal(b.S.grip,0);
   const onSlope=Math.abs(b.P(mark.s).g)>.0055;
   assert.equal(b.S.wheel,onSlope?1:0,location+' initial wheel pressure');
   if(onSlope){
      hillChecks++;
      assert(b.S.hillStart);
      assert.match(b.S.subtitle,/Hold the brake.*[Tt]wo bells.*take the rope/);
   }else levelChecks++;
   assert.equal(b.S.lastMark,a.L.stops[i-1].s);
   assert.equal(b.S.exchanges,state.exchanges);
   assert.equal(b.S.boardT,state.boardDur);
   assert.equal(b.L.stops.length,total);assert.equal(b.L.book,book);
   assert.deepEqual(b.S.shift,state.shift);
   assert.deepEqual(b.S.stopLog,state.stopLog);
   assert.deepEqual(b.S.gradeTrail,state.gradeTrail);
   assert.equal(b.S.gpa,state.gpa);
   assert.equal(b.S.score,state.score);
   assert.equal(b.S.notes.length,state.notes.length);
   assert.equal(b.S.resumeAt,mark.t);
   assert.equal(b.S.signalLog.length,state.signalLog.length);
   assert(!b.S.fail&&!b.S.done);
   [a,b]=[b,a];count++;
 }
 assert.equal(a.S.stopIdx,total);
 assert(a.passedRun(),JSON.stringify(a.S.notes.slice(-4)));
 console.log(id,book?'Rulebook':'Standard',count,'independent reloads,',a.S.stopsMade,'stops,',a.S.gpa.toFixed(2),'GPA ✓');
}


// Drive past the normal stripe using only the grip and pedal. Move the
// driver's aiming point, never the official marks or the simulated car.
// Completed late stops are valid places to restart. A pass-through must
// keep the last safe place until the next real stop, then still count as F.
for(const id of ['EX','SHIFT'])for(const book of [false,true]){
 const slot='grip_checkpoint_v21_'+id;
 for(const [aim,grade,points] of [[1,'C',2],[3.5,'D',1]]){
    a.start(id,{book});
    const {stops,tolerance}=a.L;
    const plan={...a.L,stops:stops.map((mark,i)=>i<2?
      {...mark,s:mark.s+tolerance+(i===0?aim:6.5)}:mark)};
    const pilot=drive({keys:a.keys,LETGO:a.LETGO,P:a.P,L:plan});
    function until(n){
       while(!a.S.done&&a.S.stopIdx<n&&a.S.t<600)a.sim(.1,pilot);
       assert.equal(a.S.stopIdx,n);
    }
    until(1);
    const saved=disk.getItem(slot);
    assert(saved);assert.equal(a.S.gpa,points);assert.equal(a.S.stopsMade,1);
    assert.equal(a.S.gradeTrail[0],grade);
    assert.equal(a.S.stopLog[0].s-stops[0].s,a.S.stopLog[0].off);
    assert(a.S.stopLog[0].off>tolerance);
    if(id==='SHIFT')assert.equal(a.S.shift.served,1);
    assert(b.start(id,{resume:true}));assert.equal(b.S.v,0);assert.equal(b.S.grip,0);
    assert.equal(b.S.s,a.S.stopLog[0].s);assert.deepEqual(b.S.gradeTrail,[grade]);
    assert.deepEqual(b.S.shift,a.S.shift);
    until(2);
    assert.deepEqual(a.S.gradeTrail,[grade,'F']);
    assert.equal(disk.getItem(slot),saved);
    until(3);
    assert.equal(a.S.missed,1);
    assert(b.start(id,{resume:true}));assert.deepEqual(b.S.gradeTrail,a.S.gradeTrail);
    assert.equal(b.S.missed,1);assert.equal(b.S.stopsMade,2);
    // Sum integer tenths before dividing, as on the clipboard. A timed
    // road wait can change the third mark to A− (3.7), for example.
    const rides=a.S.roadLog.filter(r=>r.counts);
    assert.deepEqual(b.S.roadLog,a.S.roadLog);
    assert(rides.every(r=>r.kind==='flag'&&r.grade==='A'));
    const tenths=10*points+Math.round(10*a.S.stopLog[2].points)+40*rides.length;
    assert.equal(b.S.gpa,tenths/(30+10*rides.length));
    assert.equal(b.S.gpa,a.S.gpa);
    assert.deepEqual(b.S.shift,a.S.shift);
 }
 console.log(id,book?'Rulebook':'Standard','C and D restart at rest, an F keeps the prior checkpoint and counts at the next save ✓');
}
assert(hillChecks>=4&&levelChecks>=40);
console.log(hillChecks,'hillside and',levelChecks,'level boarding positions resumed with the correct brake pressure ✓');
