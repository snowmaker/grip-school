import {usingBrowser} from './browser.mjs';
import {drive} from './pilot.mjs';
import assert from 'node:assert/strict';
const sizes=[[2560,1440],[2304,1080],[1920,1080],[1536,864],[1366,768],[1280,720],[1024,620],[960,540]];
await usingBrowser(async page=>{
 await page.addScriptTag({content:'window.drive='+drive.toString()+';'});
 const failures=[];
 for(let [width,height] of sizes){
   await page.setViewportSize({width,height});
   const stats=await page.evaluate(()=>{
     const issues=[],get=s=>document.querySelector(s);
     const check=s=>{
       const element=get(s);
       if(!element)return issues.push('missing '+s);
       const b=element.getBoundingClientRect();
       if(b.x<-1||b.y<-1||b.right>innerWidth+1||b.bottom>innerHeight+1||!b.width||b.height<1)issues.push([s,'offscreen',b.x,b.y,b.width,b.height]);
       if(element.scrollWidth>element.clientWidth+2)issues.push([s,'too wide',element.clientWidth,element.scrollWidth]);
       const pt=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
       if(!element.contains(pt))issues.push([s,'covered',pt?.className]);
     };
     __grip.menu();
     for(const s of ['#dispatch .headboard h1','.depart','.controls-row button','.foot-links button','.day-ticket','.credit'])check(s);
     __grip.menu('classes');check('#lessons button[data-l=L1]');check('.book-title button');
     __grip.menu('guide');check('.pages');check('.tabs button');
     __grip.menu('settings');check('.weather button');check('[data-option=coach]');
     __lesson(1);check('#break');
     __grip.pause(true);check('#pause [data-screen=resume]');
     for(let id of [1,2,3,4,5,6,'EX','SHIFT','DAILY']){
       __lesson(id,{book:true});__grip.pause(true);
       for(let sel of ['.briefing h2','.briefing p','.line-progress','[data-screen=resume]','[data-screen=guide]','[data-screen=camera]','[data-screen=classes]'])check('#pause '+sel);
       if(id==='SHIFT')check('#pause [data-screen=schedule]');
       if(id==='EX'&&!get('#pause .briefing').innerText.includes('21 stops'))issues.push('wrong Rulebook briefing');
     }
     __lesson(1);__grip.pause(true);
     __grip.photo();for(const s of ['#lens','#snap','#exitStudio'])check(s);__grip.exitPhoto();
     __grip.photo(true);for(const s of ['#lens','#snap','#exitStudio','#position','#play'])check(s);__grip.exitPhoto();
     __lesson(2);__sim(150,drive(__grip,{skipDrop:true}));
     for(const s of ['[data-act=log]','[data-act=retry]','[data-act=save]','[data-act=replay]'])check(s);
     get('[data-act=log]').click();
     check('#log-body [data-close]');
     const events=get('#ledger .events');events.scrollTop=events.scrollHeight;
     check('.incident');get('.incident').click();
     for(const s of ['#lens','#exitStudio','#position','#play','#snap'])check(s);
     const pane=get('.clip-card').getBoundingClientRect(),bar=get('.film-bar').getBoundingClientRect();
     if(pane.left<0||pane.right>innerWidth+1||pane.top<0||pane.bottom>bar.top-24)issues.push('clip caption overlap');
     if(innerWidth>=500&&innerHeight<=430&&bar.height>68)issues.push('wrapped film controls');
     get('#exitStudio').click();check('.incident');
     get('[data-close]').click();check('[data-act=log]');
     return issues;
   });
   console.log(width+' × '+height,stats.length?JSON.stringify(stats):'✓');
   failures.push(...stats);
 }
 assert.equal(failures.length,0);
},{freeze:true});
