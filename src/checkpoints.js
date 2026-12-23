// Save at a completed passenger stop or pick-up dip. Recreate the dwell and
// two bells on a fresh car. Set pressure from the grade. Never restore a held key or a failure.
// This generator belongs to the v2.2 checkpoint format. Rebuild the
// precise sites to validate earned marks before migrating the timetable.
function priorRoadPlan(plan,seed){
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
 // No surprise stop takes the place of a scheduled call. The extra
 // Rulebook and rider-request stops change which crossings are free.
 const free=Object.keys(signalNodes).filter(name=>stops.every(m=>Math.abs(ST[name]-m.s)>70));
 const events=[],count=id==='SHIFT'?3+Math.floor(3*dice()):1+Math.floor(2*dice());
 // Post is the only light between two free blocks in standard First
 // Shift. Let it stay green on some runs. A pair of exam lights also
 // tests whether the driver notices the next change without Lou's help.
 const useLight=id==='SHIFT'?dice()<.76:count>1||dice()<.68;
 if(free.length&&useLight){
    events.push(light(pick(free)));
    if(id==='EX'&&count===2&&free.length&&dice()<.26)events.push(light(pick(free)));
 }
 // The car is well past the turn at Jackson and the Hyde drop before
 // either of the hillside sites. All final approaches are on mild grades.
 const sites=[
    [ST["O'Farrell"]+36,"O’Farrell"],[ST.Ellis+36,'Ellis'],
    [ST.Jones+74,'Jones'],[ST.Pacific+80,'Broadway'],
    [ST.Vallejo+77,'Green'],[ST.Filbert+66,'Greenwich']
 ];
 let kind=dice()<.5?'truck':'tourist';
 while(events.length<count){
    const choices=sites.filter(([s])=>events.every(e=>Math.abs(e.s-s)>140));
    if(!choices.length)throw Error('No clear approach for a road stop');
    const [s,name]=pick(choices);
    events.push(block(kind,s+Math.floor(dice()*6)-3,name));
    kind=kind==='truck'?'tourist':'truck';
 }
 return events.sort((a,b)=>a.s-b.s);
}
const hasCheckpoints=id=>id==='EX'||id==='SHIFT';
const checkpointKey=id=>'grip_checkpoint_v21_'+id;
const temporarySaves=new Map();
const rideStats=['score','seed','gongs','lurches','maxV','heat','wear','stalls','looseTime',
 'skidDistance','slides','recoveries','bayAt','tipIdx','requested'];
