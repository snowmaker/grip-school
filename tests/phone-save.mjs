import assert from 'node:assert/strict';
import {phoneRig,runTrip} from './phone-core.mjs';
const touched=new Set(),known=JSON.stringify({L4:{grade:'B',points:3},SHIFT:{grade:'A+',points:4.3}});
const db=new Map([['grip_grades',known],['grip_phone_marks','bad JSON']]);
const normal={
  getItem(k){touched.add(k);return db.get(k)??null;},
  setItem(k,v){touched.add(k);db.set(k,v);}
};
const denied={
  getItem(){throw Error('Private browsing');},
  setItem(){throw Error('Quota exceeded');}
};
const a=phoneRig(normal),b=phoneRig(denied);
const mark=runTrip(a,'L4',.64);
assert.equal(mark.grade,'A+');
assert.deepEqual(mark,runTrip(b,'L4',.64));
assert.equal(b.marks.L4.grade,mark.grade);
assert.equal(phoneRig(normal).marks.L4.grade,'A+');
runTrip(a,'L4',1.4);
assert.equal(phoneRig(normal).marks.L4.grade,'A+');
assert.equal(db.get('grip_grades'),known);
assert([...touched].every(k=>k.startsWith('grip_phone_')));
console.log('Separate phone marks, persistent best, denied storage and invalid saves ✓');
const conditions=new Set();
for(let d=0;d<365;d++){
 const day=new Date(Date.UTC(2026,0,1+d)).toISOString().slice(0,10);
 const plan=a.date(day);
 const key=[plan.start,plan.weather].join(' ');
 if(conditions.has(key))continue;
 conditions.add(key);
 const clock=class extends Date{constructor(...args){super(...(args.length?args:[day+'T19:13:27Z']));}};
 const g=phoneRig(normal,clock);
 const first=runTrip(g,'DAILY',.64),second=runTrip(g,'DAILY',.64);
 assert.deepEqual(first,second);
 assert(g.l.date===day&&g.l.seed===plan.seed&&g.l.start===plan.start&&g.l.weather===plan.weather);
 assert(g.marks[day].grade===first.grade);
 assert(first.complete&&first.gpa>=3&&!first.resets&&!first.sand&&!first.slides&&first.wave);
}
assert.equal(conditions.size,22);
assert.equal(JSON.parse(db.get('grip_phone_marks')).L4.grade,'A+');
console.log(conditions.size,'dated combinations of light and starting point · repeatable grades · no lost records ✓');
