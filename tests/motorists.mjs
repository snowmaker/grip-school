// Seat the imported LOD2 drivers and check the baked meshes inside
// the actual car variants. The car's matrix supplies motion and pitch.
import {localGame} from './local-game.mjs';
import {mountLocal,mountCast} from './import-local.mjs';
import {setupPose} from './poses.mjs';
import assert from 'node:assert/strict';
const {glue:g,window:w,G,tick}=localGame({expose:'prepareCoach,useCoach,registerActor,driverBatches,motoristSeats,carStyles,movingAutos,roadAutos,THREE,steeringDimensions,observed'});
const fallback=g.movingAutos.map((m,i)=>m.geometry.index.count-g.roadAutos[i].geometry.index.count);
assert(fallback.every(a=>a>0));
await mountLocal(g);await mountCast(g);
const n=g.carStyles.length;
console.log('Driver versions',g.driverBatches.length,'of',n);
let max=0,high=Infinity,total=0;
for(let i=0;i<n;i++){
    const driver=g.motoristSeats[i];
    if(!driver){console.log('Absent',i); continue;}
    const {floor,cap,x,z,eye}=g.steeringDimensions(...g.carStyles[i]);
    const {position:p,normal,color,uv}=driver.geometry.attributes;
    assert(!driver.geometry.attributes.skinWeight&&driver.geometry.index.count>2600);
    const id=driver.geometry.index;
    let top=-1e4,left=1e3,right=-1e3,front=-1e3,rear=1e3,low=1e3;
    for(let j=0;j<id.count;j++){
       const k=id.getX(j);
       top=Math.max(top,p.getY(k));low=Math.min(low,p.getY(k));
       left=Math.min(left,p.getX(k));right=Math.max(right,p.getX(k));
       rear=Math.min(rear,p.getZ(k));front=Math.max(front,p.getZ(k));
    }
    console.log(i,driver.id,id.count/3,'headroom',(driver.headroom*1000).toFixed(1),'mm. extent',
       [left,right,top,low,rear,front].map(f=>f.toFixed(3)).join(' '),'hand error',Math.max(...driver.grips).toExponential(2));
    assert.equal(g.movingAutos[i].geometry,g.roadAutos[i].geometry);
    for(const a of [p,normal,color,uv])assert(a.array.every(Number.isFinite));
    assert(low>.08&&top<cap+.045&&top>eye+.07&&right<.87&&left>-.15&&front<z+.74&&rear>z-.45);
    high=Math.min(high,cap-top);max=Math.max(max,...driver.grips);total+=id.count/3;
}
assert.equal(g.driverBatches.length,n);
assert(max<.001);
const matrix=new g.THREE.Matrix4(),ref=new g.THREE.Matrix4();
let poses=0;
for(const name of ['broad-bridge','broadway-day','shop-van','hatch','cross-street','taxicab','chestnut-grade','crest','market']){
   setupPose(name,w);tick(1/60);
   for(const {draw,source,i}of g.driverBatches){
      assert.equal(draw.count>0,draw.visible);
      assert(draw.count<=source.count);
      assert.notEqual(draw.instanceMatrix,g.roadAutos[i].instanceMatrix);
      for(let j=0;j<draw.count;j++){
         let matched=false;draw.getMatrixAt(j,matrix);
         for(let k=0;k<source.count;k++){
           source.getMatrixAt(k,ref);matched||=matrix.equals(ref);
         }
         assert(matched,'driver detached from vehicle '+i);
         poses++;
      }
   }
}
console.log(n*2,'steering contacts. Minimum clearance',Math.round(1000*high),'mm.',total,'triangles shared across traffic.',poses,'aligned cars.');
assert(poses>3);
assert(g.driverBatches.every(a=>!a.draw.visible),'first drive should be quiet');
