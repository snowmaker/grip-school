import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {usingBrowser} from './browser.mjs';
import assert from 'node:assert/strict';
// Check the shipped game, then play a reproducible score on exactly the same
// synthesizer in Chrome's offline context so we can measure the waveform.
await usingBrowser(async page=>{
 const live=await page.evaluate(async()=>{
    const Native=window.AudioContext;
    let ac,loops=0,hits=0;
    window.AudioContext=class extends Native{
       constructor(){super();ac=this;}
       createBufferSource(){
          const node=super.createBufferSource(),go=node.start.bind(node);
          node.start=(...args)=>{if(node.loop)loops++;else hits++;return go(...args);};
          return node;
       }
    };
    document.querySelector('.depart').click();
    if(!ac)throw Error('No audio after activation');
    await ac.resume();
    __grip.gong();
    __grip.gong();
    const afterGong=hits;
    __sim(2);
    if(hits!==afterGong)throw Error('simulation played audio');
    const sleep=()=>new Promise(r=>setTimeout(r,45));
    __grip.pause(true);await sleep();const frozen=ac.state;
    __grip.pause(false);await sleep();const playing=ac.state;
    __grip.menu();await sleep();const home=ac.state;
    return {loops,afterGong,frozen,playing,home};
 });
 console.log('Live graph',live);
 assert.deepEqual(live,{loops:8,afterGong:1,frozen:'suspended',playing:'running',home:'suspended'});
 const src=readFileSync('src/audio.js','utf8')+'\n'+readFileSync('src/geometry.js','utf8').split('\n').find(x=>x.startsWith('function rand('))+
  '\n'+readFileSync('src/route.js','utf8').split('\n').filter(x=>/^const (mix|smooth|clamp)=/.test(x)).join('\n');
 const run=await page.evaluate(async src=>{
    const cableMixer=Function(src+'\nreturn cableMixer;')();
    const hz=44100,seconds=21;
    const ac=new OfflineAudioContext(2,hz*seconds,hz),events={};
    const at=performance.now();
    const mixer=cableMixer(ac,(id,level,t)=>{(events[id]??=[]).push([level,t]);});
    const creation=Math.round(performance.now()-at);
    const s={s:17,v:0,slide:false,grip:0,wheel:0,onRope:true,t:0,sandLead:0,slip:0,locked:false,boardDur:1.6,boardT:1.6};
    const p={moving:3,walking:9};
    const min=v=>Math.min(1,Math.max(0,v));
    for(let i=0;i<hz*seconds;i+=735){
       const t=i/hz;
       if(i===735*19*60)mixer.signal('pin',t);
       s.t=t;s.boardT=1.6-t;
       if(i===735*96||i===735*114)mixer.signal('signal',t);
       if(i===735*9*60)mixer.signal('gong',t);
       s.v=4.247*min((t-2.48)/3.65)*min((15.2-t)/2.65);
       s.s+=s.v/60;
       s.grip=(.385*min((t-2.12)/.86)+.615*min((t-6.16)/1.18))*min((12.56-t)/.93);
       s.locked=t>=6.13&&t<12.24;
       s.slip=4.247-s.v;s.wheel=min((t-10)*1.54)*min((11.57-t)*3);
       s.sandLead=t>=11.65&&t<12.53?2.73:0;s.sandM=t>=12.53?40:0;
       s.wheel+=min((t-12.35)*2.13)*min(16-t);
       s.slide=t>13.9&&t<14.673;
       mixer.update(s,t>7.95,null,p,t);
    }
    const out=await ac.startRendering(),a=out.getChannelData(0),b=out.getChannelData(1);
    let peak=0,diff=0;
    for(let i=0;i<a.length;i++){peak=Math.max(peak,Math.abs(a[i]),Math.abs(b[i]));diff+=Math.abs(a[i]-b[i]);}
    const rms=(start,end)=>{
       let sum=0;
       for(let i=Math.floor(start*hz);i<end*hz;i++)sum+=a[i]**2+b[i]**2;
       return Math.round(10000*Math.sqrt(sum/(2*(end-start)*hz)))/10000;
    };
    const spectrum=(start,freq)=>{
      let sin=0,cos=0;
      for(let n=0;n<.17*hz;n++){
        const i=Math.floor(start*hz)+n,phase=2*Math.PI*n*freq/hz;
        sin+=a[i]*Math.sin(phase);cos+=a[i]*Math.cos(phase);
      }
      return Math.hypot(sin,cos);
    };
    const stats={creation,peak,diff:diff/a.length,floor:rms(.32,1.46),rear:rms(1.61,1.82),
      grip:rms(3.26,5.1),gong:rms(9,9.56),shoes:rms(10.43,11.21),grit:rms(12.55,12.77),firstGrain:events.crunch?.[0][1],harbor:rms(16.6,18.4),pin:rms(19,19.24),
      bright:spectrum(1.62,1426)/spectrum(1.62,526),bronze:spectrum(9.03,526)/spectrum(9.03,1426)};
    const bytes=new ArrayBuffer(4*a.length),pcm=new Int16Array(bytes);
    for(let i=0;i<a.length;i++){pcm[i*2]=32767*a[i];pcm[i*2+1]=32767*b[i];}
    let data='';for(let i=0;i<pcm.length*2;i+=24576)data+=btoa(String.fromCharCode(...new Uint8Array(bytes,i,Math.min(24576,pcm.length*2-i))));
    return {stats,hz,data,hits:Object.fromEntries(Object.entries(events).map(([k,v])=>[k,v.length]))};
 },src);
 console.log('Stereo RMS and partial ratios',run.stats,run.hits);
 mkdirSync('work',{recursive:true});
 const audio=Buffer.from(run.data,'base64'),bytes=audio.length,header=Buffer.alloc(44);
 header.write('RIFF',0);header.writeUInt32LE(bytes+36,4);header.write('WAVEfmt ',8);header.writeUInt32LE(16,16);
 header.writeUInt16LE(1,20);header.writeUInt16LE(2,22);header.writeUInt32LE(run.hz,24);header.writeUInt32LE(run.hz*4,28);
 header.writeUInt16LE(4,32);header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(bytes,40);
 writeFileSync('work/car-27.wav',Buffer.concat([header,audio]));
 const v=run.stats;
 assert(v.peak<.999&&v.peak>.216);assert(v.diff>.001);assert(v.floor>.006&&v.floor<.1);
 for(const k of ['rear','grip','gong','shoes','harbor'])assert(v[k]>v.floor*1.14,k+' too quiet');
 assert(v.firstGrain>=12.53&&v.firstGrain<12.55&&run.hits.crunch===2&&v.grit>1.14*v.floor);
 assert(v.bright>9&&v.bronze>9);assert.equal(run.hits.gong,1);assert.equal(run.hits.signal,2);
 assert.equal(run.hits.clamp,3);assert(v.pin>1.2*v.floor);assert(run.hits.axle>47&&run.hits.harbor===1);
 console.log('Two distinct bells, no sample clipping, idle rope, four wheelsets, wood and harbor ✓');
},{freeze:true,width:680,height:400});
