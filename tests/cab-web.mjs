import {usingBrowser} from './browser.mjs';
import assert from 'node:assert/strict';
await usingBrowser(async page=>{
 const info=await page.evaluate(async()=>{
    __lesson('L2');await tick();const first=__fleet();
    __lesson('L5');await tick();
    return {first,second:__fleet(),perf:__perf(),total:performance.now()};
 });
 assert.equal(info.first.cab,'car27');
 assert.equal(info.first.people.length,11);
 assert(info.first.surfaces.includes("asphalt"));
 assert(await page.evaluate(()=>__crew().some(p=>p.id==='felix'&&p.lod===0)));
 assert.equal(info.second.lod,0);
 assert(info.first.models[0].irradiance);
 assert.deepEqual(info.second.issues,[]);
 assert.equal(info.second.progress,100);
 const manifest=JSON.parse((await import('node:fs')).readFileSync('data/fleet.json'));
 const transfers=manifest.surfaces.length+manifest.people.length+1;
 assert.equal(info.first.transfers.started,transfers);
 assert.equal(info.first.transfers.completed,transfers);
 assert.equal(info.first.prefetch.started,1+manifest.surfaces.length+manifest.people.filter(x=>x.lod===1).length);
 console.log('Downloads at end of city assembly',info.first.prefetch,'total',info.first.transfers);
 const signals=await page.evaluate(async()=>{
    __lesson('L4');__setCam('conductor');
    Object.assign(__grip.S,{t:10,cleared:true,state:'running',boardT:0,bellsRung:2,pulseAt:9.91});
    await tick();
    return __crew();
 });
 assert(signals.some(a=>a.id==='lou'&&a.clip==='bell_pull'));
 console.log('All 11 cast members available, Lou responds to the signal');
 
 console.log('Geometry',info.first.geometryMs,'ms, playable assets after',info.first.interactiveMs,'ms, first frame submitted',info.first.submittedMs,'ms from navigation');
 console.log('In service',info.first.models,info.first.loadMs+' ms load',info.first.firstFrameMs+' ms frame');
 // A successful HTTP reply can still contain damaged bytes. Verify both
 // fallback levels without making requests outside this installation.
 for(const lod of [0,1]){
    await page.route('**/car27'+(lod?'_lod1':'')+'.glb',r=>r.fulfill({status:200,body:'truncated'}));
    await page.reload();
    await page.waitForFunction(()=>!!window.__ready,null,{polling:100});
    const check=await page.evaluate(async()=>{
        await __ready;__lesson('L1');__sim(1.7);
        await tick();
        return {fleet:__fleet(),state:__state().lesson,tris:__tris};
    });
    assert.equal(check.state,'L1');assert(check.tris>10000);
    assert.equal(check.fleet.cab,lod?'procedural':'car27');
    assert.equal(check.fleet.lod,lod?null:1);
    console.log('Damaged delivery',lod,'recovered',check.fleet.cab,check.fleet.lod);
 }
},{freeze:true});
