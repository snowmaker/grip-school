// Re-sample each taped pose on both hills. Verify the delivered GLBs
// replace the low-poly figure, not just that their clips are registered.
import assert from 'node:assert/strict';
import {localGame} from './local-game.mjs';
import {mountLocal,mountCast} from './import-local.mjs';
import {setupPose} from './poses.mjs';
const {glue:g,window:w,G,tick}=localGame({width:1200,height:675,
 expose:'prepareCoach,useCoach,registerActor,actorPool,streetLife,publicCast,pedestrians,publicRigs,trafficRoutes,stoops,offsetPoint,widths,THREE,passengerView,roadPopulation'});
await mountLocal(g);await mountCast(g,{levels:[1,2]});
const P=g.THREE.Vector3,seen=new Set();
let maxFoot=0,maxSlide=0,legs=0,stays=0,changes=0;
for(const shot of ['walk-up','walk-down','walk-side','lou-speaks','beach-turntable']){
   setupPose(shot,w);tick(.016);
   const s=G.S.s,t=G.S.t;
   const top=shot==='beach-turntable'?5:shot==='walk-up'?2:4;
   let previous=new Map();
   function record(time,measure=true){
      g.streetLife(s,time,top,G.S.seed);
      g.publicCast(time);
      g.roadPopulation.updateMatrixWorld(true);
      const positions=[],next=new Map();
      for(const p of g.pedestrians){
         const m=p.mesh,tr=p.traveller;
         assert(!g.actorPool[p.index].mesh.visible&&m.visible);
         assert([1,2].includes(p.asset.level));
         assert(p.asset.triangles<19000);
         if(tr.weight===1&&Math.abs(tr.rise)>.15)seen.add(Math.round(tr.rise*100));
         const left=new P(),right=new P();
         for(const leg of p.motion.legs){
            const pt=leg.foot.getWorldPosition(leg.side<0?left:right);
            const target=leg.to.clone().applyMatrix4(m.matrixWorld);
            const err=pt.distanceTo(target);
            assert(Number.isFinite(err));
            if(measure){maxFoot=Math.max(maxFoot,err);legs++;}
            const k=p.index+' '+p.asset.id+' '+leg.side+' '+tr.phase;
            if(leg.planted&&tr.weight===1&&Math.abs(tr.rise)>.15&&measure){
               const prev=previous.get(k);
               if(prev&&Math.abs(prev.s-tr.station)<.08){
                  maxSlide=Math.max(maxSlide,pt.distanceTo(prev.pt));stays++;
               }
               next.set(k,{s:tr.station,pt:pt.clone()});
            }
         }
         positions.push([p.index,p.asset.id,...left.toArray(),...right.toArray(),...p.bones.hand_l.getWorldPosition(new P()).toArray()]);
      }
      previous=next;
      return positions;
   }
   const first=record(t);
   assert(first.length>0,shot+' missing');
   if(shot.startsWith('walk')){
      for(let j=1;j<=69;j++){
         const next=record(t+j/40);
         if(JSON.stringify(first)!==JSON.stringify(next))changes++;
      }
   }else record(t+1.34);
   const again=record(t,false);
   assert.equal(first.length,again.length,shot);
   for(let j=0;j<again.length;j++){
      assert.equal(again[j][1],first[j][1]);
      for(let k=2;k<again[j].length;k++)assert(Math.abs(first[j][k]-again[j][k])<.00001,shot+' pose drifted');
   }
   console.log(shot,first.map(o=>o[1]).join(' '));
}
console.log(legs+' ankles · maximum error '+(maxFoot*1000).toFixed(3)+' mm. '+stays+' planted steps · maximum slide '+(maxSlide*1000).toFixed(3)+' mm per frame');
assert(seen.has(17)&&seen.has(-21));assert(stays>180&&changes>=180);
assert(maxFoot<.001);assert(maxSlide<.0015);

const {trafficRoutes,stoops,offsetPoint,widths}=g;
const {walkers,corners}=trafficRoutes();
let gap=Infinity,closest=null,probes=0;
for(const row of walkers.concat(corners)){
 const count=Math.max(1,Math.ceil((row.b-row.a)*5));
 const steps=stoops.filter(st=>st.s>row.a-5&&st.s<row.b+5);
 for(let i=0;i<=count;i++){
    const s=row.a+(row.b-row.a)*i/count;
    const [x,,z]=offsetPoint(s,row.offset+widths(s)[row.side>0?1:0]);
    probes++;
    for(const f of steps){
       const dx=x-f.x,dz=z-f.z;
       const wide=Math.abs(dx*f.rx+dz*f.rz)-.73;
       const deep=Math.abs(dz*f.rx-dx*f.rz)-f.depth/2;
       const outside=Math.hypot(Math.max(0,wide),Math.max(0,deep));
       if(gap>outside){gap=outside;closest={s,x,z,row,st:f.s};}
    }
 }
}
console.log(probes,'walk probes at',stoops.length,'stoops, closest',gap.toFixed(3),'m');
assert(stoops.length>35);
assert(gap>=.44,JSON.stringify(closest));
