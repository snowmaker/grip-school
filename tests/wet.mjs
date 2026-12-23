import {rig} from './rig.mjs';
import {drive,details} from './pilot.mjs';
import assert from 'node:assert/strict';
const g=rig();
// Measure stopping distances on the same stretch at the same initial speed,
// using the same controls. Only the time of sanding and rail conditions change.
function stopDistance(fog,sandAt){
 g.start('L5');g.setWeather(fog?'fog':'golden');
 const s=g.S;
 const origin=g.L.start+41;
 Object.assign(s,{s:origin,v:4.247,lastV:4.247,grip:1,locked:true,dwelling:false,cleared:true,state:'running'});
 const k=g.keys;let started=false,stopped=null,slid=false,metres=null;
 g.sim(45,S=>{
   if(stopped!==null)return;
   if(S.s>=origin+sandAt){k.x=true;started=true;}
   if(S.sandM>0&&metres===null)metres=S.s-origin-sandAt;
   k.arrowdown=S.s>origin+10;k[' ']=S.s>origin+14;
   if(S.slide)slid=true;
   if(k[' ']&&S.v<.02)stopped=S.s-origin-14;
 });
 return {fog,sandAt,slid,d:stopped,lag:metres,left:s.sand};
}
const dry=stopDistance(false,Infinity),slick=stopDistance(true,Infinity),ready=stopDistance(true,2),late=stopDistance(true,15);
console.log({dry,slick,ready,late});
assert.ok(!dry.slid&&slick.slid&&!ready.slid&&late.slid);
assert.ok(slick.d>dry.d*1.5);
assert.ok(ready.lag>2.9&&ready.lag<5.5);
assert.equal(ready.left,dry.left-1);
assert.ok(Math.abs(dry.d-ready.d)<.1);
assert.ok(late.d>ready.d+.5);
for(let sand of [true,false]){
 g.start('L5');g.sim(510,drive(g,{sand}));const run=details(g);
 console.log(JSON.stringify(run).slice(0,371));
 if(sand)assert.ok(run.done&&run.score>=70&&run.made===run.target&&g.S.slides===0);
 else assert.ok(g.S.slides>0&&run.score<70);
}
