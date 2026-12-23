// Instrument fixtures. phone-play drives the real route from the title.
// Here use the same front and rear positions as the desktop incursion tests.
import assert from 'node:assert/strict';
import {engine,openPhone,snap,server,waitFor,config} from './phone-runtime.mjs';
import {watchPhone,audit} from './phone-audit.mjs';
import {resolve} from 'node:path';
const dir=process.env.RULER_DIR||'shots/phone-ruler';
const snapshot=process.env.SNAPSHOT_FILE;
const devices=process.argv.slice(2);
for(const device of devices.length?devices:['pixel7-portrait','iphone15-landscape','iphone-se-portrait']){
 const browser=await engine(device),errors=[],checks=[];
 try{
   const page=await openPhone(browser,device,{freeze:true,report:errors,setup:async p=>{
      if(snapshot)await p.route(server,route=>route.fulfill({path:resolve(snapshot),contentType:'text/html'}));
      await watchPhone(p,device);
   }});
   await page.evaluate(()=>frameTime());
   for(const [id,index,positions] of [['L4',0,[-20,-8,0,4]],['L3',1,[-4,0]]]){
      await page.evaluate(id=>__lesson(id),id);
      await waitFor(page);await page.evaluate(()=>frameTime());
      for(const off of positions){
        const probe=await page.evaluate(({index,off})=>{
           const {S,L}=__grip,mark=L.stops[index];
           Object.assign(S,{state:'running',boardT:0,cleared:true,dwelling:false,stopIdx:index,
              s:mark.s+off,t:12.8,grip:0,locked:false,v:off<-5?4.247:0,wheel:off<-5?0:1});
           // At rest, let the actual stop rule take the mark. Moving
           // samples stay at their exact distance during the measurement.
           __sim(off<-5?0:1/120);
           const box=n=>document.querySelector('#p-stop-scale'+n).getBoundingClientRect();
           const track=box(''),car=box(' em'),zone=box(' b'),walk=box(' i');
           const txt=document.querySelector('#p-next').getBoundingClientRect();
           const read=n=>(n-track.left)*40/track.width-30;
           return {width:track.width,height:track.height,start:read(car.left),end:read(car.right),
             cross:read((walk.left+walk.right)*.5),overlap:car.left<walk.right-.15&&car.right>walk.left+.15,
             blocked:document.getElementById('p-stop-scale').classList.contains('p-blocking'),
             labelGap:track.top-txt.bottom,zone:[read(zone.left),read(zone.right)]};
        },{index,off});
        const name=device+'-'+id+(off>=0?'+':'')+off;
        // The simulator uses a frozen RAF queue. Present the live scene,
        // including WebKit's asynchronous WebGL layer, before copying it.
        await page.evaluate(async()=>{
           const gl=document.querySelector('#p-street').getContext('webgl2');
           for(let i=0;i<3;i++){
              await frameTime(.00001);
              gl.finish();
           }
        });
        if(config(device).web)await page.waitForTimeout(140);
        await snap(page,dir,name);
        await audit(page,checks,name,{assertNow:true});
        assert(probe.width>=176&&probe.height>=6&&probe.labelGap>=0,JSON.stringify({name,probe}));
        assert(Math.abs(probe.end-off)<.02&&Math.abs(probe.start-off+8.38)<.02);
        assert(probe.start>=-30&&Math.abs(probe.zone[0]+3.5)<.02&&Math.abs(probe.zone[1]-3.5)<.02);
        assert.equal(probe.cross<0,id==='L3');
        assert.equal(probe.blocked,Math.abs(off)===4);
        assert.equal(probe.overlap,probe.blocked);
      }
   }
   assert.deepEqual(errors,[]);
   console.log(device,checks.length,'instrument positions. Stripe, both platforms and red hatching agree within 2 cm.');
 }finally{await browser.close();}
}
