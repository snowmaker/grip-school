// Entry and download budget, including the first touch on a hybrid laptop.
// Uses an isolated browser cache. CDP throughput is in bytes per second.
import assert from 'node:assert/strict';
import {listen} from './phone-listen.mjs';
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {engine,config,server,tap,waitFor,snap} from './phone-runtime.mjs';
import {convertible} from './phone-hybrid.mjs';
import {streetSample} from './phone-luma.mjs';
const output='work/mobile/'+(process.env.PROOF_SET||'matrix');
mkdirSync(output,{recursive:true});
const pixel=config('pixel7-portrait').spec;
const browser=await engine('pixel7-portrait');
const result={digest:createHash('sha256').update(readFileSync('web/index.html')).digest('hex')};
const errors=[];
async function tab(spec={}){
 const p=await browser.newPage(spec);
 p.on('pageerror',e=>errors.push(e.message.slice(0,188)));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,188));});
 return p;
}
const url=flags=>server+(server.includes('?')?'&':'?')+flags;
try{
 const p=await tab(pixel);
 let count=0;const loads=[];
 p.on('request',r=>{if(!r.url().startsWith('data:')&&!r.url().startsWith('blob:')){count++;loads.push(r.url().slice(0,93));}});
 const session=await p.context().newCDPSession(p);
 await session.send('Network.enable');
 await session.send('Network.setCacheDisabled',{cacheDisabled:true});
 await session.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:625000,uploadThroughput:180000,connectionType:'cellular4g'});
 await p.addInitScript(()=>{
   window.opened={};
   const observe=new MutationObserver(()=>{
      const main=document.getElementById('p-shell');
      if(document.querySelector('.depart-track')&&!opened.track)opened.track=Math.round(performance.now());
      if(main?.dataset.page==='home'&&!opened.title)opened.title=Math.round(performance.now());
      if(main?.dataset.page==='play'&&!document.getElementById('p-loading').hidden)opened.loader=true;
      if(main?.dataset.page==='play'&&document.getElementById('p-loading').hidden&&!opened.cab)opened.cab=Math.round(performance.now());
   });
   observe.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','data-page']});
 });
 await p.goto(server,{timeout:50000});
 await waitFor(p,'home');await tap(p,'ride-L4');await waitFor(p,'play');
 await p.waitForFunction(()=>opened.cab>0);
 result.first=await p.evaluate(()=>{
    const n=performance.getEntriesByType('navigation')[0],paint=performance.getEntriesByType('paint').find(x=>x.name==='first-contentful-paint');
    return {...opened,firstPaint:paint&&Math.round(paint.startTime),download:Math.round(n.responseEnd),raw:n.decodedBodySize,
       transfer:n.transferSize,dom:Math.round(n.domInteractive),maxRatio:devicePixelRatio,screen:[innerWidth,innerHeight],perf:__perf()};
 });
 result.first.requests=count;
 result.first.jsHeap=await p.evaluate(()=>performance.memory?.usedJSHeapSize||null);
 console.log('5000 kbps 100 ms',JSON.stringify(result.first));
 assert(count===1,loads.join(', '));
 assert(result.first.title<11000,'title took '+result.first.title+' ms');
 assert(result.first.loader&&result.first.track);
 await snap(p,output,'entry-throttle');await p.close();
 const fine=await tab({viewport:{width:460,height:868}});
 await fine.goto(url('touch=1'));
 await waitFor(fine,'home');
 result.forced=await fine.evaluate(()=>!matchMedia('(pointer: coarse)').matches&&__state().touch);
 assert(result.forced);
 await fine.close();
 // If WebGL2 is blocked, a visitor must see a route back out rather
 // than a dead cab or an endless loading bar. Nothing is installed here.
 const denied=await tab(pixel);
 await denied.addInitScript(()=>{
    const real=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...rest){
       return kind==='webgl2'?null:real.call(this,kind,...rest);
    };
 });
 await denied.goto(server,{waitUntil:'load'});
 await waitFor(denied,'home');await tap(denied,'ride-L4');await waitFor(denied,'lost');
 result.denied=await denied.evaluate(()=>{
    const b=document.querySelector('#p-shell button[data-do="reload"]');
    const v=b?.getBoundingClientRect();
    return !!(v&&v.width>=48&&v.height>=48&&document.getElementById('p-loading').hidden&&document.getElementById('p-desk').innerText.includes('WebGL 2'));
 });
 assert(result.denied);
 await snap(denied,output,'entry-no-gpu');await denied.close();
 console.log('Unavailable WebGL gives a readable message and a reload action.');
 result.switches={};
 for(const early of [false,true]){
    const kind=early?'startup':'desktop';
    result.switches[kind]=await convertible(browser,url,output,errors,early);
 }
 result.hybrid=Object.values(result.switches).every(v=>v.trusted&&v.after==='phone');
 assert(result.forced&&result.hybrid);
 console.log('Forced phone and both trusted hybrid paths. Desktop force-off covered by tests/desktop.mjs.');
 assert.deepEqual(errors,[]);
}catch(err){
 errors.push(err.message.slice(0,320));console.error(err.stack?.slice(0,552));process.exitCode=1;
}finally{
 await browser.close();
 result.mixer={};result.opening=[];
 for(const device of ['iphone15-portrait','pixel7-portrait']){
    try{result.mixer[device]=await listen(device,async p=>{
       // The street used to blank when the first slow WebKit frames
       // resized the canvas. Inspect the first playable moment, the first
       // cue and the same scene several frames later with no input.
       const frames=async n=>p.evaluate(n=>new Promise(resolve=>{
          const tick=()=>--n?requestAnimationFrame(tick):resolve();
          requestAnimationFrame(tick);
       }),n);
       let backing;
       for(const phase of ['play','cue','settled']){
          if(phase==='cue')await p.waitForFunction(()=>__state().cue==='go',null,{polling:30});
          if(phase==='settled')await frames(8);
          const perf=await p.evaluate(()=>__perf());
          if(phase==='play')backing=perf.surface;
          assert.deepEqual(perf.surface,backing);
          const name='entry-'+device+'-'+phase;
          await snap(p,output,name);
          const stats=await streetSample(output+'/'+name+'.jpg');
          result.opening.push({device,phase,surface:perf.surface,shaded:perf.sizes,...stats});
          console.log('First bells',device,phase,perf.surface,perf.sizes,stats.brightness,stats.contrast);
       }
    });}
    catch(e){
       errors.push(device+' audio '+e.message.slice(0,270));
       console.log('Mixer test failed',device,e.stack?.slice(0,340));process.exitCode=1;
    }
 }
 result.errors=errors;writeFileSync(output+'/entry.json',JSON.stringify(result,null,2));
}
