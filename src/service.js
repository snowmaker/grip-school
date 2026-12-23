// The first passenger run has the regular timetable plus five single-bell calls.
// The dispatch sheet is a game schedule. It allows time for a gentle pull,
// opening the jaws and bringing the car to rest. It never rewards speeding.
const shiftRequests=[
 [BERTH.Ellis,'Ellis','Ellis, please. They’ve got a train to catch.'],
 [BERTH.Sutter,'Sutter','Two for Sutter. Right on the stripe, please.'],
 [BERTH.Washington,'Washington','Washington. That’s my old stop.'],
 [BERTH.Vallejo,'Vallejo','Vallejo, please. Watch the wet steel.'],
 [BERTH.Union,'Union','One for Union. I’ll watch the step.']
].map(([s,label,call])=>({...st(s,label),call}));
const shiftStops=LESSONS.find(l=>l.id==='EX').stops.concat(shiftRequests).sort((a,b)=>a.s-b.s);
LESSONS.push({
 id:'SHIFT',n:'S',title:'First Shift',place:'Powell & Market → Hyde & Beach',start:8,weather:'fog',
 blurb:'Twenty aboard. Five regular requests, six to eight surprises. Listen for one bell if a rider waves you down.',
 goals:['Stop for every request and the regular service.','Grip tight and set the wheel brake on descents.','Five seconds of grace at the mark. Keep the ride smooth.'],
 stops:shiftStops,letgo:[0,1,2,3],end:{type:'stop'},
 tips:[[8,'Listen for five passenger requests. Arrive within five seconds of the timetable.',6],
 [ST.Geary+33,'A single bell is a stop request. Keep an eye on the clock.',5],
 [ST.Pine+29,'Watch for a crossing car at California. Your regular stop is on the far side.',5],
 [ST.Pacific+10,'Don’t chase the clock downhill.',5]]
});
function timetable(stops,from){
 let t=1.6;
 for(let i=0;i<stops.length;i++){
   const stop=stops[i],d=stop.s-from;
   t+=d/VC+(stop.kind==='farside'?5.4:stop.kind==='end'?2.7:4.1);
   stop.due=Math.round(t);
   stop.dwell=stop.kind==='dip'?1.2:stop.kind==='end'?0:stop.call?4.26:4.56+.38*((i+1)%3);
   // Board with a foot on the pedal, then take the rope before releasing
   // the brake. Reserve the extra fraction of a second only on an incline.
   t+=stop.dwell+(hillGrade(P(stop.s).g)?.6:0);
   from=stop.s;
 }
}
function checkTime(stop,event){
 const service=S.shift;
 const delta=S.t-stop.due;
 event.due=stop.due;event.late=delta;event.request=!!stop.call;
 if(stop.call)service.served++;
 if(delta<=5)service.onTime++;
 service.lastDelay=delta;
 service.worst=Math.max(service.worst,delta);
 // Charge each new five seconds of delay only once across the entire run.
 // One slow start must not snowball into a penalty at all 16 later stops.
 const debt=Math.max(0,Math.ceil((service.worst-5)/5));
 const cost=debt-service.points;
 if(cost>0){
    note(stop.label+' · '+Math.round(delta)+' s late. Watch the timetable.',-cost,'schedule',0);
    if(debt>=4&&service.points<4)lou('A little late. We’ll get there. Mind the stops.',true);
    service.points=debt;
 }
}
function shiftStatus(){
 const mark=L.stops[S.stopIdx];
 const due=mark?.due??L.stops.at(-1).due;
 const left=due-S.t;
 const lag=Math.max(0,-left);
 const text=left>0?fmt(Math.ceil(left))+' left':lag<1?'Due now':Math.floor(lag)+' s late';
 return {due,left,lag,text};
}
