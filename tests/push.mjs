// Verify the actual deck integrator at disparate display rates. The DOM,
// crew, camera, two terminals and departure are checked by turn.mjs and flow.mjs.
import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const {advanceTable,pushWindow,turnPosition,turnOn,turnOff}=Function(
 'const PI=Math.PI,clamp=t=>Math.min(1,Math.max(0,t)),mix=(a,b,t)=>a+(b-a)*t;\n'+
 readFileSync('src/turn-motion.js','utf8')+
 '\nreturn {advanceTable,pushWindow,turnPosition,turnOn,turnOff}')();
const setup=()=>({angle:0,speed:0,time:turnOn,locked:false,started:false,prediction:null,grade:null});
function step(a,dt,force){
 const prev=a.angle;
 while(dt>1e-9){const h=Math.min(dt,1/120);advanceTable(a,h,force);dt-=h;}
 assert(Number.isFinite(a.time)&&a.time<=turnOff);
 assert(a.angle>=prev&&a.angle<=Math.PI,'mechanical stop or reverse');
 assert(Math.abs(turnPosition(a.time)-a.angle)<1e-7,'camera and deck do not agree');
}
for(const fps of [5,15,24,30,60,75,90,120,144]){
 const grades=[];
 for(const delay of [0,.16,.46,1.4]){
   const dt=1/fps,a=setup();
   let first=null,elapsed=0,released=false;
   for(let i=0;i<fps*26&&!a.locked;i++){
     const {angle,start,end}=pushWindow(a);
     if(first===null&&angle>=start&&angle<=end)first=elapsed;
     released=first!==null&&elapsed-first>=delay;
     step(a,dt,!released);elapsed+=dt;
   }
   assert(first!==null&&first>15);assert.equal(a.angle,Math.PI);
   assert(a.locked&&elapsed>=15&&elapsed<=24);
   if(delay===0)assert(['A+','A'].includes(a.grade));
   if(delay<=.46)assert.notEqual(a.grade,'C');
   if(delay===1.4)assert.equal(a.grade,'C');
   grades.push(a.grade);
 }
 console.log(fps,'Hz',grades.join(' / '));
}
for(const angle of [0,5,42,90,135,145,151,164,172,172.5]){
 const a=setup();let frames=0;
 while(pushWindow(a).angle<angle&&frames++<2400)step(a,1/120,true);
 const coast=pushWindow(a).projected;
 step(a,10,false);assert(!a.locked);
 assert(Math.abs(pushWindow(a).angle-coast)<1e-7);
 const still=a.angle;step(a,6,false);assert.equal(a.angle,still);
 let release=false;
 for(let i=0;!a.locked&&i<2500;i++){
   const {angle,start,end}=pushWindow(a);
   if(angle>=start&&angle<=end)release=true;
   step(a,1/120,!release);
 }
 assert(a.locked);assert.equal(a.grade,'A+');
}
console.log('Coast, stop, nudge back into alignment, graded release and positive end stop ✓');
