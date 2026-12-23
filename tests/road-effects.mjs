import {strict as assert} from 'node:assert';
import {rig} from './rig.mjs';
import {drive} from './pilot.mjs';
const store=new Map();
const disk={getItem:key=>store.get(key),setItem:(key,v)=>store.set(key,v),removeItem:key=>store.delete(key)};
const g=rig(Date,disk);
function until(ready,d,max=1600){
 for(let i=0;i<max*10&&!ready()&&!g.S.done;i++)g.sim(.1,d);
 assert(ready(),JSON.stringify([g.S.s,g.S.t,g.S.fail,g.S.roadIndex,g.S.roadStep,g.S.notes.at(-1)]));
}
function dwell(seed,gong){
 g.start('L6',{seed});
 const pilot=drive(g);
 const e=g.S.events[1];
 until(()=>g.S.roadStep===3&&g.S.roadIndex===1,pilot);
 assert(g.keys[' ']&&g.S.wheel>.05);
 if(gong)g.ringGong();
 const mark=g.S.s;
 until(()=>e.doneAt!=null,pilot);
 assert.equal(g.S.roadIndex,2);assert.equal(g.S.roadLog.length,2);
 assert(Math.abs(mark-g.S.s)<.012);
 assert.equal(g.S.roadLog[1].grade,null);
 assert.match(g.S.roadLog[1].reason,/Good eyes/);
 assert(g.S.signalLog.filter(e=>e.kind==='clear').every(e=>e.count===2));
 assert.equal(g.S.gongs,gong?1:0);
 const last=g.S.roadGoAt;
 assert(!g.S.cleared&&last>=e.doneAt);
 g.sim(.35,pilot);assert(g.S.cleared&&g.S.bellsRung===2);
 return e.doneAt-e.holdAt;
}
for(const seed of [7,8]){
 const waited=dwell(seed,false),rang=dwell(seed,true);
 assert(rang<waited-1.5&&waited<9);
 console.log(seed%2?'Tourist':'Truck','brake held',waited.toFixed(2)+' s, gong',rang.toFixed(2)+' s');
}
// Unscheduled halts never count towards the passenger timetable. There's
// no boarding animation, stripe correction or bell requesting another stop.
g.start('L6',{seed:7});
const pilot=drive(g),lamp=g.S.events[0];
until(()=>g.S.s>lamp.s-23.5,pilot,40);
g.keys.arrowdown=true;g.keys.arrowup=false;g.keys[' ']=true;
until(()=>lamp.holdAt!=null,null,12);
assert(lamp.s-g.S.s>4&&g.S.stopIdx===0&&!g.S.exchanges);
const pos=g.S.s;
g.sim(1);
assert(Math.abs(g.S.s-pos)<.01);
g.keys[' ']=g.keys.arrowdown=false;
g.sim(.61,()=>{g.keys.arrowup=g.S.grip<.38;});
g.keys.arrowup=false;
g.sim(.85);
g.keys.arrowdown=g.keys[' ']=true;
until(()=>lamp.doneAt!=null,null,15);
assert(!g.S.fail&&!g.S.roadLog[0].penalty&&g.S.s<lamp.s);
assert(g.S.s>pos+.04,'creep must be possible');
assert(!g.S.notes.some(n=>n.code==='short'||n.code==='mark'));
console.log('Early stop and optional creep on red, no passenger grade ✓');

// A B at sighting should work without first reaching the person.
g.start('L6',{seed:7});
const early=drive(g);
until(()=>g.S.roadIndex===1&&g.S.s>320,early);
const tourist=g.S.events[1];g.ringGong();
until(()=>tourist.doneAt!=null,early,6);
assert(g.S.s<tourist.s-35&&tourist.moveAt!=null&&!g.S.roadStep);
assert.equal(g.S.stopIdx,0);assert(!g.S.roadLog[1].penalty);
assert.equal(g.S.signalLog.filter(n=>n.kind==='clear').length,1);
console.log('Early warning clears a tourist without a spurious departure bell ✓');

// Use the actual keys for the approach. A gong at 5 m leaves the person
// in the path. From 8 m they are already to the right by the time the front
// reaches the old standing position. It must not collide with empty track.
for(const range of [5,8]){
   g.start('L6',{seed:7});
   const d=drive(g),e=g.S.events[1];
   until(()=>e.doneAt!=null,s=>{
      if(s.roadIndex===0){d(s);return;}
      Object.assign(g.keys,{arrowup:true,arrowdown:false,' ':false});
      if(e.s-s.s<=range&&e.gongAt==null)g.ringGong();
   },110);
   assert.equal(g.S.gongs,1);
   assert.equal(g.S.roadLog[1].grade,range===5?'F':null);
   if(range===5)assert(e.hitAt>e.moveAt&&e.hitAt-e.moveAt<1.25);
   else assert(e.hitAt==null&&g.S.s>e.s&&g.S.locked);
}
console.log('Late gongs distinguish an occupied track from one the tourist has already cleared ✓');

