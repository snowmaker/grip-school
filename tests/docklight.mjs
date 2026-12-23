import {packaged} from './packaged.mjs';
// Check the actual vertices against each surveyed slip and the baked light
// against its draw order. Corrupt payloads must leave the fallback untouched.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {stage} from './stage.mjs';
const {wharfParts,harbourRoster,marina,finishQuays,harbourMat,saltPaint}=
 stage('wharfParts,harbourRoster,marina,finishQuays,harbourMat,saltPaint');
const {surfaces}=JSON.parse(readFileSync('data/fleet.json'));
const entry=surfaces.find(x=>x.id==='docklight');
const bytes=gunzipSync(readFileSync(packaged(entry.path)));
const boats=wharfParts.find(o=>o.name==='Boats in the basin');
const {position:p}=boats.geometry.attributes;
assert.equal(harbourRoster.length,marina.craft.length);
assert.equal(new Set(harbourRoster.map(o=>o.type)).size,5);
let count=0,greatest=0;
for(const [i,{start,end}]of harbourRoster.entries()){
   const [x,z,a,len,beam]=marina.craft[i],co=Math.cos(a),si=Math.sin(a);
   assert(end>start);
   for(let v=start/3;v<end/3;v++){
      const dx=p.getX(v)-x,dz=p.getZ(v)-z;
      const w=co*dx-si*dz,l=si*dx+co*dz;
      greatest=Math.max(greatest,Math.abs(w)-beam*.5,Math.abs(l)-len*.5);
      count++;
   }
}
assert.equal(count,p.count);
assert(greatest<.055,'boat extends outside berth by '+greatest+' m');
assert.equal(harbourMat.map,saltPaint);
const sample=()=>wharfParts.map(({geometry:g})=>g.attributes.color.getX(7));
let before=sample();
const bad=Buffer.from(bytes);bad[8+4*(wharfParts.length-1)]^=1;
assert.throws(()=>finishQuays(bad),/Invalid/);
assert.deepEqual(before,sample());
finishQuays(bytes);
let after=sample();assert.notDeepEqual(before,after);
finishQuays(bytes);assert.deepEqual(after,sample(),'light applied twice');
let n=0;
for(const part of wharfParts){
 const {uv,color}=part.geometry.attributes;
 assert.equal(uv.count,color.count);
 for(let i=0;i<uv.count;i++)assert(Number.isFinite(uv.getX(i)+uv.getY(i)+color.getX(i)));
 n+=uv.count;
}
console.log(wharfParts.length,'meshes,',n,'baked vertices,',count,'moored vertices, max overhang',greatest.toFixed(4),'m');
