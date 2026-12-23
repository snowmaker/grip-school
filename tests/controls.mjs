// Exercise the wire from UI events to the simulation. All movement in these
// tests comes from an input device, including the very last bit of release.
import assert from 'node:assert/strict';
import {localGame} from './local-game.mjs';
import {Vector3} from 'three';
const {window:w,document:d,key,G,glue:f}=localGame({expose:'rulerRange,stopWindow,CAR_LENGTH,blockingCrossing,showStopWindow,gripBand,gripReading,gripLabel,physical,jawsOpen,trainee,gripPivot,wheelPivot,moveControls,placeCrew,HAND,SHOE,SHIN'});
const canvas=d.getElementById('view'), state=()=>w.__state();
const fresh=()=>{w.__lesson('L1');w.__sim(1.88);};
const near=(n,m)=>assert(Math.abs(m-n)<1e-7,n+' != '+m);
const wheel=(dy,n=1,mode=0,props={})=>{
 let captured;
 for(let i=0;i<n;i++){
    const e=Object.assign(new w.Event('wheel',{cancelable:true}),{deltaY:dy,deltaMode:mode},props);
    canvas.dispatchEvent(e);captured=e.defaultPrevented;
 }
 return captured;
};
for(let [mode,delta] of [[0,-100],[0,-40],[1,-3],[2,-1]]){
 fresh();
 assert(wheel(delta,7,mode));near(state().grip,.35);
 assert(f.gripBand().inside);
 w.__sim(4.48);
 assert(state().locked);near(state().v,4.247);
 assert.equal(state().lurches,0);
 assert(!f.gripBand().visible);
 wheel(-delta,7,mode);
 assert(f.jawsOpen());assert.equal(f.gripReading(),0);
}
fresh();
for(let mod of ['ctrlKey','metaKey','altKey'])assert(!wheel(-100,1,0,{[mod]:true}));
assert(!wheel(0,1,0,{deltaX:70}));near(G.S.grip,0);
wheel(-1,16);near(G.S.grip,.02);
wheel(1,14);assert.equal(f.gripReading(),1);assert(!f.jawsOpen());assert.equal(f.gripLabel(),'<1%');
wheel(1,2);assert.equal(f.gripReading(),0);assert(f.jawsOpen());
wheel(-3,20);near(G.S.grip,.075);wheel(-10,22);near(G.S.grip,.35);
w.__sim(4.48);assert(state().locked);assert.equal(state().lurches,0);
wheel(-320,17);near(state().grip,1);assert.equal(f.gripReading(),100);
key('ArrowDown');w.__sim(.18);key(' ');key('t');w.__sim(.22);
for(const label of ['e','Shift','t','x']){
  key(label);w.__sim(.015);key(label,false);
}
assert.deepEqual(Object.keys(state().brakes),['wheel']);
assert(!state().fail&&!state().recoveries&&!state().applications);
assert.equal(state().track,undefined);assert.equal(state().emergency,undefined);
assert(G.S.wheel>.4&&G.S.grip<.6);
const stopped=state();
w.dispatchEvent(new w.Event('blur'));assert(state().paused);
assert(!f.physical.size&&!Object.values(G.keys).some(Boolean));
assert(!wheel(-100));w.__sim(12);
for(let prop of ['t','s','v','grip','wheel','score'])near(stopped[prop],state()[prop]);
key('Escape');key('Escape',false);assert(!state().paused);
w.dispatchEvent(Object.assign(new w.Event('keydown',{cancelable:true}),{key:'ArrowDown',repeat:true}));
w.__sim(.6);near(G.S.grip,stopped.grip);near(state().wheel,0);
key('ArrowDown');w.__sim(1.2);key('ArrowDown',false);assert(f.jawsOpen());
Object.defineProperty(d,'hidden',{value:true,configurable:true});
d.dispatchEvent(new w.Event('visibilitychange'));assert(state().paused);
console.log('Wheel detents, 0.125% trackpad increments, pinch exclusion, release, brake travel, blur, pause and resume ✓');

