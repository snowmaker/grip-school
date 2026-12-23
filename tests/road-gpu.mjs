// Extra release check. Run through scripts/one-browser.sh. The browser
// exercises the new signal and cast, then loses WebGPU during a driver's wave.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {setupPose} from './poses.mjs';
import {drive} from './pilot.mjs';
import {readPanel,delayedReader} from './read-panel.mjs';
import {loadImage,createCanvas} from '@napi-rs/canvas';
process.env.TEST_WEBGPU='1';
const {usingBrowser}=await import('./browser.mjs');
const dir='shots/'+(process.env.TEST_ALBUM||'road-gpu');
const width=+process.env.W||1088,height=Math.round(width*9/16);
mkdirSync(dir,{recursive:true});
await usingBrowser(async page=>{
 const warnings=[];
 page.on('console',msg=>{
    if(/GL_INVALID_|vertex shader input type|WebGL: (INVALID|OUT_OF_MEMORY)/i.test(msg.text()))warnings.push(msg.text().slice(0,240));
 });
 await page.addScriptTag({content:[setupPose,drive,readPanel,delayedReader].map(fn=>'window.'+fn.name+'='+fn.toString()+';').join('\n')});
 const trace=()=>page.evaluate(()=>{
    const {lesson,s,t,seed,v,grip,wheel,score,roadStep,events,roadLog,signalLog}=__state();
    return {lesson,s,t,seed,v,grip,wheel,score,roadStep,events,roadLog,signalLog};
 });
 async function frame(name,expected,kind,color){
    const stats=await page.evaluate(async name=>{
       if(name!=='recovered')setupPose(name);
       await tick(.016);
       const {backend,mainTriangles,postFailure}=__perf(),state=__state();
       return {backend,mainTriangles,postFailure,kind:state.road?.kind,color:state.road?.color,lesson:state.lesson};
    },name);
    assert.equal(stats.lesson,'L6');
    assert.equal(stats.backend,expected);assert(!stats.postFailure&&stats.mainTriangles>30000);
    assert.equal(stats.kind,kind);
    if(color)assert.equal(stats.color,color);
    const img=await page.screenshot({path:dir+'/'+name+'.jpg',type:'jpeg',quality:94,timeout:120000});
    const c=createCanvas(148,83).getContext('2d');
    c.drawImage(await loadImage(img),0,0,148,83);
    // Compare only the middle of the windscreen, ignoring the opaque HUD.
    const px=c.getImageData(50,15,48,36).data;let mean=0,energy=0;
    for(let i=0;i<px.length;i+=4){
       const v=px[i]*.213+px[i+1]*.715+px[i+2]*.072;
       mean+=v;energy+=v*v;
    }
    mean=mean*4/px.length;
    assert(mean>18&&mean<237&&energy*4/px.length-mean*mean>175);
    console.log(name,stats.backend,stats.kind,color||'',stats.mainTriangles,'triangles');
    return px;
 }
 await frame('red-yellow','WebGPU','signal','yellow');
 await frame('red-cross','WebGPU','signal','red');
 await frame('red-green','WebGPU','truck');
 await frame('block-tourist','WebGPU','tourist');
 const beforePixels=await frame('block-wave','WebGPU','truck');
 await page.evaluate(()=>__grip.pause(true));
 const before=await trace();
 assert.equal(before.roadStep,3);assert.equal(before.roadLog[0].grade,'A');
 await page.evaluate(()=>__loseDevice());
 await page.waitForFunction(()=>!!__perf().deviceFallback,null,{polling:100,timeout:55000});
 assert.deepEqual(await trace(),before);
 await page.evaluate(()=>__grip.pause(false));
 const afterPixels=await frame('recovered','WebGL2','truck');
 let difference=0;
 for(let i=0;i<beforePixels.length;i++)difference+=Math.abs(beforePixels[i]-afterPixels[i]);
 const error=difference/beforePixels.length;
 assert(error<28,'large change in the windscreen after fallback '+error);
 const result=await page.evaluate(()=>{
    __sim(140,drive(__grip));
    const s=__state();
    return {passed:s.passed,grade:s.lessonGrade,log:s.roadLog,clear:s.signalLog.filter(b=>b.kind==='clear').length};
 });
 assert(result.passed&&result.clear===2);
 assert.equal(result.log.length,2);assert(result.log.every(m=>!m.penalty));
 assert.deepEqual(warnings,[]);
 console.log('Retained seed and timed events, mean windscreen pixel difference',error.toFixed(2),'of 255. Finished',result.grade,'with two clearances ✓');
},{width,height,freeze:true});
