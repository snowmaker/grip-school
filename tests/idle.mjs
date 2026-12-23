// Test the supplied seated takes on the exact runtime clone and mixer.
// At each quality change the driver sees the same phase of the movement.
import {localGame} from './local-game.mjs';
import {mountLocal,mountCast} from './import-local.mjs';
import assert from 'node:assert/strict';
const {glue:g}=localGame({expose:'prepareCoach,useCoach,registerActor,stageCompany,instantiateActor,sampleActor,THREE'});
await mountLocal(g);await mountCast(g);
const V=g.THREE.Vector3;
const differences=new Set();
let comparisons=0,drift=0,boundary=0,travel=0;
for(const [id,assets]of g.stageCompany){
   if(id==='lou')continue;
   const rows=assets.map(g.instantiateActor);
   const duration=assets[0].clips.get('sit_idle').duration;
   const keys=['hand_l','hand_r','thumb_03_l','thumb_03_r','index_03_l','index_03_r','middle_03_l','middle_03_r'];
   const pose=(p,t)=>{
      g.sampleActor(p,'sit_idle',t);
      p.mesh.updateMatrixWorld(true);
      return keys.map(name=>new V().setFromMatrixPosition(p.bones[name].matrixWorld));
   };
   const centres=pose(rows[0],0);
   const peak=poses=>Math.max(...poses.map((q,i)=>q.distanceTo(centres[i])));
   boundary=Math.max(boundary,peak(pose(rows[0],duration-.0001)));
   let motion=0;
   for(let i=0;i<41;i++){
      const t=i*duration/41;
      const anchor=pose(rows[0],t);
      motion=Math.max(motion,peak(anchor));
      for(const actor of rows.slice(1)){
          const current=pose(actor,t);
          for(let j=0;j<keys.length;j++){
             const delta=current[j].distanceTo(anchor[j]);
             assert(Number.isFinite(delta),id);
             drift=Math.max(delta,drift);comparisons++;
          }
      }
   }
   travel=Math.max(travel,motion);
   differences.add(centres.map(p=>p.toArray().map(x=>Math.round(x*1000)).join(',')).join(' '));
   assert(peak(pose(rows[0],0))<1e-6,'reverse seek changed rest pose of '+id);
   console.log(id,'seated movement',Math.round(motion*1000),'mm');
}
console.log(comparisons,'fingertip and wrist comparisons,',differences.size,'distinct rests, max LOD drift',(drift*1000).toFixed(3),'mm, seam',(boundary*1000).toFixed(3),'mm');
assert(travel>.009&&travel<.35&&differences.size>=6);
assert(drift<.004&&boundary<.002);

// Check node-renderer colour blending against the original GLTF deltas.
// Stand the same clone up, seek it back to the seat, and keep another
// clone in the native GL morph path throughout the transition.
let applications=0,diff=0,affected=0;
for(const [id,models]of g.stageCompany){
   if(id==='lou')continue;
   for(const asset of models.slice(0,2)){
      g.renderer.isWebGPURenderer=true;
      const player=g.instantiateActor(asset);
      g.renderer.isWebGPURenderer=false;
      const reference=g.instantiateActor(asset);
      const cloth=p=>p.mesh.getObjectByName(id+'_Cloth');
      const driver=cloth(player),native=cloth(reference);
      const geo=driver.geometry,source=native.geometry;
      assert(!geo.morphAttributes.color&&source.morphAttributes.color?.length>=2);
      assert.equal(geo.morphAttributes.position,source.morphAttributes.position);
      assert.notEqual(geo.attributes.color,source.attributes.color);
      assert.equal(player.cloth.length,1);
      const indices=[];
      const colors=source.morphAttributes.color;
      for(let i=0;i<colors[0].count;i++){
         if(colors.some(a=>a.getX(i)||a.getY(i)||a.getZ(i)))indices.push(i);
      }
      affected+=indices.length;
      let peak=0;
      for(const [key,w]of [['sit_idle',0],['sit_lurch_fwd',.38],['alight',.71],['idle_stand',1],['sit_idle',0]]){
         g.sampleActor(player,'sit_idle',.63,key,.72,w);
         g.sampleActor(reference,'sit_idle',.63,key,.72,w);
         const [wl,wr]=native.morphTargetInfluences;
         if(key==='idle_stand')assert(Math.max(wl,wr)<.001);
         for(const i of indices)for(let j=0;j<4;j++){
            const change=colors.reduce((sum,a,k)=>sum+native.morphTargetInfluences[k]*a.getComponent(i,j),0);
            const expected=source.attributes.color.getComponent(i,j)+change;
            const value=geo.attributes.color.getComponent(i,j);
            diff=Math.max(diff,Math.abs(expected-value));
            peak=Math.max(peak,Math.abs(change));
            applications++;
         }
      }
      assert(peak>.001,id+' missing seated shadow');
   }
}
assert(diff<.00001&&affected>2000);
console.log(affected,'lap vertices,',applications,'channels compared with the GL morph path, largest delta',diff.toPrecision(3));

