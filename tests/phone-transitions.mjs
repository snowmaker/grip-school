// Two quick sequences which originally let a temporary notice cross a
// screen boundary. Verify them while the notice still has time to live.
import {strict as assert} from 'node:assert';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {engine,openPhone,snap,waitFor,tap,config} from './phone-runtime.mjs';
import {audit,watchPhone} from './phone-audit.mjs';
const digest=createHash('sha256').update(readFileSync('web/index.html')).digest('hex');
const folder='work/mobile/'+(process.env.PROOF_SET||'matrix')+'/transitions';
mkdirSync(folder,{recursive:true});
const records=[];
for(const device of ['pixel7-portrait','iphone15-portrait']){
 const browser=await engine(device);
 const errors=[],checks=[],steps=[],views=[];
 const entry={device,digest,errors,checks,steps,views};
 try{
    const p=await openPhone(browser,device,{freeze:true,report:errors,setup:page=>watchPhone(page,device,false)});
    const frame=async()=>{await p.evaluate(()=>frameTime(.018));await p.waitForTimeout(132);};
    const take=async name=>{
        await frame();
        await audit(p,checks,name,{assertNow:true});
        await snap(p,folder,device+'-'+name);
    };
    await waitFor(p,'home');
    for(const [width,height] of [[1050,740],[768,1024],[740,310],[1024,768]]){
       await p.setViewportSize({width,height});await frame();
       const fit=await p.evaluate(()=>getComputedStyle(document.getElementById('p-hill')).backgroundSize);
       assert.equal(fit,'cover',device+' '+width+'×'+height);
       views.push([width,height,fit]);
       await take('title-'+width+'x'+height);
    }
    await p.setViewportSize(config(device).spec.viewport);await frame();
    const transfer=async (key,view)=>{
       const state=()=>p.evaluate(()=>{
          const b=document.getElementById('p-message');
          return {pending:!!(b&&!b.hidden),visible:!!b?.getClientRects().length};
       });
       await tap(p,'hand');
       assert.deepEqual(await state(),{pending:true,visible:true});
       await tap(p,key);await waitFor(p,view);
       const result=await state();
       assert.equal(result.visible,false);
       steps.push({key,view,...result});
       await take(view);
    };
    await transfer('rides','rides');
    await tap(p,'home');await waitFor(p,'home');
    await tap(p,'ride-L4');await waitFor(p,'play');
    await p.evaluate(()=>__sim(1.2));await take('cab');
    await tap(p,'pause');await waitFor(p,'pause');
    await transfer('resume','play');
    await p.evaluate(()=>__setCam('hyde-crest-hero'));await take('crest');
    assert.deepEqual(errors,[]);
    assert(steps.some(s=>s.pending),'repeat transfer before expiry');
    const real=await p.evaluate(()=>[samples.untrusted,samples.mouse,samples.taps]);
    assert(!real[0]&&!real[1]&&real[2]>=7);entry.contacts=real[2];
    console.log(device,'transitions',JSON.stringify(steps),views.length,'title sizes',real[2],'touches');
 }catch(e){
    errors.push(e.message.slice(0,285));
    console.error(device,e.stack?.slice(0,555));
    process.exitCode=1;
 }finally{records.push(entry);await browser.close();}
}
writeFileSync(folder+'/report.json',JSON.stringify({digest,records},null,2));
