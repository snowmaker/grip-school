// Verify projected vehicles against the actual overlapping triangle sets,
// especially where the high and medium resolution surveys meet each other.
import {stage} from './stage.mjs';
import assert from 'node:assert/strict';
const {THREE,ST,routeFrame,sectors,westernPark,avenueStart,avenueEnd,avenueAxis,boulevardLevel,broadwayStrip,
       sidewalkTree,readAvenues,fleetWest,parkedAvenue,boulevardMoves,animateAvenue,westLanePose}=
       stage('THREE,westernPark,avenueStart,avenueEnd,avenueAxis,boulevardLevel,broadwayStrip,sidewalkTree,readAvenues,fleetWest,parkedAvenue,boulevardMoves,animateAvenue,westLanePose');
const f=routeFrame(null,ST.Broadway);
const V=THREE.Vector3;
let worstAxle=0,traced=0;
let maximum=0,samples=0,lanes=0,invalid=0,slope=0,jump=0;
const ray=new THREE.Raycaster(),down=new V(0,-1,0);
for(const m of broadwayStrip)m.updateWorldMatrix(true,false);
for(const offset of [-8.288,-5.28,-2.336,2.336,5.28,8.288]){
   const row={q:-Math.sign(offset),offset};
   let prev=null;
   for(let t=925.17;t<2402;t+=.473){
      const v=westLanePose(row,t);
      if(!v){
         if(invalid++<6)console.log('bad road',t,offset);
         continue;
      }
      slope=Math.max(slope,Math.abs(Math.tan(v.rotation.x)));
      if(prev!=null)jump=Math.max(jump,Math.abs(v.position.y-prev));
      prev=v.position.y;
      lanes++;
      for(const step of [-1.298,1.298]){
         const point=new V(0,-.019,step).applyMatrix4(v.matrix);
         const contact=boulevardLevel(-point.x,point.z);
         assert(Number.isFinite(contact));
         worstAxle=Math.max(worstAxle,Math.abs(point.y-contact));traced++;
      }
      if(lanes%29!==0)continue;
      const x=-t,z=avenueAxis(t)+offset;
      ray.set(new V(x,278,z),down);
      const match=ray.intersectObjects(broadwayStrip,false)[0];
      assert(match,'missing pavement at '+[t,offset]);
      maximum=Math.max(maximum,Math.abs(boulevardLevel(t,z)-match.point.y));
      samples++;
   }
}
console.log('Indexed',lanes,'positions,',invalid,'unusable. Peak slope',slope.toFixed(4),'step',jump.toFixed(3),'m.',samples,'independent rays, maximum error',maximum.toFixed(5));
console.log(parkedAvenue.length,'parked of',westernPark.length,'curb allocations,',boulevardMoves.length,'moving');
const eye=new V(...f.at(-1.14,22.1,-3.95));
const snap=t=>{
   animateAvenue(t,eye,null,true);
   const data=[];
   for(const m of fleetWest){
      assert(m.count>0&&m.count<=m.instanceMatrix.count);
      const a=m.instanceMatrix.array.subarray(0,m.count*16);
      assert(a.every(Number.isFinite));data.push(...a);
   }
   return data;
};
const first=snap(1.32);let drifts=0;
for(const t of [6.9,137.22,61.75,28813.21,2.691]){
   const other=snap(t);
   for(let i=12;i<Math.min(first.length,other.length);i+=16)if(Math.abs(first[i]-other[i])>.01)drifts++;
}
assert.deepEqual(snap(1.32),first,'reverse seek failed');
animateAvenue(1.32,eye,null,false);
assert(fleetWest.every(m=>!m.visible&&!m.count));
console.log('Changed positions',drifts,'over five seeks. Rewind restores all supplied matrices.');
assert(drifts>=110&&parkedAvenue.length>=170);
assert(invalid===0&&maximum<.003&&jump<.147);

let moved=0;
readAvenues((x,z)=>{
   if(x<-2650||x>-922)return;
   const zz=sidewalkTree(x,z);
   const gap=Math.abs(zz-avenueAxis(-x));
   assert(gap>11.51||gap<=.32&&x>=-1011&&x<=-927,'lane intrusion by tree');
   if(z!==zz)moved++;
});
assert(moved>146);
console.log(moved,'trees clear of traffic,',traced,'axle centres within',worstAxle.toFixed(4),'m of grade');
assert(worstAxle<.021);
