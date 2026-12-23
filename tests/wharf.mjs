// Validate the clearances from the actual delivered file, independent of the
// Python build-time fitting pass. Keep mast and hull coordinates in the
// same frame as the camera and watch for accidental intersections.
import assert from 'node:assert/strict';
import {stage} from './stage.mjs';
const {marina:m,mooredDraws,unpack,bayGroup}=stage('marina,mooredDraws,unpack,bayGroup');
const hulls=[...m.craft,[...m.schooner,90,15.6],[...m.ferry,71,19.8]];
assert.equal(m.craft.length,42);
assert.equal(m.slips.length,41);
assert.equal(Object.keys(m.decks).length,5);
assert.equal(mooredDraws.length,8);
let faces=0;
for(const node of mooredDraws){
  assert.equal(node.parent,bayGroup);
  const {attributes:{position:p},index}=node.geometry;
  faces+=index.count/3;
  let min=Infinity,max=-Infinity;
  for(let k=0;k<p.count;k++){
    const y=p.getY(k);
    assert(Number.isFinite(p.getX(k)+y+p.getZ(k)));
    min=Math.min(min,y);max=Math.max(max,y);
  }
  assert(min<0&&max>1.7,node.name);
}
function box([x,z,a,len,width]){
 const c=Math.cos(a),s=Math.sin(a);
 return [[1,1],[-1,1],[-1,-1],[1,-1]].map(([u,v])=>[x+.5*(width*u*c+len*v*s),z+.5*(len*v*c-width*u*s)]);
}
// A single separating axis suffices for convex hulls and segments.
function separate(a,b,padding=0){
 for(const ring of [a,b]){
    for(let i=0;i<ring.length;i++){
       const p=ring[i],q=ring[(i+1)%ring.length];
       const dx=q[1]-p[1],dz=p[0]-q[0];
       const project=([x,z])=>x*dx+z*dz;
       const u=a.map(project),v=b.map(project);
       const gap=padding*Math.hypot(dx,dz);
       if(Math.min(...u)>Math.max(...v)+gap||Math.min(...v)>Math.max(...u)+gap)return true;
    }
 }
 return false;
}
const solids=m.slips.map(([w,p])=>[w,unpack(p)]).concat(Object.values(m.decks).map(p=>[0,unpack(p)]));
let probes=0;
for(let i=0;i<hulls.length;i++){
 const a=box(hulls[i]);
 for(const v of a)assert(v[1]>-3100&&v[1]<-2790);
 for(let j=i+1;j<hulls.length;j++){
   assert(separate(a,box(hulls[j])),i+' overlaps '+j);
   probes++;
 }
 for(const [w,path] of solids){
   for(let j=1;j<path.length;j++){
      if(path[j][0]===path[j-1][0]&&path[j][1]===path[j-1][1])continue;
      assert(separate(a,[path[j-1],path[j]],.5*w),i+' against '+path[j]);
      probes++;
   }
 }
}
console.log(m.craft.length,'small craft plus two museum ships.',probes,'dock and boat clearance checks.',faces,'triangles in',mooredDraws.length,'draws.');
