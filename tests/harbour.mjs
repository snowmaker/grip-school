import assert from 'node:assert/strict';
import {stage} from './stage.mjs';
const {ships,sails,updateHarbour,courseX}=stage('ships,sails,updateHarbour,courseX');
const craft=[...ships,...sails];
assert.equal(ships.length,12);
assert.equal(sails.length,28);
const take=t=>{
 updateHarbour(t);
 return craft.map(({boat})=>[...boat.position.toArray(),...boat.quaternion.toArray()]);
};
const settled=take(63.11);
for(const [i,t] of [0,81,413,912.238,1942,4.1,80].entries()){
 const a=take(t),b=take(t+.01);
 for(let j=0;j<craft.length;j++){
   const {boat,wake,phase,speed,len}=craft[j];
   const [x,y,z]=b[j];
   assert(Number.isFinite(x+y+z+phase)&&Math.abs(y)<.25);
   assert(Math.abs((x-a[j][0])*100-speed)<.001,'incorrect velocity');
   assert(Math.sign(-Math.sin(boat.rotation.y))===Math.sign(speed));
   if(wake){
     assert.equal(wake.position.x,x);assert.equal(wake.position.z,z);
     assert.equal(wake.rotation.y,boat.rotation.y);
     assert.equal(wake.scale.x,len/66);
   }
   assert(z< -3150&&Math.abs(z+4808)>263,'dock or island in lane');
   for(let k=0;k<j;k++){
     const dist=Math.hypot(b[k][0]-x,b[k][2]-z);
     assert(dist>23,'crowded fairway');
   }
 }
}
assert.deepEqual(take(63.11),settled,'a seek changed the bay');
let worst=0,quiet=0;
for(let t=0;t<1800;t++){
 const visible=craft.filter(r=>r.z>-4525&&Math.abs(courseX(r,t)+656)<Math.abs(r.z+2110)*.094);
 quiet=visible.length?0:quiet+1;worst=Math.max(worst,quiet);
}
console.log('Bay traffic',craft.length,'boats, repeatable after seeking. Longest quiet interval near centre in 30 min',worst,'s.');
assert(worst<75);
