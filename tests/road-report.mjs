// Optional release check. Use a mouse to save the actual clipboard and open
// both types of incident from the trip log, then seek the recorded run.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {usingBrowser} from './browser.mjs';
import {drive} from './pilot.mjs';
import {setupPose} from './poses.mjs';
import {readPanel,delayedReader} from './read-panel.mjs';
const folder='shots/'+(process.env.TEST_ALBUM||'road-report');
mkdirSync(folder,{recursive:true});
await usingBrowser(async page=>{
 await page.addScriptTag({content:[drive,setupPose,readPanel,delayedReader].map(f=>'window.'+f.name+'='+f+';').join('\n')});
 const state=()=>page.evaluate(()=>{
   const {events,lessonGrade,roadLog,gradeTrail,score,t}=__state();
   return {events,lessonGrade,roadLog,gradeTrail,score,t};
 });
 async function click(selector) {
    const box=await page.locator(selector).boundingBox();
    assert(box,'Control hidden '+selector);
    const x=box.x+box.width/2,y=box.y+box.height/2;
    assert(await page.evaluate(({x,y,selector})=>document.querySelector(selector).contains(document.elementFromPoint(x,y)),{x,y,selector}),'Covered '+selector);
    await page.mouse.click(x,y);
 }
 const shot=name=>page.screenshot({path:folder+'/'+name+'.jpg',type:'jpeg',quality:94,timeout:120000});
 const cases=[
    ['red-sheet',/Signal A at Geary.*Truck Good eyes at Post/],
    ['red-violation',/Signal D at Geary/],
    ['red-book',/Failed.*Signal D at Geary/],
    ['shift-book-roads',/Truck Good eyes.*Tourist Good eyes/]
 ];
 for(const [name,mark] of cases){
    await page.evaluate(async n=>{setupPose(n);await tick(.016);},name);
    const label=await page.locator('#worksheet').getAttribute('aria-label');
    assert.match(label,mark);
    const before=await state(),target=folder+'/'+name+'.png';
    const download=page.waitForEvent('download');
    await click('[data-act=save]');
    const file=await download;
    await file.saveAs(target);
    const image=readFileSync(target);
    assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[1400,1548]);
    const bits=await page.evaluate(()=>document.getElementById('worksheet').toDataURL('image/png').split(',')[1]);
    assert(Buffer.from(bits,'base64').equals(image),'Saved image differs from the last rendered worksheet');
    console.log(name,'saved exactly',file.suggestedFilename(),before.gradeTrail.length,'passenger marks,',before.roadLog.length,'road entries');
    if(name!=='red-sheet')continue;
    await click('[data-act=log]');
    await shot('log');
    for(const code of ['signal','truck']){
       const n=await page.evaluate(code=>__state().notes.findIndex(m=>m.code===code),code);
       assert(n>=0);
       await click('[data-note="'+n+'"]');
       const e=before.events.find(v=>v.kind===code);
       const point=code==='signal'?e.greenAt-3.12:e.moveAt+.46;
       const inspect=async t=>page.evaluate(async where=>{
          const slider=document.querySelector('#position');
          slider.value=where;slider.dispatchEvent(new Event('input',{bubbles:true}));
          await tick(.016);
          const {view,t,events}=__state();
          const words=document.querySelector('.clip-card strong').textContent;
          return {view,t,events,lens:document.querySelector('#lens').value,words};
       },t);
       const first=await inspect(point);
       assert.equal(first.view,'replay');
       assert.equal(first.lens,'road-ahead');
       assert(Math.abs(first.t-point)<.002);
       assert.deepEqual(first.events,before.events);
       await shot('replay-'+code);
       await inspect(point+.66);
       assert.deepEqual(await inspect(point),first);
       await click('#exitStudio');
       assert(await page.locator('#ledger').isVisible());
       assert.deepEqual(await state(),before);
       console.log(code,'trip log, Track ahead, seek and return ✓');
    }
    await click('[data-close]');
    assert.deepEqual(await state(),before);
 }
 console.log('4 clipboard exports, 2 clips and return to results passed');
},{width:1366,height:768,freeze:true});
