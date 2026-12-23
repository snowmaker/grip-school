// Test both backends, including an in-flight real GPU device loss. Run with
// scripts/one-browser.sh, even for the software Vulkan adapter.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {setupPose} from './poses.mjs';
process.env.TEST_WEBGPU='1';
const {usingBrowser}=await import('./browser.mjs');
const snapshot=process.env.SNAPSHOT_FILE||null;
const dir='shots/'+(process.env.TEST_ALBUM||'device');
mkdirSync(dir,{recursive:true});
const width=+process.env.W||816,height=Math.round(width*9/16);
await usingBrowser(async page=>{
 const graphicsWarnings=[];
 page.on('console',m=>{
    if(/GL_INVALID_|vertex shader input type|WebGL: (INVALID|OUT_OF_MEMORY)/i.test(m.text()))graphicsWarnings.push(m.text().slice(0,240));
 });
 await page.addScriptTag({content:'window.setupPose='+setupPose.toString()+';'});
 const step=async(name,pose,count=1)=>{
    const info=await page.evaluate(async({pose,count})=>{
       if(pose)setupPose(pose);
       for(let i=0;i<count;i++)await tick(.016);
       return {perf:__perf(),file:__fleet().cab,actors:__crew().length};
    },{pose,count});
    const photo=await page.screenshot({path:dir+'/'+name+'.jpg',type:'jpeg',quality:92,timeout:180000});
    const sample=createCanvas(48,27),p=sample.getContext('2d');
    p.drawImage(await loadImage(photo),0,0,48,27);
    const px=p.getImageData(9,8,30,11).data;
    const grey=Array.from({length:px.length/4},(_,i)=>.21*px[i*4]+.72*px[i*4+1]+.07*px[i*4+2]);
    const avg=grey.reduce((a,b)=>a+b)/grey.length;
    const spread=grey.reduce((s,v)=>s+(v-avg)**2,0)/grey.length;
    const {perf}=info;
    console.log(name,perf.backend,perf.post,Math.round(avg),Math.round(spread),perf.mainTriangles,perf.mainCalls,perf.temporal,info.actors,perf.deviceFallback||'');
    assert(avg>20&&avg<240&&spread>120,'missing or blank scene');
    assert.equal(info.file,'car27');assert(perf.mainTriangles>30000);
    assert.equal(perf.backend,name==='recovered'?'WebGL2':'WebGPU');
    if(name==='recovered')assert(perf.deviceFallback);
    else assert(!perf.deviceFallback);
    return perf;
 };
 const m=await step('market','market',2);assert(m.temporal>=2);
 const c=await step('hyde-crest-cab','hyde-crest-cab');assert.equal(c.temporal,1);
 const w=await step('puddles','puddles');assert.match(w.post,/SSR/);
 const h=await step('hands-start','hands-start');assert(h.focus>.5);
 await page.evaluate(()=>__quality('fast'));
 const f=await step('performance','powell');assert.equal(f.post,'Direct');
 await page.evaluate(()=>__quality('auto'));
 await step('auto','crest');
 const before=await page.evaluate(()=>{
    __grip.pause(true);
    const {lesson,s,v,grip,score}=__state();
    __loseDevice();
    return {lesson,s,v,grip,score};
 });
 await page.waitForFunction(()=>!!__perf().deviceFallback,null,{polling:100,timeout:45000});
 const after=await page.evaluate(()=>{
    __grip.pause(false);
    const {lesson,s,v,grip,score}=__state();
    return {lesson,s,v,grip,score};
 });
 assert.deepEqual(after,before);
 const restored=await step('recovered',null);
 // A full draw count is possible even when the drivers drop the skin
 // attributes. Check the pixels without the controls over them.
 const detail=await page.evaluate(()=>{
    const src=document.querySelector('#view canvas');
    const gl=src.getContext('webgl2');
    const flat=document.createElement('canvas');flat.width=160;flat.height=90;
    const g=flat.getContext('2d');g.drawImage(src,0,0,160,90);
    const blue=(x,y,w,h)=>{
       const pixels=g.getImageData(x,y,w,h).data;
       let n=0;
       for(let i=0;i<pixels.length;i+=4)
          if(pixels[i+2]>pixels[i]*1.46&&pixels[i+2]>pixels[i+1]*1.07)n++;
       return n/(w*h);
    };
    return {error:gl.getError(),sleeve:blue(62,63,14,20),coat:blue(4,51,16,25),people:__crew().length};
 });
 console.log('Recovery pixels',detail,'converted skin streams',restored.reboundSkins);
 assert.equal(detail.error,0);
 assert.deepEqual(graphicsWarnings,[]);
 assert(detail.people>=5&&detail.sleeve>.18&&detail.coat>.1,'driver or riders missing after fallback');
 console.log('Device interruption recovered in the same lesson at',after.s,'metres.');
},{width,height,freeze:true,snapshot});
