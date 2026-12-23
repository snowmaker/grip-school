// Bounded timing probe for a host without a hardware GPU. Measures real
// drawing and readback on ANGLE. It cannot predict a laptop frame rate.
import assert from 'node:assert/strict';
import {localGame} from './local-game.mjs';
import {mountLocal,mountCast} from './import-local.mjs';
import {localContext} from './native-gl.mjs';
import {setupPose} from './poses.mjs';
import {performance} from 'node:perf_hooks';
const width=+(process.env.W||2560),height=Math.round(width*9/16);
const started=performance.now();
const {window:w,tick,glue:g}=localGame({width,height,context:localContext,expose:'prepareCoach,useCoach,registerActor'});
const built=performance.now();
await mountLocal(g,{decode:true});await mountCast(g,{decode:true,levels:[0,1,2]});
const gl=g.renderer.getContext(),ready=performance.now();
console.log('Setup, ms in simulated DOM',Math.round(built-started),'city and maps',Math.round(ready-built),'models');
const quality=process.env.QUALITY||'high';w.__quality(quality);
const sample=new Uint8Array(4);
const frames=Math.min(12,Math.max(2,+(process.env.FRAMES||4)));
try{
 for(const scene of process.argv.slice(2).length?process.argv.slice(2):['market','crest']){
    setupPose(scene,w);
    const times=[];
    for(let j=0;j<frames;j++){
       const a=performance.now();
       tick(1/60);
       const b=performance.now();
       const [x,y]=w.__perf().viewport;
       gl.readPixels(x>>1,y>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sample);
       gl.finish();
       const c=performance.now();
       assert.equal(gl.getError(),0);
       const P=w.__perf();
       assert(P.mainTriangles>50000&&!P.postFailure);
       console.log(scene,j===0?'first':'moving',quality,x+'x'+y,P.mainTriangles,'triangles',P.mainCalls,'draws',
          Math.round(b-a),'ms to issue',Math.round(c-a),'ms to read',P.post);
       if(j)times.push(c-a);
    }
    const frame=times.reduce((a,b)=>a+b,0)/times.length;
    console.log(scene,times.length,'warm frames',frame.toFixed(1),'ms', (1000/frame).toFixed(2),'fps software, includes readback');
 }
}finally{gl.close();}
