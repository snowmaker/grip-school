// Drive the actual controls through interruption and layout changes. A stepped
// clock here lets us compare exact stations. phone-play.mjs uses the wall clock.
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {engine,openPhone,snap,waitFor,tap,config,fingersFor} from './phone-runtime.mjs';
import {watchPhone,margins,audit} from './phone-audit.mjs';
const root='work/mobile/'+(process.env.PROOF_SET||'matrix');
const digest=createHash('sha256').update(readFileSync('web/index.html')).digest('hex');
export async function explore(d){
 const dir=root+'/checks-'+d;mkdirSync(dir,{recursive:true});
 const report={device:d,errors:[],checks:[],digest},web=config(d).web;
 const browser=await engine(d);
 let page;
 const capture=async label=>{
    await frame(.001);
    const check=await audit(page,report.checks,label);
    await snap(page,dir,label);
    console.log(d,label,check.view,check.viewport,check.s?.toFixed(2),check.tris);
 };
 const state=()=>page.evaluate(()=>__state());
 const sim=n=>page.evaluate(n=>__sim(n),n);
 const frame=(dt=.015)=>page.evaluate(dt=>frameTime(dt),dt);
 const turn=async(device,size,edge)=>{
    await page.setViewportSize(size||config(device).spec.viewport);
    await page.evaluate(e=>{
       const el=document.getElementById('p-shell');
       ['top','right','bottom','left'].forEach((id,i)=>el.style.setProperty('--test-'+id,e[i]+'px'));
       samples.edges=e;
    },edge||margins[device]||[0,0,0,0]);
    await page.waitForTimeout(130);await frame(.01);await frame(.017);
 };
 const reveal=async hidden=>page.evaluate(h=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:h});
    document.dispatchEvent(new Event('visibilitychange'));
    if(!h)delete document.hidden;
 },hidden);
 const begin=async act=>{await tap(page,act);await waitFor(page);await frame();};
 const freeze=async target=>{await tap(page,target);await waitFor(page,target);await frame();};
 try{
    page=await openPhone(browser,d,{freeze:true,report:report.errors,setup:p=>watchPhone(p,d)});
    const f=await fingersFor(page,d);
    await frame();
    await tap(page,'hand',18,0);assert((await state()).left);
    await tap(page,'sound',0,-18);await frame();
    await capture('left');
    await begin('ride-L4');
    await sim(1.32);
    await capture('lesson-left');
    await f.sweep('coast','go',165);
    let s=await sim(5.5);assert(s.locked&&s.left);
    await freeze('pause');
    const at=(await state()).s;
    await tap(page,'sound');await frame();
    await sim(5);
    assert.equal((await state()).s,at);
    await capture('pause');
    if(await page.locator('button[data-do="expand"]:visible').count()){
       await tap(page,'expand');await page.waitForTimeout(230);await frame();
       report.fullscreen=await page.evaluate(()=>!!document.fullscreenElement);
       if(report.fullscreen){
          await tap(page,'expand');await page.waitForTimeout(240);await frame();
          assert.equal(await page.evaluate(()=>!!document.fullscreenElement),false);
       }
    }else report.fullscreen='unsupported';
    await begin('resume');
    console.log('After resume',d,(await state()).audio);
    const wide=d.replace('portrait','landscape');
    await turn(wide);await capture('turned');
    assert.equal((await state()).lesson,'L4');
    assert(Math.abs((await state()).s-at)<1.3);
    if(!web){
       // One finger on the grip and a second on the gong. Releasing the pair
       // must leave the car rolling normally, with exactly one bell.
       const slot=await f.place('go'),bell={...await f.place('gong'),id:2};
       await f.notify('touchStart',[slot]);await f.notify('touchStart',[slot,bell]);await frame(.04);
       await f.notify('touchEnd');await frame(.02);
       s=await state();
       assert(s.gongs===1&&s.locked);
       report.contacts=await page.evaluate(()=>samples.maxContacts);
       assert.equal(report.contacts,2);
    }
    await turn(d,{width:web?393:412,height:web?839:899},web?[59,0,34,0]:[35,0,20,0]);
    await capture('tall');
    await turn(d);await frame(.12);
    await reveal(true);await waitFor(page,'pause');
    const stop=(await state()).s;
    await frame(.2);await frame(.2);
    await reveal(false);await frame();
    assert.equal((await state()).view,'pause');
    assert.equal((await state()).s,stop);
    report.visibility='paused until tap';
    await begin('resume');
    console.log('After resume',d,(await state()).audio);
    await frame(.12);assert((await state()).s>stop);
    const saved=await state();
    report.context=await page.evaluate(()=>{
       const gl=document.querySelector('#p-street').getContext('webgl2');
       window.lossTest=gl.getExtension('WEBGL_lose_context');
       if(!lossTest)return 'no loss extension';
       lossTest.loseContext();return 'lost';
    });
    if(report.context==='lost'){
       await waitFor(page,'lost');await capture('lost');
       assert((await state()).paused);assert.equal((await state()).s,saved.s);
       await page.waitForTimeout(180);
       await page.evaluate(()=>lossTest.restoreContext());
       for(let j=0;j<20&&(await state()).view==='lost';j++){await page.waitForTimeout(65);await frame(.01);}
       assert.equal((await state()).view,'pause','restored state');
       await begin('resume');await frame(.09);
       await capture('restored');
       assert((await state()).s>saved.s);report.context='restored without losing position';
    }
    await freeze('pause');await tap(page,'hand');
    await begin('restart');s=await sim(1.15);
    assert.equal(s.hands.picked,0);assert(!s.left&&s.t<1.3);
    await tap(page,'go',-18,0);s=await sim(6);assert(s.locked);
    await f.sweep('go','brake',170);
    assert.equal((await state()).hands.mode,'brake');
    // The initial 5.6% grade takes about 4.4 seconds to stop from
    // 9.5 mph. Check actual braking and the hold on either side of it.
    s=await sim(3);
    assert(s.v>0&&s.v<2&&s.wheel>.95&&s.grip===0,'drag applied service pressure');
    s=await sim(2);assert(s.hands.hold&&s.v===0,'brake drag');
    assert.equal((await sim(1.2)).s,s.s,'standstill held after release');
    await capture('early-stop');
    await tap(page,'go',0,18);s=await sim(5);
    assert(s.v>2,'restart from hold');
    await freeze('pause');await freeze('rides');
    await begin('ride-TURN');
    const idle=await sim(10);assert(idle.turntable.angle===0);
    await capture('table');
    await f.notify('touchStart',[await f.place('push')]);
    await page.waitForFunction(()=>__state().hands.press,null,{polling:50});
    await sim(8);await frame(.12);s=await state();
    assert(s.turntable.angle>30&&s.hands.press);
    await reveal(true);await reveal(false);await waitFor(page,'pause');
    assert(!(await state()).hands.press,'released on background');
    // Send the end event even with the control hidden.
    await f.notify('touchEnd');
    await begin('resume');await sim(4);
    assert.equal((await state()).turntable.speed,0);
    await turn(wide);await capture('table-wide');
    await f.notify('touchStart',[await f.place('push')]);
    await page.waitForFunction(()=>__state().hands.press,null,{polling:50});
    for(let n=0;n<22&&(await state()).turntable.angle<168;n++)await sim(.89);
    for(let n=0;n<22&&(await state()).cue!=='rest';n++)await sim(.067);
    assert.equal((await state()).cue,'rest');
    await capture('pin');
    const pushBox=k=>report.checks.find(c=>c.phase===k).areas.find(a=>a.label==='push');
    const up=pushBox('table-wide'),down=pushBox('pin');
    assert(up.x===down.x&&up.w===down.w&&Math.abs(up.y-down.y)<=3,'held pad moved with the countdown');
    await f.notify('touchEnd');
    await sim(4);await frame();
    await waitFor(page,'receipt');
    assert((await state()).turntable.locked);
    await capture('receipt-wide');
    await freeze('rides');await capture('rides-wide');await freeze('about');await capture('guide-wide');
    assert.deepEqual(await page.evaluate(()=>[samples.mouse,samples.untrusted]),[0,0]);
    assert(report.checks.every(c=>!c.errors.length),'layout');
    assert.deepEqual(report.errors,[]);
 }catch(e){
    console.log('FAIL',d,e.stack?.slice(0,500));report.errors.push(e.message.slice(0,240));
    if(page)try{await snap(page,dir,'error');}catch{}
    process.exitCode=1;
 }finally{
    console.log('Lifecycle',d,report.visibility,report.fullscreen,report.contacts,report.context,report.errors.length);
    writeFileSync(dir+'/report.json',JSON.stringify(report,null,2));await browser.close();
 }
}
if(process.argv[1]?.endsWith('/phone-lifecycle.mjs'))for(const device of process.argv.length>2?process.argv.slice(2):['pixel7-portrait','iphone15-portrait'])await explore(device);
