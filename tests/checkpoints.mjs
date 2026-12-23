import {localGame} from './local-game.mjs';
import {drive} from './pilot.mjs';
import {strict as assert} from 'node:assert';
const store=new Map([['grip_all_classes','true']]);
const {window:w,G,document,glue:g,key}=localGame({store,expose:'checkpointFor,checkpointKey,temporarySaves,get studio(){return studio;},options'});
const $=q=>document.querySelector(q);
const tap=q=>{const b=$(q);assert(b&&!b.disabled,'Missing '+q);b.click();};
const press=k=>{key(k);key(k,false);};
const slot=id=>g.checkpointKey(id);
const read=id=>g.checkpointFor(id);
const until=(n,driveCar=drive(G))=>{
 for(let i=0;i<7200&&G.S.stopIdx<n&&!G.S.done;i++)w.__sim(.25,driveCar);
 assert.equal(G.S.stopIdx,n);
};
const stateAt=save=>{
 const s=G.S;
 assert.equal(s.resumed,true);
 assert.equal(s.s,save.last.s);
 assert.equal(s.t,save.last.t);
 assert.equal(s.stopIdx,save.stops.length);
 assert.equal(s.lastMark,G.L.stops[s.stopIdx-1].s);
 assert.equal(s.state,'boarding');assert(s.dwelling&&!s.cleared);
 assert.equal(s.grip,0);assert.equal(s.v,0);
 // Release is safe only on the flat. Check the saved position, since a
 // short stop can lie on a grade even where the stripe itself is level.
 assert.equal(s.wheel,Math.abs(G.P(save.last.s).g)>.0055?1:0);
 assert.equal(s.fail,null);assert.equal(s.done,false);
 assert(!Object.values(G.keys).some(Boolean));
 assert.deepEqual(s.notes,save.notes);
 assert.deepEqual(s.stopLog,save.stops);
 assert.deepEqual(s.gradeTrail,save.grades);
 assert.equal(s.gpa,G.courseAverage(save.grades,save.road?.log||[]).gpa);
 assert.equal(s.stopsMade+s.missed,s.stopIdx);
 assert.equal(s.exchangeNow,G.L.stops[s.stopIdx-1].kind!=='dip');
 assert.deepEqual(s.shift,save.shift);
 for(const k of Object.keys(save.stats))assert.equal(s[k],save.stats[k],k);
 assert.equal(w.__state().weather,save.weather);
 assert.equal(G.L.book,save.book);
};
const go=()=>{
 const here=G.S.s;
 key(' ');w.__sim(G.S.boardDur+.023);
 assert.equal(G.S.s,here);assert(G.S.cleared);assert.equal(G.S.bellsRung,2);
 key(' ',false);
};
const failAt=(at)=>{
 const auto=drive(G);
 w.__sim(1400,s=>{
   if(s.stopIdx<at)auto(s);
   else {
     G.keys.arrowup=s.state==='running';
     G.keys.arrowdown=G.keys[' ']=false;
   }
 });
 assert.equal(G.S.failCode,'snag');
};
w.__lesson(1);until(1);assert.equal(read('L1'),null);assert(!store.has(slot('L1')));
w.__lesson('EX');assert(!read('EX'));failAt(6);
const first=read('EX');assert.equal(first.name,'Leavenworth');
assert.equal(first.stops.length,6);
assert.match($('[data-act=resume]').textContent,/Resume from Leavenworth/);
assert.match($('[data-act=retry]').textContent,/Start over/);
tap('[data-act=resume]');stateAt(first);go();
const exchanges=G.S.exchanges;
until(7);assert.equal(G.S.exchanges,exchanges+1);
const next=read('EX');assert.equal(next.name,'Pacific');
assert.deepEqual(next.stops.slice(0,6),first.stops);
press('Escape');assert.match($('#pause').textContent,/Resumed/);
tap('#pause [data-screen=classes]');
assert.equal(G.S,null);assert.match($('#intro').textContent,/Resume from Pacific/);
tap('#intro [data-trip=resume]');stateAt(next);
w.__sim(1100,drive(G));
assert(w.__state().passed);assert.equal(G.S.gradeTrail.length,11);
assert.equal(read('EX'),null);
assert.match($('#worksheet').getAttribute('aria-label'),/Resumed from Pacific/);
tap('[data-act=log]');assert.equal(document.querySelectorAll('.saved-entry').length,next.notes.length);
tap('.log-line[data-note]');assert(g.studio.start>=next.last.t);G.exitPhoto();
tap('[data-close]');tap('[data-act=replay]');assert.equal(g.studio.start,next.last.t);G.exitPhoto();
assert.equal(G.S.t,G.S.stopLog.at(-1).t);
console.log('Stop 6 failure, open grip and two bells, updated checkpoint, quit and resume, full 11-stop GPA, log and replay ✓');

