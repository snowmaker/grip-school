// Reproduce both integer shader mismatches without depending on an available
// hardware device. Include a cached, interleaved stream with no widened joints.
import assert from 'node:assert/strict';
import {localGame} from './local-game.mjs';
const {glue:g}=localGame({expose:'THREE,wardrobe,stageCompany,recoverSkins,perf'});
const T=g.THREE;
const unit=new T.BufferGeometry();
const a=new T.InterleavedBuffer(new Uint32Array([119,120,1,0,0,0,96,95,0,1,0,0]),6);
unit.setAttribute('skinWeight',new T.InterleavedBufferAttribute(a,4,2));
unit.setAttribute('skinIndex',new T.Uint16BufferAttribute([2,0,0,0,0,5,0,0],4));
g.wardrobe.set('unmounted',{geometry:unit});
const geo=new T.BufferGeometry();
geo.setAttribute('skinIndex',new T.Uint32BufferAttribute([2,0,0,0,0,3,7,0],4));
geo.setAttribute('skinWeight',new T.Uint32BufferAttribute([1,0,0,0,0,1,0,0],4));
const mesh=new T.Mesh(geo);
g.stageCompany.set('parked',[null,{root:mesh}]);
const seen=new Set();
let samples=0;
g.scene.traverse(o=>{
   const geo=o.geometry;
   if(!geo?.attributes.skinWeight||seen.has(geo))return;
   seen.add(geo);
   const w=geo.attributes.skinWeight;
   for(let i=0;i<w.count;i+=47){
      assert(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<.0001);
      samples++;
   }
   for(const key of ['skinIndex','skinWeight']){
      const a=geo.attributes[key];
      if(!a.normalized&&a.array.BYTES_PER_ELEMENT<4)a.array=Uint32Array.from(a.array);
   }
});
assert(samples>400);
g.recoverSkins();
for(const geo of [...seen,mesh.geometry,unit]){
   for(const key of ['skinIndex','skinWeight']){
      const a=geo.attributes[key];
      assert(a.array.BYTES_PER_ELEMENT<=2||a.array instanceof Float32Array);
   }
}
assert.deepEqual([...unit.attributes.skinWeight.array],[1,0,0,0,0,1,0,0]);
assert.deepEqual([...mesh.geometry.attributes.skinWeight.array],[1,0,0,0,0,1,0,0]);
assert.deepEqual([...mesh.geometry.attributes.skinIndex.array],[2,0,0,0,0,3,7,0]);
assert(g.perf.reboundWeights>=2&&g.perf.reboundSkins>0);
console.log(samples,'normalized samples on',seen.size,'skins.',g.perf.reboundSkins,'joints and',g.perf.reboundWeights,'weight buffers restored.');
g.recoverSkins();
assert.equal(g.perf.reboundSkins+g.perf.reboundWeights,0);
