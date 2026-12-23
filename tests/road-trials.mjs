// Shared fixtures in Chromium (__sim) and the Node rig. No hidden controller
// input on a road approach. Every displayed key edge is delayed independently.
export function roadTrials(G,drive,delayedReader,action,readFrame){
 const check=(value,description)=>{if(!value)throw Error(description)};
 const cohorts={},sites=new Map(),plans=new Set();
 let times=0;
 const safety=(site,stops)=>{
   const {s,kind,name}=site;
   const grade=Math.abs(G.P(s).g),at=G.ST;
   check(grade<=.08,name+' grade '+grade);
   if(kind==='signal'){
      check(G.signalNodes[name]===site.node,'unverified '+name);
      check(Math.abs(at[name]-s)<=6&&grade<1e-6,name+' crossing grade');
   }
   const yieldLine=kind==='crossing';
   if(yieldLine)check(s<at.California-14&&site.target>at.California-22&&grade===0,'yield on California landing');
   else check(!['California','Jackson','Hyde','Mason','Jones','Greenwich','Lombard'].some(n=>Math.abs(s-at[n])<32),name+' protected track');
   check(s<at.Lombard,'steep descent');
   check(stops.every(m=>Math.abs(m.s-s)>22),'scheduled stop too close to '+name);
   const key=kind+' '+name;
   if(!sites.has(key))sites.set(key,site);
   // Check the sightline from a cab moving on the actual surveyed grade.
   const eye=G.P(s-82),target=G.P(s);
   for(let i=0;i<=82;i+=2){
      const t=i/82,p=G.P(s-82+i);
      if(i>=46&&!yieldLine)check(Math.abs(p.g)<=.08,name+' steep approach at '+i);
      // California's amber warning is mounted at 2.48 m on the near
      // landing. The car is still beyond the brow on first sighting.
      const y=(1-t)*(eye.y+2.1)+t*(target.y+(yieldLine?2.48:1.32));
      check(y>p.y+.58,name+' hidden behind crest');
      check(Math.hypot((1-t)*eye.x+t*target.x-p.x,(1-t)*eye.z+t*target.z-p.z)<2.48,name+' around a bend');
   }
 };
 for(const id of ['L1','L2','L3','L4','L5','DAILY','L6','EX','SHIFT'])for(const book of [false,true]){
   const plan=G.classPlan(id,book),key=id+(book?' book':'');
   const counts=new Set();
   for(let seed=0;seed<50;seed++){
      const events=G.roadPlan(plan,seed);
      check(JSON.stringify(events)===JSON.stringify(G.roadPlan(plan,seed)),key+' unstable plan');
      const count=events.length;
      if(id==='L6')check(count===2&&events[0].kind==='signal'&&events[1].kind!=='signal','lesson order');
      else if(id==='EX')check(count>=4&&count<=6,'exam event count');
      else if(id==='SHIFT')check(count>=6&&count<=8,'shift event count');
      else check(!count,key+' unplanned event');
      for(let i=0;i<count;i++){
         const e=events[i];
         safety(e,plan.stops);
         check(!i||e.s-events[i-1].s>=80,'overlapping '+key);
      }
      if(id==='SHIFT')plans.add(JSON.stringify(events));
      counts.add(count);times++;
   }
   cohorts[key]=[...counts].sort().join();
   if(id==='EX'||id==='SHIFT')check(cohorts[key]===(id==='EX'?'4,5,6':'6,7,8'),key+' missing variety');
 }
 check(plans.size>=75,'insufficient variety');
 const measured=[],delays=[];
 let signals=0,blocks=0;
 for(const [label,event] of sites){
    // Exercise the full teaching cues from the same rolling approach at every
    // site, including locations where those cues fade on an exam or shift.
    // Fixture before t=0 only. From here the reader has no position input.
    G.start('L6',{seed:8,book:false});
    const s=G.S,e={...event},start=e.target-45;
    s.events=[e];G.L.stops=[{s:e.s+100,label:'Next passenger stop'}];
    Object.assign(s,{s:start,lastMark:start,v:4.247,lastV:4.247,locked:true,grip:1,bitten:true,settle:4,
       state:'running',boardT:0,cleared:true,dwelling:false});
    const read=delayedReader(G.keys,.64),seen=new Set();
    let closedAt=0,openAt=0,brakeAt=0,braking=0;
    const react=s=>{
       const words=action();
       if(words)seen.add(words);
       read(s.t,words);
       if(!closedAt&&words.includes('↓'))closedAt=s.t;
       if(!openAt&&G.keys.arrowdown)openAt=s.t;
       if(!brakeAt&&words.includes('Space'))brakeAt=s.t;
       if(!braking&&G.keys[' '])braking=s.t;
    };
    for(let i=0;i<300&&!s.done;i++){
       G.sim(.1,react);
       if(e.doneAt&&s.locked&&s.grip===1)break;
    }
    const mark=s.roadLog[0];
    const info=()=>JSON.stringify({label,v:s.v,grip:s.grip,notes:s.notes,e,calls:[...seen]});
    check(closedAt&&brakeAt&&openAt-closedAt>=.64-1e-6&&braking-brakeAt>=.64-1e-6,'reaction delay '+info());
    check(!s.fail&&s.roadLog.length===1&&!mark.penalty&&e.holdTime>.8,'not held safely '+info());
    check(!s.notes.some(n=>n.delta<0),'deduction after following signs '+info());
    check(s.locked&&s.grip===1&&s.bellsRung===2&&s.signal?.kind==='clear','restart '+info());
    const margin=-mark.off;
    if(e.kind==='signal'){
       check(mark.grade==='A'&&margin>=0&&margin<=4,'line missed '+info());
       check(e.yellowAt<e.redAt&&e.redAt<e.holdAt&&e.greenAt>e.holdAt,'bad light cycle '+info());
       check(G.roadView(e,e.yellowAt-.01).color==='green'&&G.roadView(e,e.yellowAt+.1).color==='yellow'&&
             G.roadView(e,e.holdAt).color==='red'&&G.roadView(e,e.doneAt+.01).color==='green','lamp display '+info());
       signals++;
    }else if(e.kind==='flag'){
       check(mark.grade==='A'&&mark.counts&&margin>=0&&margin<=20,'flag pickup '+info());
       blocks++;
    }else{
       check(margin>=2.2&&/Good eyes/.test(mark.reason),'gap '+info());
       blocks++;
    }
    measured.push([label,+margin.toFixed(3)]);
    delays.push([openAt-closedAt,braking-brakeAt]);
 }
 check(signals===4&&blocks>=12,'missing light or obstacle fixtures');
 // Entire drill from rest, including the first and final pickups, with no
 // knowledge of the controls other than the current sign.
 const lesson=[];
 for(const seed of [7,8]){
    G.start('L6',{book:false,seed});
    const read=delayedReader(G.keys,.64);
    G.sim(156,s=>read(s.t,action()));
    check(G.S.done&&G.S.score===100&&!G.S.fail&&G.S.roadLog.length===2&&G.S.stopLog.length===1&&
      Math.abs(G.S.offs[0])<=G.L.tolerance&&G.S.roadLog[0].grade==='A','drill '+JSON.stringify(G.S.notes));
    lesson.push({seed,grade:G.S.lessonGrade,margin:-G.S.roadLog[0].off,clear:-G.S.roadLog[1].off,off:G.S.offs[0]});
 }
 for(const book of [false,true]){
    G.start('L6',{book,seed:8});
    const d=drive(G,{ignoreRoad:true});
    G.sim(34,d);
    check(G.S.roadLog[0]?.grade==='D'&&G.S.notes.some(n=>n.code==='signal'&&n.delta<0),'missing red penalty');
    check(book?G.S.failCode==='red'&&G.S.done:!G.S.done&&!G.S.fail,'Rulebook disqualification');
 }
 const tape=seed=>{
    G.start('L6',{seed,book:false});
    const pilot=drive(G);
    G.sim(150,s=>{pilot(s);if(s.roadIndex===1&&s.roadStep===3&&!s.gongs)(G.gong||G.ringGong)();});
    const s=G.S,[a,b]=s.events;
    check(s.done&&!s.fail&&s.gongs===1&&b.gongAt>=b.holdAt,'gong handling');
    const stamps=[a.yellowAt+.4,a.redAt+.28,a.holdAt+.25,a.greenAt+.22,b.holdAt-.64,b.moveAt+.45,b.doneAt+.1];
    const sample=at=>{
       const f=readFrame(at);
       return [f.t,f.s,f.v,f.roadIndex,f.roadStep,...f.events.map(e=>G.roadView(e,f.t))];
    };
    const out=stamps.map(sample);
    check(JSON.stringify(out)===JSON.stringify(stamps.slice().reverse().map(sample).reverse()),'seek drift');
    check(out[0][5].color==='yellow'&&out[1][5].color==='red'&&out[3][5].color==='green'&&
      out[5][6].motion>0&&out[5][6].motion<1&&out[6][6].done,'wrong replay poses');
    return JSON.stringify([s.seed,s.events,s.roadLog,s.signalLog,s.stopLog,out]);
 };
 for(const seed of [7,8])check(tape(seed)===tape(seed),'seeded replay mismatch '+seed);
 return {cohorts,plans:times,variety:plans.size,signals,blocks,measured,lesson};
}
