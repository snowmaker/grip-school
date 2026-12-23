// Tenths avoid a false B− when the exact mean of a long run is 3.0.
// The first halt fixes one letter and one GPA entry, even for a correction.
const LETTERS=['A+','A','A−','B+','B','B−','C','C−','D+','D','F'];
const TENTHS=[43,40,37,33,30,27,20,17,13,10,0];
const cutoffs=[.5,1,1.5,2,2.5,3,Infinity];
const SHORT_OVERRUN=2,MAX_OVERRUN=5;
const pastZone=(offset,tolerance)=>offset>tolerance+1e-9?offset-tolerance:0;
const missedZone=(offset,tolerance)=>pastZone(offset,tolerance)>MAX_OVERRUN+1e-9;
function gradeStop(offset,tolerance=Infinity,{rough=false,worn=false,blocked=false}={}){
 const d=Math.abs(offset),beyond=pastZone(d,tolerance);
 // The six half-metre bands apply even where the service tolerance is
 // narrower than three metres. C and D extend equally from either edge.
 const i=missedZone(d,tolerance)?10:beyond>SHORT_OVERRUN+1e-9?9:cutoffs.findIndex(f=>d<=f+1e-9);
 const loss=i>=6&&beyond?0:Number(rough)+Number(worn);
 const j=Math.max(blocked?9:0,i+loss);
 return {grade:LETTERS[j],distanceGrade:LETTERS[i],points:TENTHS[j]/10};
}
function gradeAverage(grades){
 if(!grades.length)return {gpa:null,lessonGrade:null};
 const sum=grades.reduce((total,g)=>total+TENTHS[LETTERS.indexOf(g)],0);
 const index=TENTHS.findIndex(value=>sum>=value*grades.length);
 return {gpa:sum/(10*grades.length),lessonGrade:LETTERS[index]};
}
// A 21-stop average of 2.995238 is B−. Keep a third decimal if
// rounding would show a higher grade than the actual marks earned.
function gpaText(gpa){
 if(gpa==null)return '—';
 const display=gpa.toFixed(2);
 return TENTHS.some(t=>t/10>gpa&&t/10<=Number(display))?gpa.toFixed(3):display;
}
// Keep the passenger trail one-to-one with the timetable. Red Ahead
// teaches the signal as a graded exercise. In service, flag pickups
// are passenger grades. Other interruptions count only on a violation.
function courseAverage(grades,log){
 const extras=log.filter(n=>n.grade&&n.counts).map(n=>n.grade);
 return gradeAverage(extras.length?grades.concat(extras):grades);
}
const passGpa=()=>L.id==='EX'||L.id==='SHIFT'?3:2;
function passedRun(){
 return !S.fail&&!S.correction&&S.gradeTrail.length===L.stops.length&&S.gpa>=passGpa();
}
function distanceText(off){
 if(Math.abs(off)<.05)return 'On the mark';
 return off<0?(-off).toFixed(1)+' m short':'+'+off.toFixed(1)+' m';
}
function overrunText(m){
 // The ruler rounds to the nearest tenth. Avoid displaying 0.0 outside
 // the zone or reporting 2.0 m for a D just past the C boundary.
 const rounded=m.toFixed(1);
 const distance=m<.05?'<0.1':m>SHORT_OVERRUN+1e-9&&Number(rounded)===SHORT_OVERRUN?'>'+rounded:rounded;
 return distance+' m past zone';
}
function stopName(label){
 return label.startsWith('Pick-up dip')?'Mason dip':label.split(' ·')[0].split(' (')[0];
}
// Keep the recorded first halt separate from the final boarding position.
// A second halt cannot earn a better (or worse) distance mark. It can
// still foul the crossing, and driving right through is still a miss.
function firstHalt(stp,off){
 const block=blockingCrossing(S.s);
 const record={label:stp.label,off,beyond:pastZone(off,L.tolerance),firstS:S.s,firstAt:S.t,
   s:S.s,t:S.t,rough:S.stopLurch,worn:L.tier>=3&&S.dieStress>=.85,
   blocked:block?.name||null,corrected:false,peakDecel:S.peakDecel};
 Object.assign(record,gradeStop(off,L.tolerance,record));
 S.stopLog.push(record);S.gradeTrail.push(record.grade);
 Object.assign(S,courseAverage(S.gradeTrail,S.roadLog));
 return record;
}
function retainHalt(stp,off){
 if(!S.correction)return firstHalt(stp,off);
 const event=S.stopLog.at(-1),block=blockingCrossing(S.s);
 if(block&&!event.blocked){
    event.blocked=block.name;event.blockAt=S.s;
    if(event.points>1){event.grade='D';event.points=1;}
 }
 event.t=S.t;event.s=S.s;
 S.gradeTrail[S.gradeTrail.length-1]=event.grade;
 Object.assign(S,courseAverage(S.gradeTrail,S.roadLog));
 return event;
}
const blockedLine='You’re blocking the crosswalk. Keep both platforms clear.';
function correctionNotice(stp,off){
 const event=retainHalt(stp,off);
 const push=!S.onRope,phrase=push?'open ↓ and release Space for a push':'ease ↑ to creep up, then stop again';
 const text='Stopped '+distanceText(off)+' · '+phrase;
 const tries=(S.correction?.tries||0)+1;
 S.correction={at:S.s,stop:S.stopIdx,tries,armed:false};
 S.v=S.lastV=0;S.dwelling=true;S.approach=0;S.pickup=null;
 const {grade,blocked}=event;
 S.feedback={kind:'short',station:stp.s,grade,blocked,off,text,label:stp.label,until:Infinity};
 note(stopName(stp.label)+' · '+(tries===1?'First stop ':'Still ')+distanceText(off)+
      (blocked?' · Blocking the crosswalk':'')+' · '+grade+' stands.',0,'short',0);
 if(!simulating)bell('short');
 lou(blocked?blockedLine:push?'We’ll give you a push.':'A few feet yet. Bring her up gently.',true);
}
function feedbackLive(){
 const f=S.feedback;
 return f&&S.t<f.until&&(f.kind!=='short'||!S.correction?.armed)?f:null;
}
function stopReaction(event){
 const {off,corrected,worn,rough,grade}=event;
 if(off===null)return 'We missed '+stopName(event.label)+' entirely.';
 if(event.blocked)return blockedLine;
 if(event.beyond)return grade==='C'?'A little long. Folks, step back a few feet.':'Too far past the stop. Brake sooner next time.';
 if(worn)return 'Those dies are hot. Tighten up after the catch.';
 if(rough)return 'Easy on the pedal. They felt that one.';
 if(corrected)return 'That’s it. The first stop counts.';
 const options=grade==='A+'?['Right on the money.','That’s where I’d put it.','You could set a watch by that.']
   :grade[0]==='A'?['Nice stop.','You’ve done this before.','Just about perfect.']
   :grade[0]==='B'?['That’ll do.','Close. Keep an eye on the stripe.','I can work with that.']
   :['A little closer next time.'];
 return options[S.stopIdx%options.length];
}
function recordStop(stp,off){
 const event=retainHalt(stp,off),miss=missedZone(off,L.tolerance);
 if(miss){
    // Pass-through is measured at the boundary, not wherever the car
    // eventually stops. Keep a single entry even after an earlier halt.
    Object.assign(event,{grade:'F',distanceGrade:'F',points:0,off:null,beyond:pastZone(off,L.tolerance),blocked:null});
    S.gradeTrail[S.gradeTrail.length-1]='F';
    Object.assign(S,courseAverage(S.gradeTrail,S.roadLog));
 }else if(S.correction){
    event.corrected=true;event.berthOff=off;
 }
 const {rough,worn,corrected,blocked,beyond,grade}=event;
 const reasons=[];
 if(blocked)reasons.push('Blocking the crosswalk');
 if(!blocked&&!miss&&event.distanceGrade!==grade){
    if(rough)reasons.push('Lurch −1');
    if(worn)reasons.push('Die wear −1');
 }
 if(corrected)reasons.push('corrected');
 const detail=miss?'Missed stop':beyond?overrunText(beyond):distanceText(event.off);
 const where=stopName(stp.label);
 const text=[where,detail,...reasons].join(' · ');
 S.feedback={kind:miss?'miss':beyond?'overrun':'grade',off:event.off,station:stp.s,beyond,grade,blocked,label:where,detail,reasons,text:grade+' · '+text,until:S.t+(stp.kind==='dip'&&!miss&&!blocked?.84:2.8)};
 if(miss)S.missed++;
 else{
    S.stopsMade++;S.offs.push(event.off);S.lastMark=stp.s;
 }
 const abs=Math.abs(event.off);
 const cost=miss||grade==='F'?-12:blocked||grade==='D'?-7:abs>L.tolerance?-4:abs<=1&&L.tier<=3?2:abs>Math.max(1.35,L.tolerance*.49)?-3:0;
 note(text,cost,blocked?'crosswalk':'mark',0);
 S.notes.at(-1).grade=grade;
 if(S.shift&&!miss)checkTime(stp,event);
 S.correction=null;S.stopLurch=false;S.peakDecel=0;S.dieStress=0;
 if(!simulating)bell(grade==='F'?'miss':grade[0]==='A'?'ace':'mark');
 lou(stopReaction(event),true,2.9);S.stopIdx++;
}
