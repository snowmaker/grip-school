// Rendering time is separate from the fixed grip simulation and 2D dials.
// Keep a bounded colour buffer on dense screens. A still in the darkroom always
// returns to full quality, even if the last section of track was hard on the GPU.
let lostSurface=false;
const notice=document.getElementById('station');
function watchClassic(){
 const surface=renderer.domElement;
 surface.addEventListener('webglcontextlost',e=>{
    e.preventDefault();lostSurface=true;
    if(driving())setPaused(true);
    releasePush();
    clearControls();quietAudio();cancelVoice();
    // The old context owns the depth buffers and VAOs. It has already
    // released them. Deleting those names on its replacement is invalid.
    // Keep the CPU-side scene, rig, HDR probes and animation histories.
    optics=null;
    sun.shadow.map=null;sun.shadow.mapPass=null;
    document.getElementById('loading').textContent='Graphics paused. Restoring the street…';
    notice.classList.remove('hide');
 });
 surface.addEventListener('webglcontextrestored',()=>{
    lostSurface=false;last=performance.now();historyCut++;
    hasHDR=classicHDR();delete perf.postFailure;
    renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.needsUpdate=true;
    resize();redraw();
    if(turning)audio();
 });
}
if(!webEngine)watchClassic();
const qualityScale=[1,.875,.75,.654];
const perf={scale:1,level:0,mode:'home',frames:0,shadowPasses:0,triangles:0,calls:0,viewport:[0,0],lastInterval:0};
let quality=0,badSpan=0,goodSpan=0,settle=0;
let repaint=true,lastMode='',lastPaint=-1e4,sceneDirty=true,prevStudio='';
let viewW=0,viewH=0,ratioCeiling=1,renderRatio=0;
function redraw(){repaint=sceneDirty=true;historyCut++;}
function scaleScene(native){
 const ratio=ratioCeiling*(native?1:qualityScale[quality]);
 if(renderRatio===ratio)return;
 renderRatio=ratio;renderer.setPixelRatio(ratio);
 perf.scale=+ratio.toFixed(3);perf.level=native?0:quality;
 perf.viewport=[Math.floor(viewW*ratio),Math.floor(viewH*ratio)];
 redraw();
}
function resize(){

 const w=Math.max(1,view.clientWidth),h=Math.max(1,view.clientHeight);
 if(viewW!==w||viewH!==h){
   viewW=w;viewH=h;
   renderer.setSize(w,h,false);
 }
 const budget=options.graphics==='high'?4147200:options.graphics==='fast'?1800000:3690000;
 ratioCeiling=Math.min(devicePixelRatio||1,1.75,Math.sqrt(budget/(w*h)));
 renderRatio=0;scaleScene(true);redraw();
 camera.aspect=w/h;
 const head=typeof window.__setCam==='function'&&tripod;
 camera.fov=head?.fov||(w/h<1?82:carriage?66:58);
 if(head?.name==='title')camera.setViewOffset(w,h,w>h?-Math.min(.19*w,264):0,w>h?0:h*.19,w,h);
 camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(view);resize();
function adaptResolution(dt,moving,changed){
 if(changed){badSpan=goodSpan=0;settle=.39;}
 if(options.graphics!=='high'&&moving&&!changed&&dt>0&&dt<.16){
   if(settle>0)settle-=dt;
   else{
     // Missed frames around a single layout change must not lower the setting.
     badSpan=Math.max(0,badSpan+(dt>.021?dt:-.91*dt));
     goodSpan=Math.max(0,goodSpan+(dt<.018?dt:-6*dt));
     if((badSpan>1.16&&quality<3)||(goodSpan>7.2&&quality)){
        quality+=badSpan>1.16?1:-1;settle=1.04;badSpan=goodSpan=0;
     }
   }
 }
 scaleScene(!moving||!!tripod&&!studio&&!turning);
}
// A parallel light has a fixed basis. Move the shadow camera by whole texels
// in its two transverse directions to keep edges anchored to the street.
const tempCam=new THREE.Vector3();
const sunOffset=skyU.sun.value.clone().multiplyScalar(400).add(new THREE.Vector3(0,42,0));
const lightAxis=sunOffset.clone().normalize();
const lightAcross=new THREE.Vector3(lightAxis.z,0,-lightAxis.x).normalize();
const lightHigh=lightAxis.clone().cross(lightAcross);
let shadowAt=-1e5,shadowFront=-1e5;
renderer.shadowMap.autoUpdate=false;
function setSun(p,s,now,mode){
 const cadence=mode==='home'?165:weather==='fog'?85:quality>1?64:webEngine?49:32;
 const refresh=sceneDirty||Math.abs(s-shadowFront)>.64||now-shadowAt>=cadence;
 renderer.shadowMap.needsUpdate=refresh;
 if(renderer.isWebGPURenderer){sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=refresh;}
 if(!refresh)return;
 const center=sun.target.position;
 center.set(p.x-25*Math.sin(p.th),p.y,p.z-25*Math.cos(p.th));
 const unit=(sun.shadow.camera.right-sun.shadow.camera.left)/sun.shadow.mapSize.x;
 for(const dir of [lightAcross,lightHigh]){
    const projection=center.dot(dir);
    center.addScaledVector(dir,Math.round(projection/unit)*unit-projection);
 }
 sun.position.copy(center).add(sunOffset);
 // Before switching any block off, test its bounds against the light as
 // well. A building outside the cab view can still shade the road ahead.
 sun.updateMatrixWorld();sun.target.updateMatrixWorld();
 sun.shadow.updateMatrices(sun);
 shadowFront=s;shadowAt=now;perf.shadowPasses++;
}
function recoverSkins(){
 // Uploading a non-normalized, 8- or 16-bit stream to Three's WebGPU
 // backend widens it to 32 bits in place. WebGL then selects an integer
 // pointer for a vec4 input. Repair both streams independently, including
 // geometry cached offstage for a later stop or LOD change.
 let repaired=0,weights=0;
 function repair({geometry:geo}){
    if(!geo)return;
    for(const key of ['skinIndex','skinWeight']){
       const input=geo.getAttribute(key);
       if(!input||!(input.array instanceof Uint32Array||input.array instanceof Int32Array))continue;
       const {itemSize,count}=input,weight=key==='skinWeight';
       const data=weight?new Float32Array(count*itemSize):new Uint16Array(count*itemSize);
       if(input.isInterleavedBufferAttribute||input.normalized){
          for(let j=0;j<count;j++)for(let k=0;k<itemSize;k++)data[j*itemSize+k]=input.getComponent(j,k);
       }else data.set(input.array);
       geo.setAttribute(key,new THREE.BufferAttribute(data,itemSize));
       if(weight)weights++;else repaired++;
    }
 }
 scene.traverse(repair);
 for(const levels of stageCompany.values())for(const asset of levels)asset?.root.traverse(repair);
 for(const entry of wardrobe.values())repair(entry);
 perf.reboundSkins=repaired;perf.reboundWeights=weights;
}
function restoreWebGL(message){
 if(!webEngine)return;
 const original=renderer,engine=webEngine;
 const replacement=tuneRenderer(classicRenderer());
 webEngine=null;
 perf.deviceFallback=String(message||'device lost').slice(0,280);
 console.warn('Reopening the current run on WebGL2',perf.deviceFallback);
 try{engine.render?.dispose();}catch(error){console.warn('Device cleanup',error);}
 engine.restoreSkin?.();
 original.onDeviceLost=()=>{};
 const shadow=sun.shadow;
 shadow.dispose();shadow.map=null;shadow.mapPass=null;
 shadow.autoUpdate=true;
 shadow.camera.coordinateSystem=camera.coordinateSystem=THREE.WebGLCoordinateSystem;
 shadow.camera.updateProjectionMatrix();camera.updateProjectionMatrix();
 recoverSkins();
 renderer=replacement;
 renderer.toneMappingExposure=WEATHER[weather].exp;
 renderer.shadowMap.autoUpdate=false;
 renderer.shadowMap.needsUpdate=true;
 hasHDR=classicHDR();
 lightStyle='';optics=null;
 ui('view').replaceChild(renderer.domElement,original.domElement);
 watchClassic();
 setRadiance(weather);
 viewW=viewH=renderRatio=0;
 resize();redraw();
 try{original.dispose();}catch(error){console.warn('Device released',error);}
}
if(webEngine){
 let failing=false;
 const broken=error=>{
    if(!webEngine||failing)return;
    failing=true;
    // Finish the current submission before disposing the old resources.
    setTimeout(()=>restoreWebGL(error),0);
 };
 renderer.onDeviceLost=info=>broken(info.message||info.reason);
 renderer.backend.device.addEventListener('uncapturederror',e=>{
    e.preventDefault();broken(e.error.message);
 });
 // Explicit diagnostic sessions exercise the real device-loss path.
 if(window.location?.search&&new URLSearchParams(window.location.search).get('diagnostics')==='1'){
    window.__loseDevice=()=>webEngine&&renderer.backend.device.destroy();
 }
}

function modeNow(){
 return turning?'turn':studio?(studio.playing?'film':'still'):!S?(tripod?.name==='title'?'home':'tripod'):paused?(S.done?'report':'pause'):'drive';
}
// Turning to watch somebody board moves the head over the shoulder.
// Use the sleeve opening's projected extent to keep the glance above
// the cuff, including the rear quarter and the lowest part of a pull.
// This is the support of the measured shoulder envelope along the
// horizontal look direction. It is independent of display aspect.
function shoulderLook(grip){
 const pitch=-eye.rotation.x+camera.fov*PI/360;
 if(pitch<.4)return;
 const x=Math.sin(eye.rotation.y),z=Math.cos(eye.rotation.y);
 const shoulder=-2.726+(1.154-.059*grip)*grip;
 const depth=x*eye.position.x+z*(eye.position.z-shoulder)+.287*Math.abs(x)+.077*Math.abs(z);
 const high=1.944+.067*Math.sin(PI*grip);
 const safe=(eye.position.y-(pitch>PI*.5?1.739:high))/Math.tan(pitch);
 const lean=depth-safe+.024;
 // Round the first few centimetres of motion as the head pivots.
 if(lean<=0)return;
 const shift=lean<.042?lean*lean/.084:lean-.021;
 eye.position.x-=x*shift;eye.position.z-=z*shift;
}
function drawScene(now,dt,mode){
 const carFront=tripod?.s??(S?S.s:ST.Lombard+12),s=carFront-4.19,p=P(s);
 // A driving overlay belongs on the approach and in the instructor’s stop
 // replay. Keep the turntable, still cameras and the menu free of it.
 zoneGroup.visible=!!S&&!turning&&!S.done&&(!tripod||!!studio?.replay&&studio.track==='stop-line');
 placeCar(carFront);
 const lurch=S?clamp(S.aS,-5,5):0,t=turning?.time??(studio||paused&&S?S.t:now/1000);
 const pullBack=carriage?smooth(((S?.grip||0)-.39)/.61):0;
 // As both axles go over Lombard the gripman crouches very slightly and
 // keeps the horizon in sight. Leave the signed approach to Chestnut alone.
 // Use station and the trucks' actual pitch, so a replay has the same framing.
 const hands=carriage&&stageCompany.has('lou');
 const forwardReach=hands?1-clamp(S?.grip||0):0;
 const sandAge=(S?.t??0)-(S?.sandTime??-10);
 const wheelLook=!tripod&&L?.id==='L5'&&!drag&&Math.abs(lookYaw)<.3&&Math.abs(lookPitch+.116)<.14?
    smooth(sandAge/.52)*(1-smooth((sandAge-.88)/.88)):0;
 const glance=hands ? .537*smooth((-lookPitch-.117)/.82):0;
 const over=carFront-ST.Lombard;
 const lean=carriage?smooth((over+18)/24)*(1-smooth((over-62)/32)):0;
 const descent=lean*clamp(-car.rotation.x/.202);
 eye.rotation.set(lookPitch+(carriage?-.116:0)+lurch*.008+descent*.111-wheelLook*.079,
    lookYaw-.024*lean,(S?Math.sin(t*7.3)*.002*S.v:0),'YXZ');
 eye.position.set(driverEye.x-.111*lean,
    driverEye.y+wheelLook*.063-.096*forwardReach-.069*pullBack-.088*descent+(S?Math.sin(t*9)*.006*S.v:0),
    driverEye.z-.904*forwardReach-glance-wheelLook*.138+pullBack*.188+lurch*.015);
 if(hands&&!tripod)shoulderLook(1-forwardReach);
 moveControls(dt);driveCarriage(carFront,turning?.time??S?.t??t);
 if(turning)turnActors();else updatePassengers(S?.t??t);
 signalAspect(carFront,S?.t||0,turning?null:S?.events);
 streetLife(carFront,turning?turning.time:S?.t??t,turning?Math.max(5,L?.tier||6):L?.tier??4,S?.seed??28504,S&&!turning&&Math.abs(S.s-carFront)<.2?streetTimes:null,turning?null:S?.events);
 if(turning)observed.riders=0;
 updateCast(turning?.time??S?.t??t);
 publicCast(turning?.time??S?.t??t);
 placeMotorists();
 setupExposure();setSun(p,s,now,mode);
 railWeather(carFront);
 // Nob Hill hides the water from the cab on lower Powell. Keep all of it
 // for side views and every photo, and reveal it before the crest.
 const blocked=!tripod&&!turning&&carFront<ST.California-78&&Math.abs(lookYaw)<.42&&camera.aspect<=2.42;
 const seaTime=turning?.time??S?.t??Math.max(0,now/1000-menuTide);
 distantCity.visible=weather!=='fog'&&(!!tripod||p.y>34);
 camera.getWorldPosition(tempCam);sky.position.copy(tempCam);
 const sight=cullCity(tempCam,camera,sun.shadow.getFrustum(),weather==='fog',!!tripod&&tempCam.y>44&&weather!=='fog');
 animateAvenue(seaTime,tempCam,sight,distantCity.visible);
 alignWires(camera,tempCam,sight,perf.viewport[1]);
 updateBay(seaTime,blocked,sight);
 photograph(now,mode,carFront);updatePerf(now);
 drawInstruments(now);soundFrame();
 if(notice&&!notice.classList.contains('hide')){
   progressBoard(1,'Ready for service');notice.classList.add('hide');
   if(fromInvite&&allClasses&&!S&&!turning)accessNotice();
   if(!fleetInfo.firstFrameMs){
      fleetInfo.firstFrameMs=Math.round(now);
      fleetInfo.submittedMs=Math.round(performance.now());
   }
 }
 lastPaint=now;perf.mode=lastMode=mode;repaint=sceneDirty=false;
}
let last=performance.now(),acc=0;
function frame(now){
 requestAnimationFrame(frame);
 const elapsed=Math.max(0,(now-last)/1000),dt=Math.min(.05,elapsed);last=now;
 if(fleetInfo.loading||lostSurface||document.hidden||!active())return;
 if(!paused){acc+=dt;while(acc>=1/120){step(1/120);acc-=1/120;}}else acc=0;
 updateTurn(Math.min(.225,elapsed));
 const mode=modeNow(),changed=lastMode!==mode;
 const moving=mode==='drive'||mode==='turn'||mode==='film';
 if(changed)redraw();
 if(studio){
    const sight=[studio.track,studio.time,studio.pan,studio.tilt,studio.zoom].join('/');
    if(sight!==prevStudio){repaint=true;prevStudio=sight;}
 }
 if(!moving&&!repaint){
    if(mode==='home'&&now-lastPaint<49.6)return;
    if(mode!=='home'&&mode!=='tripod'){
       if(now-lastPaint>625)window.__fps=0;
       return;
    }
 }
 adaptResolution(elapsed,moving,changed);
 updateStudio(dt);
 drawScene(now,dt,mode);
}
requestAnimationFrame(frame);
window.__grip={get S(){return S},start:startLesson,keys,P,LESSONS,LETGO,setWeather,get L(){return L},
  pause:setPaused,
  gong:ringGong,
  sim:(sec,cb)=>{
    simulating=true;
    try{
      const ticks=Math.round(sec*120),table=turning;
      if(table){
         for(let i=0;i<ticks&&turning===table;i++){cb?.(table);updateTurn(1/120,false);}
         if(turning===table)drawTurn(table);
         return turnStatus(table);
      }
      for(let i=0;i<ticks&&S&&!S.done;i++){cb?.(S);step(1/120);}
      return S;
    }finally{simulating=false;}
  }};
