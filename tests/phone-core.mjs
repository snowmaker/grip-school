import {modules,phoneModules} from '../scripts/mobile-source.mjs';
import {readFileSync} from 'node:fs';
export function phoneRig(storage=null,clock=Date){
 const MAP=JSON.parse(readFileSync('data/city.json'));
 const window={localStorage:storage||{getItem(){return null;},setItem(){}}};
 return Function('MAP','window','Date',`"use strict";
    const PI=Math.PI;
    function haptic(){} function bell(){} function onReceipt(){}
    function ui(){return {classList:{add(){},remove(){}}}}
    ${modules(phoneModules)}
    return {clamp,mix,blockingCrossing,start:startPocket,rate:rideRate,step:pocketAdvance,act:pocketAction,cue:pocketCue,goal:drivePhase,rides,marks,date:dailyPlan,
      get t(){return turning},get s(){return S},get l(){return L},get h(){return hand},get paused(){return paused}};
 `)(MAP,window,clock);
}
export function runTrip(g,id,lag=.55,{seed=0,log=false,tweak=()=>{},actions=['go','coast','gong','brake','sand','push','rest']}={}){
 const echo=(...parts)=>{if(log)console.log(...parts)};
 g.start(id,seed);
 let elapsed=0,prior='',sent=false,at=0,steps=0;
 let trail=[];
 while(!g.paused&&elapsed<178){
    const c=g.cue().kind;
    if(c!==prior){
       at=elapsed+lag;prior=c;sent=false;trail.push(c);
       const d=g.s&&g.goal();
       if(d)echo(...[elapsed,d.d,d.v,g.s.grip,g.s.wheel].map(v=>v.toFixed(2)),c,g.cue().action);
       else echo(elapsed.toFixed(2),c);
    }
    if(!sent&&elapsed+1e-7>=at&&actions.includes(c)){g.act(c);sent=true;}
    tweak(g,elapsed,c);
    const rate=g.rate();
    for(let i=0;i<4&&!g.paused;i++){g.step();steps++;}
    elapsed+=4/120/rate;
 }
 const s=g.s;
 const result=s?{
  id,lag,complete:g.paused,sec:Math.round(elapsed),grade:s.lessonGrade,gpa:s.gpa,
  marks:s.gradeTrail,offsets:s.stopLog.map(e=>e.off?.toFixed(1)??'miss'),
  roads:s.roadLog.map(e=>[e.kind,e.grade,e.reason]),debits:s.notes.filter(e=>e.delta<0).map(e=>e.code),
  resets:s.recoveries,slides:s.slides,sand:s.applications,gongs:s.gongs,wave:g.h.replied
 }:{id,lag,complete:g.paused,grade:g.t.grade,sec:Math.round(elapsed)};
 return {...result,trail};
}
if(process.argv[1]?.endsWith('/phone-core.mjs')){
 const g=phoneRig();
 for(const id of (process.argv[2]?[process.argv[2]]:g.rides.map(r=>r.id))){
    const {trail,...result}=runTrip(g,id,+(process.argv[3]||.55),{log:!!process.argv[2],seed:+process.env.SEED||0});
    console.log(JSON.stringify(result));
 }
}
