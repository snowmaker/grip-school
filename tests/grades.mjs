import {rig} from './rig.mjs';
import {drive} from './pilot.mjs';
import assert from 'node:assert/strict';
const g=rig(),k=g.keys;
const marks=['A+','A','A−','B+','B','B−','C'];
for(const [i,d] of [.5,1,1.5,2,2.5,3,3.7].entries()){
 for(const sign of [1,-1]){
   const hit=g.gradeStop(d*sign,3.7);
   assert.equal(hit.grade,marks[i]);
   assert.equal(g.gradeStop((d+.00001)*sign,3.7)?.grade,marks[i+1]||'C');
   assert.equal(g.gradeStop(d*sign,3.7,{rough:true}).grade,marks[i+1]||'C−');
   assert.equal(g.gradeStop(d*sign,3.7,{worn:true}).grade,marks[i+1]||'C−');
 }
}
assert.equal(g.gradeStop(0,2.5,{corrected:true}).grade,'A+');
assert.equal(g.gradeStop(2.6,2.5).grade,'B−');
assert.equal(g.gradeStop(-2.6,2.5).grade,'B−');
assert.equal(g.gradeStop(0,3.7,{rough:true,worn:true}).grade,'A−');
assert.deepEqual(g.gradeAverage(['B−','B+']),{gpa:3,lessonGrade:'B'});
assert.deepEqual(g.gradeAverage(['A','C','F']),{gpa:2,lessonGrade:'C'});
assert.deepEqual(g.gradeAverage(['D']),{gpa:1,lessonGrade:'D'});
assert.deepEqual(g.gradeAverage(['D','C','F']),{gpa:1,lessonGrade:'D'});
assert.deepEqual(g.gradeAverage(['D','A','A']),{gpa:3,lessonGrade:'B'});
const narrow=g.gradeAverage([...Array(17).fill('B'),'A+','A+','B+','F']);
assert.equal(narrow.lessonGrade,'B−');
assert.equal(g.gpaText(narrow.gpa),'2.995');
assert.equal(g.gpaText(3),'3.00');
assert.equal(g.gpaText(null),'—');
for(let n=1;n<=23;n++)for(let sum=0;sum<=43*n;sum++){
 const value=sum/(10*n),display=Number(g.gpaText(value));
 for(const pass of [2,3])assert.equal(display>=pass,value>=pass);
}
for(const tolerance of [2.5,2.9,3.1,3.3,3.5,3.7]){
   for(const [gap,letter,points]of [[.00001,'C',2],[2,'C',2],[2.00001,'D',1],[5,'D',1],[5.00001,'F',0]]){
      for(const opts of [{},{rough:true,worn:true,corrected:true}]){
         const result=g.gradeStop(tolerance+gap,tolerance,opts);
         if(tolerance+gap<=3)assert.deepEqual(result,g.gradeStop(tolerance+gap,3.7,opts));
         else assert.deepEqual(result,{grade:letter,distanceGrade:letter,points});
         assert.deepEqual(result,g.gradeStop(-tolerance-gap,tolerance,opts));
      }
   }
}
g.start('EX');
let trial=g.S;
for(const [grade,pass] of [['B',true],['B−',false],['A+',true]]){
   trial.gradeTrail=g.L.stops.map(()=>grade);
   Object.assign(trial,g.gradeAverage(trial.gradeTrail));
   trial.score=pass?0:100;
   assert.equal(g.passedRun(),pass);
   trial.fail='Automatic fail';assert(!g.passedRun());trial.fail=null;
}
console.log('Signed grade boundaries, lurch, wear, first halt, exact GPA and B threshold ✓');
function place(id,index,d){
 g.start(id);
 const stp=g.L.stops[index];
 Object.assign(g.S,{t:32,state:'running',cleared:true,dwelling:false,s:stp.s-d,stopIdx:index,wheel:1});
 k[' ']=true;
 return stp.s;
}
let count=0;
for(const [id,idx]of [['L1',0],['L2',0],['L3',1],['L4',3],['L5',1],['EX',1]]){
 for(const delay of [.12,.18,.24,.28,.33]){
   const loc=place(id,idx,4);
   g.sim(.5);
   const s=g.S;
   assert.equal(s.stopIdx,idx);
   assert.equal(s.feedback.kind,'short');assert.equal(s.feedback.off,-4);
   assert.match(s.feedback.text,/4\.0 m short/);assert.equal(s.notes.filter(n=>n.code==='short').length,1);
   if(s.onRope)assert.match(s.feedback.text,/ease ↑ to creep up, then stop again/);
   else assert.match(s.feedback.text,/push/);
   let at=0,max=0;
   g.sim(14,s=>{
      if(s.stopIdx!==idx){k.arrowup=false;k.arrowdown=true;k[' ']=true;return;}
      max=Math.max(max,s.v);
      if(s.t<at)return;at=s.t+delay;
      const cmd=g.drivingCue();
      k.arrowup=['creep','tighten','pull','hillGrip'].includes(cmd);
      k.arrowdown=['open','wait','brake'].includes(cmd);
      k[' ']=['brake','holdBrake','wait','hillGrip'].includes(cmd);
   });
   const hit=s.stopLog[0];
   assert(hit?.corrected&&hit.off!==null&&hit.points<=3&&hit.s>loc-4,JSON.stringify([id,delay,s.stopIdx,s.s-loc,hit,s.notes.slice(-3)]));
   assert.equal(s.stopIdx,idx+1);assert.equal(s.gradeTrail.length,1);
   assert.equal(hit.off,-4);assert.equal(hit.berthOff,hit.s-loc);assert.equal(hit.grade,hit.blocked?'D':'C');
   if(id==='L1')assert(max<2);
   ++count;
 }
}
console.log(count,'four-metre recoveries using grip and wheel, including the rope-free push at Beach ✓');
for(const id of ['L1','L3','EX']){
 place(id,0,.4);g.S.dieStress=.95;g.sim(.01);
 assert.equal(g.S.stopLog[0].grade,id==='L1'?'A+':'A');
 assert.equal(g.S.dieStress,0);
 place(id,0,-3.8);g.sim(.01);
 assert.equal(g.S.gradeTrail[0],'C');assert.equal(g.S.feedback.kind,'overrun');
 assert.equal(g.S.subtitle,'A little long. Folks, step back a few feet.');assert.equal(g.S.missed,0);
 assert.equal(g.S.stopsMade,1);assert.equal(g.S.state,'boarding');
}
// On Pine, a late pull and immediate full brake add to gravitational deceleration.
g.start('L2');g.sim(28,drive(g,{naive:true,delay:.11,openAt:8,brakeAt:8}));
assert(g.S.stopLog.some(e=>e.rough&&e.peakDecel>1.9&&e.grade!==e.distanceGrade));
assert(g.S.stopsMade===1&&g.S.stopLog[0].distanceGrade==='B+');
console.log('Actual braking lurch costs a notch, die wear charges only once, late bands measured from the far edge ✓');
for(const [brake,expected] of [[2.64,'C'],[-1,'D'],[-7,'F']]){
   g.start('L1');
   let rolling=false;
   g.sim(25,s=>{
      const d=g.L.stops[0].s-s.s;
      k.arrowup=s.cleared&&(s.grip<.38||s.locked)&&d>8;
      k.arrowdown=d<=8;k[' ']=d<brake;
      if(d< -3.7&&d> -8.7&&s.v>.04){
         rolling=true;assert.equal(s.stopIdx,0);assert.equal(s.gradeTrail.length,0);
         assert.match(g.signalCode().action,/Past the zone/);
      }
   });
   const s=g.S,event=s.stopLog[0];
   assert(rolling);assert.deepEqual(s.gradeTrail,[expected]);
   assert.equal(s.notes.filter(n=>['mark','crosswalk'].includes(n.code)).length,1);
   assert.equal(s.exchanges,Number(expected!=='F'));assert.equal(s.missed,Number(expected==='F'));
   if(expected==='F'){
      assert.equal(s.subtitle,'We missed Ellis entirely.');assert.equal(event.off,null);
   }else{
      assert(s.dwelling&&s.v===0&&event.beyond>0);
      assert.match(s.feedback.text,/m past zone/);
      assert.match(s.subtitle,expected==='C'?/A little long/:/blocking the crosswalk/);
   }
}
// A car passing straight through the Taylor intersection neither earns a
// distance mark nor ends a run while it is still moving.
g.start('L3');
const taylor=g.L.stops.at(-1);assert.equal(taylor.s,g.BERTH.Taylor);
Object.assign(g.S,{s:taylor.s-.55,grip:1,v:4.247,lastV:4.247,stopIdx:2,cleared:true,state:'running',dwelling:false});
g.sim(1.31);assert.equal(g.S.done,false);assert(g.S.s>taylor.s+3.3);
assert.equal(g.S.feedback,null);assert.equal(g.drivingCue(),'brake');
g.sim(.92);assert.equal(g.S.feedback.grade,'F');assert(!g.S.done);
k.arrowdown=k[' ']=true;g.sim(6);
assert(g.S.done&&!g.S.fail&&g.S.finalOverrun===false);
console.log('Taylor pass-through earns F and the driver must still stop ✓');

// A real stop earns the same letter on every route, measured from that
// route's own tolerance. Shift requests need a passenger exchange even for D.
for(const id of ['L1','L2','L3','L4','L5','EX','SHIFT']){
   g.start(id);
   const edge=g.L.tolerance;
   for(const [outside,letter]of [[.001,'C'],[2,'C'],[2.001,'D'],[5,'D'],[5.001,'F']]){
      place(id,0,-(edge+outside));
      g.sim(.125);
      const {gradeTrail,stopLog,feedback,stopsMade,missed,shift}=g.S;
      const first=g.L.stops[0],blocked=g.blockingCrossing(first.s+edge+outside);
      const expected=letter==='F'?letter:blocked?'D':edge+outside<=3?'B−':letter;
      assert.deepEqual(gradeTrail,[expected],id+' at '+outside);
      assert.equal(stopLog.length,1);
      assert.equal(missed,Number(letter==='F'));assert.equal(stopsMade,1-missed);
      assert.equal(feedback.kind,missed?'miss':'overrun');
      if(!missed)assert(Math.abs(stopLog[0].beyond-outside)<1e-8);
      if(shift)assert.equal(shift.served,1-missed);
   }
}
console.log('35 boundary stops across lessons and both full runs, including late passenger exchanges ✓');
