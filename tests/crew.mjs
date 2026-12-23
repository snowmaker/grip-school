import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const scene=new THREE.Scene(),doc={createElement(){return {getContext:()=>({fillRect(){},save(){},restore(){},beginPath(){},rect(){},clip(){},translate(){},scale(){},drawImage(){}})}}};
const source='route geometry kit tailor rigging passengers'.split(' ').map(n=>readFileSync('src/'+n+'.js','utf8')).join('\n');
const game=Function('THREE','document','scene','MAP',`
 const carriage=null,contactMaterial=new THREE.MeshBasicMaterial(),CAR_HALF=4.19,body=new THREE.Group(),L={id:'SHIFT',stops:[]},S={s:50,t:0,v:4.247,aS:0},tripod={},riders=[],pullRings=[new THREE.Group(),new THREE.Group()],car=body;
 const fareBook=new THREE.Group(),rearPull=new THREE.Group(),gripPivot=new THREE.Group();
 ${source}
 return {P,body,places,riders,spareRiders,occupants,trainee,veteran,updatePassengers,gripPivot,L,S,HAND,SHOE,hipY,rearPull,fareBook};
`)(THREE,doc,scene,JSON.parse(readFileSync('data/city.json','utf8')));
const {riders,places,HAND,SHOE}=game;
let miss=0;
for(let t=0;t<9;t+=.1){
 game.S.aS=Math.sin(t*2)*3.2;game.gripPivot.rotation.x=.212*(1+Math.sin(t));game.updatePassengers(t);game.body.updateMatrixWorld(true);
 for(let i=0;i<places.length;i++){
    const [q,z,kind,pole]=places[i],a=riders[i];
    assert.ok(a.mesh.visible);
    for(let bone of a.joints) assert.ok(bone.matrixWorld.elements.every(Number.isFinite),'non-finite joint '+i);
    if(kind!=='stand')continue;
    const hand=a.joints[HAND+((pole-z)*q>0?1:0)].getWorldPosition(new THREE.Vector3());
    miss=Math.max(miss,Math.hypot(hand.z-pole,hand.x-q*1.097));
    for(let k=0;k<2;k++){
      const foot=a.joints[SHOE+k].getWorldPosition(new THREE.Vector3());
      assert.ok(Math.abs(foot.x)<1.235&&Math.abs(foot.x)>1.08,'shoe off step');
      assert.ok(Math.abs(foot.y-.39-.078*a.scale)<.006);
    }
 }
}
console.log('running board riders',places.filter(x=>x[2]==='stand').length,'max hold gap',Math.round(miss*1000),'mm');
assert.ok(miss<.04,'wrist lost the pole');
game.body.position.y=game.P(game.S.s-4.19).y;game.L.id='L1';game.S.state='boarding';game.S.exchanges=1;game.S.exchangeNow=true;game.S.boardDur=3.68;
let prev=null,delta=0;
for(let k=0;k<=180;k++){
 game.S.boardT=game.S.boardDur*(1-k/180);
 game.updatePassengers(10+k/48);
 const pos=riders[0].mesh.position;
 if(prev)delta=Math.max(delta,prev.distanceTo(pos));
 prev=pos.clone();
 assert.ok(Math.abs(pos.x)<4&&Math.abs(pos.z)<4.3&&pos.y>-.1);
}
assert.ok(delta<.079,'step discontinuity '+delta);
assert.equal(riders[0].id,22);
assert.equal(riders[0].mesh.position.x,.83);
console.log('boarding trajectory, maximum displacement per 20 ms',Math.round(delta*1000),'mm');
game.L.id='SHIFT';
game.S.s=80;game.body.position.y=game.P(80).y;
game.S.boardDur=4.26;
let minimum=Infinity,room=Infinity;
for(let k=0;k<240;k++){
   game.S.boardT=game.S.boardDur*(1-k/240);
   game.updatePassengers(k/60);
   const crowd=game.riders.concat(game.spareRiders).map(a=>a.mesh).filter(a=>a.visible);
   for(let i=0;i<crowd.length;i++)for(let j=i+1;j<crowd.length;j++){
      const p=crowd[i].position,q=crowd[j].position;
      room=Math.min(room,Math.hypot(p.x-q.x,p.z-q.z));
   }
   const group=[game.riders[0],game.riders[5],...game.spareRiders].map(a=>a.mesh).filter(a=>a.visible);
   for(let i=0;i<group.length;i++)for(let j=i+1;j<group.length;j++){
      const p=group[i].position,q=group[j].position;
      minimum=Math.min(minimum,Math.hypot(p.x-q.x,p.z-q.z));
   }
}
console.log('Closest approach of four passengers exchanging seats',Math.floor(minimum*1000),'mm');
assert(minimum>.54);
console.log('Closest to any other passenger',Math.floor(room*1000),'mm');
assert(room>.512);
// Compare Lou's hand with the bottom of the signal ring throughout the pull.
let ringGap=0,spineGap=0,stroke=0;
game.S.state='running';game.S.exchangeNow=false;game.body.position.set(0,0,0);
for(const a of [-3.2,0,3.2]){
 for(let tick=0;tick<=116;tick++){
    const dt=.116+tick*.002;
    game.S.pulseAt=4;game.S.aS=a;
    game.updatePassengers(4+dt);
    game.body.updateMatrixWorld(true);
    const right=game.veteran.joints[HAND+1].getWorldPosition(new THREE.Vector3());
    const left=game.veteran.joints[HAND].getWorldPosition(new THREE.Vector3());
    const rim=new THREE.Vector3(.479,game.rearPull.position.y-.065,3.625);
    const edge=game.fareBook.localToWorld(new THREE.Vector3(-.076,.008,0));
    ringGap=Math.max(ringGap,right.distanceTo(rim));
    spineGap=Math.max(spineGap,left.distanceTo(edge));
    stroke=Math.max(stroke,2.612-game.rearPull.position.y);
 }
}
console.log('Signal ring and fare book · worst distances',Math.round(ringGap*1000),Math.round(spineGap*1000),'mm · pull',Math.round(stroke*1000),'mm');
assert(ringGap<.003&&spineGap<.017&&stroke>.085);
