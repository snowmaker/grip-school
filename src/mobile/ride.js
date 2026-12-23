// Short rides use the same stationing, moving rope, adhesion and grade book
// as the school. The changes are a thumb-operated driver, a governor on steep
// approaches, and a little more real time in which to make the last decision.
const rides=[
 ['L4','Hyde Street','Lombard to Chestnut','21% downhill','1 min'],
 ['L1','Market Street','Market to O’Farrell','Two easy stops','1 min'],
 ['L2','Nob Hill','Bush to California','Drop the rope','1 min'],
 ['L3','Jackson Street','Washington to Taylor','Pull curve & dip','2 min'],
 ['L5','Fog on Hyde','Pacific to Vallejo','Sand the rails','1 min'],
 ['L6','Red Ahead','Geary to Sutter','Watch the street','2 min'],
 ['DAILY','Daily drop','Lombard to Chestnut','One shot at the stripe','35 sec'],
 ['TURN','Turntable','Hyde & Beach','Line up the rails','20 sec']
].map(([id,name,route,skill,time])=>({id,name,route,skill,time}));
const cardFor=id=>rides.find(row=>row.id===id);
const phonePrefs={left:false,sound:true,haptic:true,...readLocal('prefs',{})};
const marks=readLocal('marks',{});
options.coach=false;options.book=false;options.sound=phonePrefs.sound;options.voice=false;
const recordKey=id=>id==='DAILY'?(L?.id===id?L.date:utcDay()):id;
function shortPlan(id){
 const plan=classPlan(id);
 if(id==='L4'){
    plan.start=ST.Lombard-56;
    plan.letgo=[];
 }
 if(['L1','L2','L4','L5'].includes(id))plan.stops.length=2;
 for(const stop of plan.stops){
   stop.label=stopName(stop.label);
   stop.dwell=stop.kind==='dip'?2.15:2.57;
   // The compact ruler covers the last 30 m and ten metres beyond
   // the stripe. Its hatching uses the same edges as the referee.
   stop.walk=NODES.filter(n=>n.s&&Math.abs(n.s-stop.s)<45).map(junction)
      .find(w=>w.b>stop.s-30&&w.a<stop.s+10);
 }
 plan.tips=[];
 // A new phone driver can always have another go. The inside letters
 // (including the half metre for A+) and the overrun bands are unchanged.
 // Keep both platforms clear anywhere in the green paint. The
 // closest crossing starts 3.5 m beyond the stripe on Hyde.
 plan.tolerance=id==='DAILY'?3.1:id==='L1'?4:3.5;
 plan.hazards=[];
 return plan;
}
let hand=null;
function resetHand(){
 hand={mode:'coast',armed:false,catchAt:-99,coastAt:-99,hintUntil:0,aside:'',
       picked:0,first:true,assist:false,rolling:false,call:false,replied:false,
       restoring:0,press:false,hold:false,peril:false,lastGrade:null,newBest:false};
}
function startPocket(id,seed){
 if(!cardFor(id))return false;
 cancelVoice();clearControls();resetHand();toastUntil=0;
 S=L=turning=null;paused=false;
 if(id==='TURN'){
    weather='golden';
    turning={time:turnOn,angle:0,speed:0,started:false,prediction:null,locked:false,grade:null,rest:0};
    return true;
 }
 L=shortPlan(id);weather=L.weather||'golden';
 resetRide(roadSeed(L,{seed}));
 S.boardT=S.boardDur=.91;
 // The short Hyde ride starts on the slope with the pedal already down.
 S.wheel=1;
 return true;
}
function bestPocket(id,grade,points){
 const code=recordKey(id),old=marks[code];
 hand.newBest=!old||points>old.points+1e-5;
 if(hand.newBest)marks[code]={grade,points};
 storeLocal('marks',marks);
}
function finish(){
 if(turning){
    bestPocket('TURN',turning.grade,TENTHS[LETTERS.indexOf(turning.grade)]/10);
 }else{
    bestPocket(L.id,S.lessonGrade||'F',S.gpa||0);
 }
 paused=true;hand.press=false;
 onReceipt();
}
function shortHint(message,ttl=1.8){
 hand.aside=message;hand.hintUntil=S.t+ttl;
}
function phoneGoal(){
 const stop=L.stops[S.stopIdx],e=roadNow();
 const road=e&&e.target<(stop?.s??Infinity)&&S.s>=e.s-SIGHT?e:null;
 // On the road leave a buffer on the safe side. A scheduled call is
 // measured from the centre stripe, a signal from the white line.
 const station=road?road.target-(road.kind==='signal'?1.48:1.98):stop?.s??L.stops.at(-1).s;
 const d=station-S.s;
 const light=road?.kind==='signal';
 const title=road?light?'Geary light':road.kind==='truck'?'Delivery truck':'Tourist':stop?.label??L.stops.at(-1).label;
 return {station,d,road,stop,light,title};
}
function crossingNow(){
 if(!L.letgo.length)return false;
 const i=L.letgo[0],delta=LETGO[i].s-S.s;
 return delta<6.1&&S.s<NOROPE[i][1]+.25;
}
function drivePhase(){
 const goal=phoneGoal(),{stop,station,d,road}=goal;
 const p=P(S.s),v=Math.max(0,S.v),fall=p.y-P(station).y;
 const opening=nextRelease(S.s),red=opening?opening.s-S.s:Infinity;
 const steep=p.g<-.097||S.s>ST.Lombard+4&&S.s<ST.Chestnut-12;
 // Energy to shed, plus the time for the pedal to travel. A 0.55 s
 // reaction allowance is scaled to the slower approach clock.
 const pressure=.5*(1-S.wheel)**2/pressureRate(p.g,v);
 const need=(.5*v*v+G*fall)/(WHEEL_F/M+G*.0055)+v*pressure;
 const brake=d<Math.max(.83,need+v*(atJackson(stop)?.08:.294));
 const near=d<=(atJackson(stop)?17.45:p.g>.125?10.56:p.g>.018?12.25:14.6);
 const drop=red<=8.75;
 return {...goal,p,v,red,drop,near,steep,brake,need};
}
function readyToMove(){
 return S.state==='running'&&S.cleared&&!S.roadGoAt&&S.roadStep!==3&&!S.finishAt&&!S.done;
}
function takeRope(){
 if(!readyToMove()){
   // Only an actual up gesture can queue the next start. It can never
   // move a car before the conductor's second bell.
   if(S.state==='boarding'&&(!S.stopIdx||S.boardT<.9))hand.armed=true;
   return;
 }
 const a=drivePhase();
 if(!S.onRope||crossingNow()||a.drop&&a.v>1){
    shortHint('Rope ends here. Let it roll.');return;
 }
 if(S.roadStep&&S.v<.15&&a.d<6)return;
 if(hand.mode==='grip'&&!hand.hold)return;
 hand.armed=false;hand.hold=false;hand.mode='grip';hand.assist=false;
 hand.catchAt=S.t;hand.first=false;hand.hintUntil=0;
 hand.picked++;hand.rolling=!!S.correction||a.d<12&&a.v<.45;
 if(S.v<.055){S.v=S.lastV=0;S.dwelling=true;}
 haptic(12);
}
function requestCoast(){
 hand.armed=false;
 if(!readyToMove()||S.v<.08&&S.grip<.05)return;
 hand.hintUntil=0;hand.assist=false;
 if(hand.mode!=='coast'){
    hand.mode='coast';hand.coastAt=S.t;haptic(10);
 }
}
function requestPedal(){
 hand.armed=false;
 if(!readyToMove())return;
 if(hand.mode==='brake'&&S.v>.22){requestCoast();return;}
 if(S.v<.06&&S.grip<.05)return;
 hand.hintUntil=0;hand.mode='brake';hand.rolling=false;
 haptic(19);
}
function ringPocket(){
 ringGong();
 if(waveTime())hand.replied=true;
 haptic([11,38,9]);
}
function waveTime(){
 return !!S&&['L4','DAILY'].includes(L.id)&&S.s>ST.Lombard+20&&S.s<ST.Lombard+69;
}
function pocketAction(action){
 if(paused)return;
 if(turning){
   if(action==='push')hand.press=true;
   if(action==='rest')hand.press=false;
   return;
 }
 if(action==='go')takeRope();
 else if(action==='coast')requestCoast();
 else if(action==='brake')requestPedal();
 else if(action==='gong')ringPocket();
 else if(action==='sand'){
    const n=S.applications;sandRails();
    if(S.applications>n){haptic([9,31,8]);shortHint('One dose covers 40 m.');}
 }
}
// Keep the jaws shut while the car needs the cable as a governor. On a
// steep ascent avoid releasing so early that a beginner stalls on the hill.
const stopIsPine=stop=>stop?.s===BERTH.Pine;
function protectRope(a){
 if(!S.onRope||hand.rolling||S.stopNow||S.roadStep===3||!S.bitten&&hand.mode!=='grip'&&a.v<.25)return false;
 if(a.drop)return a.red>5.55&&a.v>2.5;
 // A direct pedal tap trips the quick release. Delay that shorter
 // stroke by the extra two metres it would otherwise save on Hyde.
 if(a.steep&&a.d>(hand.mode==='brake'?9.68:12.1))return true;
 const pine=stopIsPine(a.stop)||atTaylor(a.stop);
 if(a.p.g>.08&&a.d>(pine?(hand.mode==='brake'?5.45:8.29):11)&&S.grip>.12)return true;
 return false;
}
// There is no cable to restart on in the middle of the crossing.
// An early pedal tap stores the request while the car rolls over it.
// Release the jaws as usual, but wait to apply wheel pressure.
function acrossGap(a){
 return hand.mode==='brake'&&(a.drop||!S.onRope||inNoRope(S.s))&&a.d>Math.min(7,Math.max(1.5,a.need+.15))&&a.v>1;
}
function pocketKeys(a){
 keys.arrowdown=keys.arrowup=keys[' ']=keys.x=false;
 if(S.finishAt||S.done)return;
 if(!readyToMove()){
    keys[' ']=true;keys.arrowdown=true;
    hand.mode='coast';hand.hold=false;hand.rolling=false;
    return;
 }
 if(hand.armed)takeRope();
 if(S.rolling||S.stopNow)hand.mode='brake';
 // A missed mark still gets a real distance grade, but don't let an
 // unattended car coast away down the next hill, out of the short course.
 if(!a.road&&a.d<.12&&S.v>.15&&hand.mode!=='brake'){
    hand.mode='brake';hand.peril=true;
 }
 if(a.drop&&a.red<=5.26&&hand.mode==='grip'&&a.v>1.8){
    hand.mode='coast';hand.assist=true;shortHint('Lou opened the grip for you.',2.1);
 }
 if(hand.mode==='coast'&&a.v>4.99&&!protectRope(a))keys[' ']=true;
 const keep=protectRope(a);
 const rope=keep||hand.mode==='grip'&&S.onRope&&!crossingNow();
 if(rope){
    // A late Lombard stop can leave us partway down the hill. Give the
    // brake time to set before gravity carries us past the moving rope.
    if(a.p.g<-.098&&(S.locked||a.v>3.55))keys[' ']=true;
    const aim=pickupAim();
    // One thumb operates both handles on a hill. Keep real pressure on
    // the wheel until the grip can take the weight, including a creep.
    if(S.hillStart&&S.grip<aim)keys[' ']=true;
    keys.arrowup=S.bitten||a.v>=VC-.32||S.grip<aim+.008||S.v<.1&&S.grip>.42&&!S.dwelling;
    if(hand.rolling&&a.v>.8&&a.d<Math.max(1.23,a.need+1.46)){
       hand.mode='coast';hand.coastAt=S.t;
    }
 }else{
    keys.arrowdown=true;
    if(hand.mode==='brake'&&!acrossGap(a)){
       // A direct pedal press also trips the quick release. Wheel pressure
       // still rises at the real service rate, with less grip on wet steel.
       S.grip=Math.max(0,S.grip-2.86/120);
       keys[' ']=true;
    }
 }
 if(hand.rolling&&a.d<=Math.max(.52,a.need+.12)&&a.v>.2){
    hand.mode='brake';keys.arrowdown=keys[' ']=true;keys.arrowup=false;
 }
 if(!S.onRope&&a.d>4.25&&(a.v<.06||S.pushT>0)){
    // If a passenger stops over the abandoned crossing, leave Lou room
    // for the shove that already exists in the desktop physics.
    hand.mode='coast';keys[' ']=false;keys.arrowdown=true;
 }
 if(hand.mode==='coast'&&a.v<.04&&S.onRope&&hillGrade(a.p.g))hand.hold=true;
 if(hand.hold&&hand.mode!=='grip'){keys[' ']=true;keys.arrowdown=true;}
}
function pocketAdvance(){
 const dt=1/120;
 if(paused)return;
 if(turning){
    if(!turning.locked){
       advanceTable(turning,dt,hand.press);
       if(turning.locked){hand.press=false;bell('gong');haptic([16,42,31]);}
    }else if((turning.rest+=dt)>.96)finish();
    return;
 }
 const a=drivePhase(),index=S.stopIdx,oldRoad=S.roadIndex,reset=S.recoveries,wasDriving=readyToMove();
 pocketKeys(a);step(dt);
 if(S.done)return;
 if(reset!==S.recoveries){resetHand();shortHint('Back at the last stop. Try again.',2.6);return;}
 if(S.stopIdx!==index||S.roadIndex!==oldRoad){
    hand.hold=hand.rolling=hand.assist=false;
    if(S.state!=='running'||S.roadGoAt)hand.mode='coast';
    hand.hintUntil=0;haptic(S.feedback?.grade?.startsWith('A')?[22,64,10]:13);
 }
 if(S.roadStep===3||hand.mode!=='grip'&&wasDriving&&S.state==='running'&&S.v<.04&&S.wheel>.12&&S.grip<.025&&keys[' ']){
    hand.hold=true;hand.rolling=false;hand.mode='coast';
 }
 if(S.state==='running'&&!S.onRope&&S.pushT>0)hand.hold=false;
 if(S.locked&&!hand.call){hand.call=true;haptic(8);}
 if(!S.locked)hand.call=false;
}
function rideRate(){
 if(turning)return 1;
 if(!S||S.done||paused)return 0;
 if(S.state!=='running'||S.finishAt)return 1;
 if(S.roadStep===3)return 1.28;
 const a=drivePhase();
 if(a.v<.14||hand.mode==='brake'&&!protectRope(a)&&!acrossGap(a))return 1;
 if(a.drop&&a.red>0)return .65;
 if(!a.road&&a.d<=4.5&&a.d>0&&!hand.rolling)return .32;
 if(a.d<=17.5&&a.d>=-1&&!hand.rolling)return L.id==='DAILY'?.68:.51;
 return 1;
}

