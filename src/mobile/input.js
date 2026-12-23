// Pointer capture lets a thumb slide off the narrow brass groove. Index
// fingers, a second thumb on the bell and simulated taps use the same path.
let stroke=null,pressId=null,contexts=0;
function haptic(pattern){
 if(!simulating&&phonePrefs.haptic&&typeof navigator.vibrate==='function'&&!document.hidden){
    try{navigator.vibrate(pattern);}catch{}
 }
}
function releaseTouches(){
 if(hand)hand.press=false;
 pressId=null;stroke=null;
 ui('lever')?.classList.remove('p-drag');
}
function startStroke(e,action){
 if(stroke!==null)return;
 const rail=ui('slide').getBoundingClientRect();
 const pedal=actuator('brake').getBoundingClientRect();
 const top=rail.top+33,bottom=rail.bottom-33;
 let level=clamp((bottom-e.clientY)/(bottom-top));
 const start=hand.mode==='grip'||hand.armed?1:0;
 const aim=action==='brake'?'brake':action==='go'?'go':action==='coast'?'coast':'';
 stroke={id:e.pointerId,x:e.clientX,y:e.clientY,top,bottom,level:aim?start:level,pedal:pedal.top+2,
    active:aim||null,motion:false,unit:bottom-top,from:start};
 e.preventDefault();
 try{ui('lever').setPointerCapture(e.pointerId);}catch{}
 if(aim)pocketAction(aim);
 else if(level>.66||level<.3){
    stroke.active=level>.66?'go':'coast';pocketAction(stroke.active);
 }
}
function followStroke(e,closing=false){
 if(!stroke||e.pointerId!==stroke.id)return;
 const a=stroke;
 const dy=e.clientY-a.y;
 if(!a.motion&&Math.abs(dy)<6)return;
 a.motion=true;
 const where=clamp((a.bottom-e.clientY)/a.unit);
 // A flick of just over half a stroke catches a detent, even if the
 // finger started at the far rim of the handle.
 const pos=clamp(mix(where,clamp(a.from-dy/a.unit),.26));
 if(!closing){ui('lever').classList.add('p-drag');pointLever(pos);}
 let next=e.clientY>=a.pedal?'brake':pos>.68||dy<-.61*a.unit?'go':pos<.32||dy>.61*a.unit?'coast':null;
 if(closing&&!next&&Math.abs(dy)>22)next=dy<0?'go':'coast';
 if(next&&a.active!==next){
    pocketAction(next);a.active=next;
 }
}
function stopStroke(e,cancelled=false){
 if(pressId!=null&&pressId===e.pointerId){pocketAction('rest');pressId=null;return;}
 if(stroke===null||stroke.id!==e.pointerId)return;
 if(!cancelled)followStroke(e,true);
 if(cancelled)hand.armed=false;
 stroke=null;ui('lever').classList.remove('p-drag');
 if(mode==='play'&&!paused)pointLever(hand.mode==='grip'||hand.armed?1:0);
}
function openVolume(){
 if(options.sound&&(!AC||AC.state!=='running'))audio();
}
function handleDown(e){
 if(mode!=='play'||busy||paused||e.button>0)return;
 const b=e.target.closest('[data-do]');
 const which=b?.dataset.do;
 if(!turning&&e.target.closest('#p-lever')){
    startStroke(e,which);
 }else if(which==='push'&&turning&&pressId==null){
    e.preventDefault();
    pressId=e.pointerId;
    try{b.setPointerCapture(pressId);}catch{}
    pocketAction('push');haptic(12);
 }else if(!turning&&(which==='gong'||which==='sand')){
    e.preventDefault();pocketAction(which);
 }
}
function flipScreen(){
 if(!supportedFull())return;
 const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
 p?.catch(()=>{message('Fullscreen is unavailable here.');});
}
async function copyMark(){
 const d=S.stopLog[0]?.off;
 const line='Grip School 🚋 Hyde St daily · phone · '+L.date+' · '+S.lessonGrade+' · '+(d==null?'missed':distanceText(d));
 try{await navigator.clipboard.writeText(line);message('Result copied');}
 catch{
    const wrap=document.createElement('textarea');
    wrap.value=line;wrap.readOnly=true;wrap.setAttribute('aria-label','Daily result');
    wrap.style.cssText='width:100%;font:14px sans-serif;position:fixed;top:25%;left:0;z-index:50;user-select:text;-webkit-user-select:text';
    root.appendChild(wrap);wrap.select();
    let success=false;try{success=document.execCommand('copy');}catch{}
    if(success){wrap.remove();message('Result copied');}
    else{wrap.focus();wrap.addEventListener('blur',()=>wrap.remove(),{once:true});}
 }
}
const liveActions=['go','coast','brake','gong','sand','push'];
function pressMenu(e){
 const b=e.target.closest('[data-do]');
 if(!b||busy)return;
 const action=b.dataset.do;
 if(liveActions.includes(action)){
    if(!e.detail&&mode==='play'&&!paused){
       // Voice control and assistive click. Finger events were already
       // handled at contact, including a held turntable push.
       if(e.pointerType||e.sourceCapabilities?.firesTouchEvents)return;
       if(action==='push')pocketAction(hand.press?'rest':'push');
       else pocketAction(action);
    }
    return;
 }
 if(action==='pause')pauseRide();
 else if(action==='expand')flipScreen();
 else if(action==='resume')resumeRide();
 else if(action.startsWith('ride-'))playRide(action.slice(5));
 else if(action==='restart')playRide(turning?'TURN':L.id);
 else if(action==='copy')copyMark();
 else if(action==='reload')location.reload();
 else if(action==='hand'||action==='sound'){
    if(action==='hand'){
       phonePrefs.left=!phonePrefs.left;applyHand();haptic(15);
       message(phonePrefs.left?'Grip on the left':'Grip on the right');
    }else{
       options.sound=phonePrefs.sound=!options.sound;
       if(options.sound){openVolume();bell('signal');}else quietAudio();
       message(options.sound?'Sound on':'Sound off');
    }
    storeLocal('prefs',phonePrefs);showMode(mode);
 }else if(['home','rides','about'].includes(action))returnTo(action);
}
function wirePhone(){
 const stop=e=>e.preventDefault();
 for(const event of ['contextmenu','dragstart','gesturestart','gesturechange','gestureend','selectstart','dblclick']){
    root.addEventListener(event,stop,{passive:false});
 }
 root.addEventListener('touchmove',e=>{
    if(!e.target.closest('.p-paper'))e.preventDefault();
 },{passive:false});
 root.addEventListener('touchend',openVolume,{passive:true,capture:true});
 root.addEventListener('pointerup',openVolume,true);
 root.addEventListener('click',pressMenu);
 root.addEventListener('pointerdown',handleDown);
 root.addEventListener('pointermove',followStroke);
 root.addEventListener('pointerup',e=>stopStroke(e));
 root.addEventListener('pointercancel',e=>stopStroke(e,true));
 root.addEventListener('lostpointercapture',e=>stopStroke(e,true));
 document.addEventListener('fullscreenchange',()=>{
    adjustViewport();
    if(mode==='home'||mode==='pause')showMode(mode);
 });
 document.addEventListener('visibilitychange',()=>{
    if(document.hidden){pauseRide();quietAudio();}
    else{lastTime=0;adjustViewport();}
 });
 addEventListener('pagehide',()=>{pauseRide();quietAudio();});
 addEventListener('pageshow',adjustViewport);
 addEventListener('blur',()=>{if(document.hidden)pauseRide();releaseTouches();});
 new ResizeObserver(adjustViewport).observe(root);
 addEventListener('resize',adjustViewport);
 addEventListener('orientationchange',()=>{releaseTouches();adjustViewport();});
 window.visualViewport?.addEventListener('resize',adjustViewport);
}
