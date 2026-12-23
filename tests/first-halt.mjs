// The position is the leading face of the front platform. A real stop
// calls checkStop through step() with pressure on the wheel brake.
import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
const store=new Map(),disk={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
const g=rig(Date,disk);
let berths=0;
for(const plan of ['L1','L2','L3','L4','L5','L6','EX','SHIFT','DAILY']){
 for(const book of [false,true]){
    const l=g.classPlan(plan,book);
    for(const mark of l.stops){
       for(const q of [-1,0,1])assert(!g.blockingCrossing(mark.s+q*l.tolerance),plan+' '+mark.label+' zone obstructed');
       berths++;
    }
 }
}
for(const n of g.NODES.slice(1)){
 const {a,b}=g.junction(n);
 assert(!g.blockingCrossing(a));
 assert(!g.blockingCrossing(b+g.CAR_LENGTH));
 for(const s of [a+.0001,n.s,b,b+g.CAR_LENGTH-.0001]){
   assert.equal(g.blockingCrossing(s)?.name,n.name);
 }
}
console.log(berths,'berths including Rulebook clear from both edges. Front, centre, rear and 0.1 mm boundary checks ✓');
for(const tol of [2.5,2.9,3.1,3.3,3.5,3.7,4]){
 for(const opts of [{},{rough:true},{worn:true},{blocked:'Lombard'},{rough:true,worn:true,corrected:true}]){
    for(let i=0;i<=1000;i++){
       const off=i/100,mark=g.gradeStop(off,tol,opts);
       assert.deepEqual(mark,g.gradeStop(-off,tol,opts));
       if(opts.blocked)assert(mark.points<=1);
    }
 }
}
function here(id,idx,off){
 g.start(id);
 g.sim(2.4);
 const {s}=g.L.stops[idx];
 Object.assign(g.S,{s:s+off,stopIdx:idx,state:'running',cleared:true,dwelling:false,wheel:1});
 g.keys[' ']=true;g.sim(.1);
 return g.S;
}
function finish(s,off){
 const {s:mark}=g.L.stops[s.stopIdx];
 s.s=mark+off;s.dwelling=false;
 g.sim(.1);
}
let s=here('L1',0,4.0001);
assert.equal(s.stopLog[0].distanceGrade,'C');
assert.equal(s.gradeTrail[0],'D');
assert.equal(s.gpa,1);assert.equal(s.missed,0);
assert.match(s.subtitle,/blocking the crosswalk/);
assert(s.notes.some(n=>n.code==='crosswalk'&&n.text.includes('Blocking the crosswalk')));
assert(s.feedback.text.includes('Blocking the crosswalk'));
for(const off of [-4,4]){
 s=here('L1',0,off);
 assert.equal(s.gradeTrail[0],'C');assert.equal(s.stopLog[0].blocked,null);
}
s=here('L3',1,-4); // Mason, only the back platform is in the crossing.
assert(s.s>g.junction(g.NODES.find(n=>n.name==='Mason')).b);
assert.equal(s.stopLog[0].blocked,'Mason');
assert.equal(s.feedback.grade,'D');assert.equal(s.feedback.kind,'short');
finish(s,0);
assert.equal(s.stopLog[0].corrected,true);assert.deepEqual(s.gradeTrail,['D']);
assert.equal(s.stopLog[0].off,-4);assert.equal(s.stopLog[0].berthOff,0);
assert.match(s.feedback.text,/Blocking the crosswalk · corrected/);
s=here('EX',0,-2.75);assert.equal(s.feedback.grade,'B−');
finish(s,-2.63);assert.equal(s.correction.tries,2);
finish(s,.1);
assert.deepEqual(s.gradeTrail,['B−']);assert.equal(s.gpa,2.7);
const first=s.stopLog[0];
assert.equal(first.corrected,true);assert.equal(first.off,-2.75);
assert.equal(first.s,g.BERTH.Geary+.1);
assert.equal(s.stopLog.length,1);assert.match(s.feedback.text,/corrected/);
const b=rig(Date,disk);assert(b.start('EX',{resume:true}));
assert.deepEqual(b.S.gradeTrail,['B−']);assert.equal(b.S.s,first.s);
assert.equal(b.S.stopLog[0].off,-2.75);
s=here('EX',0,-2.75);
finish(s,4.05);
assert.equal(s.gradeTrail[0],'D');assert.equal(s.stopLog[0].blocked,'Geary');
assert.equal(s.stopLog[0].off,-2.75);assert.equal(s.gpa,1);
assert(b.start('EX',{resume:true}));assert.equal(b.S.gradeTrail[0],'D');
const key='grip_checkpoint_v21_EX',save=JSON.parse(store.get(key));
save.stops[0].blocked=null;
store.set(key,JSON.stringify(save));assert(!b.start('EX',{resume:true}),'a blocked mark cannot lose its flag');
console.log('35,035 pairs, two corrections, a rear-only D, fouling on a second halt, saved first grade and real berth ✓');
