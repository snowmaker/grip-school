import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
import {localGame} from './local-game.mjs';
import {setupPose} from './poses.mjs';
const g=rig(),k=g.keys;
for(const id of ['L1','L2','L3','L4','L6','EX','SHIFT','DAILY']){
 g.start(id,{weather:'fog'});k.x=true;g.sim(.1);
 assert.equal(g.S.applications,0);
}
g.start('L5');
k.x=true;k[' ']=true;
g.sim(7);
const s=g.S;
assert.equal(s.sand,7);assert.equal(s.applications,1);assert.equal(s.sandM,0);assert(s.sandLead>3.79);
const start=s.s;
Object.assign(s,{state:'running',cleared:true,grip:1,locked:true,v:4.247,lastV:4.247});
let onset=0,clear=0;
k[' ']=false;
g.sim(12,frame=>{
 const d=frame.s-start;
 if(frame.sandM>0){
    onset ||=d;
    assert(Math.abs(frame.sandM-(43.8-d))<.003);
 }else if(onset)clear ||=d;
});
assert(onset>=3.8&&onset<3.84);
assert(clear>=43.8&&clear<43.84);
assert.equal(s.sand,7,'holding and auto-repeat must not dose again');
assert(g.read(8.4).sandM>37);assert.equal(g.read(13).sand,7);
for(let i=0;i<9;i++){
 k.x=false;g.sim(.05);k.x=true;g.sim(.05);
 assert.equal(s.sand,Math.max(0,6-i));
}
assert.equal(s.applications,8);assert.equal(s.sandHistory.length,8);
console.log('One held X → 1 dose, contact after',onset.toFixed(2),'m. Sand lasts',(clear-onset).toFixed(2),'m. Empty, held, stationary, non-lesson, replay ✓');

const {window:w,G,tick,canvas,key,glue:f}=localGame({expose:'drawKeys,drawUnder,cabInstruments,railWeather,get dust(){return sandPipes},get grains(){return sandMarks},get tips(){return nozzles}'});
function labels(){
 const c=canvas('instruments').getContext('2d'),draw=c.fillText,words=[];
 c.fillText=(value)=>words.push(String(value));
 try{f.drawKeys(c,0,0,680,1);f.drawUnder(c,0,0,1);f.cabInstruments(c,0,0,1);}
 finally{c.fillText=draw;}
 return words.join(' ');
}
setupPose('sand-call',w);tick(.01);
assert.equal(G.S.sand,8);assert.match(labels(),/X Sand ×8/);
assert.match(w.__state().coach,/Tap X once/);
assert(G.L.tips.some(t=>t[1].includes('Tap X once about 25 m before the stop.')));
key('x');key('x',false); // an entire tap between frames is still a dose
assert.equal(G.S.sand,7);assert.equal(G.S.applications,1);
w.__sim(.61);tick(.01);
assert.match(labels(),/FRONT WHEEL SANDING/);
assert.match(labels(),/Sand ×7/);
assert(f.dust.mesh.visible&&f.grains.visible&&f.tips.visible);
const attr=f.grains.geometry.getAttribute('position'),a=attr.getX(0);
assert(Number.isFinite(a));assert(f.grains.material.roughness===1);
assert(f.grains.geometry.drawRange.count>480,'grain must reach the driver’s sightline');
w.__sim(.35);tick(.02);
assert.match(labels(),/Sanded ✓ 40 m/);
const left=G.S.sandM;
w.__sim(.86);tick(.04);
assert(G.S.sandM<left);assert(!f.dust.mesh.visible);
f.railWeather(G.S.sandAt-1);
assert(!f.grains.visible,'no future sand in a rewind');
const current=G.S.t;G.S.t=G.S.sandTime-.02;
f.railWeather(G.S.s);assert(!f.grains.visible,'no future dose even at a later camera station');
G.S.t=current;
f.railWeather(G.S.s);assert(f.grains.visible);
assert.equal(attr.getX(0),a);
w.__lesson('L2');tick(.04);
assert(!f.grains.visible&&!f.tips.visible);assert(!/Sand/i.test(labels()));
console.log('Cab before, during and after the dose, including matte steel, pipe animation and lever-up between frames ✓');
