import {localGame} from './local-game.mjs';
import * as three from 'three';
import assert from 'node:assert/strict';
import {drive} from './pilot.mjs';
const {window:w,tick,G,key,document,glue}=localGame({expose:'turntables,pushers,SHOE,HAND,turnPosition,turnActors,turnDuration,updateTurn,turnOn,turnOff,get turn(){return turning;},depart,save,finish,showReport'});
const {turntables,pushers,SHOE,HAND,turnPosition,turnActors,turnDuration,turnOn,turnOff,updateTurn,car}=glue;
const btn=sel=>{const e=document.querySelector(sel);assert(e,sel);e.click();};
const point=j=>j.getWorldPosition(new three.Vector3());
let reach=0,min=10,max=0,slip=0,count=0;
for(const site of ['market','beach']){
 G.menu();btn('[data-screen=guide]');btn('[data-site='+site+']');
 assert.equal(w.__state().view,'turntable');
 const table=turntables[site];
 const status=()=>w.__state().turntable;
 assert.equal(status().canSkip,false);
 btn('#skip');key('Enter');key('Enter',false);
 w.__sim(65);turnActors();
 assert.equal(status().angle,0);assert.equal(status().speed,0);assert(!status().locked);
 const homeAngle=table.deck.rotation.y;
 w.__sim(2);turnActors();assert.equal(table.deck.rotation.y,homeAngle);
 key(' ');w.__sim(4);key(' ',false);
 const moving=status();assert(moving.degrees>20&&moving.speed>0);
 w.__sim(5);const idle=status();assert.equal(idle.speed,0);
 assert(Math.abs(idle.degrees-moving.projected)<1e-6);
 w.__sim(3);assert.equal(status().degrees,idle.degrees);
 key(' ');w.__sim(1);w.dispatchEvent(new w.Event('blur'));
 w.__sim(3);assert.equal(status().speed,0);assert(!status().pushing);
 key(' ');w.__sim(25,()=>{if(status().inWindow&&G.keys[' '])key(' ',false);});
 assert.equal(glue.turn,null);
 btn('[data-site='+site+']');assert(status().canSkip);key('Escape');key('Escape',false);
 assert.equal(glue.turn,null);btn('[data-site='+site+']');
 // Fixed poses cover the full original sequence, independently of drive speed.
 let last=-100,prevShoes=new Map();
 for(let i=0;i<=294;i++){
   const t=i/12;
   if(t===turnDuration)break;
   glue.turn.time=t;glue.turn.angle=turnPosition(t);glue.turn.locked=t>=turnOff;
   updateTurn(0);turnActors();car.updateMatrixWorld(true);glue.camera.updateMatrixWorld();
   const a=glue.turn.angle;
   assert(a>=last);last=a;
   assert(Math.abs(table.deck.rotation.y-car.rotation.y)<1e-7);
   assert(Math.abs(table.x-car.position.x)+Math.abs(table.z-car.position.z)<1e-6);
   assert(glue.camera.matrixWorld.elements.every(Number.isFinite));
   if(t<turnOn||t>turnOff)continue;
   for(let k=0;k<2;k++){
     const act=pushers[k],q=k===0?1:-1;
     for(let j=0;j<2;j++){
       const wrist=car.worldToLocal(point(act.joints[HAND+j]));
       const gap=Math.hypot(wrist.x-q*(k===0?1.174:1.146),wrist.z+q*(k===0?4.041:3.949),wrist.y-1.35-(j*2-1)*.129);
       reach=Math.max(reach,gap);
       const ankle=point(act.joints[SHOE+j]);
       const r=Math.hypot(ankle.x-table.x,ankle.z-table.z);
       min=Math.min(min,r);max=Math.max(max,r);
       const id=2*k+j,prev=prevShoes.get(id);
       if(ankle.y-table.y<.1345&&t>turnOn+1&&t<turnOff-1){
          if(prev){count++;slip=Math.max(slip,prev.distanceTo(ankle));}
          prevShoes.set(id,ankle);
       }else prevShoes.delete(id);
     }
   }
 }
 assert.equal(last,Math.PI);
 updateTurn(.11);
 assert.equal(glue.turn,null);
 assert.equal(w.__state().lesson,null);
}
console.log({reach,min,max,slip,count});
assert(min>4.488&&max<4.97,'shoes leave apron');assert(reach<.04,'hand misses post');
assert(slip<.037&&count>100,'sliding steps');
glue.depart('EX');key(' ');let elapsed=0,grade;
while(glue.turn&&elapsed<26){
  elapsed+=.025;updateTurn(.025);
  if(w.__state().turntable?.inWindow&&G.keys[' '])key(' ',false);
  if(glue.turn?.locked){assert.equal(glue.turn.angle,Math.PI);grade=glue.turn.grade;}
}
console.log('Market release, grade',grade,'in',elapsed.toFixed(2),'seconds');
assert.equal(grade,'A+');assert(elapsed>=15&&elapsed<=30);assert.equal(G.L.id,'EX');
assert(!G.keys[' ']);assert.equal(G.S.s,8);assert.equal(G.S.t,0);
w.__lesson('L4');w.__sim(800,drive(G));
assert(w.__state().passed);
const t=G.S.t,s=G.S.s,score=G.S.score;
glue.finish();tick();assert.equal(glue.turn.site,'beach');key('Escape');tick();
assert.equal(glue.turn,null);
assert.equal(G.S.s,s);assert.equal(G.S.t,t);assert.equal(G.S.score,score);
assert(!document.querySelector('#result').classList.contains('hide'));
G.turn('market');tick();w.__lesson(1);tick();assert.equal(glue.turn,null);assert(!w.__state().paused);
console.log('Both directions, standing feet, palm contacts, keyboard skip and score handoff ✓');