for(const id of ['jean','walt']){
   let count=0;
   g.stageCompany.get(id)[0].root.traverse(child=>{
      if(!child.isMesh||child.material.name!=='Crystal')return;
      const m=child.material;
      assert(m.transparent&&m.opacity>0&&m.opacity<.5&&!m.depthWrite&&!child.castShadow,id+' lens obscures the eyes');
      count++;
   });
   assert.equal(count,1,id+' did not load both glasses in one draw');
}
console.log('Jean and Walt · transparent lenses, no depth or shadow writes');

// Do not discard a passenger's extra hair channels when mixing a reaction
// over the seated take. Lou has no secondary motion on the moustache.
let strands=0,expressions=0,headTurns=0,reflection=0,outer=0;
for(const name of ['jean','rosa','maya','priya']){
   for(const asset of g.stageCompany.get(name).slice(0,2)){
      const actor=g.instantiateActor(asset);
      const hair=actor.mesh.getObjectByName(name+'_Hair');
      const face=actor.mesh.getObjectByName(name+'_Skin');
      const dict=hair.morphTargetDictionary;
      if(name==='maya'&&dict.Plait01!=null){
         const authored=asset.clips.get('sit_idle');
         const curve=authored.tracks.find(a=>a.name==='maya_Hair.morphTargetInfluences');
         assert.equal(curve.getValueSize(),16);
         const sample=curve.createInterpolant();
         let count=0,peak=0,error=0;
         for(let j=0;j<=60;j++){
            const phase=j*authored.duration/60;
            g.sampleActor(actor,'sit_idle',phase);
            const expected=sample.evaluate(actor.phase);
            for(let k=0;k<10;k++){
               const label='Plait'+String(k+1).padStart(2,'0');
               assert.equal(dict[label],k+6);
               const actual=hair.morphTargetInfluences[dict[label]];
               error=Math.max(error,Math.abs(actual-expected[k+6]));
               peak=Math.max(peak,Math.abs(actual));count++;
            }
         }
         assert(peak>.001&&error<.00001);
         console.log(count,'plait weights at level',asset.level,'error',error.toPrecision(3));
      }else{
         assert(dict.SwayX>=6&&dict.SwayZ>=6&&dict.Sweep>=6,name+' lacks secondary motion');
      }
      if(!asset.level&&['jean','rosa'].includes(name)){
         const t=hair.geometry.attributes.tangent;
         assert(t&&t.itemSize===4&&t.count===hair.geometry.attributes.position.count);
         assert(hair.material.isMeshPhysicalMaterial&&hair.material.anisotropy>.5);
         reflection++;
      }
      let peak=0;
      for(const key of ['sit_lurch_back','sit_lurch_fwd','alight','board','sit_laugh']){
         const clip=asset.clips.get(key);
         if(!clip)continue;
         for(let i=0;i<21;i++){
            const t=i/20;
            g.sampleActor(actor,'sit_idle',t*2.23,key,clip.duration*t,Math.min(1,t*8,(1-t)*8));
            for(let j=0;j<6;j++){
               const d=Math.abs(face.morphTargetInfluences[j]-hair.morphTargetInfluences[j]);
               assert(d<1e-5,name+' face and bangs have different weights');
               expressions++;
            }
            for(const channel of hair.morphTargetInfluences.slice(6)){
               assert(Number.isFinite(channel));
               peak=Math.max(peak,Math.abs(channel));strands++;
            }
         }
         headTurns++;
      }
      assert(peak>.001,name+' hair failed to follow the head');
      outer=Math.max(outer,peak);
   }
}
assert.equal(reflection,2);
console.log(headTurns,'blended takes,',expressions,'matched face weights,',strands,'hair samples,',reflection,'anisotropic cuts, peak',outer.toFixed(4));

// Packs and cases shift and release with the rider on all three LODs.
for(const name of ['maya','darius','emi','felix']){
 let count=0,error=0,peak=0;
 for(const asset of g.stageCompany.get(name)){
    const actor=g.instantiateActor(asset),targets=[];
    actor.mesh.traverse(o=>{
       const k=o.morphTargetDictionary?.Settle;
       if(k==null)return;
       const stream=o.geometry.morphAttributes.position?.[k];
       assert(stream?.count>0);
       targets.push({o,k});
       for(let i=0;i<stream.count;i++)peak=Math.max(peak,Math.abs(stream.getX(i)),Math.abs(stream.getY(i)),Math.abs(stream.getZ(i)));
    });
    assert(targets.length>0);
    for(const key of ['sit_idle','sit_lurch_fwd','sit_lurch_back','sit_look_around','sit_laugh','idle_stand','board','alight']){
       const clip=asset.clips.get(key);
       assert(clip,key);
       for(const {o,k}of targets){
          const sample=clip.tracks.find(a=>a.name===o.name+'.morphTargetInfluences')?.createInterpolant();
          assert(sample,key+' '+o.name);
          for(let i=0;i<13;i++){
             g.sampleActor(actor,key,clip.duration*i/13);
             error=Math.max(error,Math.abs(o.morphTargetInfluences[k]-sample.evaluate(actor.phase)[k]));
             count++;
          }
       }
    }
 }
 console.log(name,count,'pack weights matched, error',error.toExponential(1),'peak',Math.round(peak*1000),'mm');
 assert(error<.00001&&peak>.002);
}