function pocketCue(){
 const cue=(kind,action,detail='',accent='')=>({kind,action,detail,accent});
 if(turning){
    const p=pushWindow(turning);
    if(turning.locked)return cue('done','Rails aligned','The locking pin is in.');
    if(p.angle>=p.start&&hand.press)return cue('rest','Let go now','Let the car coast into place.','gold');
    if(!hand.press&&p.projected>=180-pinWindow)return cue('wait','Let it roll','Listen for the pin.');
    return cue('push',hand.press?'Let go in the green band':turning.started?'Push again':'Hold to push',hand.press?'Keep the car turning.':'Let go in the green band.');
 }
 if(S.done)return cue('done','Ride complete');
 const a=drivePhase(),{road,light,d,stop,red}=a;
 const f=feedbackLive();
 if(S.state==='boarding'||S.finishAt){
    if(f&&f.grade)return cue('grade',f.grade+' · '+f.label,f.blocked?'Keep both ends off the crosswalk.':f.detail||'Right on the stripe.',f.grade==='F'||f.blocked?'red':'gold');
    if(hand.armed)return cue('wait','Ready to roll','Wait for the second bell.');
    const aim=L.stops.length===1?'Aim for the centre stripe.':(L.stops.length===2?'Two':'Three')+' stops. Aim for the stripe.';
    return cue('wait','Wait for two bells',S.stopIdx?'Let everyone aboard.':aim);
 }
 if(S.roadGoAt)return cue('wait','Two bells','Clear track ahead.');
 if(S.roadStep===3&&road){
    if(light)return cue('wait','Wait for green','The brake is holding.','red');
    if(road.moveAt!=null)return cue('wait','Wait for two bells','The track is clearing.');
    return cue('gong','Ring the gong',road.kind==='truck'?'Give the driver a nudge.':'Give them a heads-up.','gold');
 }
 if(S.pushT>.1&&!S.onRope)return cue('wait','Lou’s giving you a push','Wait for the cable.');
 if(!hand.first&&hand.hold||S.correction&&!S.correction.armed&&hand.mode!=='grip'){
    return cue('go',S.correction?'Pull up to creep':'Tap Grip to restart',S.correction?(f?.grade?f.grade+' · ':'')+distanceText(S.correction.at-a.station):'The brake releases for you.','mint');
 }
 if(hand.mode!=='grip'&&S.v<.04&&S.grip<.025){
    return hand.first?cue('go','Slide up to green','Or tap green to catch the rope.','mint'):
       cue('go','Tap Grip to restart','Or slide up for the rope.','mint');
 }
 if(S.stopNow&&hand.mode!=='brake')return cue('brake','Tap the brake','Three bells. Stop here.','red');
 if(hand.rolling)return cue('creep','Creeping closer','Lou will catch the stop.');
 if(hand.mode==='brake'){
    if(acrossGap(a))return cue('wait','Brake ready','Coast across first.');
    if(protectRope(a))return cue('wait','Brake ready','The rope holds until level track.');
    return cue('stopping',S.slide?'Sliding on wet rails':'Braking',S.slide?'Lay sand before you brake.':'The pedal stays down.');
 }
 if(a.drop&&a.red>0&&hand.mode==='grip'&&S.v>1.5)return cue('coast','Slide down to coast','The rope ends at the red stripe.','gold');
 if(S.v>.24&&a.brake&&d<19&&(!protectRope(a)||d<12.25))
    return cue('brake','Tap the brake',road?light?'Stop before the white line.':'Leave room ahead.':'Stop on the stripe.','red');
 if(hand.mode!=='grip'&&!protectRope(a)){
    if(a.red<10.5||!S.onRope)return cue('wait','Coast over the crossing','Let the wheels roll.');
    if(S.v<.75&&d>5)return cue('go','Catch the rope again','Tap green to get rolling.','mint');
    return cue('roll','Coasting','Get ready to brake.');
 }
 if(!S.locked&&!S.bitten)return cue('wait','Catching the rope','Let go of the handle.');
 if(hand.mode==='grip'&&(S.roadStep===1&&a.d<17.2||a.near))
   return cue('coast','Slide down to coast',road?(light?'Red light. Stop at the line.':'Stop behind the '+roadLabel[road.kind].toLowerCase()+'.'):'Next, brake at the stripe.','gold');
 if(hand.mode!=='grip'&&protectRope(a))return cue('wait','Ready to coast',a.drop?'Releasing at the red line.':'The rope holds until level track.');
 if(timeToSand())return cue('sand','Tap sand now','One tap covers 40 m.','gold');
 if(S.t<hand.hintUntil)return cue('wait',hand.aside);
 if(road?.calledAt!=null)return cue('look',light?'Red light ahead':road.kind==='truck'?'Truck on the tracks':'Tourist on the tracks',light?'Stop before the white line.':'Stop and ring the gong.',light?'red':'gold');
 if(waveTime())return hand.replied?cue('wave','They heard you!','Lou · Clear down to the bay.'):cue('gong','Ring for the crowd','Give them a hello.','gold');
 if(a.red<=47)return cue('look','Let go at the red line',a.road?'Watch the track.':'Coast to the far side.');
 if(atMason(stop)&&S.s<ST.Jackson+27)return cue('look','Hold on for the turn','The rope pulls you around.');
 if(a.steep)return cue('ride','21% downhill','The rope holds you at 9½ mph.');
 if(a.p.g>.13&&d>32)return cue('ride',L.id==='L3'?'Up to Taylor':'Climbing Nob Hill','The grip tightens for you.');
 if(hand.catchAt+7.25>S.t)return cue('ride','Locked at 9½ mph','Watch for the green stripe.');
 if(S.t-S.gongTime<1.74)return cue('wave','Loud and clear!');
 if(d<38)return cue('look',a.title+' ahead',L.id==='L5'&&S.sandM<=4?'Get ready to sand.':'Get ready to coast.');
 return cue('ride','','');
}
