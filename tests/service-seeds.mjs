// A full journey, including protected crossings, stops, bell calls, grades
// and service delays, for each of the 50 seeds in both timetables and modes.
import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
import {drive} from './pilot.mjs';
const g=rig(),total={journeys:0,calls:0,signals:0,tourists:0,trucks:0,robotaxis:0,crossings:0,scooters:0,santas:0,flags:0};
for(const book of [false,true])for(const id of ['EX','SHIFT']){
 let worst=-Infinity,min=Infinity,max=0,nearest=Infinity;
 const counts=new Set(),kinds=new Set();
 for(let seed=0;seed<50;seed++){
   const record=id+' '+(book?'Rulebook':'standard')+' '+seed;
   g.start(id,{seed,book});
   const d=drive(g);g.sim(1650,d);
   const {S:s,L:l}=g;
   assert(s.done&&!s.fail&&g.passedRun(),record+' '+(s.fail||s.s));
   assert(s.score>=70,record+' point losses');
   assert.equal(s.stopsMade,l.stops.length,record+' skipped passenger stop');
   assert.equal(s.gradeTrail.length,s.stopsMade);
   assert.equal(s.roadLog.length,s.events.length,record+' log');
   assert.equal(s.gpa,g.gradeAverage(s.gradeTrail.concat(s.roadLog.filter(e=>e.kind==='flag').map(e=>e.grade))).gpa,record+' safe stops affected GPA');
   for(const [i,e] of s.roadLog.entries()){
      const plan=s.events[i];
      assert(e.kind===plan.kind&&e.name===plan.name&&plan.holdTime>0,record+' '+plan.name);
      assert(!e.penalty&&e.counts===(e.kind==='flag'),record+' '+e.reason);
      kinds.add(e.kind);
      if(e.kind==='signal'){
         assert(e.grade==='A'&&e.off<=0&&e.off>=-4,record+' line '+e.off);
         total.signals++;
      }else if(e.kind==='flag'){
         assert(e.grade==='A'&&-e.off<20,record+' '+JSON.stringify(e));
         total.flags++;
      }else{
         assert(-e.off>=2.2&&/Good eyes/.test(e.reason),record+' gap '+e.off);
         nearest=Math.min(nearest,-e.off);
         total[e.kind+'s']++;
      }
      if(s.shift)assert(plan.allowance>0&&plan.allowance<=15);
   }
   if(s.shift){
      assert.equal(s.shift.onTime,l.stops.length,record+' delay');
      assert.equal(s.shift.served,5);
      assert.equal(s.shift.points,0);
      const calls=s.signalLog.filter(x=>x.kind==='rider');
      assert.equal(calls.length,5);
      for(const [i,c] of calls.entries()){
         const ahead=l.stops.filter(p=>p.call)[i].s-c.s;
         assert(c.count===1&&ahead>=62&&ahead<=64,record+' rider request at '+ahead);
         total.calls++;
      }
      worst=Math.max(worst,s.shift.worst);
   }
   min=Math.min(min,s.score);max=Math.max(max,s.score);
   counts.add(s.events.length);total.journeys++;
 }
 assert.equal([...counts].sort().join(),id==='EX'?'4,5,6':'6,7,8');
 assert(['robotaxi','scooter','santa','crossing','flag'].every(k=>kinds.has(k)));
 assert(kinds.has('truck')&&kinds.has('tourist')&&(kinds.has('signal')||id==='SHIFT'&&book));
 console.log(id,book?'Rulebook':'standard', '50 complete runs',min+'–'+max+' points',
    'nearest obstacle '+nearest.toFixed(2)+' m',id==='SHIFT'?'maximum delay '+worst.toFixed(2)+' s':'');
}
console.log(total,'No missed calls, skipped passenger stops, safety penalties or late arrivals ✓');
