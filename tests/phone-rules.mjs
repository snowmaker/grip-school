// Fixed-step safety tests for the short courses. The driver obeys only
// touch prompts, with reaction time in real seconds, including focus time.
import assert from 'node:assert/strict';
import {phoneRig,runTrip} from './phone-core.mjs';
const g=phoneRig(),pass=(cond,label,r)=>assert(cond,label+' '+JSON.stringify(r));
const rows=[],actions=new Set(),coaches=new Set();
for(const {id} of g.rides){
   if(id==='TURN')continue;
   g.start(id);
   for(const stop of g.l.stops){
      const walk=stop.walk;
      assert(walk&&walk.b>stop.s-30&&walk.a<stop.s+10,id+' has a crosswalk on the approach ruler');
      for(const edge of [-1,0,1]){
         assert(!g.blockingCrossing(stop.s+edge*g.l.tolerance),id+' green target overlaps zebra');
      }
   }
}
console.log('Both platforms clear on all 13 phone targets, including the dip and the far side ✓');
const count={L4:2,L1:2,L2:2,L3:3,L5:2,L6:1,DAILY:1};
const checkCue=(g,t,c)=>{
 const cue=g.cue(),text=cue.action+' '+cue.detail;
 if(!coaches.has(text)){
   assert.doesNotMatch(text,/\b(press [a-z]|keyboard|arrow|space|mouse|esc|key|trackpad|shift|wasd)\b|[↑↓↵⇧]/i);
   coaches.add(text);
 }
 if(t>0)actions.add(c);
};
for(const {id} of g.rides){
 const grades=[];
 for(const lag of [.05,.19,.38,.64,.95,1.24,1.50]){
    const r=runTrip(g,id,lag,{tweak:checkCue});
    pass(r.complete,'unfinished',r);
    if(id==='TURN'){
       assert(r.sec>14&&r.sec<25);
       pass(g.t.locked&&Math.abs(g.t.angle-Math.PI)<1e-8,'misaligned',r);
       if(lag<.3)pass(r.grade[0]==='A','late input grading',r);
    }else{
       pass(!g.s.fail&&g.s.done&&g.s.stopsMade===count[id]&&!r.resets,'stop count',r);
       pass(r.marks.length===count[id]&&!r.slides,'marks or slides',r);
       pass(r.gpa>=2.0&&r.marks.every(letter=>!/^[DF]/.test(letter)),'poor grade',r);
       pass(r.offsets.every(x=>Math.abs(x)<3.05),'outside zone',r);
       if(lag===.64&&id==='L4'){
          pass(r.sec<64&&r.gpa>3.9&&r.offsets.every(x=>Math.abs(x)<=.4),'first ride precision',r);
          pass(r.wave&&r.gongs===1&&g.s.lurches===0,'wave',r);
       }
       if(id==='L4')pass(r.sec<75&&g.s.maxV<5&&r.wave,'no runaway',r);
       if(id==='L5')pass(r.sand===2&&r.trail.filter(k=>k==='sand').length===2,'sand',r);
       if(id==='L6'){
          pass(r.roads[0][0]==='signal'&&r.roads[0][1]==='A','signal',r);
          pass(r.roads[1][0]==='truck'&&!r.roads[1][1]&&r.gongs===1,'truck',r);
       }
       if(id==='L2'||id==='L3')pass(r.trail.includes('coast')&&!r.debits.some(x=>['push','snag'].includes(x)),'rope crossing',r);
    }
    grades.push(r.grade);rows.push(r);
 }
 console.log(id,'50–1500 ms',grades.join(' '),'·',rows.at(-4).sec+' s at 640 ms');
}
for(const kind of ['go','coast','brake','gong','push','rest','sand','stopping','grade','wait'])assert(actions.has(kind),kind);
assert.equal(new Set(g.rides.map(r=>r.id)).size,8);
const today=runTrip(g,'DAILY',.64);
assert.deepEqual(today,runTrip(g,'DAILY',.64));
assert.equal(g.marks[g.l.date].grade,'A+');
const shortBrake=runTrip(g,'L4',.64,{actions:['go','brake']});
pass(shortBrake.complete&&shortBrake.gpa>=3.3&&!shortBrake.resets,'pedal release',shortBrake);
const unassisted=runTrip(g,'L4',.64,{actions:['go']});
pass(unassisted.complete&&unassisted.gpa<2&&!unassisted.resets,'cannot win without braking',unassisted);
const dry=runTrip(g,'L5',.64,{actions:['go','coast','brake']});
pass(dry.complete&&dry.slides>=1&&!dry.sand&&dry.gpa<3,'forgot sand',dry);
const wait=runTrip(g,'L6',.64,{actions:['go','coast','brake']});
const hurry=runTrip(g,'L6',.64);
pass(wait.sec>hurry.sec&&hurry.gongs===1,'gong speeds clearance',hurry);
const tourist=runTrip(g,'L6',.64,{seed:1,tweak:checkCue});
pass(tourist.complete&&tourist.roads[1][0]==='tourist'&&!tourist.roads[1][1]&&tourist.gongs===1,'tourist',tourist);
console.log('The pedal alone opens the grip. Ignoring the brake fails. Sand prevents sliding. The bell works at both obstacles. ✓');
function ticks(t){for(let i=0;i<Math.round(120*t);i++)g.step();}
g.start('L4',0);const start=g.s.s;
ticks(12);
assert.equal(g.s.s,start);assert.equal(g.s.v,0);assert.equal(g.cue().kind,'go');
g.start('L4',0);g.act('go');ticks(.6);assert.equal(g.s.s,start);assert.equal(g.s.grip,0);
ticks(5);assert(g.s.s>start&&g.s.locked);
g.start('TURN',0);ticks(12);assert.equal(g.t.angle,0);
g.act('push');ticks(3);g.act('rest');ticks(4);
assert(g.t.angle>0&&!g.t.locked&&g.t.speed===0);
const stopped=g.t.angle;ticks(6);assert.equal(g.t.angle,stopped);
console.log('No input means no travel. An early start waits for clearance. Letting go arrests the turntable. ✓');
let trials=0;
for(const [id,index,distances] of [
   ['L4',0,[38,26,18,12,7]],['L4',1,[53,16,13]],['DAILY',0,[51,27]],
   ['L2',0,[38,17,10]],['L2',1,[38,28,26,25,23,21,19,17,15,12,10,7]],
   ['L3',0,[26,19]],['L3',1,[29,23,16,12,8]],['L3',2,[31,17]]
]){
   for(const d of distances){
      let bumped=false;
      const r=runTrip(g,id,.64,{tweak:(g,sec,k)=>{
         if(!bumped&&g.goal().d<=d&&g.s.stopIdx===index&&g.s.v>2.4&&g.s.state==='running'){
            g.act('brake');bumped=true;
         }
         checkCue(g,sec,k);
      }});
      pass(bumped&&r.complete&&!r.resets&&!g.s.fail&&r.marks.length===count[id],'extra brake at '+d,r);
      pass(!r.debits.some(k=>['push','snag','stall','upgrade','dropgrade','downhill','speed'].includes(k)),'hill safety '+d,r);
      if(id==='L4'&&!index&&d===18)pass(r.marks[0]===g.s.stopLog[0].distanceGrade&&g.s.stopLog[0].corrected&&r.trail.includes('creep'),'recover short',r);
      trials++;
   }
}
console.log(rows.length+' timed runs, '+trials+' off-cue pedal taps, '+coaches.size+' coach messages. All clear.');
