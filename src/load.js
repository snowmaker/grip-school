function progressBoard(x,label){
 fleetInfo.progress=Math.max(fleetInfo.progress,Math.round(100*clamp(x)));
 const pct=fleetInfo.progress;
 document.getElementById('load-fill').style.transform='scaleX('+pct/100+')';
 document.getElementById('load-percent').textContent=pct+'%';
 if(label)document.getElementById('loading').textContent=label;
}
function deliveryProblem(id,e){
 const message=id+' · '+(e?.message||String(e));
 fleetInfo.issues.push(message);console.warn('Using local stand-in for '+message);
}
async function staffCar(depot,entries,start,end){
 let k=0;
 const progress=new Float32Array(entries.length);
 const loadNext=async()=>{
    while(k<entries.length){
       const idx=k++,entry=entries[idx];
       try{
          const result=await depot.load(entry,v=>{
             progress[idx]=v;
             if(fleetInfo.loading)progressBoard(mix(start,end,progress.reduce((s,c)=>s+c,0)/entries.length),'Boarding the Powell–Hyde crew…');
          });
          registerActor(entry,result);redraw();
       }catch(e){deliveryProblem(entry.id+' level '+entry.lod,e);}
    }
 };
 await Promise.all([loadNext(),loadNext(),loadNext()]);
}
async function commissionCar(){
 if(typeof FLEET==='undefined'||typeof openDepot==='undefined'||!/^https?:$/.test(window.location?.protocol||''))return;
 const query=new URLSearchParams(window.location.search);
 if(query.has('standby'))return;
 fleetInfo.loading=true;
 const opening=performance.now();
 fleetInfo.geometryMs=Math.round(opening-constructionStart);
 fleetInfo.prefetch=delivery.stats();
 progressBoard(.41,'Opening the cable barn…');
 let depot;
 try{
    depot=openingDepot?await openingDepot():await openDepot(renderer,FLEET,delivery);
    const paving=Promise.all((FLEET.surfaces||[]).map(async entry=>{
       try{installSurface(entry,await depot.load(entry));redraw();}
       catch(e){deliveryProblem(entry.id,e);}
    }));
    const deliveries=FLEET.cab||[];
    const first=query.get('lod')==='1'?1:0;
    for(const entry of deliveries.slice().sort((a,b)=>Math.abs(a.lod-first)-Math.abs(b.lod-first))){
       try{
         const model=await depot.load(entry,x=>progressBoard(.42+.30*x,'Preparing Car 27 for service…'));
         const item=await prepareCoach(model,entry.lod);
         useCoach(item);
         break;
       }catch(e){deliveryProblem(entry.id+' LOD '+entry.lod,e);}
    }
    await paving;
    if(carriage&&FLEET.people&&!query.has('empty')){
       const all=FLEET.people;
       // Start with the car and one outfit per passenger. The higher
       // detail skins stream in behind the already playable station menu.
       const initial=all.filter(x=>x.lod===1);
       await staffCar(depot,initial,.73,.935);
       fleetInfo.interactiveMs=Math.round(performance.now()-opening);
       progressBoard(.96,'Ready for the first bell');
       fleetInfo.loading=false;fleetInfo.detail=true;redraw();
       const rest=all.filter(x=>x.lod!==1);
       rest.sort((a,b)=>a.lod-b.lod||['lou',...nearRiders].indexOf(a.id)-['lou',...nearRiders].indexOf(b.id));
       await staffCar(depot,rest,.92,1);
    }
 }catch(e){deliveryProblem('Garage',e);}
 finally{
    depot?.dispose();delivery.dispose();fleetInfo.transfers=delivery.stats();fleetInfo.loadMs=Math.round(performance.now()-opening);
    progressBoard(.96,'Ready for the first bell');fleetInfo.loading=false;fleetInfo.detail=false;redraw();
 }
}
window.__crew=crewLog;
window.__fleet=()=>JSON.parse(JSON.stringify(fleetInfo));
window.__ready=commissionCar();
