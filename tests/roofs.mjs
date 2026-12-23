// Service boxes, trim and flues stay within the actual rotated survey ring.
// Use the original world coordinates for the check, independently of the fit.
import {stage} from './stage.mjs';
import assert from 'node:assert/strict';
const {ART,blockLots,roofLayout,roofClear,dressRoof,Batch}=stage('roofLayout,roofClear,dressRoof,Batch');
const U=[[0,0],[10,0],[10,10],[5.7,10],[5.7,5.13],[5.51,5.13],[5.51,10],[0,10]];
assert.equal(roofClear(U,4.5,5.8,3.1,2.9),false);
assert.equal(roofClear(U,4.5,3.1,3.1,1.6),true);
for(const p of [[5.2,11,1,1],[.1,.1,1,1],[28,92,1,1]])assert(!roofClear(U,...p));
function contains(a,x,y){
 let n=0;
 for(let i=0;i<a.length;i++){
    const [X,Y]=a[i],[u,v]=a[(i+1)%a.length];
    if((X<=x&&x<u||u<=x&&x<X)&&Y+(x-X)/(u-X)*(v-Y)>y)n++;
 }
 return n%2===1;
}
const counts={},colours=new Set();
let probes=0,live=0,mapped=0;
for(const lot of blockLots){
 if(lot.id===262741028||lot.id===262741037)continue;
 const {services,rx,rz}=roofLayout(lot),{centroid,top}=lot;
 if(services.length)live++;
 assert(Math.abs(rx*rx+rz*rz-1)<.00001);
 const b=new Batch();
 dressRoof(lot,b);
 const [x0,y0,x1,y1]=ART.boxes.rolled;
 for(let k=0;k<b.count;k++){
    const u=b.tex[k*2],v=b.tex[k*2+1];
    if(Math.abs(b.xyz[k*3+1]-top)>1e-5)break;
    assert(u>x0-1e-5&&u<x1+1e-5&&v>y0-1e-5&&v<y1+1e-5,'texel crosses its atlas rectangle '+lot.footprint);
    colours.add(b.rgb[k*3]);mapped++;
 }
 for(const q of services){
    counts[q.type]=(counts[q.type]||0)+1;
    for(const c of services){
       if(c===q)continue;
       assert(Math.abs(c.x-q.x)>(c.w+q.w)/2+.698||Math.abs(c.z-q.z)>(c.span+q.span)/2+.698);
    }
    const w=q.w*.5+.252,h=q.span*.5+.252;
    for(let k=0;k<=10;k++)for(const side of [-1,1])for(const parallel of [0,1]){
       const a=(k-5)*.2;
       const x=q.x+w*(parallel?a:side),z=q.z+h*(parallel?side:a);
       assert(contains(lot.points,centroid[0]+x*rx-z*rz,centroid[1]+x*rz+z*rx),lot.footprint+' overhang');
       probes++;
    }
 }
}
console.log(live,'equipped roofs',counts,probes,'samples',mapped,'projected vertices',colours.size,'finishes');
assert(live>1300&&mapped>23000&&colours.size>=10);
assert(Object.values(counts).length===5&&Math.min(...Object.values(counts))>100);
