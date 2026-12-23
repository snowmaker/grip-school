// Deterministic recording of a genuine Pixel touch session. The overlay
// follows trusted pointer events only. Cuts skip stretches of straight track.
// PREVIEW=1 records a sparse set of proof frames before the final capture.
// FROM / UNTIL split a long capture. The same gestures run in every chunk.
import {mkdirSync,writeFileSync,readFileSync,existsSync,linkSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {engine,openPhone,waitFor,fingersFor} from './phone-runtime.mjs';
import assert from 'node:assert/strict';
const preview=process.env.PREVIEW==='1',fps=+process.env.RATE||24;
const where='work/mobile/'+(process.env.MOVIE_SET||(preview?'proof-reel':'film'));
const dir=where+'/frames',first=+process.env.FROM||0,limit=+process.env.UNTIL||1e5;
const device='pixel7-portrait';
const read=name=>readFileSync(name,'utf8');
const digest=createHash('sha256').update(read('web/index.html')).digest('hex');
const start=Date.now(),errors=[],samples=[],cuts=[],visuals=[];
const path=i=>dir+'/'+String(i).padStart(5,'0')+'.jpg';
mkdirSync(dir,{recursive:true});
// A timeout may leave useful frames. Never mix two deliveries or two edits.
const stamp=where+'/source.json';
const source={digest,device,preview,fps,edit:createHash('sha256').update(read(new URL(import.meta.url))).digest('hex')};
if(existsSync(stamp))assert.deepEqual(JSON.parse(read(stamp)),source,'Use a new MOVIE_SET for a new cut or build.');
else writeFileSync(stamp,JSON.stringify(source,null,2));
const browser=await engine(device);
let n=0;
try{
 const p=await openPhone(browser,device,{freeze:true,report:errors,overrides:{deviceScaleFactor:1.75}});
 const fingers=await fingersFor(p,device);
 await waitFor(p,'home');
 await p.evaluate(()=>{
    const dot=document.createElement('div'),ripple=document.createElement('div');
    dot.setAttribute('aria-hidden','true');
    dot.style.cssText='position:fixed;left:-25px;top:-25px;pointer-events:none;border-radius:50%;width:50px;height:50px;border:2.5px solid white;box-shadow:0 1px 4px #000b,0 0 0 2px #163c3980,inset 0 0 0 2px #12201c4f;z-index:1300;background:radial-gradient(#f9fff6ea 0 16%,#68ebd862 17% 80%);opacity:0';
    ripple.style.cssText='position:absolute;inset:-2px;border-radius:100%;border:2px solid #edfffc;box-shadow:0 0 5px #4fcec2b5';
    dot.appendChild(ripple);document.body.appendChild(dot);
    let on=false,until=-30,since=0,now=0,dx=0,dy=0;
    const timed=new WeakMap(),proof=window.realTouches=[];
    for(const type of ['pointerdown','pointermove','pointerup','pointercancel']){
       document.addEventListener(type,event=>{
          if(!event.isTrusted||event.pointerType!=='touch')return;
          dx=event.clientX;dy=event.clientY;
          if(type==='pointerdown'){on=true;since=now;until=now;}
          if(type==='pointerup'||type==='pointercancel'){on=false;until=now;}
          proof.push([+now.toFixed(3),type,Math.round(dx),Math.round(dy)]);
       },true);
    }
    window.cueFilm=ms=>{
       now=ms/1000;
       const tail=Math.max(0,1-(now-until)/.38);
       dot.style.transform='translate('+dx+'px,'+dy+'px) scale('+(on?.98:1.14-.16*tail)+')';
       dot.style.opacity=on?'.98':tail;
       const k=Math.min(1,(now-since)/.58);
       ripple.style.transform='scale('+(1+.72*k)+')';ripple.style.opacity=.83*(1-k);
       // Pause only the page's CSS transitions and sample them in the same
       // time domain as RAF. Simulation time can slow on a landing.
       for(const a of document.getAnimations()){
          if(!timed.has(a)){timed.set(a,ms);a.pause();}
          a.currentTime=ms-timed.get(a);
       }
    };
    window.readSound=()=>{
       const s=__state(),keys=['t','s','v','wheel','grip','slip','straining','onRope','locked','slide','sandLead','boardDur','boardT','state','exchangeNow','gongs','gongCount','pulseAt','stopIdx','cue','view','coach','done'];
       const r=Object.fromEntries(keys.map(k=>[k,s[k]]));r.last=s.gradeTrail?.at(-1);r.street=__perf().street;return r;
    };
 });
 const mark=label=>{
    const z=samples.at(-1);
    cuts.push([n,label,z?.cue,z?.s?.toFixed(2)]);
    console.log(n,(n/fps).toFixed(2),label,z?.cue,z?.s?.toFixed(1),Math.round((Date.now()-start)/1000)+'s');
 };
 const picture=async(count=1,still=false)=>{
    let copied=-1;
    for(let j=0;j<count;j++){
       const keep=n>=first&&n<limit&&(!preview||n%Math.floor(fps*.58)===0||cuts.at(-1)?.[0]===n);
       const file=path(n);
       const shoot=keep&&!existsSync(file)&&!(still&&copied>=0);
       const rec=await p.evaluate(async({n,fps,shoot})=>{
          await window.frameTime(1/fps,false);
          window.cueFilm(n*1000/fps);
          return window.readSound();
       },{n,fps,shoot});
       samples.push(rec);
       if(keep){
          if(!existsSync(file)){
             if(still&&copied>=0)linkSync(path(copied),file);
             else await p.screenshot({type:'jpeg',quality:93,path:file,scale:'device',timeout:25000});
          }
          copied=n;visuals.push(n);
       }
       n++;
    }
 };
 const wait=sec=>picture(Math.round(sec*fps));
 const skip=seconds=>p.evaluate(n=>{window.__sim(n);},seconds);
 const seek=async(kind,max=45)=>{
    for(let i=0;i<max*2;i++){
       const cue=await p.evaluate(()=>window.__state().cue);
       if(cue===kind)return;
       await skip(.32);
    }
    throw Error('Seeking '+kind);
 };
 const until=async(cue,sec=6)=>{
    for(let i=0;i<sec*fps;i++){
       if(samples.at(-1)?.cue===cue)return;
       await picture();
    }
    throw Error('No '+cue+' saw '+JSON.stringify(samples.at(-1)));
 };
 const press=async(act,sec=.149)=>{
    const spot=await p.evaluate(a=>{
       const b=document.querySelector('#p-shell [data-do="'+a+'"]'),r=b.getBoundingClientRect();
       return {x:r.left+r.width*.5,y:r.top+.5*r.height};
    },act);
    await fingers.notify('touchStart',[spot]);
    // The title is stationary. Hold one frame of the real contact here so
    // slow JPEG reads cannot turn this first tap into a browser long press.
    if(act==='ride-L4')await picture(Math.round(sec*fps),true);
    else await wait(sec);
    await fingers.notify('touchEnd');
 };
 const stroke=async(from,to)=>{
    const s=await fingers.place(from),d=await fingers.place(to);
    await fingers.notify('touchStart',[s]);await picture(2);
    const steps=Math.round(fps*.41);
    for(let j=1;j<=steps;j++){
       const p=(1-Math.cos(Math.PI*j/steps))/2;
       await fingers.notify('touchMove',[{x:s.x+(d.x-s.x)*p,y:s.y+(d.y-s.y)*p}]);
       await picture();
    }
    await picture(2);await fingers.notify('touchEnd');
 };
 mark('Hyde Street');
 await picture(Math.round(.88*fps),true);
 mark('Ride');
 await press('ride-L4',.22);await waitFor(p);await picture(1);
 await until('go');await wait(.59);
 mark('Catch');await stroke('coast','go');
 await wait(.66);await skip(2.32);
 await until('ride');mark('Locked');await wait(.83);
 await seek('coast');await picture();
 mark('Lombard approach');
 await wait(.21);await stroke('go','coast');
 await until('brake');mark('Pedal');
 await wait(.54);await press('brake');
 await until('grade');mark('First mark');await wait(.86);
 await skip(.97);
 await until('go');await wait(.28);
 mark('Take the rope again');await press('go');await wait(.28);
 await skip(4.19);mark('Over the crest');
 await picture();await until('gong');
 await wait(.47);mark('Gong');await press('gong');await wait(.99);
 await seek('coast');mark('Chestnut approach');
 await wait(.37);await press('coast');
 await until('brake');await wait(.48);mark('Stop at Chestnut');
 await press('brake');
 await until('grade');mark('Second mark');await wait(.78);
 await skip(1.63);await picture(3);
 await waitFor(p,'receipt');
 await wait(.25);mark('Ride complete');
 await picture(Math.round(1.73*fps),true);
 const final=await p.evaluate(()=>{const s=__state();return {result:s.lessonGrade,grades:s.gradeTrail,gongs:s.gongs,passed:s.passed,proof:realTouches};});
 assert(final.passed&&final.gongs===1);
 assert(final.proof.filter(x=>x[1]==='pointerdown').length===8);
 assert(final.proof.filter(x=>x[1]==='pointermove').length>9);
 assert(n/fps>19&&n/fps<31.5);
 const log={digest,device,fps,frames:n,seconds:n/fps,first,limit,preview,visuals,cuts,...final,errors};
 console.log('Movie',digest.slice(0,12),n,'frames',n/fps,final.grades,final.gongs,errors);
 writeFileSync(where+'/record-'+first+'.json',JSON.stringify(log,null,2));
 writeFileSync(where+'/motion-'+first+'.json',JSON.stringify(samples));
 assert.deepEqual(errors,[]);
 if(first===0){
    const helpers=read('src/route.js').split('const unpack=')[0]+'\n'+read('src/geometry.js').split('\n').find(line=>line.startsWith('function rand('));
    const mixer=helpers+'\n'+read('src/audio.js').split('function audio()')[0]+'\nreturn cableMixer;';
    await p.evaluate(async({mixer,fps,samples})=>{
       const AC=window.OfflineAudioContext,ctx=new AC(2,Math.round(48000*samples.length/fps),48000);
       const bus=Function(mixer)()(ctx);
       let previous=null,s={},playing=false,end=samples.length/fps;
       for(let i=0;i<samples.length;i++){
          const a=samples[i],t=i/fps;
          if(a.view!=='play'){if(playing){end=t;break;}continue;}
          playing=true;
          if(a.pulseAt>0&&a.t-a.pulseAt<.22&&a.pulseAt!==previous?.pulseAt)bus.signal('signal',t);
          if(a.gongs>(previous?.gongs||0))bus.signal('gong',t);
          if(previous?.gongCount&&a.gongCount===0)bus.signal('signal',t);
          if(a.stopIdx>(previous?.stopIdx||0))bus.signal(a.last[0]==='A'?'ace':'mark',t);
          Object.assign(s,a);bus.update(s,false,null,a.street,t);previous=a;
       }
       const r=await ctx.startRendering(),L=r.getChannelData(0),R=r.getChannelData(1),data=new Int16Array(2*L.length);
       for(let i=0;i<L.length;i++){
          const scale=32765*Math.max(0,Math.min(1,(end-i/48000)/.38));
          data[2*i]=Math.round(scale*L[i]);data[2*i+1]=Math.round(scale*R[i]);
       }
       window.recordedMix=new Uint8Array(data.buffer);
    },{mixer,fps,samples});
    const audio=[];
    for(let j=0;;j+=393216){
       const b=await p.evaluate(j=>{
         const part=recordedMix.subarray(j,j+393216);let joined='';
         for(let i=0;i<part.length;i+=16384)joined+=String.fromCharCode(...part.subarray(i,i+16384));
         return btoa(joined);
       },j);
       if(!b)break;
       audio.push(Buffer.from(b,'base64'));
    }
    writeFileSync(where+'/cable.pcm',Buffer.concat(audio));
    console.log('Stereo',audio.length,'PCM blocks');
 }
}finally{await browser.close();}
