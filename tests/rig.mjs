// Fast tests execute the same source modules as the shipping game. Browser coverage is separate.
import {readFileSync} from 'node:fs';
export function rig(Calendar=Date,storage=null){
 const parts='route lessons forces service daily road advice signals recording adhesion session grades checkpoints rules step'.split(' ').map(name=>readFileSync('src/'+name+'.js','utf8'));
 const display=readFileSync('src/instruments.js','utf8');
 const indicate=display.slice(display.indexOf('function signalCode()'),display.indexOf('function instruction('));
 return Function('Date','storage',`
 const MAP=JSON.parse(\`${readFileSync('data/city.json','utf8')}\`);
 let weather='golden',clackT=0,gongMotion=0;
 const WEATHER={golden:{mu:.25},fog:{mu:.09}},UI=new Proxy({},{get:()=>UI,set:()=>true});
 function ui(){return {classList:{add(){},remove(){}},style:{}}}
 const localStorage=storage??{getItem(){return null},setItem(){},removeItem(){}},root=UI;
 function setWeather(w){weather=w;} function setStopPaint(){} function renderNotes(){} function buildProfile(){} function audio(){} function bell(){} function finish(){} function clack(){} function setTimeout(){}
 ${parts.join('\n')}
 const phoneWording=s=>s,isTouch=()=>false;
 ${indicate}
 function sim(sec,cb){for(let i=0;i<Math.round(sec*120)&&!S.done;i++){cb?.(S);step(1/120);}return S;}
 return {streetTimes,serviceSeed,roadPlan,roadView,roadNow,signalNodes,classPlan,courseAverage,gradeStop,gradeAverage,gpaText,passedRun,CAR_LENGTH,BERTH,junction,blockingCrossing,NODES,ST,signalCode,routeBriefing,gripBand,cueText,options,get tape(){return {used,bytes:tape.byteLength,period}},read:t=>{const f={};readFrame(t,f);return f;},sim,start:startLesson,get S(){return S},get L(){return L},keys,P,LESSONS,LETGO,NOROPE,CROWNS,ringGong,trainBell,requireStop,fail,drivingCue,startTarget,dailyPlan,dailyLine,setWeather:w=>weather=w};
 `)(Calendar,storage);
}