// In a replay the gripman should stay in contact with the actual moving
// controls. Check the contact points in each lever's local coordinates.
fresh();w.__setCam('powell-car');
const onBody=(bone,x=0,y=0,z=0)=>f.trainee.joints[bone].localToWorld(new Vector3(x,y,z));
const worst={hand:0,pedal:0,ankle:0};
let frames=0;
for(let i=0;i<=35;i++){
 for(const pedal of [0,.2,.5,.8,1])for(const kick of [-.33,0,.33]){
   Object.assign(G.S,{grip:i/35,wheel:pedal});
   f.moveControls(0);f.placeCrew(5+frames/48,kick);f.car.updateMatrixWorld(true);
   for(let k=0;k<2;k++){
     const pivot=f.gripPivot;
     const hand=pivot.worldToLocal(onBody(f.HAND+k));
     assert(Math.abs(hand.x)>.048&&Math.abs(hand.x)<.177&&Math.sign(hand.x)===(k?-1:1),'hand outside of handle');
     worst.hand=Math.max(worst.hand,Math.hypot(hand.z,hand.y-1.28));
     worst.ankle=Math.max(worst.ankle,onBody(f.SHIN+k,0,-.403).distanceTo(onBody(f.SHOE+k)));
   }
   for(const dz of [.038,.094,.157]){
     const foot=f.wheelPivot.worldToLocal(onBody(f.SHOE,0,-.078,dz));
     assert(Math.abs(foot.x)<.08&&Math.abs(foot.z+.248)<.114,'slipped off the pad');
     worst.pedal=Math.max(worst.pedal,Math.abs(foot.y-.216));
   }
   frames++;
 }
}
for(const [where,n] of Object.entries(worst))assert(n<.001,where+' gap '+n);
console.log(frames,'driver poses · maximum separation below 1 mm at both ends of the grip, shoes and pedal');

// Across a whole approach the player arrow advances with the car. The
// first service bell and first green stop window share the same frame.
let lastIndex=-1;
for(let d=52;d>=0;d-=.125){
  const ix=1-d/f.rulerRange(-d);
  assert(ix>lastIndex&&ix>0&&ix<=1);
  if(d<=5)assert.equal(f.rulerRange(-d),11);
  lastIndex=ix;
}
for(const level of ['L1','L2','EX']){
  w.__lesson(level);
  const mark=G.L.stops[0];
  Object.assign(G.S,{s:mark.s-49,state:'running',requested:-1});
  assert.equal(f.showStopWindow(mark),false);
  G.S.requested=0;
  assert.equal(f.showStopWindow(mark),level==='L1');
  G.S.s=mark.s-24;
  assert.equal(f.showStopWindow(mark),true);
}
console.log('First-bell stop ruler, continuous marker travel and five-metre fixed scale ✓');

// Both platforms and the trailing edge of the crossing must fit while
// correcting a short stop. Capture the label from the actual instrument.
for(const [level,street] of [['L2','California'],['L3','Mason']]){
  w.__lesson(level);
  const mark=G.L.stops[1];
  let prior=Infinity;
  for(let distance=25;distance>=0;distance-=.1){
     const range=f.rulerRange(-distance,mark.s);
     assert(distance+f.CAR_LENGTH<range,'Rear of the car clipped on approach');
     assert(distance/range<prior);
     prior=distance/range;
  }
  G.S.s=mark.s-4;
  const walk=f.blockingCrossing(G.S.s);
  assert.equal(walk.name,street);
  assert(G.S.s>walk.b&&G.S.s-f.CAR_LENGTH<walk.b);
  for(const width of [438,535,710,905]){
     const ctx=d.createElement('canvas').getContext('2d');
     ctx.canvas.width=width;ctx.canvas.height=48;
     const text=ctx.fillText.bind(ctx),labels=[];
     ctx.fillText=(msg,x,...args)=>{if(msg==='CROSSWALK')labels.push(x);text(msg,x,...args);};
     f.stopWindow(ctx,mark,width,47);
     assert.equal(labels.length,1,street+' at '+width);
     assert(labels[0]>14&&labels[0]<width/2,'Need a labelled crossing behind the stripe');
  }
}
console.log('Back platform, visible crosswalk and clearance throughout both far-side approaches ✓');
