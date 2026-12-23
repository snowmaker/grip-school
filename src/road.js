// Unscheduled stops use the front of the car, just like the passenger marks.
// scripts/verify-signals.py checks the node tag and both road names against
// the extracts used to build the route. Five metres before centre is level.
const signalNodes={Geary:552853360,Post:6988532585,Sutter:65303544,Vallejo:65299391};
// From the intersecting OSM ways. Positive approaches from the right,
// westbound on Geary and Sutter. Vallejo permits both directions.
const crossSide={Geary:1,Post:-1,Sutter:1,Vallejo:0};
const roadLabel={signal:'Signal',truck:'Truck',tourist:'Tourist',robotaxi:'Robotaxi',
 crossing:'Cable car',scooter:'Scooter',santa:'SantaCon',crowd:'Crowd',flag:'Flag stop'};
const roadTitle={...roadLabel,truck:'Delivery truck',crossing:'California car',flag:'Rider waving'};
const roadWarning={truck:'Truck on the tracks',tourist:'Person on the tracks',robotaxi:'Robotaxi ahead',
   scooter:'Scooter on the tracks',santa:'SantaCon crossing',crowd:'Pedestrians crossing',crossing:'Yield before LET GO',flag:'One bell · flag stop'};
function roadCall(e){
 if(e.kind==='flag')trainBell(1,'Flag stop · waving rider','flag');
 lou({
   truck:'Truck on the tracks! Give him room.',tourist:'Someone on the track! Watch that camera.',
   robotaxi:e.cone?'Somebody coned it again.':'Stalled robotaxi. The gong won’t help.',
   crossing:'California car! Yield on the level, before LET GO.',
   scooter:'Scooter! Stop right here!',santa:'SantaCon! Better let the whole bunch cross.',
   crowd:'People on the crosswalk. Let them all get through.',
   flag:'One more waving us down. Stop anywhere safe.'
 }[e.kind],true);
}
const roadSight=e=>e.kind==='scooter'?24:e.kind==='crossing'?60:SIGHT;
const canHurry=e=>e.kind==='truck'||e.kind==='tourist';
const SIGHT=98,WHITE_ALLOWANCE=.6,KEEP_CLEAR=2.2;
// Bit 31 selects everyday clothes outside December. Store that choice
// in the seed so a January replay of December's run keeps its Santas.
function serviceSeed(bits,month){
 return ((bits&0x7fffffff)|(month===11?0:0x80000000))>>>0;
}
function roadSeed(plan,settings){
 if(plan.seed!=null)return plan.seed;
 if(!['L6','EX','SHIFT'].includes(plan.id))return 28504;
 if(Number.isInteger(settings.seed))return settings.seed>>>0;
 // Draw exactly once per new run. Rewinds and checkpoints keep this seed.
 const bits=typeof window!=='undefined'&&window.crypto?.getRandomValues?
    window.crypto.getRandomValues(new Uint32Array(1))[0]:28504;
 return plan.id!=='L6'?serviceSeed(bits,new Date().getUTCMonth()):bits;
}
function roadPlan(plan,seed){
 const {id,stops}=plan;
 if(!['L6','EX','SHIFT'].includes(id))return [];
 let state=seed>>>0;
 function dice(){
    state=(state+0x6d2b79f5)>>>0;
    let t=Math.imul(state^state>>>15,state|1);
    t^=t+Math.imul(t^t>>>7,t|61);
    return ((t^t>>>14)>>>0)/4294967296;
 }
 const pick=items=>items.splice(Math.floor(dice()*items.length),1)[0];
 const light=name=>({kind:'signal',name,node:signalNodes[name],side:crossSide[name]||(seed&1?1:-1),s:ST[name]-5,target:ST[name]-5});
 const block=(kind,s,name)=>({kind,name,s,target:s-KEEP_CLEAR-.25});
 if(id==='L6')return [light('Geary'),block(seed%2?'tourist':'truck',ST.Post-20,'Post')];
 // Start with the long runs between compulsory actions. Jones breaks
 // up Mason → Leavenworth, the Green block and Filbert break up Hyde.
 // Rulebook and First Shift already make some of the signal stops.
 const shift=id==='SHIFT',count=(shift?6:4)+Math.floor(dice()*3);
 const free=name=>stops.every(m=>Math.abs(m.s-ST[name])>70);
 const sites=[],cross=name=>({cross:name}),mid=(name,offset)=>({mid:name,offset});
 const powell=[mid('Ellis',35),mid("O'Farrell",35),mid('Geary',35)];
 if(free('Post')&&dice()<.81){
    sites.push(light(!shift&&free('Sutter')&&dice()<.5?'Sutter':'Post'));
    powell.pop(); // leave room on both sides of a change at Post
 }else if(free('Sutter'))sites.push(mid('Post',35));
 else sites.push(pick(powell));
 sites.push(mid('Jones',71));
 if(!shift&&free('Vallejo')&&dice()<.42)sites.push(light('Vallejo'));
 else if(dice()<(shift?.17:.27))sites.push(mid('Vallejo',74));
 else sites.push(cross('Green'));
 sites.push(mid('Filbert',60));
 // The California car has its own stop line on the upper landing,
 // before the rope drop. Never make a player stop over the cable.
 const crossing={kind:'crossing',name:'California',s:ST.California-14.55,target:ST.California-19.35};
 if(sites.length<count&&(count===8||dice()<(shift?.74:.65)))sites.push(crossing);
 if(sites.length<count&&(count===8||dice()<(shift?.78:.57)))sites.push(cross('Broadway'));
 if(count-sites.length>powell.length)sites.push(crossing);
 while(sites.length<count)sites.push(pick(powell));
 // Shuffle without replacement to avoid the same obstacle back to back.
 const moving=['scooter',seed>>>31?'crowd':'santa'],standing=[];
 const events=sites.sort((a,b)=>(a.s??ST[a.mid||a.cross])-(b.s??ST[b.mid||b.cross])).map(place=>{
    if(place.cross){
       const name=place.cross,kind=pick(moving);
       const s=ST[name]-(name==='Broadway'?9:5);
       return {...block(kind,s,name),side:dice()<.5?1:-1};
    }
    if(!place.mid)return place;
    if(!standing.length)standing.push('truck','tourist','robotaxi','flag');
    const kind=pick(standing),street=place.mid;
    const s=ST[street]+place.offset+Math.floor(dice()*5)-2;
    const e=block(kind,s,street==="O'Farrell"?'O’Farrell':street);
    if(kind==='robotaxi')e.cone=dice()<.54;
    return e;
 });
 return events.sort((a,b)=>a.s-b.s);
}
function roadNow(){
 return S?.events?.[S.roadIndex]??null;
}
// Rendering reads timestamps, never a wall clock or a mutable animation
// counter. A seek to the same frame yields the same bulbs, lamps and people.
function roadView(e,t){
 if(!e)return null;
 const light=e.kind==='signal';
 const visible=t>=e.seenAt;
 const done=t>=e.doneAt;
 const color=!light?null:!(t>=e.yellowAt)||t>=e.greenAt?'green':t>=e.redAt?'red':'yellow';
 const moving=t>=e.moveAt;
 const motion=moving?clamp((t-e.moveAt)/e.duration):0;
 return {kind:e.kind,name:e.name,s:e.s,target:e.target,visible,done,
    called:t>=e.calledAt,color,moving,motion,flash:Math.floor(t*2.4)%2===0,
    hit:t>=e.hitAt,gong:t>=e.gongAt};
}
function visibleRoad(){
 const e=roadNow();
 return e&&S.t>=e.seenAt&&!(S.t>=e.doneAt)?e:null;
}
function nextRoad(){
 const e=visibleRoad();
 return e&&e.target<(L.stops[S.stopIdx]?.s??Infinity)&&S.state==='running'?e:null;
}
// At walking speeds still give enough warning for a return to cable speed.
// Include two human reactions, the lever stroke and the pedal travel. Average
// the actual elevation change on the last few metres, including the landing.
function roadDistances(e,s,v,grip){
 const speed=Math.max(0,v),probe=Math.max(8,Math.min(22,speed*3.7));
 const grade=(P(e.target).y-P(e.target-probe).y)/probe;
 const service=Math.max(.62,WHEEL_F/M+G*(grade+.0055));
 const roll=speed*speed/(2*service);
 // A long coast on a mild rise uses gravity first. This avoids needing
 // full wheel pressure on top of the uphill deceleration at the end.
 const coast=e.kind!=='signal'&&grade>.033?speed*speed/(2*G*(grade+.0055)):0;
 const release=speed*(.69+grip/1.1)+Math.max(.22+coast,2.45+speed*(.68+.23)+roll);
 const warn=Math.max(29,release+speed*3.75+2);
 // Above Pine the climb does most of the braking. Treating that
 // incline as level leaves a quick driver stranded below the landing.
 const summit=1.79+speed*(.52+grip/1.1)+roll;
 return {release:e.kind==='crossing'?Math.min(release,summit):release,warn};
}
function roadBrake(e,d){
 const p=P(S.s),v=Math.max(0,S.v);
 if(e.kind==='crossing'&&p.g>.101&&v>1.5)return false;
 const energy=v*v*.5+G*(p.y-P(e.target).y);
 const stroke=.5*(1-S.wheel)**2/pressureRate(p.g,v);
 return d<=Math.max(.9,energy/(WHEEL_F/M+G*.0055)+v*(.665+stroke)+(e.kind==='signal'?(L.id==='L6'?1.26:.62):1.23))||v<1.18;
}
// Measure clearance to the lift, even while the driver pulls out of the lane.
// The renderer uses the same curve so a moving truck has no invisible wall.
function truckRoll(e,t){
 return !(t>=e.moveAt+3.071)?0:smooth((t-e.moveAt-3.071)/(e.duration-3.071));
}
function touristPath(e,t){
 const leave=e.moveAt==null?0:smooth((t-e.moveAt-.257)/2.91);
 return {leave,x:.18+leave*(widths(e.s)[1]+.635),advance:leave*.78};
}
function truckPath(e,t){
 const u=truckRoll(e,t),swing=widths(e.s+11)[1]-1.171-.843;
 return {advance:7.325*u,x:.843+swing*smooth(u),yaw:-Math.atan2(swing*6*u*(1-u),7.325)};
}
function taxiPath(e,t){
 const u=t>=e.moveAt?smooth((t-e.moveAt)/e.duration):0;
 const swing=widths(e.s+10)[1]-1.83;
 return {advance:8.4*u,x:.5+swing*smooth(u),yaw:-Math.atan2(swing*6*u*(1-u),8.4)};
}
// The tail of the procession, or the scooter rider, is the last one
// off the track. Use that same crossing for the drawing and the gap.
function crossingPath(e,t){
 const rush=e.kind==='scooter',curbs=widths(e.s);
 const from=curbs[e.side>0?1:0]+e.side*.71,to=curbs[e.side>0?0:1]-e.side*.71;
 const arrive=rush?smooth((t-e.seenAt)/1.56):t>=e.calledAt?smooth((t-e.calledAt)/6.8):0;
 const leave=t>=e.moveAt?smooth((t-e.moveAt)/e.duration):0;
 return from*(1-arrive)*(1-leave)+to*leave;
}
// A late gong can move the pedestrian out of the car's path before the
// all-clear. Measure the distance from the front edge to the moving person
// or innermost corner of the lift, not the point they occupied at the gong.
function roadGap(e){
 const d=e.s-S.s;
 if(!(S.t>=e.moveAt))return d;
 if(e.kind==='tourist'){
    const p=touristPath(e,S.t);
    // Half the platform plus a shoulder. The original longitudinal mark
    // already includes the distance between the phone and the body.
    return Math.hypot(Math.max(0,d+p.advance),Math.max(0,p.x-1.55));
 }
 if(e.kind==='scooter'||e.kind==='santa'||e.kind==='crowd'){
    const x=crossingPath(e,S.t);
    return Math.hypot(Math.max(0,d),Math.max(0,Math.abs(x)-1.68));
 }
 if(e.kind==='robotaxi'){
    const p=taxiPath(e,S.t);
    const inner=p.x-1.01*Math.cos(p.yaw)+2.43*Math.sin(p.yaw);
    return Math.hypot(Math.max(0,d+p.advance),Math.max(0,inner-1.22));
 }
 if(e.kind!=='truck')return d;
 const p=truckPath(e,S.t);
 const inner=p.x-1.225*Math.cos(p.yaw)+3.73*Math.sin(p.yaw);
 return Math.hypot(Math.max(0,d+p.advance),Math.max(0,inner-1.22));
}
const insideGap=gap=>gap<KEEP_CLEAR-1e-9;
function roadGong(){
 const e=nextRoad();
 if(!e||!canHurry(e)||e.moveAt!=null)return false;
 if(e.gongAt==null){
    e.gongAt=S.t;
    if(e.kind==='tourist')roadMove(e);
 }
 return true;
}
function roadMove(e){
 e.moveAt=S.t;
 e.duration={truck:5.65,tourist:1.93,scooter:1.46,santa:4.74,crowd:4.74,robotaxi:4.28,
    crossing:4.8,flag:clamp(1.51+Math.abs(e.s-S.s+1.4)/1.73,2.69,11.2)}[e.kind];
}
function roadHit(e){
 if(e.hitAt!=null)return;
 e.hitAt=S.t;
 // One protective stop. Match a real slam on the wheel without letting
 // the cab pass through a person or launching a passenger into the air.
 Object.assign(S,{v:0,lastV:0,locked:false,grip:0,slip:0,bitten:false,pickup:null,
    wheel:1,a:-4,aS:-2.84,bump:-3.36,bumpAt:S.t,bumpReset:false,riderKick:-3.3,
    lurchT:0,lurches:S.lurches+1,dwelling:true,roadStep:3});
 flash('bad');
 roadMark(e,'F','Contact');
 lou(e.kind==='truck'?'You hit the truck! Eyes on the tracks.':e.kind==='robotaxi'?
    'You hit that robotaxi! Watch the road.':'Stop! You hit someone. Watch the tracks!',true);
}
function roadMark(e,grade,reason){
 if(e.markAt!=null)return;
 e.markAt=S.t;
 const off=S.s-e.s,penalty=grade==='D'||grade==='F';
 const r={kind:e.kind,label:roadLabel[e.kind],name:e.name,grade,off,
   t:S.t,s:S.s,reason,penalty,counts:penalty||e.kind==='flag'||L.id==='L6'&&!!grade};
 S.roadLog.push(r);
 Object.assign(S,courseAverage(S.gradeTrail,S.roadLog));
 const label=r.label+' · '+e.name;
 const line=label+' · '+reason;
 note(line,grade==='F'?-12:penalty?-8:0,e.kind,0);
 const n=S.notes.at(-1);
 if(grade)n.grade=grade;
 if(penalty||e.kind==='flag'){
   S.feedback={kind:'road',label:r.label,detail:e.name,grade,reasons:[reason],text:grade+' · '+line,until:S.t+2.28};
   if(!simulating)bell(penalty?'miss':grade==='A'?'ace':'mark');
 }
}
// The timetable allows for the actual safe interruption, bounded to a
// normal stop plus a fresh pickup. Idling after the all-clear still costs time.
function roadAllowance(e){
 if(!S.shift||e.holdAt==null||e.hitAt!=null||e.closeAt!=null)return;
 // On lower Powell the next mid-block request can come during the
 // previous pickup, before the car even reaches cable speed. Allow a
 // second to take the rope twice within that single timetable leg.
 const shortBlock=e.kind!=='signal'&&e.s<ST.Sutter;
 const delay=Math.min(15,S.t-e.holdAt+(shortBlock?5.1:4.1));
 e.allowance=delay;
 for(let i=S.stopIdx;i<L.stops.length;i++)L.stops[i].due+=delay;
}
function roadClear(e,ring){
 e.doneAt=S.t;
 S.roadIndex++;S.roadStep=0;
 if(!ring)return;
 roadAllowance(e);
 if(Math.abs(S.v)<.045){
    S.v=S.lastV=0;S.dwelling=true;S.cleared=false;S.roadPickup=true;
    S.roadGoAt=S.t+.3;
 }
 const signal=L.id==='L6'?'Green · grade '+S.roadLog.at(-1).grade:'Green · go ahead';
 trainBell(2,e.kind==='signal'?signal:'Track clear','clear');
}
// The waving rider stays clear of the rails. Give credit for a safe
// stop on either side of the wave, with no distance contest or collision.
function flagStop(e,holding,gap){
 if(gap< -5){
    roadMark(e,'F','Missed the flag stop');
    lou('You left that rider waving.',true);
    roadClear(e,false);
    return;
 }
 if(S.aS< -1.93)e.rough=true;
 if(!holding||gap>20){
    if(e.moveAt!=null){
       roadMark(e,'D','Moved off while boarding');
       lou('Wait for both bells. They were still climbing aboard!',true);
       roadClear(e,false);
    }
    return;
 }
 if(e.moveAt==null){
    e.boardS=S.s;
    roadMove(e);
 }
 if(S.t>=e.moveAt+e.duration){
    const blocked=blockingCrossing(S.s);
    roadMark(e,blocked?'D':e.rough?'B':'A',blocked?'Blocking the crosswalk':e.rough?'Rough pickup':'Safe pickup');
    lou(blocked?'Mind the crosswalk. Leave room.':'All aboard. Nice catch.',true);
    roadClear(e,true);
 }
}
function updateRoad(dt){
 if(S.roadGoAt&&S.t>=S.roadGoAt){
    S.cleared=true;S.roadGoAt=0;
 }
 let e=roadNow();
 // An external camera/test can jump over a whole block in one frame.
 // Never create an incident behind the car or retroactively sound a bell.
 while(e&&e.seenAt==null&&e.s<S.s-1){S.roadIndex++;e=roadNow();}
 if(!e||e.s-S.s>roadSight(e))return false;
 // The next block may already be visible during a red light or while
 // boarding. Record that first view separately from the warning and grade.
 for(let i=S.roadIndex;i<S.events.length&&S.events[i].s-S.s<=SIGHT;i++)
    if(S.events[i].s-S.s<=roadSight(S.events[i]))S.events[i].seenAt??=S.t;
 if(e!==nextRoad()||S.dwelling&&!S.roadStep)return false;
 const light=e.kind==='signal',d=e.target-S.s;
 const {warn,release}=roadDistances(e,S.s,S.v,S.grip);
 // A cautious driver can stop as soon as the icon appears, even before
 // Lou's normal call. Don't tell them to pick up into a blocked track.
 const earlyRelease=!light&&!S.dwelling&&(
    keys.arrowdown&&S.grip>.2||S.grip<.025&&(keys[' ']||S.wheel>.12));
 if(e.calledAt==null&&(earlyRelease||d<=(light?warn:Math.max(warn,42)))){
    e.calledAt=S.t;
    if(light){
       e.yellowAt=S.t;e.redAt=S.t+3;e.greenAt=e.redAt+10.4;
       e.carAt=e.redAt+1.3;
       if(!S.redCalls++||L.id==='L6')lou('Red ahead!',true,2.8);
    }else roadCall(e);
 }
 if(e.calledAt==null&&e.moveAt==null)return false;
 const halted=Math.abs(S.v)<.045&&S.grip<.025;
 const holding=halted&&keys[' ']&&S.wheel>.12;
 if(e.kind==='flag'&&e.s-S.s>20&&halted){S.roadStep=0;return false;}
 if(holding){
    e.holdAt??=S.t;
    e.holdTime=(e.holdTime||0)+dt;
    S.roadStep=3;
 }else if(S.roadStep===3&&!halted)S.roadStep=2;
 if(!S.roadStep&&(d<=release||S.grip<.3&&!S.dwelling&&S.v>0&&(S.bitten||keys.arrowdown||jawsOpen())))S.roadStep=1;
 if(S.roadStep===1&&(roadBrake(e,d)||halted))S.roadStep=2;
 if(light){
    // A cross-street driver checks for an approaching cable car before
    // committing to the intersection. Stamp the decision for replay.
    if(e.checkAt==null&&S.t>=e.carAt+1.3){
       e.checkAt=S.t;
       if(S.locked||d<Math.max(10.6,S.v*2.65))e.yieldAt=S.t;
    }
    if(S.t>=e.redAt&&S.t<e.greenAt&&S.s>e.s+WHITE_ALLOWANCE){
       if(e.checkAt==null)e.yieldAt=S.t;
       roadMark(e,'D','Ran the red light');
       lou(L.book?'That was red! Stop before the line.':'That was red! You could’ve hurt somebody.',true);
       roadClear(e,false);
       if(L.book){fail('Ran a red light at '+e.name+'. Rulebook requires a stop.','red');return true;}
    }else if(S.t>=e.greenAt){
       const good=holding&&d<=4;
       roadMark(e,good?'A':'B',good?'Held at the white line':holding?'Held short':'Kept clear');
       roadClear(e,true);
    }
 }else if(e.kind==='crossing'){
    // The crossing car waits at the edge until we yield. Passing the
    // line costs a D. Only carrying the cable over LET GO is a snag.
    if(S.s>e.s+WHITE_ALLOWANCE){
       e.yieldAt=S.t;
       roadMark(e,'D','Did not yield to California');
       lou('You cut off the California car! Drop the rope!',true);
       roadClear(e,false);
    }else if(holding&&e.moveAt==null&&e.holdTime>=.46)roadMove(e);
    else if(S.t>=e.moveAt+e.duration){
       roadMark(e,null,'Good eyes · yielded before LET GO');
       roadClear(e,true);
       lou('Take the rope, then open before LET GO. Stop on the far side.',true);
    }
 }else if(e.kind==='flag')flagStop(e,holding,e.s-S.s);
 else{
    const clear=e.moveAt!=null&&S.t>=e.moveAt+e.duration;
    const gap=roadGap(e);
    if(!clear&&gap<=.35+1e-9)roadHit(e);
    if(!clear&&Math.abs(S.v)<.045&&insideGap(gap)&&e.hitAt==null&&e.closeAt==null){
       e.closeAt=S.t;
       lou('Too close! Give them room to get clear.',true);
    }
    if(e.moveAt==null&&(holding||e.hitAt!=null)){
       const wait=e.gongAt!=null?.21:{truck:2.11,tourist:2.45,santa:.78,crowd:.78,scooter:.62,robotaxi:3.15}[e.kind];
       if((e.holdTime||0)>=wait||S.t>=e.hitAt+wait)roadMove(e);
    }
    if(clear){
       const danger=e.closeAt!=null;
       if(e.hitAt==null){
          roadMark(e,danger?'D':null,danger?'Inside the safety gap':e.holdAt!=null?'Good eyes · stopped clear':'Good eyes · gong cleared the track');
          if(!danger&&e.holdAt!=null)lou('Good eyes. All clear.',true);
       }
       roadClear(e,e.holdAt!=null||e.hitAt!=null);
    }
 }
 return false;
}
