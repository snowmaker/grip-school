// Cover the whole catalog. The controller used in the service stress
// tests never sees these per-type expectations.
import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
import {drive} from './pilot.mjs';
import {delayedReader} from './read-panel.mjs';

const g=rig(),kinds=['signal','truck','tourist','robotaxi','crossing','flag','scooter','santa'];
const pool={},longest={};
for(const id of ['EX','SHIFT'])for(const book of [true,false]){
 const plan=g.classPlan(id,book),hist=new Map(),key=id+(book?' book':'');
 let gap=0;
 for(let seed=0;seed<1000;seed++){
    const events=g.roadPlan(plan,seed);
    const dates=[plan.start,...plan.stops.map(m=>m.s),...events.map(e=>e.s),...g.LETGO.map(m=>m.s)].sort((u,v)=>u-v);
    for(let i=1;i<dates.length;i++)gap=Math.max(gap,dates[i]-dates[i-1]);
    assert(events.length>=(id==='EX'?4:6)&&events.length<=(id==='EX'?6:8));
    assert.equal(new Set(events.map(e=>e.s)).size,events.length);
    for(const [i,e] of events.entries()){
       assert(!i||e.s-events[i-1].s>80);
       assert(kinds.includes(e.kind));
       assert(Math.abs(g.P(e.s).g)<.08);
       if(['santa','scooter','crossing'].includes(e.kind)){
          for(const x of [e.s,e.target])assert(Math.abs(g.P(x).g)<1e-7,'landing '+JSON.stringify(e));
       }
       if(e.kind==='scooter'||e.kind==='santa')assert(['Green','Broadway'].includes(e.name));
       pool[e.kind]??=e;
       if(e.kind==='robotaxi')pool[e.cone?'coned':'plain']??=e;
       hist.set(e.kind,1+(hist.get(e.kind)||0));
    }
 }
 for(const type of kinds)if(!(book&&type==='signal'&&id==='SHIFT'))assert(hist.has(type),type+' missing in '+key);
 assert(gap/4.247<=90,'over 90 s of open track '+gap+' m');
 longest[key]=Math.round(gap/4.247*10)/10;
}
assert(pool.coned&&pool.plain);
const seasonPlan=g.classPlan('SHIFT',false);
let crowd=0,parade=0;
for(let i=0;i<250;i++){
 const fair=g.serviceSeed(i,2),holiday=g.serviceSeed(i,11);
 const summer=g.roadPlan(seasonPlan,fair),winter=g.roadPlan(seasonPlan,holiday);
 assert(!summer.some(e=>e.kind==='santa'));
 assert(!winter.some(e=>e.kind==='crowd'));
 assert.deepEqual(g.roadPlan(seasonPlan,holiday),winter);
 parade+=winter.filter(e=>e.kind==='santa').length;
 crowd+=summer.filter(e=>e.kind==='crowd').length;
}
assert(crowd>60&&parade>60);
console.log('4000 seeded trips. Longest distance between tasks in seconds at cable speed',longest);

// Exercise the actual 17% run-up, hold on the upper landing and new
// take-up without carrying the jaws over the cable. Full state cues here
// are what a student would see. Service itself only shows brief warnings.
let ix=0,slowest=Infinity,shortest=Infinity;
function approach(kind,clear=false){
 g.start('EX',{seed:28504,book:false});
 const e={...pool[kind]},s=g.S,start=e.target-48;
 Object.assign(s,{s:start,lastMark:start,stopIdx:0,events:[e],v:4.247,lastV:4.247,locked:true,
    grip:1,bitten:true,settle:4,state:'running',boardT:0,cleared:true,dwelling:false});
 g.L.stops=clear?[g.L.stops[2]]:[{s:e.s+167,label:'Next stop'}];
 return {s,e};
}
for(const delay of [.035,.08,.13,.2,.3,.35,.43,.5,.56,.6,.62,.64])for(const hz of [24,30,60]){
 const {e,s}=approach('crossing',true);
 const reader=delayedReader(g.keys,delay);
 let next=0,first=null,crossed=false;
 for(let i=0;i<420&&!s.done&&!s.stopLog.length;i++){
    g.sim(.1,()=>{
       if(s.t>=next){reader(s.t,g.cueText(g.drivingCue()));next+=1/hz;}
       if(e.holdAt&&!first)first=s.s;
       if(!crossed&&s.s>=g.LETGO[0].s){
          assert(s.grip===0&&s.v>2.5);
          crossed=true;slowest=Math.min(slowest,s.v);
       }
    });
 }
 assert(e.doneAt>e.holdAt&&crossed&&!s.fail&&s.roadLog.length===1&&!s.roadLog[0].penalty&&
   !s.notes.some(n=>['lurch','back','push','upgrade','crownstop'].includes(n.code)),JSON.stringify([delay,hz,s.s,s.notes]));
 assert(first<e.s&&Math.abs(g.P(first).g)<.02&&!g.blockingCrossing(first)&&
    s.stopLog.length===1&&Math.abs(s.stopLog[0].off)<=g.L.tolerance);
 shortest=Math.min(shortest,e.s-first);
 ix++;
}
console.log(ix,'complete California approaches, 35–640 ms response, minimum clearance',shortest.toFixed(2),
  'm. Minimum entry speed',slowest.toFixed(2),'m/s with open jaws.');