// A rollback on the approach to the sixth stop must return to the fifth.
w.__lesson('EX');until(5);
const driveHill=drive(G);
w.__sim(110,s=>{
 driveHill(s);
 if(s.s>G.ST.Mason+45)Object.assign(G.keys,{arrowup:false,arrowdown:true,' ':false});
});
assert.equal(G.S.failCode,'rollback');assert.equal(G.S.stopIdx,5);
const dip=read('EX');assert.equal(dip.name,'Mason dip');
tap('[data-act=resume]');stateAt(dip);go();
press('r');assert.match($('#pause').textContent,/Start over/);
press('Escape');assert(w.__state().paused);press('Escape');
assert(!w.__state().paused);assert.equal(G.S.stopIdx,5);
console.log('Failure on approach to stop 6 restores Mason dip, and restarting is cancellable ✓');

// Save First Shift independently. Restoring it must not use the current
// settings, replay the request bell, add time or lose the timetable debt.
w.__lesson('SHIFT',{book:true});w.__sim(21);until(7);
const shift=read('SHIFT');assert(shift&&shift.shift.points>0&&shift.shift.served>0);
assert.deepEqual(read('EX'),dip);
G.menu();assert.match($('.depart').textContent,/Resume First Shift/);
press('Enter');assert.match($('#intro').textContent,/Rulebook/);
tap('#intro [data-trip=resume]');stateAt(shift);go();
w.__sim(1600,drive(G));
assert(w.__state().passed);assert.equal(G.S.shift.served,5);
assert.equal(G.S.stopLog.length,shift.total);assert(!read('SHIFT'));assert.deepEqual(read('EX'),dip);
console.log('Independent Rulebook First Shift with lateness, five requests, timetable, weather and grades restored ✓');

G.menu('classes');tap('#lessons [data-l=EX]');tap('#intro [data-trip=new]');
assert.equal(w.__state().view,'turntable');key(' ');w.__sim(28);key(' ',false);
assert.equal(G.L.id,'EX');assert(!G.S.resumed);assert.equal(G.S.stopIdx,0);assert.equal(G.S.t,0);
assert(!read('EX'));
failAt(2);tap('[data-act=retry]');assert(!read('EX'));assert(!G.S.gradeTrail.length);
console.log('Class list and failure card start over at Market with an empty grade trail ✓');

// Miss the first two, then serve California and Jackson. Wait for the
// stop, not a fixed elapsed time. Different interruptions used to move
// that time between the graded Jackson hill and the level Mason dip.
const skip=drive(G);
until(4,s=>{
 if(s.stopIdx<2){G.keys.arrowup=s.cleared;G.keys.arrowdown=G.keys[' ']=false;}
 else skip(s);
});
const earlier=read('EX');
assert.deepEqual(earlier.grades.slice(0,2),['F','F']);assert.equal(earlier.grades.length,4);
w.__lesson('EX',{resume:true});stateAt(earlier);
assert.equal(earlier.name,'Jackson');
assert.equal(G.S.wheel,1);
assert.match(G.S.subtitle,/Hold the brake/);
go();
assert.equal(G.S.missed,2);
const raw=store.get(slot('EX'));
for(const bad of ['{','null','"invalid"',JSON.stringify({...earlier,id:'SHIFT'}),
 JSON.stringify({...earlier,stops:earlier.stops.slice(0,1)}),
 JSON.stringify({...earlier,stops:[{...earlier.stops[0],off:0,grade:'A+'}]}),
 JSON.stringify({...earlier,stats:{score:200}})]){
  store.set(slot('EX'),bad);
  assert.equal(read('EX'),null);
}
store.set(slot('EX'),raw);
console.log('Prior misses survive and invalid or incomplete data cannot create a checkpoint ✓');

w.__lesson('EX');
const normalDrive=drive(G);
until(7,s=>{
  if([0,1,3,5].includes(s.stopIdx))Object.assign(G.keys,{arrowup:s.cleared,arrowdown:false,' ':false});
  else normalDrive(s);
});
const low=read('EX');
assert.equal(low.grades.filter(g=>g==='F').length,4);
w.__lesson('EX',{resume:true});stateAt(low);
w.__sim(1000,drive(G));
assert.equal(G.S.fail,null);assert(G.S.done);
assert(G.S.gradeTrail.slice(7).every(grade=>grade.startsWith('A')));
assert(G.S.gpa<3&&!w.__state().passed);assert.equal(G.S.stopLog.length,11);
console.log('Four earlier Fs and four A-range stops after resuming still fail the exam at',G.S.gpa.toFixed(2),'GPA ✓');

const normal=store.set;
store.set=()=>{throw Error('quota');};
w.__lesson('EX');until(1);const temp=read('EX');assert(temp&&g.temporarySaves.has('EX'));
G.menu('classes');tap('#lessons [data-l=EX]');assert.match($('#intro').textContent,/In this tab only/);
tap('#intro [data-trip=resume]');stateAt(temp);
store.set=normal;
console.log('When site storage is unavailable the same tab retains its own copy ✓');
