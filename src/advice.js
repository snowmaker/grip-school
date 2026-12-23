// The visible prompt, the lever gauge and the test API all use this decision.
// No advice moves a lever or modifies simulation state.
function startTarget(grade){
 const next=S?P(S.s+2.85).g:grade;
 const after=S?.hillStart&&grade>.07?mix(grade,next,.57):Math.min(grade,next);
 const force=Math.max(.38+grade*G,1.18+(.24*grade+.76*after)*G);
 return clamp(Math.pow(Math.max(.25,force)/(FCAP*.75/M),1/1.6),.265,.63);
}
const jawsOpen=()=>S.grip<.0005;
const gripReading=()=>jawsOpen()?0:S.grip===1?100:clamp(Math.round(S.grip*100),1,99);
const gripLabel=()=>S.grip<.01&&!jawsOpen()?'<1%':S.grip>.99&&S.grip<1?'>99%':gripReading()+'%';
function nextRelease(s=S.s){
 const stop=L.stops[S.stopIdx];
 for(const i of L.letgo){
    const lg=LETGO[i];
    if(lg.s>=s&&(!stop||lg.s<=stop.s))return lg;
 }
 return null;
}
// Jackson on Powell is a downhill passenger stop BEFORE the pull curve.
// The Powell cable ends a block later, on Jackson at Mason. Identify the
// marks by position, so extra Rulebook stops never move these lessons.
const atJackson=stop=>stop?.s===ST.Jackson-16;
const atMason=stop=>stop?.kind==='dip';
const atTaylor=stop=>L.id==='L3'&&stop?.s===BERTH.Taylor;
const atSacramento=stop=>stop?.s===BERTH.Sacramento;
function dropLead(mark){
 // A restart short of California has less speed and much less jaw
 // travel than a through car. Let it build enough momentum to coast.
 if(mark===LETGO[0]&&S.events[S.roadIndex-1]?.kind==='crossing'&&S.grip<.64)
    return clamp(1.53+S.v*1.16,2.65,7.06);
 return mark===LETGO[1]?8.6:7.06;
}
function openingForDrop(){
 const mark=nextRelease();
 return mark&&mark.s-S.s<dropLead(mark);
}
// Teach a long descent once per player. Only mark it read after the player
// has had time to see it, never while a grade or emergency hides the coach.
function needsHillBriefing(){
 const mark=L.stops[S.stopIdx];
 if(atSacramento(mark)||atJackson(mark))return true;
 if(['EX','SHIFT'].includes(L.id)&&mark?.s>BERTH.California&&S.s>=ST.California+7&&S.s<ST.Washington)return true;
 if(L.id==='DAILY')return true;
 return S.s>ST.Lombard-74&&S.s<ST.Lombard+12;
}
function rememberHill(learned){
 if(!learned){S.hillBriefed=true;S.hillTipUntil=0;}
 if(hillLearned===learned)return;
 hillLearned=learned;
 storeLocal('grip_hill_learned',learned);
}
function teachHill(dt,grade){
 if(!options.coach)return;
 const stop=L.stops[S.stopIdx];
 // The gentler hills in school don't earn a safety deduction. Missing
 // the brake here still deserves a refresher on the next lesson.
 if((atSacramento(stop)||atJackson(stop))&&grade<-.064&&S.locked&&S.grip>.9&&S.wheel<.56){
    S.unbraked+=dt;
    if(S.unbraked>2.5)rememberHill(false);
 }else S.unbraked=0;
 if(!S.hillBriefed&&!hillLearned&&!S.approach&&needsHillBriefing()&&!feedbackLive()){
    S.hillBriefed=true;S.hillTipUntil=S.t+8;
 }
 if(S.hillTipUntil>S.t&&!S.hillRead&&routeBriefing()){
    S.hillReadTime+=dt;
    if(S.hillReadTime>=4){S.hillRead=true;rememberHill(true);}
 }
}
function briefing(title,...lines){return {title,lines,text:lines.join(' ')};}
const downhillBrief=briefing('Downhill · once the grip locks',
 'Hold Space the whole way down.',
 'The rope keeps you at 9.5 mph. Your brake',
 'takes over the moment you let go.');
