import assert from 'node:assert/strict';
import {localGame} from './local-game.mjs';
import {drive} from './pilot.mjs';
import {Vector3,Matrix4} from 'three';
const {window:W,G,tick,key,document,glue}=localGame({expose:'readFrame,selectView,filmViews,stillViews,streetTimes,trafficRoutes,autoTransform,placeCar,locateCamera,get studio(){return studio},get n(){return used},get tape(){return tape}'});
const $=s=>document.querySelector(s);
W.__lesson('L4');
const actual=drive(G);let recording=[];
W.__sim(400,s=>{actual(s);if(Math.round(s.t*120)%10===0)recording.push([s.t,s.s,s.grip,s.v,s.state,s.exchanges]);});
assert(W.__state().passed);
const final=G.S;
$('[data-act=replay]').click();
assert.equal(W.__state().view,'replay');
let error=0;
for(const [t,s,grip,v,state,exchanges] of recording){
 const f={};glue.readFrame(t,f);
 error=Math.max(error,Math.abs(f.s-s));assert(Math.abs(f.grip-grip)<.001);assert.equal(f.state,state);assert.equal(f.exchanges,exchanges);
}
assert(error<.002);
for(const [id] of glue.filmViews){glue.selectView(id);tick(.02);assert(glue.camera.matrixWorld.elements.every(Number.isFinite));}
$('#speed').click();assert.equal(glue.studio.rate,2);
key('Escape');assert.equal(G.S,final);assert(W.__state().passed);
W.__lesson(1);W.__sim(8,drive(G));const before=JSON.stringify(G.S);
key('Escape');$('[data-screen=camera]').click();tick();
assert.equal(W.__state().view,'photo');
for(const [id]of glue.stillViews){glue.selectView(id);tick(.016);assert(glue.camera.matrixWorld.elements.every(Number.isFinite));}
key('Escape');assert(W.__state().paused);key('Escape');
assert.equal(JSON.stringify(G.S),before);
console.log('Replay',recording.length,'samples. Position error <',Math.ceil(error*10000)/10000,'m. All photo and replay views finite. Live run restored.');
// The crossing clears even if the tram is motionless. A seek must not play
// the vehicle's later position over the earlier one, or advance its clock.
W.__lesson('EX');
G.S.s=G.ST.California-108;
G.S.stopIdx=G.L.stops.filter(a=>a.s<G.S.s-3).length;
const row=glue.trafficRoutes(G.S.seed).autos.find(a=>a.s===G.ST.California&&a.kind==='cross');
const crossing=st=>glue.autoTransform(row,st.s,st.t,glue.streetTimes).x;
W.__sim(1.625);const first={...G.S};
W.__sim(5);const last={...G.S};
assert(Math.abs(first.s-last.s)<.01);
assert(Math.abs(crossing(first))<3&&Math.abs(crossing(last))>26);
const travel=Math.abs(crossing(last)-crossing(first));
G.photo(true);
for(const frame of [last,first,last,first]){
  const seek={};glue.readFrame(frame.t,seek);
  assert(Math.abs(crossing(seek)-crossing(frame))<.005);
}
key('Escape');
W.__lesson('L1');assert(Number.isNaN(glue.streetTimes[row.gate]));
console.log('Stationary crossing advanced',Math.round(travel),'m. Timeline seeks match the approach. New run starts clean.');
// Sample both new close-ups across every metre. Their car coordinates,
// including the lens up direction, must hold through the two curves.
const car=glue.car,inv=new Matrix4(),ref=new Map(),up=new Vector3(0,1,0);
let residual=0,compared=0;
for(let s=0;s<=G.TERMINAL;s++){
   const shots=['driver-hands','wheel-pedal'].map(id=>glue.locateCamera(id,s));
   glue.placeCar(s);car.updateWorldMatrix(true,false);inv.copy(car.matrixWorld).invert();
   for(const shot of shots){
      for(const field of ['pos','look']){
         const key=shot.name+field,v=new Vector3().fromArray(shot[field]).applyMatrix4(inv);
         if(!ref.has(key))ref.set(key,v);
         residual=Math.max(residual,ref.get(key).distanceTo(v));
      }
      const rise=new Vector3().fromArray(shot.up).transformDirection(inv);
      residual=Math.max(residual,rise.distanceTo(up));compared++;
   }
}
assert(residual<1e-7);
assert(glue.camera.up.distanceTo(up)<1e-8);
console.log(compared,'mounted camera placements across the route · fixed relative to the car');
// Project the extremities of both ends of the grip and the pedal into real landscape
// aspect ratios. The bottom of the shot belongs to the replay toolbar.
let envelopes=0,minFooter=Infinity;
for(const [width,height]of [[1920,1080],[1120,630],[1024,576],[1024,768]]){
 const cam=glue.camera.clone();cam.aspect=width/height;
 const front=G.ST.Lombard+36;
 glue.placeCar(front);car.updateWorldMatrix(true,false);
 for(const track of ['driver-hands','wheel-pedal']){
   const p=glue.locateCamera(track,front);
   cam.position.fromArray(p.pos);cam.up.fromArray(p.up);cam.lookAt(...p.look);
   cam.fov=p.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
   const check=(joint,angle,corner)=>{
     const loc=new Vector3(...corner).applyAxisAngle(new Vector3(1,0,0),angle).add(new Vector3(...joint));
     loc.applyMatrix4(car.matrixWorld).project(cam);
     const footer=(1+loc.y)*height/2;
     assert(Math.abs(loc.x)<.949&&loc.y<.95&&loc.z<1&&loc.z>0&&footer>76,track+' '+width+'px '+loc.toArray().join(', '));
     minFooter=Math.min(minFooter,footer);envelopes++;
   };
   for(let step=0;step<=40;step++){
     const t=step/40;
     for(const i of [-1,1])for(const j of [-1,1])for(const k of [-1,1]){
        if(track==='wheel-pedal')check([.234,.754,-2.275],-.473*t,[i*.083,.216+j*.01,-.248+k*.108]);
        else{
           check([0,.692,-2.937],.362*t,[i*.192,1.28+j*.045,k*.049]);
        }
     }
   }
 }
}
console.log(envelopes,'projected points · at least',Math.floor(minFooter),'pixels below the controls');
