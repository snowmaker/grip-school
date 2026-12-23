import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
import {drive} from './pilot.mjs';
import {localGame} from './local-game.mjs';
let current=Date.UTC(2026,0,1);
const g=rig(class extends Date{constructor(){super(current);}});
const days=new Set(),variants=new Set(),seeds=new Set(),scores=[];
let fog=0,sample=null;
for(let i=0;i<365;i++,current+=86400000){
   const day=g.dailyPlan();
   days.add(day.date);seeds.add(day.seed);variants.add(day.weather+' '+day.start);
   g.start('DAILY',{weather:day.weather==='fog'?'golden':'fog',book:true});
   assert.equal(g.L.date,new Date(current).toISOString().slice(0,10));
   assert.equal(g.S.wet,day.weather==='fog');assert.equal(g.L.book,false);assert.equal(g.S.seed,day.seed);
   if(g.S.wet)fog++;
   g.sim(120,drive(g));
   assert(g.S.done&&!g.S.fail&&!g.S.missed&&g.S.score>=70,'daily '+day.date);
   const line=g.dailyLine();
   assert.match(line,/^Grip School 🚋 Hyde St daily · [ABCDF][+−]? · \d+ lurch(es)? · stopped [+-]\d\.\d m$/);
   assert(!g.S.notes.some(n=>n.code==='crownstop'));
   if(!sample)sample=line;
   scores.push(g.S.gpa);assert(g.passedRun());
   if(i%31===0){
     const at=g.S.t;
     g.start('DAILY');g.sim(120,drive(g));assert.equal(g.S.t,at);
     assert.equal(g.dailyLine(),line);
   }
}
assert.equal(days.size,365);assert.equal(seeds.size,365);assert.equal(variants.size,22);
assert(fog>90&&fog<170);
console.log(sample);
console.log('Daily check',days.size,'UTC dates,',variants.size,'condition pairs,',fog,'wet, GPA',Math.min(...scores),Math.max(...scores));
const {document,window:w,G,tick,store}=localGame();
const $=s=>document.querySelector(s);
$('.day-ticket').click();tick();const day=G.L.date;
w.__sim(100,drive(G));tick();
const line=w.__state().share;
assert(w.__state().passed);assert.equal($('#copy-line').textContent,line);
assert.equal(JSON.parse(store.get('grip_best'))[day],G.S.score);
assert.equal(JSON.parse(store.get('grip_grades_v2'))[day].grade,G.S.lessonGrade);
$('[data-act=menu]').click();assert($('.day-ticket').textContent.includes('Best'));
$('.day-ticket').click();w.__sim(100,drive(G,{runaway:true}));tick();
assert(!w.__state().passed);assert(w.__state().share.endsWith('automatic fail'));
assert(JSON.parse(store.get('grip_best'))[day]>=70);
$('[data-act=menu]').click();assert.equal($('.depart').dataset.l,'L1');
console.log('Standalone ticket, score retention, result line, failed retry and school isolation ✓');
