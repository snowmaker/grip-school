// Count actual typed arrays and renderer allocations across repeated road
// swaps in ANGLE. This is a regression test, not a device memory reading.
import {roadRenderer} from './phone-graphics.mjs';
import assert from 'node:assert/strict';
const {gl,m}=await roadRenderer(375,526);
const traces=[],mb=n=>+(n/1048576).toFixed(2);
try{
 for(let lap=0;lap<3;lap++){
    const cells=[];
    for(const {id} of m.rides){
       for(const seed of id==='L6'?[0,1]:[0]){
          m.startPocket(id,seed);m.applyTier();await m.prepareRoute();m.frame();
          const {geometries,textures}=m.r.info.memory;
          const raw=new Set();
          m.scene.traverse(o=>{
             if(o.geometry){
                for(const attrib of Object.values(o.geometry.attributes))raw.add(attrib.array.buffer);
                if(o.geometry.index)raw.add(o.geometry.index.array.buffer);
             }
          });
          const used=Array.from(raw).reduce((sum,a)=>sum+a.byteLength,0);
          const sample={id,seed,buffers:mb(used),textures,geometries,draws:m.phonePerf.draws,triangles:m.phonePerf.triangles};
          cells.push(sample);
          assert.equal(gl.getError(),0);
          assert(textures<=3&&used<24*1048576);
          assert(m.phonePerf.draws<120&&m.phonePerf.triangles<160000,JSON.stringify(sample));
       }
    }
    traces.push(cells);
    const max=k=>Math.max(...cells.map(r=>r[k]));
    console.log('Lap',lap+1, '· maxima',max('textures'),'textures,',max('geometries'),'resident geometries,',max('buffers'),'MiB of attribute/index arrays,',max('draws'),'draws,',max('triangles'),'triangles');
 }
 assert.deepEqual(traces[2],traces[1]);
 // Exercise the same release path against a live GL, separately from
 // actual WEBGL_lose_context events in the two browser engines.
 m.startPocket('L4',0);m.applyTier();await m.prepareRoute();m.frame();
 const expected={...m.r.info.memory};
 for(let n=0;n<3;n++){
    m.forgetGlResources();
    assert.deepEqual(m.r.info.memory,{geometries:0,textures:0});
    m.frame();assert.equal(gl.getError(),0);
    assert.deepEqual(m.r.info.memory,expected);
 }
 console.log('All geometry and texture registrations cleared and re-created three times. ✓');
 for(const r of traces.at(-1))console.log(r.id,r.seed,r.geometries,r.buffers,r.draws,r.triangles);
 console.log('Eight rides, both street hazards, 27 starts plus a recovery probe. Identical resource counts on laps two and three. ✓');
}finally{gl.close();}
