import {chromium,webkit,devices} from 'playwright';
import {resolve} from 'node:path';
import {existsSync,mkdirSync} from 'node:fs';
export const server=process.env.GRIP_URL||'http://127.0.0.1:8789/index.html';
export const configs={
 'pixel7-portrait':'Pixel 7','pixel7-landscape':'Pixel 7 landscape',
 'iphone15-portrait':'iPhone 15','iphone15-landscape':'iPhone 15 landscape',
 'iphone-se-portrait':'iPhone SE','iphone-se-landscape':'iPhone SE landscape',
 'small-portrait':'iPhone SE'
};
export function config(device){
 const spec={...devices[configs[device]]};
 if(!spec.hasTouch)throw Error('Invalid device '+device);
 if(device.startsWith('iphone-se-'))spec.screen=spec.viewport=device.endsWith('portrait')?{width:375,height:667}:{width:667,height:375};
 const web=spec.defaultBrowserType==='webkit';
 delete spec.defaultBrowserType;
 return {spec,web};
}
export async function engine(device){
 const {web}=config(device);
 const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-gpu-compositing','--num-raster-threads=2'];
 if(!web)return chromium.launch({args});
 const binary=process.env.WEBKIT_BIN||'work/mobile/wk';
 return webkit.launch(existsSync(binary)?{executablePath:resolve(binary)}:{});
}
export async function openPhone(browser,device,{freeze=false,url=server,report=[],trace=false,setup,load=true,overrides={}}={}){
 const {spec,web}=config(device);
 const page=await browser.newPage({...spec,...overrides});
 page.setDefaultTimeout(18000);
 page.on('console',msg=>{
    const kind=msg.type(),line=msg.text().slice(0,670);
    if(kind==='error')report.push(line);
    if(trace||kind==='error')console.log(kind,line);
 });
 page.on('pageerror',error=>{report.push(error.message);console.error('pageerror',error.message,error.stack?.slice(0,370));});
 page.on('request',r=>{
    if(!['data:','blob:'].some(a=>r.url().startsWith(a))&&r.resourceType()!=='document')
      report.push('Unexpected request '+r.url().slice(0,180));
 });
 if(freeze)await page.addInitScript(()=>{
   const raf=window.requestAnimationFrame.bind(window);let jobs=[],clock=0;
   window.requestAnimationFrame=fn=>jobs.push(fn);
   window.frameTime=async(dt=1/60,wait=true)=>{
      const list=jobs;jobs=[];
      if(!clock)clock=performance.now();
      clock+=dt*1000;
      list.forEach(fn=>fn(clock));
      if(wait)await new Promise(ok=>raf(()=>raf(ok)));
   };
 });
 if(setup)await setup(page);
 if(load){
    await page.goto(url,{waitUntil:'load',timeout:45000});
    await page.waitForFunction(()=>typeof window.__state==='function',null,{polling:100});
    await page.evaluate(async()=>{await window.__ready;await document.fonts.ready;});
 }
 return page;
}
export async function tap(page,act,dx=0,dy=0){
 const box=await page.evaluate(act=>{
   const b=document.querySelector('#p-shell button[data-do="'+act+'"]');
   const v=b?.getBoundingClientRect();
   if(v?.width&&v.height)return {x:v.x+v.width/2,y:v.y+v.height/2};
   return null;
 },act);
 if(!box)throw Error('No button for '+act);
 await page.touchscreen.tap(box.x+dx,box.y+dy);
}
export async function waitFor(page,mode='play'){
 await page.waitForFunction(m=>window.__state?.().view===m&&!window.__state().busy,mode,{polling:70,timeout:24000});
}
export async function snap(page,dir,name){
 mkdirSync(dir,{recursive:true});
 await page.screenshot({path:dir+'/'+name+'.jpg',scale:'css',type:'jpeg',quality:94,timeout:30000});
}

// Trusted finger events. On WebKit Playwright only wraps dispatchTapEvent,
// so use its automation session for press, travel and release as well.
export async function fingersFor(page,device){
 const {web}=config(device);
 const transport=web?page._connection.toImpl(page).delegate._pageProxySession:
    await page.context().newCDPSession(page);
 let latest=[];
 if(web)await page.evaluate(()=>{
    window.releasedTouches=0;
    document.addEventListener('touchend',e=>{if(e.isTrusted)releasedTouches++;},{capture:true});
 });
 const notify=async(type,pts=[])=>{
    const touchPoints=pts.map(({x,y,id=1})=>({x:Math.round(x),y:Math.round(y),id}));
    if(web&&type==='touchEnd'&&touchPoints.length===0&&latest.length){
       // WebKit reports changedTouches on release. Chromium represents
       // fingers still down, so its final event has no points at all.
       const n=await page.evaluate(()=>releasedTouches);
       await transport.send('Input.dispatchTouchEvent',{type,touchPoints:latest});
       latest=[];
       await page.waitForFunction(n=>releasedTouches>n,n,{polling:25,timeout:2200});
       return;
    }
    latest=touchPoints;
    return transport.send('Input.dispatchTouchEvent',{type,touchPoints});
 };
 const place=async which=>{
    const target=await page.evaluate(which=>{
       const b=document.querySelector('#p-controls button[data-do="'+which+'"]');
       const r=b.getBoundingClientRect(),slot=document.querySelector('#p-handle').getBoundingClientRect();
       return {x:['go','coast'].includes(which)?slot.x+slot.width/2:r.x+r.width/2,y:r.y+r.height/2};
    },which);
    return {x:Math.round(target.x),y:Math.round(target.y),id:1};
 };
 const sweep=async(from,to,duration=320,n=8)=>{
    const start=await place(from),end=await place(to);
    await notify('touchStart',[start]);
    for(let j=1;j<=n;j++){
       if(duration)await page.waitForTimeout(duration/n);
       const u=(1-Math.cos(j*Math.PI/n))*.5;
       await notify('touchMove',[{x:start.x+(end.x-start.x)*u,y:start.y+(end.y-start.y)*u}]);
    }
    await notify('touchEnd');
 };
 return {web,place,notify,sweep,transport};
}
