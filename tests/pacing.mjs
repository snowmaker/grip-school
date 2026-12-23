// Synthetic display clock. Wall time and GPU scheduling never decide whether
// these pass. Test the frame requests, adaptive budget and the 120 Hz clock.
import {localGame} from './local-game.mjs';
import assert from 'node:assert/strict';
const {G,window:w,document:d,tick,glue,setSize}=localGame({width:1280,height:720,expose:'resize,sun,lightHigh,lightAcross'});
const perf=w.__perf;
let submitted=0,shadows=0;
const old=glue.renderer.render.bind(glue.renderer);
glue.renderer.render=(scene,cam)=>{
  submitted++;
  if(glue.renderer.shadowMap.needsUpdate)shadows++;
  old(scene,cam);
};
function run(n,hz=60){
 const before=perf(),cmd=submitted,d=shadows;
 for(let i=0;i<n;i++)tick(1/hz);
 const after=perf();assert.equal(after.frames-before.frames,submitted-cmd);
 assert.equal(after.shadowPasses-before.shadowPasses,shadows-d);
 return {draws:submitted-cmd,shadows:shadows-d};
}
const menu=run(120);
assert(menu.draws>=39&&menu.draws<=41);
assert(menu.shadows<=13);
console.log('Menu submissions in 120 frames',menu);
w.__lesson(1);
const street=run(120);
assert.equal(street.draws,120);
assert(street.shadows>55&&street.shadows<63);
assert(Math.abs(G.S.t-2)<.009);assert.equal(perf().scale,1);
const checkLight=()=>{
 const t=glue.sun.target.position,unit=2*glue.sun.shadow.camera.right/glue.sun.shadow.mapSize.x;
 for(let axis of [glue.lightHigh,glue.lightAcross]){
   const at=t.dot(axis)/unit;
   assert(Math.abs(at-Math.round(at))<1e-6,'shadow motion must be quantised');
 }
};
checkLight();
G.keys.arrowup=true;run(58);G.keys.arrowup=false;
assert(G.S.grip>.34&&G.S.grip<.40);
run(68);checkLight();
console.log('Cab submissions in 120 frames',street,'feathered to',Math.round(G.S.grip*100)+'%');
G.pause(true);tick();
const frozen=G.S.t;
assert.equal(run(240).draws,0);
assert.equal(w.__fps,0);
G.setWeather('fog');assert.equal(run(8).draws,1);
assert.equal(run(3).draws,0);
setSize(3840,2160);glue.resize();assert.equal(run(12).draws,1);
assert(perf().viewport[0]*perf().viewport[1]<3690001);
w.__setCam('hyde-crest-hero');assert.equal(run(3).draws,1);
assert.equal(G.S.t,frozen);
w.__setCam(null);G.photo();assert.equal(run(7).draws,1);
const lens=d.getElementById('lens');
lens.onchange({target:{value:'telegraph-hill'}});assert.equal(run(5).draws,1);
const wheel=new w.Event('wheel',{cancelable:true});wheel.deltaY=23;
d.getElementById('view').dispatchEvent(wheel);assert.equal(run(6).draws,1);
G.exitPhoto();G.photo(true);run(3);
const slider=d.getElementById('position');slider.oninput({target:{value:'.81'}});
assert.equal(run(18).draws,1);assert(Math.abs(G.S.t-.81)<.0001);
G.exitPhoto();assert.equal(G.S.t,frozen);
console.log('Pause, weather, 4K resize, preset, photo zoom, seek and resume ✓');
G.setWeather('golden');
setSize(1280,720);glue.resize();G.pause(false);
run(5,60);const start=G.S.t;run(52,24);
assert(perf().level>0&&perf().scale<1);
assert(Math.abs(G.S.t-start-52/24)<.009);
console.log('After sustained 24 Hz clock',perf().scale,perf().viewport,'simulation error',(G.S.t-start-52/24).toFixed(6));
G.pause(true);tick();assert.equal(perf().scale,1);
G.pause(false);run(534,60);
assert.equal(perf().level,0);
G.turn('beach',8);assert.equal(run(24).draws,24);G.skip();
w.__lesson('EX');const event=new w.Event('keydown',{cancelable:true});event.key='e';
w.dispatchEvent(event);assert(!w.__state().done);
// The retired emergency key cannot end an exam. A real snag still produces the report.
w.__lesson('L2');w.__sim(220,s=>G.keys.arrowup=s.cleared);
assert(w.__state().done&&G.S.failCode==='snag');
tick();assert.equal(perf().mode,'report');assert.equal(run(240).draws,0);
console.log('Full quality restored, turntable animated, final report cached ✓');
