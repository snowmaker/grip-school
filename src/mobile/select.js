const requestedTouch=new URLSearchParams(location.search).get('touch');
const primaryTouch=matchMedia('(pointer: coarse)');
if(requestedTouch==='1'||requestedTouch!=='0'&&(primaryTouch.matches||touchedEarly)){
 document.documentElement.classList.add('pocket');
 window.__ready=phoneSchool().catch(stationProblem);
}else{
 // A convertible can report its mouse until the first finger lands.
 // Give the phone a fresh document, so the desktop's textures, loaders,
 // controls and WebGL context never share the mobile memory budget.
 if(requestedTouch!=='0'){
    let changing=false;
    const change=event=>{
       if(changing||event.type==='pointerdown'&&event.pointerType!=='touch')return;
       changing=true;
       const next=new URL(location.href);
       next.searchParams.set('touch','1');
       location.replace(next.href);
    };
    addEventListener('touchstart',change,{capture:true,passive:true});
    addEventListener('pointerdown',change,{capture:true,passive:true});
    primaryTouch.addEventListener?.('change',event=>{if(event.matches)change(event);});
 }
 desktopSchool();
}
