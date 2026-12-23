// Run with nice and scripts/one-browser.sh. The whole first ride, including
// both stops, is hands only. No lesson jump, state write or __sim is used.
// CLOCK=step runs the production RAF loop with deterministic wall timestamps
// for debugging. The release matrix uses ordinary wall time.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {engine,openPhone,snap,tap,waitFor,fingersFor,config,configs} from './phone-runtime.mjs';
import {audit,watchPhone,performanceSummary} from './phone-audit.mjs';
const byStep=process.env.CLOCK==='step',set=process.env.PROOF_SET||'matrix';
const path='work/mobile/'+set,problems=[];
const pause=ms=>new Promise(ok=>setTimeout(ok,ms));
const digest=createHash('sha256').update(readFileSync('web/index.html')).digest('hex');
async function play(d){
 const dir=path+'/'+d;
 mkdirSync(dir,{recursive:true});
 const started=Date.now(),errors=[],checks=[],proof=[];
 const browser=await engine(d);
 let page,metrics={},score,firstAudio;
 const state=()=>page.evaluate(()=>window.__state());
 const frame=async(dt=.16,visible=false)=>page.evaluate(([dt,v])=>window.frameTime(dt,v),[dt,visible]);
 const shot=async label=>{
    const check=await audit(page,checks,label);
    if(byStep)await frame(.001,true);
    await snap(page,dir,label);
    proof.push(label);
    console.log(d,label,check.view,check.cue,check.s?.toFixed(2),check.tris,Math.round((Date.now()-started)/1000)+'s');
 };
 const cue=async (tag,seconds=27)=>{
    const start=Date.now();
    if(byStep){
       let count=0;
       while((await state()).cue!==tag&&count++<seconds*9)await frame(.155);
    }else{
       await page.waitForFunction(k=>window.__state().cue===k,tag,{timeout:seconds*3400,polling:48});
    }
    const st=await state();
    if(st.cue!==tag)throw Error('Expected '+tag+' saw '+st.cue+' at '+st.s+' after '+(Date.now()-start)+' ms');
    return st;
 };
 const checkShort=async msec=>{
    if(!byStep)await pause(msec);
    else for(let left=msec;left>0;left-=125)await frame(Math.min(125,left)/1000);
 };
 const react=async (tag,ms)=>{
    await cue(tag);await checkShort(ms);
 };
 try{
   console.log(d,config(d).spec.viewport,new Date().toISOString(),digest.slice(0,10));
   page=await openPhone(browser,d,{freeze:byStep,report:errors,setup:p=>watchPhone(p,d,process.env.PLAIN!=='1')});
   if(byStep)await frame(.016,true);
   else await pause(90);
   const hasDrag=d==='pixel7-portrait'||d==='iphone15-portrait'||d==='pixel7-landscape'||process.env.ALL_DRAG;
   const fingers=hasDrag?await fingersFor(page,d):null;
   const move=async(from,to,drag=true)=>{
     if(!fingers||!drag)return tap(page,to);
     await fingers.sweep(from,to,235,4);
   };
   await waitFor(page,'home');
   await shot('01-home');
   await tap(page,'ride-L4');
   await waitFor(page);
   const opening=await state();
   assert.equal(opening.lesson,'L4');
   assert(opening.touch);
   await cue('go',5);
   await shot('02-tutorial');
   // Observe the title tap before allowing a second gesture on the handle.
   try{await page.waitForFunction(()=>__state().audio==='running',null,{polling:60,timeout:5000});}
   catch{console.log('Audio still waiting after the title tap',d);}
   firstAudio=(await state()).audio;
   console.log(d,'First tap',firstAudio);
   await move('coast','go');
   if(byStep)await checkShort(510);
   else await page.waitForFunction(()=>__state().grip>.015,null,{polling:50,timeout:12000});
   const pull=await state();
   assert.equal(pull.hands.mode,'grip');
   assert(pull.grip>.015,'the jaws moved');

   await cue('ride',10);
   await shot('03-locked');
   await cue('coast',23);
   await shot('04-coast');
   await move('go','coast',false);
   await page.waitForFunction(()=>__state().hands.mode==='coast',null,{polling:30,timeout:3000});
   assert.equal((await state()).hands.mode,'coast');
   await cue('brake',9);
   await shot('05-brake');
   await tap(page,'brake');
   await cue('grade',10);
   await shot('06-lombard');
   const arrived=await state();
   assert.equal(arrived.stopIdx,1);
   assert.equal(arrived.stopsMade,1);
   assert.equal(arrived.v,0);
   await react('go',380);
   await move('coast','go',false);
   await cue('ride',10);
   await checkShort(760);
   await shot('07-crest');
   await cue('gong',9);
   await shot('08-gong');
   await tap(page,'gong');
   await checkShort(380);
   assert((await state()).hands.replied);
   await cue('coast',30);
   await shot('09-drop');
   await move('go','coast',false);
   await react('brake',425);
   await tap(page,'brake');
   await cue('grade',10);
   await shot('10-chestnut');
   if(byStep)await checkShort(2770);
   await waitFor(page,'receipt');
   await shot('11-ticket');
   score=await state();
   assert.equal(score.done,true);assert.equal(score.stopsMade,2);
   assert(score.passed&&!score.recoveries&&score.gongs===1);
   assert.equal(score.gradeTrail.length,2);
   assert(!score.fail);
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('grip_phone_marks')));
   assert.equal(saved.L4.grade,score.lessonGrade);
   await tap(page,'rides');await waitFor(page,'rides');await shot('12-rides');
   await tap(page,'about');await waitFor(page,'about');await shot('13-guide');
   metrics=await performanceSummary(page);
   assert.equal(metrics.untrusted,0);
   assert.equal(metrics.mouse,0);assert(metrics.hits>=10);
   if(hasDrag)assert(metrics.drags>0);
   assert(!metrics.requests.length);
   assert(!errors.length,JSON.stringify(errors));
   assert.equal(firstAudio,'running','first gesture unlocked the game audio');
   assert(checks.every(c=>!c.errors.length),'layout');
 }catch(e){
    errors.push(e.message.slice(0,340));console.log('FAIL',d,e.stack?.slice(0,530));
    if(page)try{
       await snap(page,dir,'error');
       const s=await state();console.log('Stopped',s.cue,s.view,s.s,s.v,s.hands?.mode,s.audio);
       metrics=await performanceSummary(page);
    }catch(e){console.log('No live page',e.message.slice(0,100));}
 }finally{await browser.close();}
 const report={device:d,engine:config(d).web?'WebKit':'Chromium',clock:byStep?'step':'wall',
    digest,firstAudio,time:Math.round((Date.now()-started)/1000),errors,proof,metrics,checks,
    score:score&&{grade:score.lessonGrade,grades:score.gradeTrail,offsets:score.offs,gongs:score.gongs,time:score.t,lurches:score.lurches}};
 writeFileSync(dir+'/report.json',JSON.stringify(report,null,2));
 console.log(d,'test results',JSON.stringify([report.score,metrics]));
 if(errors.length)problems.push(d);
}
const chosen=process.argv.length>2?process.argv.slice(2):Object.keys(configs).slice(0,5);
for(const d of chosen)try{await play(d);}catch(e){console.error(e.stack?.slice(0,480));problems.push(d);}
if(problems.length){console.log('Failed',problems.join(', '));process.exitCode=1;}
