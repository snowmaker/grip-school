// Optional local diagnostic. Isolate submission and rendering from the
// emulator's page compositing and screenshots. Still CPU software rendering.
// Run with nice on a lightly loaded host. No timing threshold is a phone FPS.
import {roadRenderer} from './phone-graphics.mjs';
import {strict as assert} from 'node:assert';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const digest=createHash('sha256').update(readFileSync('web/index.html')).digest('hex');
const sample={digest,scope:'Native EGL with ANGLE SwiftShader. Synchronous render, no browser UI or screenshot. Milliseconds, shared CPU.',routes:[]};
const p=(v,percentile)=>+[...v].sort((a,b)=>a-b)[Math.floor(v.length*percentile)].toFixed(2);
for(const [w,h] of [[412,680],[698,1152],[734,343]]){
 const {gl,m}=await roadRenderer(w,h);
 try{
    // A high DPR render stays within the same 840k pixel bound as a phone.
    const {ST}=m;
    for(const [id,start] of [['L4',ST.Lombard-52],['L4',ST.Lombard+4],['L6',ST.Geary-34]]){
       m.startPocket(id,0);m.applyTier();await m.prepareRoute();
       const submit=[],wall=[],items=[],tris=[];
       for(let frame=-2;frame<12;frame++){
          m.t=18+frame/30;m.update(start+frame*.146);
          const t=performance.now();m.frame();const sent=performance.now();
          gl.finish();const complete=performance.now();
          if(frame>=0){
             submit.push(sent-t);wall.push(complete-t);items.push(m.phonePerf.draws);tris.push(m.phonePerf.triangles);
          }
          assert.equal(gl.getError(),0);
       }
       const run={id,start,width:w,height:h,frames:wall.length,maxCalls:Math.max(...items),maxTris:Math.max(...tris),
                  submitMedian:p(submit,.5),completeMedian:p(wall,.5),completeP90:p(wall,.9)};
       sample.routes.push(run);
       console.log(id,w,h,run.maxCalls,run.maxTris,'submit',run.submitMedian,'finish',run.completeMedian,'p90',run.completeP90);
    }
 }finally{gl.close();}
}
if(process.env.BENCH_OUTPUT){
 mkdirSync(process.env.BENCH_OUTPUT,{recursive:true});
 writeFileSync(process.env.BENCH_OUTPUT+'/software.json',JSON.stringify(sample,null,2));
}
