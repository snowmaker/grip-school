// Exercise real Three.js nodes and the shipped walker rigs through the
// timeline slider. No wall clock drives the poses or traffic signal lamps.
import assert from 'node:assert/strict';
import {localGame} from './local-game.mjs';
import {mountLocal,mountCast} from './import-local.mjs';
import {drive} from './pilot.mjs';
import {delayedReader} from './read-panel.mjs';
const {G,glue:g,window:w,document:doc,tick,key}=localGame({width:1366,height:768,
 expose:'drawProfile,gapText,prepareCoach,useCoach,registerActor,roadWalkers,obstaclePose,roadPopulation,signalAspect,serviceProps,towerLamps,calHeads,incidentView,junctions,get deliveryRig(){return deliveryRig},get studio(){return studio},THREE,unlocked'});
assert.deepEqual([2.13,2.18,2.2,2.21].map(g.gapText),['2.1','<2.2','2.2','2.2']);
await mountLocal(g);await mountCast(g,{levels:[2]});
const $=s=>doc.querySelector(s),v=()=>new g.THREE.Vector3();
const vector=obj=>obj.getWorldPosition(v()),pose=obj=>obj.matrixWorld.elements.map(x=>Math.round(x*1e6));
const on=lights=>Object.keys(lights).filter(key=>lights[key].visible).join();
assert.deepEqual([...g.junctions.keys()].sort(),Object.keys(G.signalNodes).sort());
for(const bank of g.junctions.values()){
   for(const lights of [bank.along,bank.across]){
      assert.deepEqual(Object.keys(lights).sort(),['green','red','yellow']);
      assert(Object.values(lights).every(row=>row.children.length>=1));
   }
   g.signalAspect(bank.s-11,65,[]);
   assert(bank.root.visible&&!bank.line.visible);
   assert.equal(on(bank.along),'green');assert.equal(on(bank.across),'red');
}
const verification={lamps:0,poses:0,logs:0};
for(const seed of [8,7]){
 w.__lesson('L6',{seed,book:false});
 const slow=delayedReader(G.keys,.64);
 w.__sim(148,s=>slow(s.t,w.__state().coach));
 assert(G.S.done&&w.__state().passed);
 const final=G.S,snapshot=JSON.stringify(final),[lamp,block]=final.events;
 assert(block.seenAt<lamp.holdAt,'The following block must already be visible at the white line');
 const person=seed===7?'rosa':'caleb',van=seed===8;
 const sites=[lamp.yellowAt-.3,lamp.yellowAt+.2,lamp.redAt+.2,lamp.holdAt+.2,lamp.greenAt+.47,
    block.seenAt+.7,block.holdAt+.535,block.holdAt+.99,block.moveAt+.346,block.moveAt+.751,block.moveAt+1.35,
    block.moveAt+block.duration*.88,block.doneAt+.12];
 if(van)sites.push(block.moveAt+2.22,block.moveAt+3.2,block.moveAt+4.18);
 $('[data-act=replay]').click();
 $('#lens').onchange({target:{value:'road-ahead'}});
 const seek=at=>{
    $('#position').oninput({target:{value:at}});tick(.016);
    const s=G.S,{t}=s;
    assert.equal(w.__state().view,'replay');
    assert(Math.abs(t-at)<.001);
    assert(!g.studio.playing&&g.studio.track==='road-ahead');
    const bank=g.junctions.get(lamp.name);
    if(at<lamp.greenAt+1){
       const aspect=on(bank.along),cross=on(bank.across);
       assert.equal(aspect,at<lamp.yellowAt||at>=lamp.greenAt?'green':at<lamp.redAt?'yellow':'red');
       assert(cross==='red'||aspect==='red');
       assert(bank.root.visible&&bank.line.visible);
       if(at<block.seenAt){
          assert(!g.deliveryRig?.body.visible);
          assert(![...g.roadWalkers.values()].some(a=>a.mesh.visible));
       }else{
          assert(g.roadWalkers.get(person)?.mesh.visible,'missing person through a red light');
          if(van)assert(g.deliveryRig?.body.visible,'missing truck through a red light');
       }
       verification.lamps++;
       return [pose(g.camera),aspect,cross,bank.along[aspect].children[0].material.opacity];
    }
    g.roadPopulation.updateMatrixWorld(true);
    const p=g.obstaclePose(block,t),a=g.roadWalkers.get(person);
    const frame=[pose(g.camera),!!p.cab];
    if(van){
       const {lift,body,flashers}=g.deliveryRig;
       assert(body.visible&&flashers.visible===(Math.floor(t*2.4)%2===0));
       frame.push(pose(lift),pose(body),flashers.visible);
       if(p.load===1){
          const target=lift.localToWorld(new g.THREE.Vector3(-.18,1.296,.317));
          assert(vector(a.bones.hand_l).distanceTo(target)<.018,'hand off dolly');
       }
    }else assert(!g.deliveryRig?.body.visible);
    if(p.cab)assert(!a.mesh.visible);
    else{
       assert(a.mesh.visible&&a.asset.level===2);
       const b=a.bones;
       for(const k of ['hand_l','hand_r','head','foot_l','foot_r','phone'])frame.push(pose(b[k]));
       if(p.showPhone>.999){
          const phone=vector(b.phone),eye=vector(b.eye_l);
          assert(Math.abs(phone.y-eye.y)<.055);
          assert(phone.distanceTo(eye)>.16);
          assert(vector(b.hand_l).distanceTo(phone)<.15&&vector(b.hand_r).distanceTo(phone)<.16);
       }
       if(p.wave>.8)assert(vector(b.hand_r).y>vector(b.head).y);
    }
    verification.poses++;
    return frame;
 };
 const forward=sites.map(seek),back=[...sites].reverse().map(seek).reverse();
 for(const [i,frame] of forward.entries())assert.deepEqual(frame,back[i],person+' replay drift at '+sites[i].toFixed(2));
 key('Escape');assert.equal(G.S,final);assert.equal(JSON.stringify(G.S),snapshot);
 $('[data-act=log]').click();
 for(const [i,n] of final.notes.entries()){
    if(!['signal','truck','tourist'].includes(n.code))continue;
    $('[data-note="'+i+'"]').click();assert.equal(g.studio.track,'road-ahead');
    key('Escape');verification.logs++;
 }
 $('[data-close]').click();
}
assert.equal(verification.logs,4);
console.log(verification,'actual lens banks, hand positions, truck, lift, flashing lights and camera replay identically ✓');

