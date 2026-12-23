let mode='loading',busy=false,lastTime=0,accumulator=0,layoutPending=false,assetWork;
let measuredSince=0,measuredSteps=0,tipClock=0;
function message(text){
 clearTimeout(tipClock);
 let bar=ui('message');
 if(!bar){
    bar=document.createElement('div');bar.id='p-message';bar.setAttribute('role','status');ui('shell').appendChild(bar);
 }
 bar.hidden=false;bar.textContent=text;tipClock=setTimeout(()=>{bar.hidden=true;},1670);
}
function showMode(page){
 mode=page;
 const street=['play','receipt','pause'].includes(page)||page==='lost'&&!!(S||turning);
 const brief=page==='pause'||page==='receipt'||page==='rides'||page==='about'||page==='lost';
 ui('shell').classList.toggle('p-running',page==='play');
 ui('hill').hidden=street;
 ui('scene').hidden=!street;
 ui('controls').hidden=page!=='play';
 ui('home').hidden=page!=='home';
 ui('desk').hidden=!brief;
 ui('shell').dataset.page=page;
 if(page==='home')titlePage();
 else ui('home').replaceChildren();
 if(brief){
    ui('desk').innerHTML=({rides:folio,about:instructions,pause:pauseNotice,receipt:resultNotice,lost:recoveryNotice})[page]();
 }else ui('desk').replaceChildren();
}
function returnTo(page){
 paused=true;
 releaseTouches();clearControls();quietAudio();
 S=L=turning=hand=null;
 showMode(page);
}
function pauseRide(){
 if(mode!=='play'||busy)return;
 paused=true;accumulator=lastTime=0;
 releaseTouches();quietAudio();showMode('pause');
}
function resumeRide(){
 if(mode!=='pause'||viewLost||document.hidden)return;
 openVolume();paused=false;lastTime=accumulator=0;
 showMode('play');applyTier();renderCab();
}
function graphicsPause(){
 contexts++;paused=true;releaseTouches();quietAudio();
 if(S||turning||mode==='play')showMode('lost');
}
function graphicsBack(){
 if(mode!=='lost')return;
 if(!turning&&!S){showMode('home');return;}
 applyTier();
 if(lastStreet){
    streetFrame();showMode((turning?.locked||S?.done)?'receipt':'pause');
 }else showMode('home');
}
function adjustViewport(){
 if(layoutPending)return;
 layoutPending=true;
 requestAnimationFrame(()=>{
    layoutPending=false;
    if(pavement&&!ui('scene').hidden){
       if(stroke||pressId!=null)releaseTouches();
       applyTier();renderCab();
    }
 });
}
function buildProgress(pct){
 const m=ui('loading');
 m.hidden=false;
 m.querySelector('b').style.transform='scaleX('+clamp(pct/100)+')';
 return new Promise(ok=>setTimeout(ok,0));
}
// WebKit can composite the old drawing buffer for a frame after a new
// street is installed. Let the browser present the new view under the
// loading sign before we start the lesson clock or accept a lever stroke.
function presentStreet(){
 renderCab();
 const gl=renderer.getContext();
 const submitted=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
 gl.flush();
 return new Promise(resolve=>{
    let settled=false;
    function ready(){
       if(settled)return;
       settled=true;clearTimeout(timer);
       if(submitted&&!viewLost)gl.deleteSync(submitted);
       resolve();
    }
    const timer=setTimeout(ready,1200); // Background tabs may have no frames.
    function reveal(){
       if(settled||document.hidden||viewLost)return ready();
       if(submitted&&gl.clientWaitSync(submitted,0,0)===gl.TIMEOUT_EXPIRED){
          requestAnimationFrame(reveal);return;
       }
       renderCab();
       requestAnimationFrame(()=>requestAnimationFrame(ready));
    }
    requestAnimationFrame(reveal);
 });
}
async function playRide(id,settings={}){
 if(busy||!cardFor(id))return;
 if(viewLost){showMode('lost');return;}
 busy=true;heroLens=false;
 try{
    releaseTouches();clearControls();openVolume();stereo?.hush();
    const notice=ui('message');if(notice)notice.hidden=true;
    writeLabel(ui('loading-title'),cardFor(id).name);
    await buildProgress(7);
    if(!renderer&&!openStreet()){showMode('lost');return;}
    await assetWork;
    startPocket(id,settings.seed);paused=true;resetDial();
    showMode('play');
    applyTier();
    await prepareRoute();
    if(viewLost){showMode('lost');return;}
    await buildProgress(93);
    await presentStreet();
    if(viewLost){showMode('lost');return;}
    lastTime=accumulator=0;paused=false;
    measuredSince=measuredSteps=0;
    await buildProgress(100);
 }catch(error){
    console.error(error);paused=true;showMode('lost');
 }finally{
    ui('loading').hidden=true;busy=false;
    if(document.hidden)pauseRide();
 }
}
function onReceipt(){
 releaseTouches();showMode('receipt');quietAudio();
}
function renderCab(){
 if(!S&&!turning||!lastStreet||viewLost||ui('scene').hidden)return;
 streetFrame();
 if(mode==='play')drawPanel();
}
function phoneTick(time){
 requestAnimationFrame(phoneTick);
 if(mode!=='play'||busy||paused||viewLost||document.hidden){lastTime=0;return;}
 const dt=Math.max(0,Math.min(.20,lastTime?(time-lastTime)/1000:1/60));
 lastTime=time;
 accumulator+=dt*rideRate();
 while(accumulator>=1/120&&!paused){
    pocketAdvance();accumulator-=1/120;
 }
 if(mode==='play'){
    watchGrade(dt);renderCab();soundFrame();
    measuredSteps++;
    if(!measuredSince)measuredSince=time;
    if(time-measuredSince>800){
       window.__fps=Math.round(1e4*measuredSteps/(time-measuredSince))/10;
       measuredSince=time;measuredSteps=0;
    }
 }
}
function pocketState(){
 const base={lesson:turning?'TURN':L?.id??null,touch:true,view:mode,paused,busy,
    weather,hands:hand?{...hand}:null,left:phonePrefs.left,audio:AC?.state||'off',
    contexts,quality:'phone',cue:(turning||S)?pocketCue().kind:null};
 if(turning)return {...base,turntable:{...turning,...pushWindow(turning)}};
 if(!S)return base;
 return {...S,...base,grade:P(S.s).g,brakes:{wheel:S.wheel},next:L.stops[S.stopIdx]||null,
     road:roadView(visibleRoad(),S.t),coach:pocketCue().action,passed:S.done&&passedRun()};
}
function interfaces(){
 window.__fps=window.__tris=0;
 window.__state=pocketState;window.__perf=()=>({...phonePerf,fps:window.__fps,busy,street:{...observed}});
 window.__lesson=(id,settings)=>playRide(typeof id==='number'?'L'+id:id,settings);
 window.__cams=[{name:'hyde-crest-hero'}];
 window.__setCam=p=>{heroLens=(p?.name||p)==='hyde-crest-hero';renderCab();};
 window.__sim=(seconds,cb)=>{
    simulating=true;
    try{
       for(let i=0;i<Math.round(seconds*120)&&!paused;i++){
          cb?.(S||turning);pocketAdvance();
       }
    }finally{simulating=false;}
    renderCab();return pocketState();
 };
 window.__grip={get S(){return S},get L(){return L},P,ST,gradeStop,gradeAverage,
    act:pocketAction,rate:rideRate,menu:()=>returnTo('home')};
}
function initialProgress(n,title){
 document.getElementById('load-fill').style.transform='scaleX('+n/100+')';
 document.getElementById('load-percent').textContent=n+'%';
 document.getElementById('loading').textContent=title;
}
async function readyForThumbs(){
 initialProgress(27,'All aboard Car 27…');
 installs();applyHand();wirePhone();
 const art=Promise.all(['hill','wide'].map(imgFor));
 assetWork=Promise.all(['bay','arch','people'].map(imgFor));
 initialProgress(72,'Opening the line…');
 await Promise.all([art,document.fonts.load('32px "Hyde Slab"')]);
 showMode('home');
 initialProgress(100,'Ready for service');
 document.getElementById('station').classList.add('hide');
 interfaces();requestAnimationFrame(phoneTick);
}
await readyForThumbs();