// A warning bell is useful for the old truck and photographer. It cannot
// summon a driver for the robotaxi or accelerate a crossing.
for(const name of ['robotaxi','coned','plain','scooter','santa','flag','crossing']){
 let wait;
 for(const gong of [false,true]){
    const {e,s}=approach(name),pilot=drive(g);
    for(let i=0;i<305&&!e.doneAt&&!s.done;i++){
       g.sim(.1,st=>{
          pilot(st);
          if(gong&&e.holdTime>.08&&!st.gongs)g.ringGong();
       });
    }
    assert.equal(s.gongs,+gong);
    const result=s.roadLog[0];
    assert(e.doneAt>e.holdAt+1&&e.gongAt==null&&!result.penalty&&!s.fail&&s.score===100);
    assert.equal(e.doneAt,wait??e.doneAt);
    wait=e.doneAt;
    if(name==='scooter'){
       assert(e.calledAt===e.seenAt&&e.holdAt-e.calledAt<8&&e.holdAt-e.calledAt>3);
    }
    if(name==='flag'){
       const notes=s.signalLog.map(b=>[b.kind,b.count]);
       assert.deepEqual(notes,[['flag',1],['clear',2]]);
       assert.equal(result.grade,'A');
       assert.equal(s.gpa,4);
    }else assert(!result.counts&&result.reason.includes('Good eyes'));
 }
}
console.log('A single rider bell and a graded pickup. No gong shortcut on any new event ✓');

// Ignore each warning from full cable speed. A missed wave isn't a
// collision. A car that ignores the California interlock is still
// required to drop the rope, and a run ending in a snag still fails.
for(const kind of ['flag','robotaxi','santa','scooter','crossing']){
 const {e,s}=approach(kind,kind==='crossing');
 for(let j=0;j<1600&&!s.roadLog.length&&!s.done;j++)g.sim(1/120,()=>{g.keys.arrowup=true;});
 const m=s.roadLog[0];
 assert(m&&m.penalty&&m.counts&&!s.fail&&s.score<100,kind+' '+JSON.stringify(s.notes));
 if(kind==='flag'){
    assert.equal(m.grade,'F');assert(!e.hitAt&&s.v>4&&s.gpa===0);
    assert(s.signalLog.some(n=>n.kind==='flag'&&n.count===1));
 }else if(kind==='crossing'){
    assert.equal(m.grade,'D');assert(e.yieldAt&&!e.hitAt&&s.v>4);
    g.sim(2);
    assert.equal(s.failCode,'snag');
 }else{
    assert.equal(m.grade,'F');
    assert(e.hitAt>0&&s.bump<-2&&s.v===0&&s.grip===0&&s.lurches===1);
    const second=approach(kind);
    Object.assign(second.s,{s:second.e.s-2,v:0,lastV:0,grip:0,wheel:1,bitten:false,locked:false});
    g.keys[' ']=true;
    g.sim(11);
    assert.equal(second.s.roadLog[0]?.grade,'D');
    assert.equal(second.s.lurches,0);
 }
}
for(const gap of [16,5,.5,-3]){
 const {e,s}=approach('flag');
 g.sim(2); // first sight before the halt, even if the rider is now behind the cab
 Object.assign(s,{s:e.s-gap,v:0,lastV:0,grip:0,wheel:1,bitten:false,locked:false});
 g.keys[' ']=true;
 g.sim(14);
 assert.equal(s.roadLog[0]?.grade,'A',JSON.stringify(s.notes));
 assert.equal(s.signalLog.filter(n=>n.kind==='flag').length,1);
}
{
 const {e,s}=approach('flag');
 const pilot=drive(g);
 for(let i=0;i<205&&!e.moveAt;i++)g.sim(.1,pilot);
 assert(e.moveAt);
 g.keys[' ']=false;
 g.sim(.16);
 assert.equal(s.roadLog[0].grade,'D');
}
console.log('Missed wave, moving off during boarding, flexible stopping window, protective stops, yield penalty and snag ✓');
