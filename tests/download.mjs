import {usingBrowser} from './browser.mjs';
import {drive} from './pilot.mjs';
import {loadImage,createCanvas} from '@napi-rs/canvas';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
mkdirSync('work/exports',{recursive:true});
await usingBrowser(async page=>{
 async function clickVisible(selector){
   const box=await page.locator(selector).boundingBox();assert(box);
   await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
 }
 async function getImage(selector,ratio){
   const visible=await page.locator(selector).isVisible();assert(visible,selector+' is hidden');
   const [download]=await Promise.all([page.waitForEvent('download',{timeout:90000}),clickVisible(selector)]);
   const path='work/exports/'+download.suggestedFilename();
   await download.saveAs(path);const image=await loadImage(path);
   assert.equal(image.width,ratio[0]);assert.equal(image.height,ratio[1]);
   const c=createCanvas(128,100),p=c.getContext('2d');p.drawImage(image,0,0,c.width,c.height);
   const colors=new Set(new Uint32Array(p.getImageData(0,0,c.width,c.height).data.buffer));
   assert(colors.size>1000,'blank image?');
   if(selector==='#snap'){
      // During a switch the previous camera may still be in the old
      // back buffer. Match the photograph to the newly presented view,
      // omitting the replay controls and the small HUD around its edges.
      const pixels=p.getImageData(8,10,112,65).data;
      await page.evaluate(()=>tick(0));
      const view=await page.screenshot();
      p.drawImage(await loadImage(view),0,0,c.width,c.height);
      const screen=p.getImageData(8,10,112,65).data;
      let sum=0;
      for(let i=0;i<screen.length;i+=4){
         for(let k=0;k<3;k++)sum+=Math.abs(pixels[i+k]-screen[i+k]);
      }
      const error=sum/(screen.length*.75);
      console.log('Mean difference from displayed frame',error.toFixed(2),'/ 255');
      assert(error<7,'wrong camera or stale frame exported');
   }
   console.log(download.suggestedFilename(),image.width+'×'+image.height,colors.size,'sample colors ✓');
 }
 await page.addScriptTag({content:'window.drive='+drive.toString()});
 await page.evaluate(async()=>{
   __lesson('L1');__sim(200,drive(__grip));await tick();
 });
 await getImage('[data-act=save]',[1400,1548]);
 await page.evaluate(async()=>{document.querySelector('[data-act=replay]').click();await tick();});
 // The first save during motion used to invalidate WebGPU history.
 const initial=await page.evaluate(()=>__perf().backend);
 if(process.env.CHECK_PHOTOS)assert.equal(initial,process.env.CHECK_PHOTOS);
 const photo=async(w=966,h=544)=>{
    await getImage('#snap',[w,h]);
    const {backend,deviceFallback,postFailure,post}=await page.evaluate(async()=>{await tick();return __perf();});
    assert.equal(backend,initial);assert(!deviceFallback&&!postFailure);
    console.log('Same renderer after the save',backend,post);
 };
 await photo();
 if(process.env.CHECK_PHOTOS){
    await photo();
    await page.selectOption('#lens','front');await photo();
    await page.selectOption('#lens','tail');
    await page.setViewportSize({width:1264,height:712});
    await page.waitForFunction(()=>__perf().viewport[0]===1264,null,{polling:40});
    await page.evaluate(()=>tick());await photo(1264,712);
    await page.evaluate(()=>__quality('fast'));await photo(1264,712);
    await page.evaluate(()=>__quality('auto'));await photo(1264,712);
    await page.click('#exitStudio');
    await page.evaluate(async()=>{__lesson('L4');await tick();__grip.photo();await tick();});
    await page.selectOption('#lens','hyde-crest-cab');await photo(1264,712);
    await clickVisible('#exitStudio');
    return;
 }
 await clickVisible('#exitStudio');
 assert(await page.locator('#result').isVisible(),'No return to clipboard');
},{width:966,height:544,freeze:true});
