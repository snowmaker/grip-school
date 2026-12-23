// Deterministic layout probes. The separate first-ride test uses gestures only.
import {engine,openPhone,snap,tap,waitFor,config,fingersFor} from './phone-runtime.mjs';
const dir='shots/'+(process.env.GALLERY||'phone-draft');
const devices=process.argv.slice(2);
let errors=[];
for(const d of devices.length?devices:['pixel7-portrait','iphone15-landscape']){
 const browser=await engine(d);
 try{
    const page=await openPhone(browser,d,{freeze:true,report:errors,trace:true,setup:p=>p.addInitScript(()=>{const Native=window.AudioContext;if(Native)window.AudioContext=class extends Native{constructor(...init){super(...init);console.log('WebAudio',this.state);this.addEventListener('statechange',()=>console.log('audio change',this.state,this.currentTime));}};})});
    const shot=async label=>{
       await page.evaluate(()=>window.frameTime(.016));
       if(config(d).web){await page.evaluate(()=>window.frameTime(.001));await page.waitForTimeout(180);}
       await snap(page,dir,d+'-'+label);
       console.log('photo',d,label,await page.evaluate(()=>[__state().view,__state().cue,__state().t?.toFixed(3),__tris,__perf().draws]));
    };
    await shot('home');
    await tap(page,'ride-L4');await waitFor(page);
    await page.evaluate(()=>__sim(1.02));
    await shot('cab');console.log('First ride audio',d,await page.evaluate(()=>__state().audio));
    await tap(page,'go');
    await page.evaluate(()=>__sim(5));await shot('locked');
    await page.evaluate(()=>__sim(6.65));await shot('approach');
    await page.evaluate(()=>__sim(1.36));await tap(page,'coast');
    await page.evaluate(()=>__sim(1.488));await shot('brake');
    await tap(page,'brake');
    await page.evaluate(()=>__sim(3.4));await shot('mark');
    await page.evaluate(()=>__sim(3.45));
    await tap(page,'go');await page.evaluate(()=>__sim(5.67));await shot('crest');
    await page.evaluate(()=>__setCam('hyde-crest-hero'));await shot('hero');
    await page.evaluate(()=>{__setCam(null);__sim(6);});await shot('gong');
    await tap(page,'pause');await shot('pause');
    await tap(page,'rides');await shot('rides');
    await page.evaluate(async()=>{await __lesson('TURN');});await shot('table');
    await page.evaluate(async()=>{await __lesson('L1');__sim(1.3);});await shot('market');
    const finger=await fingersFor(page,d);
    await page.evaluate(()=>{
       window.points=[];
       for(const type of ['pointerdown','pointerup','touchend','pointercancel'])document.addEventListener(type,e=>points.push([type,e.isTrusted,e.pointerType]),{capture:true});
    });
    await finger.sweep('coast','go',240);
    await page.waitForTimeout(180);
    console.log('Finger',d,await page.evaluate(()=>[points,__state().hands.mode]));
    console.log('Done',d,await page.evaluate(()=>__perf()));
 }catch(e){console.error(e.message?.slice(0,300));process.exitCode=1;}
 finally{await browser.close();}
}
if(errors.length)process.exitCode=1;
// Include the moving controls, context recovery and table alignment in a
// full gallery. Close each browser before switching engines or orientations.
if(!process.env.POSES_ONLY){
   const {explore}=await import('./phone-lifecycle.mjs');
   const list=devices.length?devices:['pixel7-portrait','iphone15-landscape'];
   for(const d of new Set(list.map(d=>d.replace('-landscape','-portrait'))))await explore(d);
}