function writeCheckpoint(){
 if(!hasCheckpoints(L.id)||!S.stopIdx||S.stopIdx===L.stops.length)return;
 const stats=Object.fromEntries(rideStats.map(k=>[k,S[k]]));
 const record={version:2,history:S.history,id:L.id,book:L.book,weather,savedAt:Date.now(),
   stops:S.stopLog,notes:S.notes,signals:S.signalLog,stats,cool:S.cool,shift:S.shift,
   road:{events:S.events,log:S.roadLog,index:S.roadIndex},hydeWarning:!!S.hydeWarning};
 // Storage can be disabled in a private window. Keep an independent copy
 // when that happens, so quitting to the school still works in this tab.
 if(storeLocal(checkpointKey(L.id),record))temporarySaves.delete(L.id);
 else temporarySaves.set(L.id,JSON.stringify(record));
}
function clearCheckpoint(id){
 if(!hasCheckpoints(id))return;
 temporarySaves.delete(id);
 try{localStorage.removeItem(checkpointKey(id));}
 catch{if(!storeLocal(checkpointKey(id),null))temporarySaves.set(id,'null');}
}
// Before the crosswalk rule some stripes were in the intersection.
// Reconstruct the earlier timetable locally, so an old report is never
// tried against a different stripe, tolerance or set of road events.
function priorBerth(mark){
 const name=mark.kind==='dip'?'Mason':stopName(mark.label);
 const delta={Ellis:-8,"O'Farrell":-8,Bush:-8,Pine:-8,California:10,Sacramento:-4,
   Clay:-6,Washington:-6,Mason:8,Leavenworth:-8,Pacific:-8,Vallejo:-6,Union:-6,
   Lombard:0,Chestnut:0,'North Point':-2}[name];
 return delta==null?mark.s:ST[name]+delta;
}
function priorGrade(off,tolerance,m){
 if(off< -tolerance-1e-9)return null;
 const distance=pastZone(off,tolerance);
 if(distance)return missedZone(off,tolerance)?'F':distance>SHORT_OVERRUN+1e-9?'D':'C';
 const i=cutoffs.findIndex(f=>Math.abs(off)<=f+1e-9);
 return LETTERS[Math.max(m.corrected?4:0,i+Number(m.rough)+Number(m.worn))];
}
function currentMark(m,mark,tolerance){
 if(!Number.isFinite(m.firstS)||!Number.isFinite(m.firstAt)||m.firstAt>m.t)return false;
 const miss=missedZone(m.s-mark.s,tolerance);
 const off=m.firstS-mark.s;
 if(miss)return m.grade==='F'&&m.off==null;
 if(m.corrected){
    if(off>=-tolerance||Math.abs(m.s-mark.s-m.berthOff)>1e-7||m.firstAt>=m.t||m.s<=m.firstS)return false;
 }else if(m.s!==m.firstS||m.t!==m.firstAt||off< -tolerance-1e-9)return false;
 const block=blockingCrossing(m.firstS)||blockingCrossing(m.s)||
    (m.corrected&&Number.isFinite(m.blockAt)&&m.blockAt>=m.firstS&&m.blockAt<=m.s&&blockingCrossing(m.blockAt));
 if((block?.name||null)!==m.blocked)return false;
 const expected=gradeStop(off,tolerance,m);
 return off===m.off&&m.grade===expected.grade&&m.points===expected.points&&m.distanceGrade===expected.distanceGrade;
}
function checkpointFor(id){
 if(!hasCheckpoints(id))return null;
 const r=temporarySaves.has(id)?JSON.parse(temporarySaves.get(id)):readLocal(checkpointKey(id),null);
 if(!r||![1,2].includes(r.version)||r.id!==id||typeof r.book!=='boolean'||!Number.isFinite(r.savedAt)||
   !['golden','fog'].includes(r.weather)||!Array.isArray(r.stops)||!r.stops.length)return null;
 const plan=classPlan(id,r.book);
 const old=r.version===1;
 if(old){r.history={count:r.stops.length,road:r.road};delete r.road;}
 if(r.history&&(!Number.isInteger(r.history.count)||r.history.count<1||r.history.count>r.stops.length))return null;
 if(!old&&!r.road)return null;
 if(r.stops.length>=plan.stops.length||r.stops.at(-1)?.off==null)return null;
 // Check the stop order and regrade every mark, including misses. The
 // saved file never supplies the pass decision, average or route geometry.
 let previous=0;
 for(const [i,m] of r.stops.entries()){
    const mark=plan.stops[i];
    if(!m||m.label!==mark.label||!Number.isFinite(m.t)||m.t<=previous||!Number.isFinite(m.s))return null;
    if(typeof m.rough!=='boolean'||typeof m.worn!=='boolean'||typeof m.corrected!=='boolean')return null;
    if(i<(r.history?.count||0)){
       const was=old?m.s:m.priorS,offset=was-priorBerth(mark);
       if(!Number.isFinite(was)||priorGrade(offset,plan.tolerance,m)!==m.grade||m.off!==(m.grade==='F'?null:offset))return null;
       // A fresh boarding after an upgrade belongs at the safe berth.
       const position=priorBerth(mark)===mark.s?was:mark.s;
       if(old){m.priorS=was;m.s=position;}
       else if(m.s!==position)return null;
    }else if(!currentMark(m,mark,plan.tolerance)||m.firstAt<=previous)return null;
    previous=m.t;
 }
 if(!r.stats||!rideStats.every(k=>Number.isFinite(r.stats[k]))||
   !Array.isArray(r.notes)||!r.notes.every(n=>n&&typeof n.text==='string'&&typeof n.code==='string'&&
     Number.isFinite(n.t)&&n.t<=previous&&Number.isFinite(n.delta)&&(!n.grade||LETTERS.includes(n.grade)))||
   !Array.isArray(r.signals)||!r.cool||typeof r.cool!=='object'||
   id==='SHIFT'&&(!r.shift||!['onTime','served','worst','lastDelay','points'].every(k=>Number.isFinite(r.shift[k]))))return null;
 r.last=r.stops.at(-1);
 if(r.history?.road){
    const last=r.stops[r.history.count-1];
    const former={...plan,stops:plan.stops.map(m=>({...m,s:priorBerth(m)}))};
    if(!validRoadSave({...r,road:r.history.road,last:{...last,s:last.priorS}},former,true))return null;
 }
 if(r.road&&!validRoadSave(r,plan))return null;
 r.name=stopName(r.last.label);
 r.total=plan.stops.length;
 r.grades=r.stops.map(mark=>mark.grade);
 return r;
}
function validRoadSave(r,plan,old=false){
 const {index,events,log}=r.road;
 if(!Number.isInteger(index)||index<0||!Array.isArray(events)||!Array.isArray(log)||index>events.length)return false;
 const sites=(old?priorRoadPlan:roadPlan)(plan,r.stats.seed);
 if(events.length!==sites.length)return false;
 const prior=!old&&r.history?.road?.log;
 let j=0;
 if(prior)for(const mark of prior)if(JSON.stringify(mark)!==JSON.stringify(log[j++]))return false;
 const before=!old&&r.history?r.stops[r.history.count-1].s:-Infinity;
 for(const [i,e] of events.entries()){
    const site=sites[i];
    if(!e||!Object.keys(site).every(k=>e[k]===site[k])||(i<index)!==(site.s<r.last.s))return false;
    if(e.allowance!=null&&(!Number.isFinite(e.allowance)||e.allowance<0||e.allowance>15))return false;
    if(!old&&!!e.legacy!==(site.s<before))return false;
    if(i>=index||e.legacy)continue;
    const n=log[j++];
    if(!n||n.name!==site.name||n.kind!==site.kind||n.label!==roadLabel[site.kind]||
       !Number.isFinite(n.t)||n.t!==e.markAt||n.t>r.last.t||!Number.isFinite(e.doneAt)||e.doneAt>r.last.t)return false;
    if(site.kind==='flag'){
       const fail=n.grade==='D'||n.grade==='F';
       if(!n.counts||!['A','B','D','F'].includes(n.grade)||n.penalty!==fail||
          (n.grade==='F')!==(site.s-n.s< -5)||(!fail&&(!Number.isFinite(e.boardS)||n.s-e.boardS>.1||site.s-n.s>20)))return false;
       continue;
    }
    const expected=site.kind==='crossing'?(e.yieldAt!=null?'D':null):site.kind==='signal'?(n.s>site.s+WHITE_ALLOWANCE?'D':null):e.hitAt!=null?'F':e.closeAt!=null?'D':null;
    if(expected?n.grade!==expected:site.kind==='signal'?!['A','B'].includes(n.grade):n.grade!==null)return false;
    if(n.counts!==!!expected||n.penalty!==!!expected)return false;
 }
 return j===log.length;
}
function restoreCheckpoint(r){
 const served=r.stops.filter(m=>m.off!==null);
 const i=r.stops.length,mark=L.stops[i-1];
 for(const k of rideStats)S[k]=r.stats[k];
 Object.assign(S,{resumed:true,history:r.history,resumeAt:r.last.t,resumeFrom:r.name,s:r.last.s,t:r.last.t,
   stopLog:r.stops,stopIdx:i,lastMark:mark.s,offs:served.map(m=>m.off),missed:i-served.length,
   stopsMade:served.length,gradeTrail:r.grades,...gradeAverage(r.grades),notes:r.notes,
   signalLog:r.signals,hydeWarning:!!r.hydeWarning,cool:r.cool,onRope:!inNoRope(r.last.s)});
 if(S.shift)S.shift=r.shift;
 if(r.road){
    S.events=r.road.events;S.roadLog=r.road.log;S.roadIndex=r.road.index;
    for(const e of S.events)if(e.allowance)
       for(const p of L.stops)if(p.s>e.s)p.due+=e.allowance;
 }else{
    // Keep marks already earned. Generate only the remaining interruptions.
    S.roadLog=r.history?.road?.log||[];
    for(const e of r.history?.road?.events||[])if(e.allowance)
       for(const p of L.stops)if(p.s>e.s)p.due+=e.allowance;
    for(const e of S.events)if(e.s<S.s){e.legacy=true;e.doneAt=0;S.roadIndex++;}
 }
 S.redCalls=S.events.filter(e=>e.yellowAt!=null).length;
 Object.assign(S,courseAverage(r.grades,S.roadLog));
 S.exchanges=r.stops.slice(0,-1).filter((m,j)=>m.off!==null&&L.stops[j].kind!=='dip').length;
 // The wheel is set for a resumed hillside exchange. No keys are held.
 if(hillGrade(P(S.s).g)){
    S.wheel=1;
    S.hillStart=true;
 }
 boardAfter(mark);
}
