// A convertible with a fine primary pointer can receive its first real
// touch either side of startup. Early contact selects the phone UI directly.
// Once the desktop engine has started, transfer to a fresh page instead.
import {strict as assert} from 'node:assert';
import {waitFor,snap} from './phone-runtime.mjs';

export async function convertible(browser,url,output,errors,early){
 const w=await browser.newPage({viewport:{width:1050,height:740},hasTouch:true});
 const name=early?'startup':'desktop';
 const start=Date.now(),timeline={},urls=[];
 const step=tag=>{timeline[tag]=Date.now()-start;console.log('Convertible',name,tag,timeline[tag]);};
 w.on('pageerror',e=>errors.push(name+' '+e.message.slice(0,146)));
 w.on('console',msg=>{
    if(msg.type()==='error')errors.push(name+' '+msg.text().slice(0,146));
    if(msg.text()==='contact touch true')step('finger');
    if(msg.text()==='touchstart true')step('touch');
 });
 w.on('framenavigated',frame=>{if(frame===w.mainFrame())urls.push(frame.url());});
 w.on('request',request=>{
    if(request.isNavigationRequest()&&request.url().includes('touch=1'))step('transfer');
 });
 await w.addInitScript(early=>{
    const query=matchMedia.bind(window);
    window.matchMedia=t=>t.replace(/\s/g,'')==='(pointer:coarse)'?query('(pointer: none)'):query(t);
    addEventListener('pointerdown',e=>console.debug('contact',e.pointerType,e.isTrusted),true);
    addEventListener('touchstart',e=>console.debug('touchstart',e.isTrusted),true);
    if(early){
       // Pause the existing 36 ms dispatch timer so the trusted tap can
       // happen reliably inside it. Leave both actual listeners alone.
       const timeout=window.setTimeout.bind(window);
       window.setTimeout=(fn,ms,...args)=>{
          if(ms===36&&typeof fn==='function'&&String(fn).includes('stationProblem')){
             window.beginSchool=()=>timeout(fn,0,...args);
             window.setTimeout=timeout;
             return 0;
          }
          return timeout(fn,ms,...args);
       };
    }
 },early);
 try{
    await w.goto(url('standby=1&ref=hybrid'),{waitUntil:'load',timeout:45000});
    if(early){
       await w.waitForFunction(()=>typeof beginSchool==='function',null,{timeout:6000,polling:35});
    }else{
       // Browser tooling itself can register pointer handlers. Only the
       // desktop school exposes classPlan. Wait for that actual UI.
       await w.waitForFunction(()=>!!window.__grip?.classPlan&&typeof window.__state==='function',
           null,{timeout:75000,polling:85});
       await w.evaluate(async()=>{await window.__ready;});
    }
    const state=await w.evaluate(()=>({coarse:matchMedia('(pointer: coarse)').matches,
        selected:document.documentElement.classList.contains('pocket'),desktop:!!window.__grip?.classPlan}));
    assert.deepEqual(state,{coarse:false,selected:false,desktop:!early});
    step('ready');
    await w.touchscreen.tap(280,240);
    if(early)await w.evaluate(()=>beginSchool());
    await w.waitForFunction(()=>document.documentElement.classList.contains('pocket')&&window.__state?.()?.touch,
        null,{polling:45,timeout:45000});
    await waitFor(w,'home');
    step('title');
    assert(timeline.finger>=timeline.ready||timeline.touch>=timeline.ready);
    const current=new URL(w.url());
    assert.equal(current.searchParams.get('ref'),'hybrid');
    assert.equal(current.searchParams.get('touch'),early?null:'1');
    assert.equal(urls.length,early?1:2);
    assert.equal(await w.evaluate(()=>__state().touch),true);
    await snap(w,output,'hybrid-'+name);
    return {before:state,after:'phone',trusted:true,navigations:urls.length,timeline};
 }catch(error){
    console.error('Convertible failed',name,urls.map(q=>new URL(q).search),timeline);
    try{
       console.log('Final view',await w.evaluate(()=>[document.documentElement.className,window.__state?.()?.view,!!window.__grip?.classPlan,document.querySelector('#loading')?.innerText]));
       await snap(w,output,'hybrid-error-'+name);
    }catch{}
    throw error;
 }finally{await w.close();}
}
