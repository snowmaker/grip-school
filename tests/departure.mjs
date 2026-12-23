// The page requests the car once, overlaps the survey and does not load
// assets in local-file and standby previews. Exercise every early error
// without a browser, a network or a working WebGL context.
import {strict as assert} from 'node:assert';
import {deliveryQueue} from '../src/departure.mjs';
const root='http://localhost:8789/index.html';
const entry=(path,lod=0)=>({path,id:path,size:3,lod});
const catalog={cab:[entry('27'),entry('27-low',1)],people:[entry('lou'),entry('lou-walk',1),entry('lou-low',2)],surfaces:[entry('oak'),entry('asphalt')]};
const started=[];
const server=async(url,opts)=>{
   assert(url.startsWith('http://localhost:8789/assets/'));
   assert.equal(opts.mode,'same-origin');assert.equal(opts.credentials,'same-origin');
   const name=url.slice(url.lastIndexOf('/')+1);started.push(name);
   if(name==='offline')throw Error('local error');
   if(name==='missing')return new Response('no',{status:404});
   const size=name==='short'?2:name==='long'?4:3;
   return new Response(Uint8Array.from({length:size},(_,k)=>k+3));
};
globalThis.fetch=server;
const silent=()=>{};
for(const url of ['file:///tmp/index.html',root+'?standby']){
 const queue=deliveryQueue(catalog,new URL(url),url);
 assert.equal(queue.stats().started,0);
 assert.equal(started.length,0);
}
for(const q of ['','?lod=1','?empty']){
 started.length=0;
 const queue=deliveryQueue(catalog,new URL(root+q),root);
 const lod=q==='?lod=1'?1:0;
 const expected=[catalog.cab[lod],...catalog.surfaces];
 if(q!=='?empty')expected.push(catalog.people[1]);
 assert.deepEqual(started,expected.map(e=>e.path));
 await new Promise(resolve=>setTimeout(resolve,4));
 for(const a of expected){
    let previous=0;
    const b=await queue.take(a,x=>{assert(x>=previous&&x<=1);previous=x;});
    assert.deepEqual([...new Uint8Array(b)],[3,4,5]);assert.equal(previous,1);
 }
 assert.equal(started.length,expected.length);
 assert.deepEqual(queue.stats(),{started:expected.length,completed:expected.length,received:3*expected.length});
 const extra=catalog.cab[1-lod];
 await queue.take(extra,silent);
 assert.equal(started.at(-1),extra.path);
 await assert.rejects(()=>queue.take(entry('../street'),silent),/Unpackaged/);
 queue.dispose();
}
const bad=['short','long','missing','offline'].map(x=>entry(x));
const failed=deliveryQueue({surfaces:bad},new URL(root),root);
await new Promise(resolve=>setTimeout(resolve,6));
for(const [j,e]of bad.entries())await assert.rejects(()=>failed.take(e,silent),[/Truncated/,/Extra bytes/,/Missing/,/local error/][j]);
failed.dispose();
let aborted=0;
globalThis.fetch=(url,{signal})=>new Promise((_,reject)=>signal.addEventListener('abort',()=>{aborted++;reject(Error('cancel'));}));
const discard=deliveryQueue(catalog,new URL(root),root);
discard.dispose();assert.equal(aborted,4);
console.log('One transfer per startup asset, alternate car, empty/station modes, 4 damaged replies, cancellation and local fallback ✓');

import {decodeAhead} from '../src/departure.mjs';
const decoded=[];
let released=0;
const open=async()=>({
   async load({id},status){
      decoded.push(id);
      status(.5);
      if(id==='oak')throw Error('damaged KTX');
      await new Promise(resolve=>setTimeout(resolve,3));
      status(1);
      return id;
   },
   dispose(){released++;}
});
for(const src of [root+'?standby','file:///game/index.html']){
 assert.equal(decodeAhead(open,null,catalog,null,new URL(src)),null);
}
for(const index of [0,1]){
   decoded.length=0;
   const begin=decodeAhead(open,null,catalog,null,new URL(root+'?lod='+index));
   await new Promise(resolve=>setTimeout(resolve,1));
   assert.deepEqual(decoded,[catalog.cab[index].id,'oak','asphalt']);
   const depot=await begin();
   const progress=[];
   assert.equal(await depot.load(catalog.cab[index],p=>progress.push(p)),catalog.cab[index].id);
   assert.equal(progress.at(-1),1);
   await assert.rejects(()=>depot.load(catalog.surfaces[0]),/damaged KTX/);
   assert.equal(await depot.load(catalog.surfaces[1]),'asphalt');
   assert.equal(await depot.load(catalog.cab[1-index]),catalog.cab[1-index].id);
   depot.dispose();
   assert.equal(decoded.length,4);
}
assert.equal(released,2);
const closed=decodeAhead(async()=>{throw Error('bad decoder');},null,catalog,null,new URL(root));
await new Promise(r=>setTimeout(r,4));
await assert.rejects(closed,/bad decoder/);
console.log('Parallel decoder opens both choices once, forwards progress, handles a broken tile, decoder failure and disposal ✓');

// A cold software-rendered first frame can keep the main thread busy for
// longer than the network timeout. Deliver one delayed timer callback, as
// the browser would, and allow the pending body reads to run after it.
{
   const {setTimeout,clearTimeout,fetch}=globalThis;
   const timers=new Map();
   let nextId=0,signal,feed;
   const flush=()=>new Promise(resolve=>setImmediate(resolve));
   const elapse=async()=>{
      assert.equal(timers.size,1);
      const [[id,fn]]=timers;
      timers.delete(id);
      fn();
      await flush();
   };
   try{
      globalThis.setTimeout=fn=>{timers.set(++nextId,fn);return nextId;};
      globalThis.clearTimeout=id=>timers.delete(id);
      globalThis.fetch=async(_,options)=>{
         signal=options.signal;
         const reader={read:()=>new Promise((resolve,reject)=>{
            const stop=()=>reject(Error('idle'));
            signal.addEventListener('abort',stop,{once:true});
            feed=bytes=>{
               signal.removeEventListener('abort',stop);
               resolve(bytes?{value:new Uint8Array(bytes),done:false}:{done:true});
            };
         })};
         return {ok:true,body:{getReader:()=>reader}};
      };
      const q=deliveryQueue({},new URL(root),root);
      const ready=q.take(entry('late'),silent);
      await flush();
      await elapse();
      assert(!signal.aborted,'one delayed callback must let queued body reads run');
      feed([1]);await flush();
      for(let i=0;i<15;i++)await elapse();
      feed([2]);await flush();
      for(let i=0;i<15;i++)await elapse();
      feed([3]);await flush();feed();
      assert.deepEqual([...new Uint8Array(await ready)],[1,2,3]);
      assert.equal(timers.size,0);
      const hung=assert.rejects(q.take(entry('hung'),silent),/idle/);
      await flush();
      for(let i=0;i<15;i++)await elapse();
      assert(!signal.aborted);
      await elapse();
      await hung;
      assert(signal.aborted);
      assert.deepEqual(q.stats(),{started:2,completed:1,received:3});
      assert.equal(timers.size,0);
   }finally{
      Object.assign(globalThis,{setTimeout,clearTimeout,fetch});
   }
   console.log('Delayed first frame and slow active stream finish, a stalled stream aborts after 16 idle checks, no timers left ✓');
}
