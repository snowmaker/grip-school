// Download once, in parallel with survey construction. A local file, a
// procedural preview and an intentionally empty car retain their old paths.
// URL and byte bounds match the loader. On a bad response the caller can
// still try the other car or leave the procedural scenery in place.
export function deliveryQueue(manifest,location=window.location,base=document.baseURI){
 const waiting=new Map(),root=new URL('./assets/',base);
 const query=new URLSearchParams(location.search);
 let completed=0,started=0,received=0;
 function request(entry){
   if(waiting.has(entry.path))return waiting.get(entry.path);
   const url=new URL(entry.path,root).href;
   if(!url.startsWith(root.href))throw Error('Unpackaged asset');
   const record={fraction:0,notify:()=>{}};
   const abort=new AbortController();
   const run=async()=>{
      const res=await fetch(url,{mode:'same-origin',credentials:'same-origin',signal:abort.signal});
      if(!res.ok)throw Error('Missing '+entry.id);
      const reader=res.body?.getReader();
      let bytes=0,buffer;
      if(reader){
         const data=new Uint8Array(entry.size);
         for(;;){
            const r=await reader.read();if(r.done)break;
            if(!r.value.byteLength)continue;
            if(bytes+r.value.byteLength>entry.size){
               await reader.cancel().catch(()=>{});
               throw Error('Extra bytes in '+entry.id);
            }
            data.set(r.value,bytes);bytes+=r.value.byteLength;
            received+=r.value.byteLength;
            record.fraction=bytes/entry.size;
            record.notify(record.fraction);
         }
         buffer=data.buffer;
      }else{
         buffer=await res.arrayBuffer();
         received+=buffer.byteLength;
      }
      if(buffer.byteLength!==entry.size||reader&&bytes!==entry.size)throw Error('Truncated '+entry.id);
      completed++;
      return {buffer};
   };
   ++started;
   // An early delivery may resolve well before the scene consumes it.
   // Report errors on consumption, never as an unhandled rejection.
   record.abort=abort;
   record.done=run().catch(error=>({error}));
   waiting.set(entry.path,record);
   return record;
 }
 const ongoing=/^https?:$/.test(location.protocol)&&!query.has('standby');
 if(ongoing){
    const lod=query.get('lod')==='1'?1:0;
    const first=manifest.cab?.find(x=>x.lod===lod);
    if(first)request(first);
    for(const entry of manifest.surfaces||[])request(entry);
    if(first&&!query.has('empty'))for(const entry of manifest.people||[])if(entry.lod===1)request(entry);
 }
 async function take(entry,progress){
    const row=request(entry);
    row.notify=progress;
    if(row.fraction>0)progress(row.fraction);
    // First-frame shader compilation can block both timers and body reads.
    // Count only idle intervals the event loop actually delivered. A late
    // timer must give pending reads a chance before declaring a stall.
    let previous=row.fraction,idle=0;
    function watch(){
       idle=row.fraction===previous?idle+1:0;
       previous=row.fraction;
       if(idle>=16)row.abort.abort();
       else timer=setTimeout(watch,1000);
    }
    let timer=setTimeout(watch,1000);
    try{
       const {buffer,error}=await row.done;
       if(error)throw error;
       return buffer;
    }finally{clearTimeout(timer);waiting.delete(entry.path);}
 }
 function dispose(){
    for(const row of waiting.values())row.abort.abort();
    waiting.clear();
 }
 return {take,dispose,stats:()=>({started,completed,received})};
}

// Let the sign redraw and the streams make progress between expensive
// sections. Use a task boundary so replay and testing can pause the RAF.
export async function departStage(percent,message){
 document.getElementById('load-fill').style.transform='scaleX('+percent/100+')';
 document.getElementById('load-percent').textContent=percent+'%';
 document.getElementById('loading').textContent=message;
 await new Promise(resolve=>setTimeout(resolve,0));
}

// Decode the cabin and the rail surfaces as their streams arrive. Most of
// this work runs in Basis workers or native DecompressionStream while the
// main thread builds the blocks. Keep errors with the individual entry, so
// commissioning can still try the other car and the painted fallbacks.
export function decodeAhead(open,renderer,manifest,delivery,location=window.location){
 const q=new URLSearchParams(location.search);
 if(!/^https?:$/.test(location.protocol)||q.has('standby'))return null;
 const pending=new Map();
 const run=async()=>{
    const service=await open(renderer,manifest,delivery);
    const queue=entry=>{
       if(!entry||pending.has(entry.path))return;
       const job={notify:()=>{},fraction:0};
       pending.set(entry.path,job);
       job.done=service.load(entry,value=>{
          job.fraction=value;
          job.notify(value);
       }).then(result=>({result}),error=>({error}));
    };
    const requested=q.get('lod')==='1'?1:0;
    queue(manifest.cab?.find(e=>e.lod===requested));
    for(const tile of manifest.surfaces||[])queue(tile);
    async function load(entry,notify=()=>{}){
       const job=pending.get(entry.path);
       if(!job)return service.load(entry,notify);
       pending.delete(entry.path);
       job.notify=notify;
       if(job.fraction>0)notify(job.fraction);
       const item=await job.done;
       if('error' in item)throw item.error;
       return item.result;
    }
    return {load,dispose(){pending.clear();service.dispose();}};
 };
 // A decoder can be unavailable. Re-throw only when the depot is used.
 const opening=run().then(depot=>({depot}),error=>({error}));
 return async()=>{
    const result=await opening;
    if('error' in result)throw result.error;
    return result.depot;
 };
}
