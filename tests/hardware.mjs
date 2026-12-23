// Short, bounded Chrome performance probe on a GPU-backed X display.
// Run inside scripts/one-browser.sh. The server only serves the game.
// Env CHROME provides a system executable and NVIDIA=1 selects native Vulkan.
import {chromium}from 'playwright-core';
import {createServer} from 'node:http';
import {createReadStream,statSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost/').pathname;
 const file='web'+path;
 if(!/^\/(index\.html|assets\/[a-z0-9_.\/-]+)$/i.test(path)||path.includes('..')||!statSync(file,{throwIfNoEntry:false})?.isFile()){
   res.writeHead(404);res.end();return;
 }
 const mime={html:'text/html; charset=utf-8',js:'application/javascript',wasm:'application/wasm',glb:'model/gltf-binary'};
 res.writeHead(200,{'Content-Type':mime[path.split('.').pop()]||'application/octet-stream','Content-Length':statSync(file).size});
 createReadStream(file).pipe(res);
});
const tag=process.argv[2]||'hardware',renderer=process.argv[3]||'auto',modes=(process.argv[4]||'auto').split(',');
const drive=(process.argv[5]||'market,crest').split(',');
const width=+(process.env.W||2560),height=Math.round(width*9/16);
const capture='shots/'+tag;
const gallery=process.env.GALLERY==='1',loss=gallery&&process.env.LOSS==='1';
const hash=createHash('sha256').update(readFileSync('web/index.html')).digest('hex').slice(0,16);
const sampleMs=+(process.env.SAMPLE||2400);
const flags=['--enable-gpu','--ignore-gpu-blocklist','--disable-dev-shm-usage','--disable-background-networking','--mute-audio'];
if(process.env.NVIDIA==='1')flags.push('--enable-unsafe-webgpu','--use-gl=angle','--use-angle=vulkan','--use-vulkan=native','--enable-features=Vulkan','--disable-vulkan-surface');
if(process.env.UNCAP==='1')flags.push('--disable-frame-rate-limit','--disable-gpu-vsync');
mkdirSync(capture,{recursive:true});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROME||undefined,headless:false,args:flags});
 const tab=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
 const cdp=await browser.newBrowserCDPSession();
 const {gpu}=await cdp.send('SystemInfo.getInfo');
 const board=gpu.auxAttributes.glRenderer;
 console.log(browser.version(),board,hash,width,height,process.env.UNCAP==='1'?'unlocked':'regular');
 const errors=new Set(),warnings=new Set();
 tab.on('pageerror',e=>{console.error('Page exception',e.message.slice(0,298));errors.add(e.message)});
 tab.on('console',e=>{
    if(e.type()==='error'){errors.add(e.text().slice(0,228));if(errors.size<4)console.error('Console',e.text().slice(0,228));}
    if(e.type()==='warning'&&warnings.size<10)warnings.add(e.text().slice(0,153));
 });
 tab.on('request',q=>{if(!q.url().startsWith(base+'/')&&!/^(blob:|data:)/.test(q.url()))errors.add('external request')});
 await tab.addInitScript(()=>{
    localStorage.setItem('grip_options',JSON.stringify({voice:false,sound:false}));
    if(typeof GPUAdapter==='function'){
       const getDevice=GPUAdapter.prototype.requestDevice;
       GPUAdapter.prototype.requestDevice=async function(...args){
          const d=await getDevice.apply(this,args);window.performanceQueue=d.queue;return d;
       };
    }
    const raf=window.requestAnimationFrame.bind(window);
    window.frameCost=[];
    window.requestAnimationFrame=fn=>raf(t=>{
       const start=performance.now();
       try{return fn(t);}
       finally{if(performance.now()-start>.27)frameCost.push(performance.now()-start);}
    });
 });
 if(gallery)await tab.addInitScript(()=>{
    const raf=requestAnimationFrame;
    let queue=[],stamp;
    window.requestAnimationFrame=fn=>queue.push(fn);
    window.tick=async dt=>{
       stamp=(stamp||performance.now())+dt*1000;
       const frames=queue;queue=[];
       for(const fn of frames)fn(stamp);
       await new Promise(k=>raf(()=>raf(k)));
    };
 });
 await tab.goto(base+'/index.html?renderer='+renderer+'&quality='+modes[0]+(loss?'&diagnostics=1':''),{waitUntil:'load',timeout:30000});
 await tab.waitForFunction(()=>typeof window.__sim==='function',null,{timeout:25000,polling:50});
 const load=await tab.evaluate(async()=>{
    await __ready;
    if(window.tick)await tick(.016);
    while(!__fleet().firstFrameMs)await new Promise(requestAnimationFrame);
    const f=__fleet(),p=__perf();
    const adapter=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'});
    const info=adapter?.info;
    return {gpu:info?.vendor,architecture:info?.architecture,software:info?.isFallbackAdapter,renderer:p.backend,now:Math.round(performance.now()),
      city:f.geometryMs,first:f.firstFrameMs,submitted:f.submittedMs,ready:f.interactiveMs,all:f.loadMs,issues:f.issues,cab:f.cab,lod:f.lod};
 });
 console.log('Start',JSON.stringify(load));
 assert(!/llvmpipe|swiftshader/i.test(board));
 if(load.renderer==='WebGPU')assert.equal(load.software,false);
 if(renderer!=='auto')assert.equal(load.renderer.toLowerCase(),renderer);
 assert.equal(load.cab,'car27');assert.equal(load.lod,0);
 assert.deepEqual(load.issues,[]);
 const results=[];
 if(gallery){
    const {setupPose,standard}=await import('./poses.mjs');
    await tab.addScriptTag({content:'window.setupPose='+setupPose.toString()+';'});
    await tab.evaluate(()=>document.fonts.ready);
    const scenes=drive.flatMap(v=>v==='standard'?standard:v);
    for(const pose of scenes){
       const stat=await tab.evaluate(async name=>{
          setupPose(name);
          await tick(.016);
          return __perf();
       },pose);
       console.log(pose,stat.mainTriangles,stat.mainCalls,stat.backend,stat.post);
       if(stat.postFailure||stat.backend!==load.renderer)throw Error('Graphics fallback during '+pose+' '+(stat.deviceFallback||stat.postFailure));
       await tab.screenshot({path:capture+'/'+pose+'.jpg',type:'jpeg',quality:95,animations:'disabled',timeout:15000});
       results.push({scene:pose,...stat});
    }
    if(loss){
       assert.equal(load.renderer,'WebGPU');
       const before=await tab.evaluate(()=>{
          __grip.pause(true);
          const {lesson,s,v,grip,score}=__state();
          __loseDevice();
          return {lesson,s,v,grip,score};
       });
       await tab.waitForFunction(()=>__perf().deviceFallback,null,{timeout:14000,polling:100});
       const full=await tab.evaluate(async()=>{
          __grip.pause(false);
          const {lesson,s,v,grip,score}=__state();
          await tick(.016);
          const gl=document.querySelector('#view canvas').getContext('webgl2');
          return {after:{lesson,s,v,grip,score},gl:gl.getError(),people:__crew().length,stats:__perf()};
       });
       assert.deepEqual(full.after,before);
       assert.equal(full.gl,0);
       assert.equal(full.stats.backend,'WebGL2');
       assert(full.people>1&&full.stats.reboundSkins>0&&!full.stats.postFailure);
       console.log('Recovered',JSON.stringify(before),full.stats.reboundSkins,full.people,full.gl);
       await tab.screenshot({path:capture+'/recovered.jpg',type:'jpeg',quality:95,animations:'disabled',timeout:15000});
       results.push({scene:'recovered',...full.stats,unchanged:before,actors:full.people});
    }
 }else for(const mode of modes)for(const scene of drive){
    const d=await tab.evaluate(async({mode,scene,sampleMs})=>{
       const pause=()=>new Promise(r=>requestAnimationFrame(()=>r(performance.now())));
       if(__perf().graphics!==mode)__quality(mode);
       const {ST}=__grip;
       const [id,at,idx]={
          market:[1,13,0],crest:[4,ST.Lombard+6,1],
          fog:[5,ST.Broadway-64,0],exam:['EX',ST.Bush+12,1],
          shift:['SHIFT',ST.Lombard+6,0]
       }[scene];
       __lesson(id);
       const S=__grip.S;
       const i=scene==='shift'?__grip.L.stops.findIndex(p=>p.s>at):idx;
       Object.assign(S,{s:at,t:55,boardT:0,cleared:true,dwelling:false,state:'running',stopIdx:i,grip:1,v:4.247,lastV:4.247,bitten:true,locked:true,bells:2,bayAt:52});
       if(scene==='crest'||scene==='shift')__grip.keys[' ']=true;
       // Do not charge a lesson transition or its first shader compilation to
       // sustained movement. Report both the switch delay and travel distance.
       const switched=performance.now();
       await pause();await pause();
       const switchMs=Math.round(performance.now()-switched);
       const warm=performance.now();
       while(performance.now()-warm<1180)await pause();
       const drain=async()=>{
          if(__perf().backend==='WebGPU')await window.performanceQueue.onSubmittedWorkDone();
          else{
             const g=document.querySelector('#view canvas').getContext('webgl2');
             g.readPixels(1,1,1,1,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4));
          }
       };
       await drain();
       frameCost.length=0;
       const intervals=[],before=__perf(),start=performance.now(),from=S.s;
       let last=start;
       while(last-start<sampleMs){
          const now=await pause();
          intervals.push(now-last);last=now;
       }
       const p=__perf();
       const frames=p.frames-before.frames,travel=+(S.s-from).toFixed(1);
       const cpu=frameCost.slice().sort((a,b)=>a-b);
       await drain();
       const span=performance.now()-start;
       intervals.sort((a,b)=>a-b);
       const perc=t=>+intervals[Math.min(intervals.length-1,Math.floor(intervals.length*t))].toFixed(2);
       return {scene,mode,n:frames,ms:Math.round(span),fps:+(frames*1000/span).toFixed(2),
          fence:+(span-last+start).toFixed(2),cpu50:+cpu[Math.floor(cpu.length*.5)]?.toFixed(2),cpu95:+cpu[Math.floor(cpu.length*.95)]?.toFixed(2),
          p50:perc(.5),p95:perc(.95),max:perc(1),switchMs,travel,stop:S.done,
          graphics:p.graphics,viewport:p.viewport,level:p.level,backend:p.backend,tris:p.mainTriangles,draws:p.mainCalls,post:p.post,fail:p.postFailure};
    },{mode,scene,sampleMs});
    console.log('Measure',JSON.stringify(d));results.push(d);
    if(process.env.NO_PHOTOS!=='1')await tab.screenshot({type:'jpeg',path:capture+'/'+mode+'-'+scene+'.jpg',quality:94,timeout:8000});
    assert(d.n>2&&d.travel>1.7&&!d.stop&&!d.fail&&d.tris>75000);
 }
 if(warnings.size)console.log('Warnings',JSON.stringify([...warnings]).slice(0,1024));
 writeFileSync(capture+'/performance.json',JSON.stringify({hash,browser:browser.version(),board,width,height,flags,sampleMs,load,results,errors:[...errors],warnings:[...warnings]},null,2));
 assert.deepEqual([...errors],[]);
}finally{await browser?.close();server.close()}
