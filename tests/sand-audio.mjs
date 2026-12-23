// Capture the Broadway approach through the gameplay mixer, driving the
// actual entry twice. The only difference at the controls is a tap of X.
import {usingBrowser} from './browser.mjs';
import {drive} from './pilot.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const out=process.argv[2]||'work/sand-audio';
const src=path=>readFileSync('src/'+path+'.js','utf8');
const module=src('audio')+'\n'+src('geometry').split('\n').find(s=>s.startsWith('function rand('))+'\n'+
  src('route').split('\n').filter(s=>/^const (mix|smooth|clamp)=/.test(s)).join('\n');
const hash=b=>createHash('sha256').update(b).digest('hex');
const timing={build:hash(readFileSync(process.env.SNAPSHOT_FILE||'web/index.html')),mixer:hash(src('audio')),clips:{}};
mkdirSync(out,{recursive:true});
await usingBrowser(async page=>{
   await page.addScriptTag({content:'window.drive='+drive.toString()});
   for(const use of [true,false]){
      const key=use?'sanded':'bare';
      const {audio,...record}=await page.evaluate(async ({module,use})=>{
         const rate=48000,seconds=9,events=[];
         const context=new OfflineAudioContext(2,rate*seconds,rate);
         const mixer=Function(module+'\nreturn cableMixer;')()(context,(name,level,t)=>{
             if(name==='crunch')events.push(t);
         });
         __lesson('L5');
         const G=__grip,pilot=drive(G,{sand:false}),state=G.S,goal=G.L.stops[0].s;
         let start,tap,contact,slide,firstBrake,speed;
         __sim(130,s=>{
            pilot(s);
            const d=goal-s.s;
            if(start==null&&d<=28){start=s.t;speed=s.v;}
            if(start==null||s.t-start>=seconds)return;
            const t=s.t-start;
            if(use&&tap==null&&d<=25){G.keys.x=true;tap=t;}
            if(s.wheel>0)firstBrake??=t;
            if(s.slide)slide??=t;
            if(s.sandM>0)contact??=t;
            mixer.update(s,s.wet,null,{},t);
         });
         const output=await context.startRendering(),count=output.length;
         const audio=new Uint8Array(count*4+44),v=new DataView(audio.buffer);
         const text=(i,s)=>{for(let n=0;n<s.length;n++)audio[i+n]=s.charCodeAt(n);};
         const i32=(n,x)=>v.setUint32(n,x,true),i16=(n,x)=>v.setInt16(n,x,true);
         text(0,'RIFF');i32(4,audio.length-8);text(8,'WAVEfmt ');i32(16,16);i16(20,1);i16(22,2);
         i32(24,rate);i32(28,rate*4);i16(32,4);i16(34,16);text(36,'data');i32(40,count*4);
         let peak=0;
         for(let ch=0;ch<2;ch++){
            const samples=output.getChannelData(ch);
            for(let i=0;i<count;i++){
               // Avoid a discontinuity in the continuous rope bed at the edit.
               const x=samples[i]*Math.min(1,i/(.03*rate),(count-1-i)/(.16*rate));
               peak=Math.max(peak,Math.abs(x));i16(44+i*4+ch*2,Math.round(x*32767));
            }
         }
         let chunks='';
         for(let off=0;off<audio.length;off+=16384)chunks+=String.fromCharCode(...audio.subarray(off,off+16384));
         return {audio:btoa(chunks),seconds,rate,peak,speed,start,tap,firstBrake,slide,contact,events,grade:state.stopLog[0]?.grade};
      },{module,use});
      assert.equal(record.speed,4.247);
      assert(record.peak>.03&&record.peak<1);
      if(use){
         assert(record.tap>0&&record.tap<1);
         assert.equal(record.slide,undefined);
         assert.equal(record.events.length,2);
         assert(Math.abs(record.contact-record.tap-3.8/4.247)<.02);
         assert(Math.abs(record.events[0]-record.contact)<.001);
         assert(Math.abs(record.events[1]-record.contact-.057)<.001);
      }else{
         assert.equal(record.events.length,0);assert(record.slide>record.firstBrake);
      }
      const bytes=Buffer.from(audio,'base64');
      writeFileSync(join(out,key+'.wav'),bytes);
      timing.clips[key]={...record,sha256:hash(bytes)};
      console.log(key,record);
   }
},{freeze:true,width:720,height:405});
const {bare,sanded}=timing.clips;
assert.equal(sanded.start,bare.start);
assert.equal(sanded.firstBrake,bare.firstBrake);
assert.equal(sanded.rate,bare.rate);
assert.equal(sanded.seconds,bare.seconds);
writeFileSync(join(out,'audio.json'),JSON.stringify(timing,null,2)+'\n');
console.log('Matched wet approaches, two wheel impacts, no clipping and a slide only on bare rail ✓');
