// Spread samples across all four bytes. Include bit 31 (street clothes),
// production-size values and both sides of the December UTC boundary.
import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
import {drive} from './pilot.mjs';
const model=rig(),n=20000;
for(const id of ['EX','SHIFT'])for(const book of [false,true]){
   const plan=model.classPlan(id,book),base=id==='EX'?4:6;
   const tasks=[plan.start,...plan.stops.map(r=>r.s),...model.LETGO.map(r=>r.s)];
   const counts=[0,0,0],season=[0,0];
   let closest=Infinity,longest=0;
   for(let i=1;i<=n;i++){
      const seed=Math.imul(i,2654435761)>>>0;
      const events=model.roadPlan(plan,seed);
      assert(events.length>=base&&events.length<=base+2);
      counts[events.length-base]++;
      const positions=tasks.slice();
      for(let j=0;j<events.length;j++){
         const e=events[j];
         if(j)closest=Math.min(closest,e.s-events[j-1].s);
         positions.push(e.s);
         if(e.kind==='santa'||e.kind==='crowd'){
            assert.equal(e.kind,seed>>>31?'crowd':'santa');
            season[seed>>>31]++;
         }
      }
      positions.sort((a,b)=>a-b);
      for(let k=1;k<positions.length;k++)longest=Math.max(longest,positions[k]-positions[k-1]);
   }
   // The three event counts should all come up often, in both modes.
   assert(counts.every(c=>c>n*.30&&c<n*.37));
   assert(season.every(c=>c>0));
   assert(closest>80&&longest/4.247<=90);
   console.log(id,book?'Rulebook':'standard',counts.join('/'),'closest pair',closest.toFixed(2),
     'm, longest task gap',(longest/4.247).toFixed(2),'s');
}

function open(month,store){
   const date=month===11?'2026-12-31T23:59:59.999Z':'2027-01-01T00:00:00.000Z';
   class ServiceDate extends Date {
      constructor(...args){super(...(args.length?args:[date]));}
      static now(){return Date.parse(date);}
   }
   return rig(ServiceDate,{
      setItem:(k,v)=>store.set(k,String(v)),getItem:k=>store.get(k)??null,removeItem:k=>store.delete(k)
   });
}
for(const book of [false,true])for(const month of [0,11]){
   const disk=new Map(),a=open(month,disk),b=open(11-month,disk);
   const seed=a.serviceSeed(month===11?28504:0,month);
   const kind=month===11?'santa':'crowd';
   assert.equal(seed,month===11?28504:0x80000000);
   a.start('SHIFT',{book,seed});
   const planned=a.roadPlan(a.L,seed),driver=drive(a);
   assert.equal(planned.length,8);
   const group=planned.find(e=>e.kind===kind);
   assert(group&&planned.some(e=>e.kind==='flag'));
   // Resume before Broadway in the other month, after a flag pickup.
   const boarding=a.L.stops.findIndex(stop=>stop.s>a.ST.California+50)+1;
   while(a.S.stopIdx<boarding&&!a.S.done&&a.S.t<1300)a.sim(.1,driver);
   assert(a.S.s<group.s-110&&a.S.roadLog.some(e=>e.kind==='flag'));
   const before=a.S.events.map(e=>[e.kind,e.s,e.side,e.cone]);
   assert(b.start('SHIFT',{resume:true,book:!book}));
   assert.equal(b.S.seed,seed);
   assert.equal(b.L.book,book);
   assert.deepEqual(b.S.events.map(e=>[e.kind,e.s,e.side,e.cone]),before);
   assert.deepEqual(b.S.roadLog,a.S.roadLog);
   assert.deepEqual(b.S.gradeTrail,a.S.gradeTrail);
   b.sim(1500,drive(b));
   assert(b.S.done&&b.passedRun()&&!b.S.fail);
   assert.equal(b.S.roadLog.length,8);
   const e=b.S.events.find(q=>q.kind===kind);
   const cues=[0,.125,.5,.75,1].map(part=>{
      const t=e.moveAt+part*e.duration,v=b.roadView(e,t),frame=b.read(t);
      assert(v.moving&&Math.abs(v.motion-part)<1e-6);
      return {t,v,step:frame.roadStep,s:frame.s};
   });
   for(const {t,v,step,s} of cues.reverse()){
      const f=b.read(t);
      assert.deepEqual(b.roadView(e,t),v);
      assert.equal(f.roadStep,step);assert.equal(f.s,s);
   }
   console.log(book?'Rulebook':'standard',kind,seed,'restored',b.S.roadLog.length,
      'events and exact crossing replay across the month change');
}
