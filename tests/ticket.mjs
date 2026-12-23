// Trigger the real first stop, including its grade line. Verify the facial
// motion and card opening survive a backwards seek and the two departure pulls.
import {localGame} from './local-game.mjs';
import {mountLocal,mountCast} from './import-local.mjs';
import {strict as assert} from 'node:assert';
const {window:w,glue:g,G,tick}=localGame({expose:'prepareCoach,useCoach,registerActor,stageCompany,actingSlots,conductorAction,updateCast,checkStop,carShot,routeFrame,ST,THREE,get carriage(){return carriage}'});
await mountLocal(g);await mountCast(g);
const uniform=g.stageCompany.get('lou')[0].root.getObjectByName('lou_Cloth');
const m=uniform.material;
assert(m.map&&m.normalMap&&m.metalnessMap&&m.roughnessMap,'untextured hat or sleeve');
assert(m.metalness>0&&m.roughness>0);
assert.notEqual(m.normalMap,m.roughnessMap);
console.log('Lou · cloth, visor and cap trim retain authored surface maps');
w.__lesson('L1');
const S=G.S,s=G.L.stops[0].s;
Object.assign(S,{t:44,s,state:'running',cleared:true,boardT:0,stopIdx:0,v:0,lastV:0,grip:0,wheel:1,pulseAt:0,bellAt:0});
g.checkStop(1/60);
assert(S.exchangeNow&&S.subUntil>S.t+2.4);
assert.equal(S.feedback.grade??S.gradeTrail[0],'A+');
w.__setCam(g.carShot('fare',s,[1.225,2.362,5.092],[.174,2.081,3.52],37));
tick(.016);
const actor=()=>g.actingSlots.find(x=>x.seat==='rear');
const morph=(p,asset,key)=>{const m=p.mesh.getObjectByName(asset);return m.morphTargetInfluences[m.morphTargetDictionary[key]];};
function sample(at){
   S.boardT=S.boardDur-at;S.t=44+at;
   g.updateCast(S.t);
   const p=actor();
   assert(p&&!p.omitted&&p.asset.level===0,'missing full-detail conductor');
   return [p.clip,morph(p,'lou_Goods','Perforate'),morph(p,'lou_Skin','Part'),p.bones.jaw.quaternion.x];
}
const first=sample(.75),last=sample(1.31);
assert.equal(first[0],'punch_and_talk');
assert(first[1]<.001&&last[1]>.99);
assert.deepEqual(sample(.75),first);
let maxJaw=0,maxPart=0,frames=0,drift=0,smile=0;
function checkExpression(){
 const a=actor();
 for(const key of ['Part','Round','Smile']){
    const face=morph(a,'lou_Skin',key);
    const hair=morph(a,'lou_Hair',key);
    drift=Math.max(drift,Math.abs(face-hair));
    if(key==='Smile')smile=Math.max(smile,face);
 }
}
for(let i=0;i<120;i++){
 const a=.2+i/60,clip=sample(a);checkExpression();
 if(clip[0]==='punch_and_talk')frames++;
 maxPart=Math.max(maxPart,clip[2]);maxJaw=Math.max(maxJaw,Math.abs(clip[3]));
}
assert(maxJaw>.004&&maxPart>.024&&frames===120);
assert.equal(sample(S.boardDur-.63)[0],'bell_pull');
S.bellsRung=2;S.pulseAt=S.t-.12;
const pull=sample(S.boardDur-.63);assert.equal(pull[0],'bell_pull');assert(pull[1]<.001);
assert(g.carriage.ringRest-g.carriage.nodes.signal_ring.position.y>.07);
console.log('Ellis A+ with speech.',frames,'ticket frames, mouth',maxPart.toFixed(3),'jaw',maxJaw.toFixed(3),'punch from',first[1],'to',last[1],', traverses both ways and releases into the bell pull ✓');

// Check the unblended speech as well. A facial channel can be lost when
// replacing the punch tracks even if jaw movement and ticket still work.
Object.assign(S,{state:'running',exchangeNow:false,subUntil:84,lastVoice:80,bellAt:70,pulseAt:70});
let closed=0,mouthOpen=false,accent=-1,beat=0;
for(let i=0;i<=210;i++){
 S.t=80+i/60;g.updateCast(S.t);
 const a=actor();checkExpression();
 const value=morph(a,'lou_Skin','Part');
 const expression=morph(a,'lou_Skin','Smile')-.72*morph(a,'lou_Skin','Blink')-.25*Math.abs(value-.145);
 if(expression>accent){accent=expression;beat=i/60;}
 if(value>.275)mouthOpen=true;
 if(mouthOpen&&value<.094){closed++;mouthOpen=false;}
}
console.log('Lou · facial weight drift',drift.toFixed(7),'closures',closed,'peak smile',smile.toFixed(4),'open expression at',beat.toFixed(3));
assert(drift<.00001,'speech no longer follows the moustache');
assert(closed>=2&&smile>.04,'missing speech performance');
