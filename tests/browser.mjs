import {packaged} from './packaged.mjs';
import {existsSync} from 'node:fs';
import {URL as Address} from 'node:url';
import {chromium} from 'playwright-core';
const gpu=process.env.TEST_WEBGPU==='1';
export const URL=process.env.GRIP_URL||'http://127.0.0.1:8789/index.html'+(gpu?'?renderer=webgpu&diagnostics=1':'');
export async function usingBrowser(cb,{width=1100,height=640,touch=false,freeze=false,snapshot=process.env.SNAPSHOT_FILE||null,entry=URL}={}){
 const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'];
 if(gpu)args.push('--enable-unsafe-webgpu','--use-vulkan=swiftshader','--enable-features=Vulkan');
 // Keep the default headless path. A hardware display can also run
 // identical controls and assertions on the native renderer.
 const hardware=process.env.NVIDIA==='1'&&Boolean(process.env.CHROME);
 const browser=await chromium.launch(hardware?
   {executablePath:process.env.CHROME,headless:false,args:[
     '--enable-gpu','--ignore-gpu-blocklist','--disable-dev-shm-usage',
     '--enable-unsafe-webgpu','--use-gl=angle','--use-angle=vulkan',
     '--use-vulkan=native','--enable-features=Vulkan','--disable-vulkan-surface'
   ]}:{args});
 try{
 const page=await browser.newPage({viewport:{width,height},hasTouch:touch});
 const errors=[];
 const assets=new Address('assets/',URL).href;
 if(snapshot&&assets.startsWith('http'))await page.route(assets+'**/*',async route=>{
    const path=packaged(route.request().url().slice(assets.length));
    if(!path.includes('..')&&existsSync(path))await route.fulfill({path});
    else await route.continue();
 });
 page.on('pageerror',e=>{errors.push(e.stack); console.error(e.stack)});
 page.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}});
 page.on('request',r=>{
    if(r.url().startsWith('data:')||r.url().startsWith('blob:'))return;
    if([URL,entry].includes(r.url())&&r.isNavigationRequest()&&r.resourceType()==='document')return;
    if(assets.startsWith('http')&&r.url().startsWith(assets)&&/\.(wasm|js|glb|ktx2|bin|webp|jpg|png)$/.test(r.url()))return;
    errors.push('Unexpected request '+r.url());
 });
 page.on('websocket',socket=>errors.push('Unexpected socket '+socket.url()));
 if(freeze)await page.addInitScript(()=>{const raf=window.requestAnimationFrame;let queue=[];window.requestAnimationFrame=cb=>queue.push(cb);window.tick=async(dt=1/60)=>{window.current=(window.current||performance.now())+dt*1000;const run=queue;queue=[];run.forEach(cb=>cb(current)); await new Promise(r=>raf(()=>raf(r)));};});
 if(snapshot)for(const address of new Set([entry,URL]))await page.route(address,route=>route.fulfill({path:snapshot,contentType:'text/html; charset=utf-8'}));
 await page.setDefaultTimeout(90000);await page.goto(entry,{waitUntil:'load',timeout:60000});
 await page.waitForFunction(()=>typeof window.__sim==='function',null,{polling:100,timeout:60000});
 await page.evaluate(async()=>{await window.__ready; await Promise.all([...document.fonts].map(font=>font.load()));await document.fonts.ready;});
 const result=await cb(page,browser);
 if(errors.length)throw Error(errors.join('\n'));
 return result;
 }finally{await browser.close();}
}
