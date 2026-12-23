// Run the same fixed-step accumulator and dynamic resolution policy at
// different display cadences. The matrix records actual browser timings.
import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {phoneRig} from './phone-core.mjs';
const g=phoneRig();
function section(file,begin,end){
 const source=readFileSync('src/mobile/'+file+'.js','utf8');
 const start=source.indexOf('function '+begin+'(');
 const finish=source.indexOf('function '+end+'(',start);
 assert(start>=0&&finish>start,file);
 return source.slice(start,finish);
}
const loop=Function('g',`
 "use strict";
 let paused=false,lastTime=0,accumulator=0,measuredSteps=0,measuredSince=0;
 let phoneDpr=1.78,failedFrames=0,smoothFrames=0,changes=0;
 const renderer=true,mode='play',viewLost=false,busy=false,document={hidden:false},window={};
 const rideRate=g.rate;
 function requestAnimationFrame(){} function soundFrame(){} function renderCab(){}
 function pocketAdvance(){g.step();paused=g.paused}
 function applyTier(){changes++;if(phoneDpr>1.78||phoneDpr<1)throw Error('scale');}
 ${section('lens','watchGrade','openStreet')}
 ${section('main','phoneTick','pocketState')}
 return {frame:phoneTick,get scale(){return phoneDpr},get resizes(){return changes},document};
`);
const patterns={hz120:[1000/120],hz60:[1000/60],hz30:[1000/30],hz24:[1000/24],hz15:[1000/15],
    variable:[16,16,17,51,124,33,33,16,17,34,51,33,18,100,21,48],heavy:[240,420,201,120,270]};
const stages=['go','coast','brake','gong','sand','push','rest'];
let count=0,ticks=0;
for(const [name,pat] of Object.entries(patterns)){
 const marks=[];
 for(const r of g.rides){
    g.start(r.id,1);
    const clock=loop(g);
    let time=10,pressAt=0,action='',looked=false,i=0;
    while(!g.paused&&time<360000){
       const kind=g.cue().kind;
       if(kind!==action){action=kind;pressAt=time+640;}
       if(time>=pressAt&&stages.includes(action)){
          g.act(action);
          pressAt=Infinity;
       }
       if(!looked&&time>8300){
          // A 45-second background interval must never produce a leap.
          const at=g.s?.s??g.t.angle;
          clock.document.hidden=true;
          time+=45000;clock.frame(time);
          assert.equal(g.s?.s??g.t.angle,at);
          clock.document.hidden=false;
          clock.frame(time+1);
          assert(Math.abs((g.s?.s??g.t.angle)-at)<.08);
          looked=true;
       }
       time+=pat[i++%pat.length];clock.frame(time);
    }
    ticks+=i;
    assert(g.paused&&looked,r.id+' at '+name);
    if(g.t)assert(g.t.locked);
    else{
       assert(g.s.gpa>=2.7&&!g.s.recoveries&&!g.s.fail,r.id+' '+name+' '+g.s.gpa);
       if(r.id==='L4')assert(g.s.gongs===1&&g.s.gpa>=3.7&&time<160000);
    }
    marks.push(g.s?.lessonGrade||g.t.grade);
    if(['hz120','hz60','hz30','hz24'].includes(name))assert.equal(clock.resizes,0);
    if(['hz15','heavy'].includes(name))assert.equal(clock.scale,1);
    count++;
 }
 console.log(name,'·',marks.join(' '));
}
g.start('L4',1);
const adaptive=loop(g);
let time=1;adaptive.frame(time);
for(let k=0;k<11;k++){time+=185;adaptive.frame(time);}
assert.equal(adaptive.scale,1);
for(let k=0;k<1920;k++){time+=16;adaptive.frame(time);}
assert.equal(adaptive.scale,1.78);assert(!g.s.v);
console.log(count,'courses,',ticks,'simulated frames. No lost stops across 15–120 Hz, mixed or stalled delivery. Cab resolution recovered. ✓');
