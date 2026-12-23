import {packaged} from './packaged.mjs';
// Compare encoded projected visibility at known water and vessel samples.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const {wharf:w}=JSON.parse(readFileSync('data/bay.json'));
const e=JSON.parse(readFileSync('data/fleet.json')).surfaces.find(s=>s.id==='basin');
const map=gunzipSync(readFileSync(packaged(e.path)));
assert.equal(map.length,1728*896*4);
const rgba=([x,z])=>{
  const pixel=4*(Math.floor((x+1320)*1.6)+1728*Math.floor((z+3220)*1.6));
  return Array.from(map.subarray(pixel,pixel+4));
};
const test=(a,b)=>assert(a,b);
for(const p of [[-1007,-2926],[-921,-2844],[-1005,-3213],[-795,-3188]]){
  assert.deepEqual(rgba(p),[0,0,0,0]);
}
for(const p of [w.ferry,w.schooner,...w.craft]){
 const [occlusion,top,lower,upper]=rgba(p);
 test(occlusion>124&&top>3&&upper&&lower,'mooring at '+p.slice(0,2)+' has '+rgba(p));
}
assert(rgba(w.ferry)[1]>=90);
let shadow=0,high=0;
for(let i=0;i<map.length;i+=4){
   if(map[i]&&!map[i+1])shadow++;
   if(map[i+1]>54)high++;
}
assert(shadow>130000&&high>12000);
console.log(w.craft.length+2,'hull samples,',shadow,'occluded pixels off mesh,',high,'samples above 10.8 m');
