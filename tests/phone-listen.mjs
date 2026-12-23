// Read a parallel, unconnected Web Audio analyser. The game's own compressor
// remains connected to the normal destination. The test never calls resume().
import {strict as assert} from 'node:assert';
import {engine,openPhone,waitFor,tap} from './phone-runtime.mjs';
export async function listen(device,checkOpening){
 const browser=await engine(device);
 const errors=[];
 try{
    const page=await openPhone(browser,device,{report:errors,setup:p=>p.addInitScript(()=>{
       const proto=AudioContext.prototype,make=proto.createDynamicsCompressor;
       proto.createDynamicsCompressor=function(...init){
          const limiter=make.apply(this,init);
          const meter=this.createAnalyser();meter.fftSize=4096;
          limiter.connect(meter);
          window.levels=()=>{
             const x=new Float32Array(meter.fftSize);
             meter.getFloatTimeDomainData(x);
             return {audio:this.state,rate:this.sampleRate,seconds:+this.currentTime.toFixed(3),
                 peak:+Math.max(...x.map(Math.abs)).toFixed(6)};
          };
          return limiter;
       };
    })});
    await waitFor(page,'home');
    assert.equal(await page.evaluate(()=>__state().audio),'off');
    await tap(page,'ride-L4');await waitFor(page);
    let first=null;
    for(let i=0;i<18;i++){
       first=await page.evaluate(()=>window.levels?.()||{audio:__state().audio});
       if(first.peak>.00001&&first.seconds>.2)break;
       await page.waitForTimeout(100);
    }
    console.log('Mixer on first tap',device,JSON.stringify(first),errors);
    assert.deepEqual(errors,[]);
    assert(first.audio==='running'&&first.peak>0&&first.seconds>0);
    if(checkOpening)await checkOpening(page);
    await tap(page,'pause');await waitFor(page,'pause');await page.waitForTimeout(200);
    const stopped=await page.evaluate(()=>levels());
    await tap(page,'resume');await waitFor(page);await page.waitForTimeout(580);
    const resumed=await page.evaluate(()=>levels());
    console.log('Mixer after pause',device,stopped.audio,resumed.audio,resumed.seconds);
    assert.equal(stopped.audio,'suspended');
    assert(resumed.seconds>stopped.seconds&&resumed.audio==='running');
    assert.deepEqual(errors,[]);
    return {first,stopped,resumed};
 }finally{await browser.close();}
}
if(process.argv[1]?.endsWith('/phone-listen.mjs')){
 for(const d of process.argv.length>2?process.argv.slice(2):['iphone15-portrait','pixel7-portrait'])await listen(d);
}
