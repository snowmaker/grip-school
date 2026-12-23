// Auxiliary gallery. The full first ride is tested separately with no time
// shortcuts. For the longer variants, let the fixed-step sim run between cues.
// Respond to each live action with a trusted touch. No positions are assigned.
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {engine,openPhone,config,snap,waitFor,tap,fingersFor} from './phone-runtime.mjs';
import {watchPhone,audit} from './phone-audit.mjs';
const root='work/mobile/'+(process.env.PROOF_SET||'matrix');
const digest=createHash('sha256').update(readFileSync('web/index.html')).digest('hex');
const touch=new Set(['go','coast','brake','gong','sand']);
const plans=[
 ['L1',0,['start','locked','result']],
 ['L2',0,['climb','drop','crossing','result']],
 ['L3',0,['curve','drop','dip','taylor','result']],
 ['L5',0,['fog','sand','result']],
 ['L6',0,['red','truck','bell','result']],
 ['L6',1,['tourist','bell','result']],
 ['DAILY',0,['start','result']]
];
async function routeBook(device){
 const dir=root+'/courses-'+device;
 mkdirSync(dir,{recursive:true});
 const meta={device,digest,checks:[],errors:[],courses:{},sizes:[]};
 const browser=await engine(device);
 let p;
 try{
    p=await openPhone(browser,device,{freeze:true,report:meta.errors,setup:p=>watchPhone(p,device)});
    const state=()=>p.evaluate(()=>__state());
    const clock=(seconds=.001)=>p.evaluate(dt=>frameTime(dt),seconds);
    const pause=seconds=>p.evaluate(seconds=>{__sim(seconds);},seconds);
    const save=async name=>{
       await clock();await clock();
       if(config(device).web)await p.waitForTimeout(180);
       await audit(p,meta.checks,name);await snap(p,dir,name);
    };
    await clock(.016);
    await tap(p,'rides');await waitFor(p,'rides');
    const chosen=process.env.ROUTES?.split(',');
    for(const [id,seed,gallery] of plans){
       if(chosen&&!chosen.includes(id))continue;
       const name=id+(seed?'b':'');
       // Use the ride picker for every card. Pin the random incident for
       // coverage of both L6 road layouts.
       if(id==='L6')await p.evaluate(async args=>{await __lesson('L6',args);},{seed});
       else await tap(p,'ride-'+id);
       await waitFor(p);await clock();
       const saved=[],actions=[],checks=[];let finish=false;
       const shot=async k=>{
          if(gallery.includes(k)&&!saved.includes(k)){
             saved.push(k);await save(name+'-'+k);
          }
       };
       await shot('start');
       for(let step=0;step<52;step++){
          const s=await state();
          if(s.done){finish=true;break;}
          const info=await p.evaluate(()=>{
             const {ST}=__grip,s=__state();
             return {delta:s.next.s-s.s,red:s.events[0]?.target-s.s,block:s.events[1]?.s-s.s,
                bend:s.s-ST.Jackson,grade:s.grade,cue:s.cue};
          });
          if(s.locked)await shot('locked');
          if(s.locked&&s.grade>.125)await shot('climb');
          if(s.cue==='coast'&&s.stopIdx===1)await shot('drop');
          if(id==='L2'&&!s.onRope){
             assert(s.grip<.02&&s.v>0,'Coast across California with the grip open');
             await shot('crossing');
          }
          if(s.stopIdx===1&&info.bend>-7&&info.bend<21)await shot('curve');
          if(s.stopIdx===1&&s.cue==='brake')await shot('dip');
          if(s.stopIdx===2&&s.cue==='coast')await shot('taylor');
          if(s.cue==='sand')await shot('fog');
          if(s.sandM>0)await shot('sand');
          if(s.roadIndex===0&&info.red<18&&s.cue==='coast')await shot('red');
          if(s.roadIndex===1&&info.block<25&&s.cue==='coast')await shot(seed?'tourist':'truck');
          if(s.cue==='gong')await shot('bell');
          if(touch.has(s.cue)){
             await pause(.27);
             await tap(p,s.cue);
             await pause(.30);
             await clock();
             actions.push(s.cue);
          }else{
             const jumped=await p.evaluate(()=>{
                const first=__state(),c=first.cue;
                // Releasing at California and crossing without a rope share
                // the same 'wait' cue. A six-second jump can skip the gap.
                for(let n=0;n<12;n++){
                   const q=__sim(.55);
                   if(q.done||q.cue!==c||q.lesson==='L2'&&first.onRope&&!q.onRope||q.lesson==='L3'&&q.s-__grip.ST.Jackson>-7&&q.s-__grip.ST.Jackson<0||q.lesson==='L5'&&q.sandM>0&&!first.sandM)break;
                }
                const perf=__perf();
                return [perf.draws,perf.triangles,perf.textureCount];
             });
             checks.push(jumped);await clock();
          }
       }
       assert(finish,name+' drive timed out');
       const end=await state();
       assert(end.passed&&end.gpa>=2&&end.recoveries===0,JSON.stringify([name,end.gradeTrail,end.recoveries]));
       await waitFor(p,'receipt');await shot('result');
       if(id==='DAILY'){
          // Capture the text sent by the actual Copy button. Don't alter
          // the host clipboard on a shared machine.
          await p.evaluate(()=>{
             Object.defineProperty(navigator,'clipboard',{configurable:true,
                value:{async writeText(line){window.copiedGrade=line;}}});
          });
          await tap(p,'copy');
          await p.waitForFunction(()=>!!window.copiedGrade,null,{polling:50});
          meta.dailyText=await p.evaluate(()=>window.copiedGrade);
          assert(meta.dailyText.startsWith('Grip School 🚋 Hyde St daily · phone · '));
          assert(meta.dailyText.includes(' · '+end.lessonGrade+' · '));
          assert.match(meta.dailyText,/\d{4}-\d\d-\d\d/);
       }
       const perf=await p.evaluate(()=>__perf());
       assert(perf.textureCount<=3);
       meta.sizes.push(perf.sizes);
       meta.courses[name]={actions,saved,grades:end.gradeTrail,roads:end.roadLog.map(e=>e.kind),
          grade:end.lessonGrade,maxDraws:Math.max(...checks.map(p=>p[0])),maxTris:Math.max(...checks.map(p=>p[1]))};
       console.log(device,name,end.lessonGrade,end.gradeTrail,saved.join(' '),perf.textureCount);
       assert.deepEqual(gallery.filter(k=>!saved.includes(k)),[],name+' missing view');
       await tap(p,'rides');await waitFor(p,'rides');
    }
    await save('collection');
    const user=await p.evaluate(()=>({trusted:samples.untrusted===0&&!samples.mouse,marks:JSON.parse(localStorage.grip_phone_marks)}));
    assert(user.trusted);
    const marks=user.marks;
    await p.reload({waitUntil:'load'});await waitFor(p,'home');
    await tap(p,'rides');await waitFor(p,'rides');
    assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.grip_phone_marks)),marks);
    await save('after-reload');
    assert(meta.checks.every(c=>!c.errors.length),'phone layouts');
    assert.deepEqual(meta.errors,[]);
 }catch(e){
    console.log('FAIL',device,e.stack?.slice(0,480));meta.errors.push(e.message.slice(0,350));process.exitCode=1;
    if(p)try{console.log(await p.evaluate(()=>[__state().view,__state().cue,__state().coach,__state().s,__state().v]));await snap(p,dir,'error');}catch{}
 }finally{
    writeFileSync(dir+'/report.json',JSON.stringify(meta,null,2));await browser.close();
 }
}
// Exercise uninterrupted changes of street and changes after a context
// loss in the same booking. verify-phones runs each section separately.
if(!process.env.COURSES_ONLY&&!process.env.ROUTES){
   const {explore}=await import('./phone-lifecycle.mjs');
   await explore('iphone15-portrait');
   await explore('pixel7-portrait');
}
for(const d of process.argv.length>2?process.argv.slice(2):['pixel7-portrait'])await routeBook(d);
if(!process.env.COURSES_ONLY&&!process.env.ROUTES)await import('./phone-entry.mjs');
