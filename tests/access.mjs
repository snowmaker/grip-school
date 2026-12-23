// Exercise both entry paths on the shipping URL and a fresh browser profile.
import {usingBrowser,URL as gameURL} from './browser.mjs';
import assert from 'node:assert/strict';
const entry=new URL(gameURL);
entry.searchParams.set('unlock','all');
await usingBrowser(async page=>{
 const click=selector=>page.evaluate(sel=>document.querySelector(sel).click(),selector);
 const locks=()=>page.locator('#lessons [disabled]').count();
 const code=async (word='GRIPMAN')=>{for(const k of word)await page.keyboard.press(k);};
 const reload=async()=>{
    await page.reload({waitUntil:'load',timeout:60000});
    await page.waitForFunction(()=>typeof window.__sim==='function',null,{polling:100,timeout:60000});
    await page.evaluate(async()=>{await __ready;await tick(.05);});
 };
 const classes=()=>click('#intro [data-screen="classes"]');
 const notice=()=>page.textContent('#access-note');
 await page.evaluate(async()=>tick(.05));
 assert.equal(page.url(),gameURL,'consume unlock flag');
 await classes();assert.equal(await locks(),0);
 for(const id of ['L6','EX','SHIFT'])assert(await page.isEnabled('#lessons [data-l='+id+']'));
 await click('#lessons + .controls-row [data-screen=settings]');
 await click('[data-option=book]');assert.equal(await page.getAttribute('[data-option=book]','aria-checked'),'true');
 await code(); // Settings isn't a code entry screen.
 await click('[data-screen=classes]');assert.equal(await locks(),0);
 await reload();await classes();assert.equal(await locks(),0,'URL unlock survives reload');
 await code('gripman');assert.equal(await locks(),7);
 await code('gripmyn');assert.equal(await locks(),7);
 await code('GRIpMAn');assert.equal(await locks(),0);
 assert.equal(await notice(),'All classes unlocked');
 await reload();await classes();assert.equal(await locks(),0,'keyboard unlock survives reload');
 await page.keyboard.press('Escape');
 await code();await classes();assert.equal(await locks(),7);
 assert.doesNotMatch(await page.innerText('#intro'),/GRIPMAN|unlock=all/i);
 await reload();await classes();assert.equal(await locks(),7,'relock survives reload');
 await page.keyboard.press('Escape');await code();assert.equal(await notice(),'All classes unlocked');
 await classes();await click('[data-l=L3]');
 assert.equal(await page.evaluate(()=>__state().rulebook),true);
 await code();await page.evaluate(()=>__grip.menu('classes'));assert.equal(await locks(),0);
 console.log('URL, home and classes, relock, keyboard scope, reload and Rulebook ✓');
},{freeze:true,entry:entry.href});