// A full eight-stop disruption catalog, in one service, including
// back-to-back pedestrian crossings. Compare every live limb and parent
// transform of the same preview from both directions of the scrubber.
w.__lesson('SHIFT',{seed:28504,book:false,weather:'golden'});
const pilot=drive(G),captured={};
const context=doc.createElement('canvas').getContext('2d');
context.canvas.width=720;context.canvas.height=48;
const text=context.fillText.bind(context);
let words=[];
context.fillText=(value,...args)=>{words.push(String(value));text(value,...args);};
w.__sim(1500,s=>{
   pilot(s);
   const e=s.events.find(e=>e.kind==='crossing');
   if(!e||s.t<e.holdAt||!Number.isFinite(e.holdAt)||s.s>G.ST.California-10)return;
   const step=s.t>=e.doneAt?s.s>=G.ST.California-11.8?'drop':'clear':'yield';
   if(captured[step])return;
   words=[];
   g.drawProfile(context,0,0,720,48);
   captured[step]=words;
});
assert(captured.yield.includes('YIELD  ·  AMBER LINE')&&captured.yield.includes('LET GO'));
for(const sample of [captured.clear,captured.drop])assert(sample.some(t=>t.endsWith('m to drop')));
assert(captured.drop.some(t=>/^1[.]8 m to drop$/.test(t)));
console.log('Amber yield, two bells, red drop and distance through the final 1.8 m ✓');
const final=G.S,record=JSON.stringify(final);
assert(w.__state().passed&&final.roadLog.length===8);
const additions=['flag','crossing','scooter','santa','robotaxi'];
const stops=additions.map(kind=>final.events.find(e=>e.kind===kind));
assert(stops.every(o=>o?.doneAt));
$('[data-act=replay]').click();
$('#lens').onchange({target:{value:'road-ahead'}});
function fixture([e,at]){
 $('#position').oninput({target:{value:at}});
 tick(.016);
 const t=G.S.t,answer=[e.kind,pose(g.camera)];
 assert.equal(g.incidentView(e.kind),'road-ahead');
 g.roadPopulation.updateMatrixWorld(true);
 const rig=e.kind==='flag'?g.roadWalkers.get('maya').mesh:g.serviceProps.get(e.kind)?.root;
 assert(rig?.visible,e.kind+' missing at '+t);
 rig.traverseVisible(m=>{
    const a=pose(m);
    assert(a.every(Number.isFinite),e.kind+' invalid pose');
    answer.push(a);
 });
 if(e.kind==='flag'&&t<e.moveAt){
    const a=g.roadWalkers.get('maya');
    assert.equal(a.asset.level,2);
    assert(vector(a.bones.hand_r).y>vector(a.bones.head).y);
 }
 if(e.kind==='crossing'){
    assert.equal(on(g.calHeads.along),'red');
    assert(g.towerLamps[1].visible&&!g.towerLamps[0].visible);
    answer.push(on(g.calHeads.across));
 }
 return answer;
}
const seeks=stops.flatMap(e=>[e.holdAt-.55,e.holdAt+.24,e.moveAt+e.duration*.45,e.doneAt-.31].map(t=>[e,t]));
const forwards=seeks.map(fixture),reverse=seeks.slice().reverse().map(fixture).reverse();
for(const [i,row] of forwards.entries())assert.deepEqual(row,reverse[i],row[0]+' rewind mismatch');
for(let i=0;i<seeks.length;i+=4){
   assert.notDeepEqual(forwards[i].slice(2),forwards[i+2].slice(2),forwards[i][0]+' static');
}
key('Escape');
assert.equal(JSON.stringify(G.S),record,'preview mutated the run');
console.log(seeks.length,'bidirectional service seeks, all new body transforms, tower lamps and hand wave ✓');
