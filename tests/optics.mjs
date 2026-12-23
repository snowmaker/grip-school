// Exercise the actual offscreen colour and depth targets including camera
// cuts, post-processing history, weather change and the direct fallback.
process.env.GRIP_URL ||= 'http://127.0.0.1:8789/index.html?renderer=webgl2';
const {usingBrowser}=await import('./browser.mjs');
import assert from 'node:assert/strict';
await usingBrowser(async page=>{
 const info=await page.evaluate(async()=>{
    const canvas=document.querySelector('#view canvas');
    const read=()=>{
       const flat=document.createElement('canvas');flat.width=64;flat.height=36;
       const ctx=flat.getContext('2d');ctx.drawImage(canvas,0,0,64,36);
       const rgba=ctx.getImageData(0,0,64,36).data;
       const luma=Array.from({length:64*36},(_,i)=>.21*rgba[i*4]+.72*rgba[i*4+1]+.07*rgba[i*4+2]);
       const avg=luma.reduce((a,b)=>a+b)/luma.length;
       return {avg,variance:luma.reduce((n,v)=>n+(v-avg)**2,0)/luma.length};
    };
    const stages=[];
    async function take(label,count=1){
       for(let i=0;i<count;i++)await tick(1/60);
       stages.push({label,...__perf(),...read()});
    }
    __quality('high');__lesson('L1');await take('cab');await take('temporal',3);
    __setCam('hyde-crest-cab');await take('still');
    __setCam(null);__lesson('L5');await take('fog');
    __grip.pause(true);__grip.photo();const menu=document.querySelector('#lens');
    menu.value='crew';menu.onchange({target:menu});await take('portrait');
    __grip.exitPhoto();__lesson('L2');__quality('fast');await take('fast');
    __quality('auto');await take('auto');
    return {stages,stored:JSON.parse(localStorage.getItem('grip_options')).graphics};
 });
 const [c,t,s,w,p,f,a]=info.stages;
 for(const o of info.stages){
    console.log(o.label,o.backend,o.post,Math.round(o.avg),Math.round(o.variance),'temporal frames',o.temporal);
    assert(!o.postFailure,o.postFailure);
    assert(o.mainTriangles>15000&&o.mainCalls>25,'missing world '+o.label);
    assert(o.avg>26&&o.avg<240&&o.variance>195,'blank or clipped '+o.label);
 }
 assert.equal(c.graphics,'high');
 assert.match(c.post,/GTAO/);assert(t.temporal>=3);
 assert.equal(s.temporal,1);assert.equal(w.temporal,1);
 assert(p.focus>1);assert(c.focus===0&&s.focus===0);
 assert.equal(f.graphics,'fast');assert.equal(f.post,'Direct');
 assert.equal(a.graphics,info.stored);assert.match(a.post,/GTAO/);
},{width:704,height:396,freeze:true});
