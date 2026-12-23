// Exercise the real WebGL2 context, including an OS-style suspend while driving.
// A machine that also exposes WebGPU should exercise the GL backend too.
process.env.GRIP_URL ||= 'http://127.0.0.1:8789/index.html?renderer=webgl2';
const {usingBrowser,URL}=await import('./browser.mjs');
import assert from 'node:assert/strict';
await usingBrowser(async(page,browser)=>{
 const results=await page.evaluate(async()=>{
   const seen=()=>!document.querySelector('#station').classList.contains('hide');
   const canvas=document.querySelector('#view canvas');
   const gl=canvas.getContext('webgl2');
   const before=seen();
   await tick();
   const after=seen();
   __lesson(1);
   __sim(2);await tick();const driving=__perf();
   const beforeLoss=gl.getError();
   const ext=gl.getExtension('WEBGL_lose_context');
   if(!ext)return {before,after,driving};
   const lost=new Promise(done=>canvas.addEventListener('webglcontextlost',done,{once:true}));
   const restored=new Promise(done=>canvas.addEventListener('webglcontextrestored',done,{once:true}));
   const t=__state().t;
   ext.loseContext();await lost;
   const paused=seen()&&__state().paused;
   await tick();
   await new Promise(resolve=>setTimeout(resolve,100));ext.restoreContext();
   await restored;const restoreError=gl.getError();await tick();
   const resumed=!seen()&&__state().paused&&__state().t===t;
   const buf=new Uint8Array(4*16*16);
   gl.readPixels(312,172,16,16,gl.RGBA,gl.UNSIGNED_BYTE,buf);
   const colors=new Set(new Uint32Array(buf.buffer)).size;
   return {before,after,driving,paused,resumed,colors,error:gl.getError(),restoreError,beforeLoss,afterLoss:__perf()};
 });
 assert(results.before&&!results.after);
 assert(results.driving.calls>30&&results.driving.triangles>50000);
 if('paused' in results){
   assert(results.paused&&results.resumed);
   assert(results.colors>7,'blank after context restored?');
   assert.equal(results.beforeLoss,0,'GL error before context loss');
   assert.equal(results.restoreError,0,'GL error restoring the renderer');
   assert.equal(results.error,0,'GL error on first restored frame');
   assert.equal(results.afterLoss.post,results.driving.post);
   assert(!results.afterLoss.postFailure);
   console.log('Context lost and restored · retained the paused lesson ·',results.colors,'sample colours');
 }else console.log('WebGL_lose_context unavailable');
 console.log('Real draw ·',results.driving.triangles,'triangles ·',results.driving.calls,'draw calls');
 const noGL=await browser.newPage({viewport:{width:680,height:335}});
 try{
   await noGL.addInitScript(()=>{
     const original=HTMLCanvasElement.prototype.getContext;
     HTMLCanvasElement.prototype.getContext=function(type,...rest){
         return type.startsWith('webgl')?null:original.call(this,type,...rest);
     };
   });
   await noGL.goto(URL);
   await noGL.locator('#loading').filter({hasText:/needs (WebGPU or )?WebGL 2/}).waitFor();
   assert(await noGL.locator('#station').isVisible());
   console.log('Clear fallback if WebGL 2 is disabled ✓');
 }finally{await noGL.close();}
},{width:960,height:540,freeze:true,snapshot:process.env.SNAPSHOT_FILE||null});
