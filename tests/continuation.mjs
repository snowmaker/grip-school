// Drive the real browser to an incident, reload it and take the next rope
// with only the state retained in origin-local storage.
import {usingBrowser} from './browser.mjs';
import {drive} from './pilot.mjs';
import {strict as assert} from 'node:assert';
await usingBrowser(async page=>{
 const pilot=()=>page.addScriptTag({content:'window.drive='+drive.toString()+';'});
 const click=selector=>page.evaluate(q=>{const b=document.querySelector(q);if(!b||b.disabled)throw Error('Unavailable '+q);b.click();},selector);
 const reload=async()=>{
    await page.reload({waitUntil:'load',timeout:60000});
    await page.waitForFunction(()=>typeof window.__sim==='function',null,{polling:100,timeout:60000});
    await page.evaluate(async()=>{await __ready;await tick(.05);});
    await pilot();
 };
 const visible=async selector=>{
    const ok=await page.evaluate(sel=>{
       const el=document.querySelector(sel);
       if(!el)return false;
       const r=el.getBoundingClientRect();
       return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&r.width>0&&r.height>0&&
         el.scrollWidth<=el.clientWidth+2&&el.contains(document.elementFromPoint(r.x+5,r.y+r.height/2));
    },selector);
    assert(ok,selector+' is covered, clipped or missing');
 };
 await pilot();
 for(const k of 'gripman')await page.keyboard.press(k);
 const prior=await page.evaluate(()=>{
    __lesson('EX',{book:false,weather:'fog'});
    const d=drive(__grip);
    __sim(1200,s=>{
      if(s.stopIdx<6)d(s);
      else Object.assign(__grip.keys,{arrowup:s.cleared,arrowdown:false,' ':false});
    });
    const s=__state();
    return {fail:s.failCode,marks:s.gradeTrail,log:s.stopLog,avg:s.gpa,score:s.score};
 });
 assert.equal(prior.fail,'snag');assert.equal(prior.log.length,6);
 assert.equal(prior.log.at(-1).label,'Leavenworth');
 for(const [width,height] of [[960,540],[1280,720],[1920,1080],[2560,1440]]){
    await page.setViewportSize({width,height});
    for(const a of ['resume','retry','log','save','menu'])await visible('#choices [data-act='+a+']');
 }
 await page.setViewportSize({width:1100,height:640});
 await reload();
 await visible('.depart');
 assert.match(await page.textContent('.depart'),/Resume Final Exam.*Leavenworth/);
 await page.keyboard.press('Enter');
 for(const [width,height] of [[960,540],[1280,720],[1920,1080],[2560,1440]]){
    await page.setViewportSize({width,height});
    for(const a of ['resume','new'])await visible('#intro [data-trip='+a+']');
 }
 assert.match(await page.textContent('.saved-trip'),/6 of 11 stops graded/);
 assert.match(await page.textContent('.saved-trip'),/Resume from Leavenworth/);
 await page.setViewportSize({width:1100,height:640});
 await click('#intro [data-trip=resume]');
 const restored=await page.evaluate(()=>__state());
 assert.equal(restored.resumeFrom,'Leavenworth');assert.equal(restored.state,'boarding');
 assert.equal(restored.s,prior.log.at(-1).s);assert.equal(restored.t,prior.log.at(-1).t);
 assert.equal(restored.grip,0);assert.equal(restored.v,0);assert.equal(restored.weather,'fog');
 assert.deepEqual(restored.gradeTrail,prior.marks);assert.equal(restored.gpa,prior.avg);
 assert(!restored.fail&&restored.resumed&&restored.stopIdx===6);
 await page.keyboard.press('Escape');await click('#pause [data-screen=classes]');
 await visible('#intro [data-trip=resume]');await click('#intro [data-trip=resume]');
 const passed=await page.evaluate(()=>{__sim(1400,drive(__grip));return __state();});
 assert(passed.passed);assert.equal(passed.stopLog.length,11);
 assert.deepEqual(passed.gradeTrail.slice(0,6),prior.marks);
 assert.match(await page.getAttribute('#worksheet','aria-label'),/Resumed from Leavenworth/);
 await click('#choices [data-act=menu]');
 assert.doesNotMatch(await page.innerText('#lessons'),/Resume from Leavenworth/);
 console.log('Failed after 6, closed, reloaded, quit, resumed at Leavenworth and passed all 11. Both choices fit at 960×540 to 2560×1440 ✓');

 await page.evaluate(()=>{
    __lesson('SHIFT',{book:true});__sim(17);
    const d=drive(__grip);
    while(__grip.S.stopIdx<7&&__grip.S.t<820&&!__grip.S.done)__sim(.5,d);
    __grip.pause(true);
 });
 await click('#pause [data-screen=classes]');
 const shiftLabel=await page.textContent('#intro [data-trip=resume]');
 await reload();await click('.depart');
 assert.equal(await page.textContent('#intro [data-trip=resume]'),shiftLabel);
 await click('#intro [data-trip=resume]');
 const s=await page.evaluate(()=>__state());
 assert.equal(s.lesson,'SHIFT');assert(s.rulebook&&s.resumed&&s.shift.points>0);
 assert.equal(s.stopIdx,7);assert.equal(s.grip,0);assert.equal(s.v,0);
 await page.keyboard.press('r');await click('#pause [data-trip=new]');
 assert.deepEqual(await page.evaluate(()=>[__state().stopIdx,__state().resumed,__state().t]),[0,false,0]);
 console.log('First Shift quit, new document, restored Rulebook timetable and deliberate start over ✓');
},{freeze:true});