// Force a complete miss with the normal controls. The same held key must
// not permit a second collision or push the car through the blocker.
for(const seed of [7,8]){
 g.start('L6',{seed});
 const p=drive(g),e=g.S.events[1];
 function ignore(s){
    if(s.roadIndex===0)p(s);
    else Object.assign(g.keys,{arrowup:true,arrowdown:false,' ':false});
 }
 until(()=>e.hitAt!=null,ignore);
 const impact=g.S.s;
 assert.equal(g.S.v,0);assert(!g.S.locked&&g.S.grip===0);
 assert(g.S.bump<-1.9&&g.S.riderKick<0&&g.S.lurches>=1);
 assert(g.S.subtitle.includes('hit'));
 assert.equal(g.S.roadLog.at(-1).grade,'F');assert(!g.S.fail);
 g.sim(2.5,ignore);assert(Math.abs(g.S.s-impact)<.002,'ran through '+e.kind);
 until(()=>e.doneAt!=null,p);
 g.sim(150,p);
 assert(g.S.done&&!g.S.fail&&g.S.stopsMade===1);
 assert.equal(g.S.roadLog.length,2);
 assert.equal(g.S.gpa,g.gradeAverage(['A','F',...g.S.gradeTrail]).gpa);
}
console.log('Both collisions stop and jolt once, with an F in the average ✓');
// A driver can miss the clearance zone by a metre without touching anyone.
for(const seed of [7,8]){
 g.start('L6',{seed});
 const p=drive(g),e=g.S.events[1];
 until(()=>g.S.s>e.s-13,p);
 Object.assign(g.S,{s:e.s-1.75,v:0,lastV:0,aS:0,dwelling:false,locked:false,bitten:false,grip:0,wheel:1});
 g.keys.arrowup=false;g.keys.arrowdown=g.keys[' ']=true;
 until(()=>e.doneAt!=null,null,10);
 assert.equal(g.S.roadLog[1].grade,'D');assert(!e.hitAt&&!g.S.fail);
 assert(g.S.roadLog[1].penalty);
}
console.log('D for entering the clearance, no jolt without contact ✓');

// Check the exact boundary on opposite ends of the line. Binary
// subtraction of 2.2 from some station values can lose a fraction of a mm.
for(const gap of [2.18,2.2,2.21])for(const [name,offset] of [['Green',-26],['Ellis',36]]){
   g.start('L6',{seed:8});
   const s=g.S,site=g.ST[name]+offset;
   const e={kind:'truck',name,s:site,target:site-2.45};
   g.L.stops=[{label:'Later',s:site+90}];
   Object.assign(s,{events:[e],s:site-gap,lastMark:site-50,state:'running',cleared:true,dwelling:false,wheel:1});
   g.keys[' ']=true;
   until(()=>e.doneAt!=null,null,12);
   assert.equal(s.roadLog[0].grade,gap<2.2?'D':null);
}
console.log('2.18 m is inside the safety gap, 2.20 and 2.21 m are safe on Powell and Hyde ✓');

// One exam event, one independent pause and restore after it, then the
// rest of the full line. Don't drop penalty grades or reroll future sites.
for(const id of ['EX','SHIFT']){
 g.start(id,{seed:28504});
 const d=drive(g),e=g.S.events.find(e=>e.kind==='signal');
 assert(e);
 until(()=>g.S.s>=e.s+50,s=>{
    d(s);
    if(s.s>=e.s-44&&s.s<=e.s+1)
       Object.assign(g.keys,{arrowup:true,arrowdown:false,' ':false});
 });
 const stop=g.S.stopIdx;
 until(()=>g.S.stopIdx>stop,d);
 assert.equal(g.S.roadLog.find(n=>n.kind==='signal').grade,'D');
 const avg=g.S.gpa,plan=structuredClone(g.S.events);
 assert.equal(avg,g.gradeAverage([...g.S.gradeTrail,'D',...g.S.roadLog.filter(m=>m.kind==='flag').map(m=>m.grade)]).gpa);
 const next=rig(Date,disk);
 assert(next.start(id,{resume:true,seed:1}));
 assert.deepEqual(next.S.events,plan);
 assert.equal(next.S.gpa,avg);assert.equal(next.S.seed,28504);
 assert.equal(next.S.grip,0);assert.equal(next.S.v,0);
 assert.deepEqual(next.S.roadLog,g.S.roadLog);
 next.sim(1550,drive(next));
 assert(next.S.done&&!next.S.fail);
 assert.equal(next.S.roadLog.length,next.S.events.length);
 assert.equal(next.S.gpa,next.gradeAverage([...next.S.gradeTrail,'D',...next.S.roadLog.filter(m=>m.kind==='flag').map(m=>m.grade)]).gpa);
 console.log(id,'retained red D, seed and future sites through reload ✓');
}
