// Reference display throughput on a virtual X screen. The GPU clears
// a canvas while a second instrument layer is composited at the same size.
// This is an environment control. It never estimates the game's frame rate.
import {chromium} from 'playwright-core';
const flags=['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=vulkan','--use-vulkan=native','--enable-features=Vulkan','--disable-vulkan-surface','--disable-dev-shm-usage'];
for(const cap of ['normal','uncapped']){
 const browser=await chromium.launch({headless:false,executablePath:process.env.CHROME,args:cap==='normal'?flags:[...flags,'--disable-frame-rate-limit','--disable-gpu-vsync']});
 try{
    const page=await browser.newPage({viewport:{width:2560,height:1440},deviceScaleFactor:1});
    await page.setContent('<style>html,body{margin:0;overflow:hidden}canvas{position:fixed;left:0;top:0}</style><canvas></canvas><canvas></canvas>');
    for(const W of [2560,1280]){
       const H=W*9/16;
       await page.setViewportSize({width:W,height:H});
       for(const both of [false,true]){
          const info=await page.evaluate(async ({W,H,both})=>{
             const [a,b]=document.querySelectorAll('canvas');a.width=b.width=W;a.height=b.height=H;b.style.display=both?'block':'none';
             const gl=a.getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');
             const ctx=b.getContext('2d');
             let n=0,start=performance.now(),last=start;
             while(last-start<1360){
                await new Promise(requestAnimationFrame);
                const f=Math.sin(n/40)*.5+.5;
                gl.clearColor(f,.52,1-f,1);gl.clear(gl.COLOR_BUFFER_BIT);
                if(both){
                   ctx.clearRect(0,0,W,H);
                   ctx.fillStyle='#327452';ctx.fillRect(0,0,W*f,100);
                   ctx.fillRect(W*(1-f),H-92,W,92);
                }
                n++;last=performance.now();
             }
             return [gl.getParameter(e.UNMASKED_RENDERER_WEBGL),+(n*1000/(last-start)).toFixed(2)];
          },{W,H,both});
          console.log(cap,W,both?'GL + overlay':'GL only',info[1],info[0]);
       }
    }
 }finally{await browser.close()}
}