const lombardBrief={...downhillBrief,title:'Downhill after Lombard · 21% slope'};
const jacksonBrief=briefing('Powell & Jackson · stop before the turn',
 'Wait for the cue to open early.',
 'After two bells, take the rope again',
 'and hold it around the bend.');
const masonBrief=briefing('Jackson & Mason · the Powell rope ends',
 'Let go of the rope early here, then coast',
 'and brake gently into the stop. Open fully',
 'before the red LET GO.');
const taylorBrief=briefing('Taylor Street · last stop',
 'Taylor is the last stop and comes up fast',
 'after the dip. Ease off and start',
 'braking early.');
const hillStartBrief=briefing('Starting on a hill',
 'On a hill, take the rope before you let off',
 'the brake. Keep Space down until the',
 'grip reaches the green band.');
const redBrief=briefing('Red light ahead',
 'At the cue, open ↓ and brake with Space.',
 'Hold before the white line until green.');
const truckBrief=briefing('Truck on the tracks',
 'Stop behind it. Leave room for the driver.',
 'Hold Space until the track is clear.');
const touristBrief=briefing('Tourist on the tracks',
 'Leave room to stop. Ring B to warn them.',
 'Hold Space until the track is clear.');
function routeBriefing(){
 if(!options.coach||S.done||S.finishAt||S.stopNow||S.rolling||S.straining||S.slide||S.hot||
    S.approach||S.correction||feedbackLive())return null;
 if(S.hillStart&&L.tier<6&&!S.roadStep&&!S.roadGoAt&&S.v<=.035&&S.grip<pickupAim())return hillStartBrief;
 const road=nextRoad();
 if(L.id==='L6'&&road?.calledAt!=null&&!S.roadStep&&S.t-road.calledAt<5.5)
    return road.kind==='signal'?redBrief:road.kind==='truck'?truckBrief:touristBrief;
 if(S.hillTipUntil>S.t)return L.id==='L4'&&S.s<ST.Lombard?lombardBrief:downhillBrief;
 if(S.state!=='running'||!S.locked||S.grip<.96)return null;
 const mark=L.stops[S.stopIdx],d=mark?.s-S.s;
 if(atJackson(mark)&&d<66&&d>32)return jacksonBrief;
 if(atMason(mark)&&d<85&&d>43)return masonBrief;
 if(atTaylor(mark)&&d<108&&d>68)return taylorBrief;
 return null;
}
function pickupAim(){
 // Keep the stripe stable while gathering speed. At the Mason dip the grade
 // steepens before the car reaches 9.5 mph. Show the new bite if needed.
 if(S.correction){
    // Uphill gravity acts at the current axle position, even when the mark
    // ahead is level. Supply enough starting force to release the hill hold.
    const g=Math.max(0,P(S.s).g);
    return clamp(Math.pow((.64+G*g)/(FCAP*.75/M),1/1.6),.25,.62);
 }
 const here=startTarget(P(S.s).g);
 const goal=S.pickup??here;
 return S.aS<.58&&S.grip>=goal&&here>goal+.07?here:goal;
}
function gripBand(cue=drivingCue()){
 const aim=pickupAim();
 const visible=S.onRope&&!S.bitten&&feedbackLive()?.kind!=='miss'&&['pull','waitGrip','creep','hillGrip'].includes(cue);
 return {aim,visible,inside:visible&&S.grip>=aim&&S.grip<=aim+.073};
}
// Approach speed, energy from the actual grade ahead, a human reaction and
// the pedal's mechanical travel decide the transition from coasting to braking.
function beginApproach(stop,d,grade){
 if(!stop||d>24||S.state!=='running'||S.dwelling)return false;
 if(S.correction&&S.onRope)return S.v>1.05&&d<8||d<1.27||S.v>2.5&&d<11;
 // A foot already on the brake changes the release point. Jackson stays
 // downhill to the stripe. Sacramento flattens out several metres earlier.
 if(brakeReady()&&S.v>2.7){
    if(atJackson(stop))return d<16.55;
    if(atSacramento(stop))return d<11.95;
 }
 // The 16% climb after Mason flattens abruptly at Taylor. Allow the driver
 // time to read BOTH prompts, with 0.91 seconds for the lever in between.
 if(atTaylor(stop)&&S.v>2.7)return d<11.5;
 // Stay open across the gap and coast to the far-side platform.
 if((stop.kind==='farside'||atMason(stop))&&d<19&&S.v>.55)return true;
 if(L.id==='L6'&&S.v>2.7)return d<14;
 // Budget the release stroke before entering a short nearside zone.
 // On the steep hill leave the grip on until the transition to level.
 if(brakeReady()&&S.v>2.7&&grade>-.124&&grade<-.031&&d<10.78)return true;
 // Allow an extra quarter-second to release after operating the sand valve.
 const lead=releaseDistance(stop,S.s)+(L.id==='L5'?(grade>.07?1.84:1.16):0);
 return d<lead&&grade>-.09&&S.v>2.7||d<8.95&&S.v>1||d<1.23||d<14&&S.grip<.261&&S.v>.18;
}
function brakeNeeded(stop,d,p){
 const jackson=atJackson(stop),taylor=atTaylor(stop);
 const timed=!S.correction&&S.v>1;
 if(!jawsOpen()){
    if(S.wheel>.51&&p.g<-.031||d<(S.correction?1.15:3.21))return true;
    // If the player is late releasing, ask for both keys at once instead
    // of waiting until there is no longer enough rail to stop.
    if(!timed||!(jackson||taylor&&d<9.5))return false;
 }
 const energy=.5*S.v*S.v+G*(p.y-P(stop.s).y);
 const reading=timed?(L.id==='L6'?.31:taylor?.295:jackson?.19:atMason(stop)?.17:L.id==='L5'?.082:0):0;
 const brakeRun=energy/(WHEEL_F/M+G*.0055)+S.v*(.118+reading+.227*(1-S.wheel)**2);
 return d<brakeRun||d<.52||d<L.tolerance&&S.v<.38;
}
// Once the pedal instruction appears, keep it visible until the stop.
// This state is tied to stationing and runs on simulation steps, so a frame
// hiccup, a replay seek or a fractional change in grade can't reverse a cue.
function advanceApproach(stop,p){
 if(S.approachTarget!==S.stopIdx||S.state!=='running'){
    S.approachTarget=S.stopIdx;S.approach=0;
 }
 if(!stop||S.state!=='running')return;
 const d=stop.s-S.s;
 if(d>24)return;
 if(!S.approach&&beginApproach(stop,d,p.g))S.approach=1;
 if(S.approach===1&&brakeNeeded(stop,d,p))S.approach=2;
 if(S.approach&&Math.abs(S.v)<.045&&d>L.tolerance)S.approach=0;
}
// Past Beach the cable ends, but the terminal lead falls away once
// more. Ask once for a short brake application to shed speed, then coast.
// This is teaching advice only. Releasing or skipping it is up to the driver.
function terminalAdvice(){
 if(L.id!=='L4'||S.onRope||S.state!=='running'||S.pushT>0||S.finalOverrun)return;
 const d=TERMINAL-S.s;
 if(d<=19){S.terminalCheck=3;return;}
 if(S.terminalCheck===0&&S.v>=4.86)S.terminalCheck=1;
 if(S.terminalCheck===1&&S.v<3.56)S.terminalCheck=2;
 if(S.terminalCheck===2&&!keys[' ']&&S.wheel<.04)S.terminalCheck=3;
}
function drivingCue(){
 const stop=L.stops[S.stopIdx],s=S.s,d=stop?stop.s-s:Infinity,p=P(s),grade=p.g;
 const lg=nextRelease(s),toDrop=lg?lg.s-s:Infinity;
 const holdWheel=S.locked&&(grade<-.097||(atJackson(stop)||atSacramento(stop))&&grade<-.035);
 if(S.done)return 'end';
 if(S.finalOverrun)return 'brake';
 if(S.stopNow||S.slide&&!S.locked)return 'brake';
 if(S.roadGoAt)return 'wait';
 if(S.roadStep)return S.roadStep===1?'open':'brake';
 // A slipping grip on the climb can still take the load. Opening it
 // here would abandon the rope and leave only the wheel on a 17% grade.
 if(S.rolling){
    if(S.bitten&&S.onRope&&grade>.03&&toDrop>7)
       return S.grip<1?'tighten':'waitGrip';
    return 'brake';
 }
 if(S.state==='boarding'||S.finishAt)return 'wait';
 if(S.hillStart&&S.onRope&&!S.stopNow){
    if(S.v<-.12&&S.grip<.025)return 'brake';
    return S.grip<pickupAim()?'hillGrip':'waitGrip';
 }
 if(S.correction&&!S.approach&&S.onRope&&!beginApproach(stop,d,grade)){
    if(S.wheel>.12)return 'release';
    return S.grip<pickupAim()?'creep':'waitGrip';
 }
 if(S.pushT>0)return d<1.27?'brake':'open';
 if(L.id==='L4'&&!S.onRope&&S.terminalCheck===1)return 'brake';
 if(timeToSand()&&!S.onRope)return 'sand';
 if(toDrop<dropLead(lg))return 'open';
 const approach=S.approachTarget===S.stopIdx?S.approach:0;
 if(approach||beginApproach(stop,d,grade)||!S.onRope){
   if(approach===2||stop&&brakeNeeded(stop,d,p))return 'brake';
   return 'open';
 }
 if(timeToSand()&&S.locked)return holdWheel?'sandBrake':'sand';
 if(S.bitten||S.locked){
   if(S.grip<1)return 'tighten';
   if(!S.locked)return 'waitGrip';
   return holdWheel?'holdBrake':'hold';
 }
 if(S.v<-.06)return 'tighten';
 return S.grip<pickupAim()?'pull':'waitGrip';
}
function roadWords(e,cue){
 const light=e.kind==='signal';
 if(S.roadGoAt)return 'Hold Space · wait for two bells';
 if(S.roadStep===3){
    if(!keys[' '])return 'Hold Space to keep the car still';
    if(e.kind==='crossing')return 'Hold Space · let California cross';
    if(e.kind==='flag')return 'Hold Space · rider boarding';
    if(canHurry(e)&&e.moveAt==null&&e.gongAt==null)return 'Hold Space · B to ring the gong';
    return light?'Red · hold Space until two bells':'Hold Space · wait for the all-clear';
 }
 if(cue==='open')return jawsOpen()?'Coast · leave room to stop':light?'Red ahead · ↓ open fully':e.kind==='flag'?'Flag stop · ↓ open fully':e.kind==='crossing'?'Yield · ↓ open fully':'Track blocked · ↓ open fully';
 if(cue==='brake')return !jawsOpen()?'Hold ↓ and Space together':
    keys[' ']?'Keep holding Space':light?'Brake with Space · stop before the line':e.kind==='flag'?'Hold Space · stop where safe':'Hold Space · stop well behind';
 if(cue==='hold')return light?'Stop before the white line':e.kind==='truck'?'Leave room behind the truck':e.kind==='tourist'?'Give the photographer room':roadWarning[e.kind];
 return '';
}
function cueText(cue){
 const pedal=!!keys[' '];
 const stop=L.stops[S.stopIdx];
 const road=nextRoad();
 if(S.roadGoAt||road?.calledAt!=null){
    const words=roadWords(road??{},cue);
    if(words)return words;
 }
 switch(cue){
   case 'hillGrip':return 'Hold Space and ↑ to the green band';
   case 'creep':return 'Ease ↑ to creep up';
   case 'release':return 'Release Space to creep up';
   case 'sand':return 'Tap X once · sand the rails';
   case 'sandBrake':return pedal?'Keep holding Space · tap X once':'Hold Space · tap X once for sand';
   case 'wait':return S.hillStart?'Hold Space · wait for two bells':jawsOpen()?'Wait for two bells':'Hold ↓ to open the lever fully';
   case 'open':
     if(S.terminalCheck===2&&pedal)return 'Release Space to coast';
     if(!jawsOpen()){
        if(!S.correction&&(atMason(stop)||atJackson(stop)))return 'Let go now · ↓ open fully';
        if(atTaylor(stop)&&!S.correction)return 'Taylor ahead · ↓ open fully now';
        return openingForDrop()?'LET GO · ↓ to open lever fully':'Stop ahead · ↓ to open lever fully';
     }
     if(atMason(stop)&&!S.correction&&!S.pushT)return 'Coast into the dip · keep the grip open';
     return S.pushT>0?'Release Space for a push':'Coast with the jaws open';
   case 'brake':
     if(stop&&pastZone(S.s-stop.s,L.tolerance)>0&&!S.rolling&&!S.stopNow){
        if(!jawsOpen())return 'Past the zone · hold ↓ and Space';
        return pedal?'Past the zone · keep holding Space':'Past the zone · brake now with Space';
     }
     if(S.terminalCheck===1&&!S.stopNow&&jawsOpen())return pedal?'Space held · slowing for Beach':'Hold Space to slow the car';
     if(!jawsOpen())return pedal?'Keep holding Space · ↓ open fully':'Hold ↓ and Space together';
     if(pedal)return S.rolling?'Space held · stopping rollback':S.slide?'Space held · wheels sliding':'Space held · braking';
     if(atMason(stop)&&!S.correction&&!S.stopNow)return 'Coasting · light brake with Space';
     if(atTaylor(stop)&&!S.correction&&!S.stopNow)return 'Taylor · hold Space to brake';
     return S.rolling?'Rolling back · hold Space':'Space to brake';
   case 'holdBrake':
     if(!pedal)return 'Hold Space for the whole descent';
     return brakeReady()?'Brake ready · keep holding Space':'Space held · brake engaging';
   case 'hold':return nextRelease()?.s-S.s<19?'LET GO ahead · be ready to open':'Lever tight · 9.5 mph';
   case 'pull':return 'Hold ↑ to the green band, then release ↑';
   case 'tighten':
     if(S.rolling)return 'Rolling back · tighten the lever with ↑';
     if(S.straining||S.stallWatch)return 'Slipping · tighten the lever with ↑';
     return S.locked?'Locked. ↑ to pull lever all the way tight':'Hold ↑ to tighten the lever';
   case 'waitGrip':return S.hillStart&&S.wheel>.06?'Release Space and release ↑':S.wheel>.13?'Release Space':S.correction?'Release ↑ · let the car creep':'Rope is pulling you up to speed…';
   default:return '';
 }
}
// The Jackson manoeuvre is the one coached exception in the assessment.
// Other exam stops retain only their signals, marks and instruments.
function visibleCue(cue){
 if(!options.coach||S.done||feedbackLive()?.kind==='miss'&&!S.stopNow&&!S.rolling&&!S.straining)return '';
 const stop=L.stops[S.stopIdx],d=stop?.s-S.s;
 if(L.tier<6&&(S.hillStart||S.rolling)&&!S.roadStep&&!S.roadGoAt)return cueText(cue);
 if(L.id==='L6'){
    if(cue==='pull'&&keys[' '])return 'Release Space to take the rope';
    return cueText(cue);
 }
 const e=nextRoad();
 if(L.id==='EX'&&e?.calledAt!=null&&S.t-e.calledAt<3.6)
    return e.kind==='signal'?'Red ahead · white line':roadWarning[e.kind];
 if((atJackson(stop)&&d<28||atMason(stop)&&d<42||atTaylor(stop))&&
    (cue==='open'||cue==='brake'||cue==='hold'&&atMason(stop)))return cueText(cue);
 if(L.tier>=6)return '';
 if(L.tier<=2||S.correction||S.finalOverrun||S.stopNow||S.rolling||S.straining||S.pushT>0||d< -L.tolerance)return cueText(cue);
 if(L.id==='L4'&&!S.onRope&&(cue==='brake'||cue==='open'&&S.terminalCheck===2&&keys[' ']))return cueText(cue);
 if(cue==='wait'||cue==='hold')return '';
 if(cue==='waitGrip'||cue==='tighten'||cue==='pull')return L.id==='L3'||cue!=='waitGrip'&&S.stopIdx===0?cueText(cue):'';
 if(cue==='open'&&!jawsOpen()&&openingForDrop())return cueText(cue);
 if(cue==='sand'||cue==='sandBrake'||cue==='holdBrake')return cueText(cue);
 if(L.id==='L3'&&L.stops[S.stopIdx]?.kind==='dip'||L.id==='L4'&&S.stopIdx===1||L.id==='L5'&&!S.stopIdx)return cueText(cue);
 return '';
}
