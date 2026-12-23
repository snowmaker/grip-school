import {usingBrowser} from './browser.mjs';
import {drive} from './pilot.mjs';
import assert from 'node:assert/strict';
await usingBrowser(async page=>{
 const installDriver=()=>page.addScriptTag({content:'window.drive='+drive.toString()+';'});
 await page.evaluate(async()=>await window.__ready);
 await installDriver();
 const view=()=>page.evaluate(()=>__state().view);
 const press=s=>page.evaluate(s=>{const el=document.querySelector(s);if(!el)throw Error(s+' missing');el.click();},s);
 await press('[data-screen=guide]');
 await press('[data-site=market]');
 assert.equal(await view(),'turntable');
 assert.equal(await page.evaluate(()=>__sim(40).degrees),0);
 assert(await page.evaluate(()=>document.querySelector('#skip').disabled));
 await page.keyboard.down('Space');
 const turning=await page.evaluate(async()=>{await tick(.2);return __state().turntable;});
 assert.equal(turning.site,'market');assert(turning.effort>0);
 const release=await page.evaluate(()=>{
    let t=__state().turntable;
    for(let i=0;i<400&&!t.inWindow;i++)t=__sim(.05);
    return [t,document.querySelector('#turn-action').textContent];
 });
 assert(release[0].inWindow);assert.match(release[1],/Release Space/);
 await page.keyboard.up('Space');
 const pin=await page.evaluate(()=>__sim(2));
 assert.equal(pin.grade,'A+');assert.equal(pin.degrees,180);
 await page.evaluate(()=>__sim(4));
 await press('[data-site=beach]');
 assert.equal(await page.evaluate(()=>__state().turntable.site),'beach');
 const box=await page.locator('#push').boundingBox();
 await page.mouse.move(box.x+20,box.y+10);await page.mouse.down();
 assert(await page.evaluate(()=>__sim(6).degrees>30));
 await page.mouse.move(55,30);await page.mouse.up();
 assert.equal(await page.evaluate(()=>__sim(4).speed),0);
 await page.keyboard.down('Space');
 assert.equal(await page.evaluate(()=>__sim(26).grade),'C');
 await page.keyboard.up('Space');
 await press('[data-site=beach]');
 assert(await page.evaluate(()=>__state().turntable.canSkip));
 await press('#skip');
 const daily=await page.evaluate(async()=>{
    __grip.menu();
    const tap=s=>document.querySelector(s).click();
    tap('.day-ticket');__sim(130,drive(__grip));
    let copied;
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{copied=text;}}});
    const text=__state().share;
    tap('[data-act=copy]');await Promise.resolve();
    if(!text||text!==copied)throw Error('copy missing');
    const line=document.querySelector('#copy-line');
    navigator.clipboard.writeText=async()=>{throw Error('denied');};
    document.execCommand=()=>false;
    tap('[data-act=copy]');await Promise.resolve();await Promise.resolve();
    if(line.selectionEnd-line.selectionStart!==text.length)throw Error('selection fallback');
    return text;
 });
 console.log(daily,'· copy and selectable fallback ✓');
 const school=await page.evaluate(()=>{
   __grip.menu('classes');
   const ids=__grip.LESSONS.filter(l=>l.id!=='DAILY').map(l=>l.id);
   const result=[];
   for(let id of ids){
     const btn=document.querySelector('#lessons [data-l="'+id+'"]');
     if(btn.disabled)throw Error(id+' locked');
     btn.click();const site=__state().turntable?.site;
     if(site)document.querySelector('#skip').click();
     if(__state().lesson!==id)throw Error(id+' did not start');
     __sim(1780,drive(__grip));let score=__state().lessonGrade;
     if(!__state().passed)throw Error(id+' did not pass');
     result.push({id,site,score});
     document.querySelector('[data-act=menu]').click();
   }
   return result;
 });
 for(let {id,site,score} of school){
    assert.equal(site,['EX','SHIFT'].includes(id)?'market':undefined);
    console.log('Class button and report',id,score,site?'via '+site:'');
 }
 await page.reload({waitUntil:'load'});
 await page.waitForFunction(()=>typeof window.__sim==='function',null,{polling:100,timeout:60000});
 await page.evaluate(async()=>await window.__ready);
 await installDriver();
 const saved=await page.evaluate(()=>{
    __grip.menu('classes');return Array.from(document.querySelectorAll('#lessons .lesson')).map(b=>[b.dataset.l,b.disabled,b.querySelector('.best')?.textContent.split(' ')[0]]);
 });
 assert.deepEqual(saved,school.map(({id,score})=>[id,false,score]));
 console.log('Both turntables, skip, school progression and reload with saved bests ✓');
 await page.evaluate(async()=>{
    __lesson(1);__sim(1.87);await tick(.03);
    document.getElementById('view').addEventListener('wheel',e=>{
       if(e.isTrusted)window.wheels=(window.wheels||0)+1;
    });
 });
 await page.mouse.move(535,299);
 const scroll=async(dy,count)=>{
    await page.mouse.wheel(0,dy);
    await page.waitForFunction(n=>window.wheels===n,count,{polling:50,timeout:9000});
    return page.evaluate(()=>__state().grip);
 };
 assert.equal(await scroll(-100,1),.05);
 assert(Math.abs(await scroll(-4,2)-.055)<.0001);
 assert(Math.abs(await scroll(100,3)-.005)<.0001);
 await page.keyboard.down('ArrowUp');
 await page.evaluate(()=>{__sim(.91);});
 await page.keyboard.up('ArrowUp');
 // At green the dies catch, then lose purchase on the rise. The v1
 // assertion sampled after pickup and assumed it was a permanent lock.
 const take=await page.evaluate(()=>{__sim(3.6);return __state();});
 assert(take.locked&&take.v===4.247&&take.lurches===0);
 const sag=await page.evaluate(()=>{__sim(.9);return __state();});
 assert(!sag.locked&&sag.v<take.v&&sag.straining&&sag.lurches===0);
 await page.keyboard.down('ArrowDown');await page.keyboard.down('Space');
 const before=await page.evaluate(()=>{__sim(.2);return __state();});
 assert(before.wheel>.42&&before.grip<.19);
 const after=await page.evaluate(()=>{window.dispatchEvent(new Event('blur'));__sim(12);return __state();});
 await page.keyboard.up('ArrowDown');await page.keyboard.up('Space');
 assert(after.paused&&before.t===after.t&&before.s===after.s);
 console.log('Chromium wheel, precision scroll, arrow keys, brake and loss of focus ✓');
 await page.evaluate(()=>{
   __lesson('SHIFT',{book:true});__sim(1600,drive(__grip));document.querySelector('[data-act=log]').click();
   const list=document.querySelector('#ledger .events'),row=list.querySelector('.entry:last-of-type');
   row.scrollIntoView({block:'center'});row.focus({preventScroll:true});
   window.logSample={at:list.scrollTop,which:row.dataset.note,t:__state().t,best:localStorage.grip_best};
 });
 await page.keyboard.press('Enter');
 const clip=await page.evaluate(async()=>{
   await tick(.04);
   const {which}=window.logSample;
   return {active:__state().view,t:__state().t,expected:__state().notes[Number(which)].t,caption:document.querySelector('.clip-card strong')?.textContent};
 });
 assert.equal(clip.active,'replay');assert(clip.caption);
 assert(Math.abs(clip.expected-clip.t-5.96)<.02);
 await page.keyboard.press('Escape');
 const back=await page.evaluate(()=>({
    restored:document.activeElement?.dataset.note===logSample.which,
    scroll:Math.abs(document.querySelector('#ledger .events').scrollTop-logSample.at),
    live:__state().t===logSample.t&&__state().done,
    saved:localStorage.grip_best===logSample.best
 }));
 assert.deepEqual(back,{restored:true,scroll:0,live:true,saved:true});
 await page.keyboard.press('Escape');
 assert(await page.evaluate(()=>document.activeElement.dataset.act==='log'));
 console.log('Last First Shift timestamp, keyboard playback, focus, scroll and score restoration ✓');
},{freeze:true});
