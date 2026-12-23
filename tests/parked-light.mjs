// Reproduce the Hyde cab 165 m south of North Point (163 m to the v2.2 stripe). Compare actual output from
// the same camera and traffic seed on either renderer, including the direct pass.
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {measurePaint,paintStats} from './paint-sample.mjs';
import {usingBrowser,URL} from './browser.mjs';
const dir='shots/'+(process.env.TEST_ALBUM||'parked');
const width=+process.env.W||1656,height=Math.round(width*986/1656);
const api=process.env.TEST_WEBGPU==='1'?'WebGPU':'WebGL2';
// Moved passenger berths reserve different stretches of curb. This seed
// gives the same layout on both builds, with slate, teal and navy at 130+ m.
const seed=+process.env.CURB_SEED||405614;
const published=process.env.PARKED_BASELINE==='131-qa';
const entryHash=createHash('sha256').update(readFileSync(process.env.SNAPSHOT_FILE||'web/index.html')).digest('hex');
if(published)assert.equal(entryHash,
  '516badf87fa97b211f7f05455334e35f4d7d330bbd188a609a2293dbd694c042');
mkdirSync(dir,{recursive:true});
await usingBrowser(async page=>{
 await page.evaluate(seed=>{
    window.current=120000;
    Object.defineProperty(performance,'now',{configurable:true,value:()=>window.current});
    __lesson('EX',{seed,weather:'golden'});
    const G=window.__grip,S=G.S;
    const stopIdx=G.L.stops.findIndex(e=>e.label==='North Point');
    Object.assign(S,{s:G.ST['North Point']-165,stopIdx,t:819.4,grip:1,gripPrev:1,locked:true,bitten:true,wheel:.62,v:4.247,lastV:4.247,cleared:true,
                     state:'running',boardT:0,dwelling:false,tipIdx:G.L.tips.length,roadIndex:S.events.length});
    G.keys[' ']=true;
 },seed);
 const photo=async(name,frames)=>{
   const info=await page.evaluate(async frames=>{
      for(let i=0;i<frames;i++)await tick(.016);
      const {backend,post,temporal,mainCalls,viewport}=__perf();
      return {backend,post,temporal,mainCalls,viewport,s:__grip.S.s,grade:__state().grade,cars:window.__curbSample?.()};
   },frames);
   info.seed=seed;info.entryHash=entryHash;
   const stem=dir+'/'+api+'-'+name;
   assert.equal(info.backend,api);
   const buffer=await page.screenshot({path:stem+'.png',animations:'disabled',timeout:140000});
   const {cars,...brief}=info;
   console.log(name,JSON.stringify(brief));
   if(cars){
      info.samples=await measurePaint(buffer,cars);
      info.metrics=paintStats(info.samples);
      info.exposedSamples=await measurePaint(buffer,cars,true);
      info.exposed=paintStats(info.exposedSamples);
      console.log('exposed',JSON.stringify(info.exposed));
      console.log('paint',JSON.stringify(info.metrics));
   }
   writeFileSync(stem+'.json',JSON.stringify(info,null,2));
   return info;
 };
 const cut=await photo('first',1);
 const moving=await photo('moving',8);
 await page.evaluate(()=>__quality('fast'));
 const direct=await photo('direct',1);
 assert.equal(direct.post,'Direct');
 assert.equal(cut.temporal,1);
 assert(moving.temporal>=8);
 if(published){
   // v2.2 has no projection diagnostic. Use the matching v2.3 boxes in
   // the comparison, after checking the hash and the capture settings.
   assert(!moving.cars);
   return;
 }
 for(const view of [cut,moving,direct]){
    const m=view.metrics;
    assert(m&&m.bodies>=10&&m.tinted>=6&&m.far>=2,'Need visible traffic on both curbs out to 125 m');
    assert(m.hueError<65&&m.matching>.34,'Green and blue bodies lost their paint colour');
    assert(m.warm<.26,'Persistent red or amber silhouette');
    const clean=view.exposed;
    assert(clean.tinted>=5&&clean.far>=1,'No clear line of sight to the distant row');
    for(const values of [clean,clean.perCar]){
       assert(values.warm<.25&&values.matching>.44&&values.hueError<60,'Exposed paint lost its body colour');
    }
    const far=view.exposedSamples.filter(r=>r.d>=125&&r.chip>=150&&r.chip<=230)
                         .sort((a,b)=>b.samples-a.samples)[0];
    assert(far.samples>=20&&far.difference<60&&far.warm<.22,'Distant paint changed on the clearest far car');
 }
 assert(moving.metrics.warm-cut.metrics.warm<.085,'A parked car changed colour in temporal history');
},{width,height,freeze:true,entry:URL.includes('diagnostics')?URL:URL+(URL.includes('?')?'&':'?')+'diagnostics=1'});
