// Trailer and deterministic test API. Distances are metres. Speed is m/s.
const preset = (name,s,lateral,height,depth,pitch=-.085,fov=50)=>{
  const p=P(s), ahead=P(s+depth);
  const pos=[p.x+Math.cos(p.th)*lateral,p.y+height,p.z-Math.sin(p.th)*lateral];
  return {name,pos,look:[ahead.x,p.y+height+pitch*depth,ahead.z],fov,s};
};
let tripod=null;
Object.assign(window.__grip,{gradeStop,gradeAverage,courseAverage,read:t=>{const f={};readFrame(t,f);return f;},roadView,roadPlan,classPlan,signalNodes,ST,TERMINAL,MAP_INFO:{buildings:MAP.buildings.length,counts:MAP.counts,turn:MAP.turn}});
const carShot=(name,s,from,target,fov=50)=>{
    const g=routeFrame(null,s-4.19);
    return {name,s,pos:g.at(...from),look:g.at(...target),fov};
};
window.__cams=[
  {...preset('title',ST.Lombard+11,-1.45,4.507,38,-.211,36),s:ST.Lombard+34.27},
  carShot('controls',27,[.385,2.362,-3.904],[0,1.552,-2.556],60),
  carShot('grip-detail',27,[-.394,2.285,-3.816],[0,1.99,-3.044],43),
  locateCamera('stop-line',LETGO[0].s-3.57),
  onboardCamera('driver-hands',27),
  onboardCamera('wheel-pedal',27),
  carShot('powell-car',31,[-4.89,2.019,-8.245],[0,1.875,-.51],39),
  carShot('open-platform',47,[3.395,2.428,-3.432],[0,1.691,-1.87],55),
  carShot('boarding',ST.Ellis-8,[4.782,2.594,-.284],[1.71,1.12,-2.771],53),
  {...preset('street-traffic',ST.Bush+62,-2.561,2.32,26,.135,50),s:ST.Pine-16},
  {...preset('cross-street',ST.California-27,-3.32,3.28,26,-.064,52),s:ST.California-8},
  carShot('riders',44,[3.12,2.078,-2.074],[.819,1.806,-2.074],42),
  carShot('conductor',56,[1.249,2.397,5.094],[.162,2.277,3.523],34.5),
  carShot('lou',56,[1.04,2.385,4.79],[.184,2.304,3.539],22),
  onboardCamera('bench',44),
  onboardCamera('west-board',ST.Lombard+25.45),
  onboardCamera('visitor',ST.Lombard+12.865),
  carShot('ticket',56,[.893,2.125,4.703],[.347,1.919,3.765],23),
  carShot('collect-fares',56,[1.44,2.05,5.466],[.116,2.11,3.52],36),
  carShot('conductor-wide',56,[1.696,2.482,5.348],[.157,2.125,3.566],39),
  carShot('back-platform',62,[3.881,2.745,8.654],[0,1.75,.64],42),
  {...preset('cable-car-at-crest',ST.Lombard+11,-.364,4.74,38,-.213,36),s:ST.Lombard+36.8},
  onboardCamera('hyde-crest-cab',ST.Lombard+21),
  preset('hyde-crest-hero',ST.Lombard+12,.85,4.18,57,-.088,26),
  preset('powell-climb',ST.Bush+28,-2,2.9,34,.15),
  preset('california-crossing',ST.California-16,2,2.6,30,-.05),
  {name:'broadway',s:ST.Broadway-4,pos:[broadCentre.x-28,broadCentre.y+10.4,broadCentre.z-6.8],look:[broadCentre.x+1,broadCentre.y+.61,broadCentre.z+.31],fov:48},
  {name:'broadway-bridge',s:ST.Broadway-4,pos:routeFrame(null,ST.Broadway).at(36.35,6.24,9.446),
     look:routeFrame(null,ST.Broadway).at(-6,1.217,6.1),fov:35},
  {name:'broadway-tunnel',s:ST.Broadway-4,pos:routeFrame(null,ST.Broadway).at(-12.31,-5.28,16.12),
     look:routeFrame(null,ST.Broadway).at(47,-4.051,12.6),fov:39},
  {name:'west-corridor',s:ST.Broadway-26,pos:routeFrame(null,ST.Broadway).at(-1.14,22.1,-3.95),
     look:routeFrame(null,ST.Broadway).at(-129,15.87,-7),fov:19},
  {name:'pacific-heights',s:ST.Chestnut-26,pos:routeFrame(null,ST.Chestnut).at(1.125,73.552,-21.45),
     look:routeFrame(null,ST.Chestnut).at(-135,60.49,23.17),fov:25},
  preset('hyde-descent',ST.Lombard+32,-1,3.4,48,-.135),
  {name:'island',near:4.5,s:ST.Lombard+12,pos:[-721, 104, -2151],look:[-604, 34, -4824],fov:5.37},
  {name:'museum-ferry',s:ST.Lombard+12,pos:[-692,12.47,-2859],look:[-746,7.84,-2888],fov:33.3},
  {name:'marina',s:ST.Lombard,pos:[-724,5.68,-2938],look:[-776.13,3.742,-2980],fov:26.4},
  {name:'quay',s:ST.Lombard,pos:[-766.86,3.711,-3009.13],look:[-753,2.114,-2972.11],fov:24.1},
  {name:'pier-walk',s:ST.Lombard,pos:[-776.1,4.19,-2906.41],look:[-753,8.25,-2899],fov:54.2},
  {name:'basin',s:ST.Lombard+12,pos:[-613,19.2,-2824],look:[-739,5.5,-2935],fov:37.84},
  {name:'pier',s:ST.Lombard+12,pos:[-767,8.2,-2769],look:[-768,19.92,-2862],fov:37.1},
  {name:'waterfront',near:4.5,s:ST.Lombard+12,pos:[-735, 32, -2656],look:[-584, 22, -4630],fov:16.8},
  {name:'headlands',near:4.5,s:ST.Lombard+12,pos:[-906, 75, -2641],look:[-3320, 87, -9420],fov:9.3},
  {name:'financial',near:5,s:ST.California,pos:[-164,133,-1537],look:[764,134,-793],fov:27.2},
  {name:'transamerica',near:5,s:ST.California,pos:[232,151,-1433],look:[600,147,-1084],fov:33},
  {name:'transbay',near:6,s:ST.California,pos:[1423,191,-76],look:[1077,181,-405],fov:41.4},
  {name:'california-555',near:4,s:ST.California,pos:[52,108,-587],look:[463,133,-746],fov:34.6},
  {name:'north-beach',near:5,s:ST.Lombard,pos:[185,129,-2224],look:[736,124,-628],fov:15.56},
  {name:'skyline',s:ST.Lombard+12,pos:[-56, 119, -837],look:[804, 114, -619],fov:42},
  {name:'east',s:ST.Lombard+12,pos:[-110, 108, -2213],look:[797, 108, -537],fov:26},
  {name:'strait',near:4.5,s:ST.Lombard+12,pos:[-1456, 42, -2753],look:[-5366, 114, -4420],fov:14.6},
  {name:'lantern',near:6,s:ST.Lombard,pos:[371.7,152.12,-1910.74],look:[469.37,147.71,-1909.65],fov:14},
  {name:'pioneer-park',near:4.5,s:ST.Lombard,pos:[341,173,-2076],look:[474,99,-1924],fov:38},
  {name:'yerba-buena',near:9,s:ST.Lombard,pos:[982,108,-1878],look:[4120,82,-2450],fov:12.8},
  {name:'bay-bridge',near:9,s:ST.California,pos:[1580,115,-1873],look:[2850,71,-1156],fov:29.46},
  {name:'skyway',near:9,s:ST.Lombard,pos:[2203,102,-4373],look:[4653,52,-2629],fov:12.3},
  {name:'coit',near:4.5,s:ST.Lombard+12,pos:[-23, 103, -2054],look:[469.37, 121, -1909.65],fov:17.26},
  {name:'tide',near:4.5,s:ST.Lombard+12,pos:[-636, 9, -3329],look:[-606, 30, -4824],fov:8.4},
  {name:'golden-gate',near:4.5,s:MAP.turn,pos:[-1031,6.8,-3122],look:[-5550,88,-4650],fov:20.74},
  {name:'black-point',near:2,s:MAP.turn,pos:[-848,19.3,-3047],look:[-1356,14.1,-2798],fov:18.86},
  {name:'fort-mason',near:3,s:MAP.turn,pos:[-1296,29.4,-3280],look:[-1612,12.8,-2861],fov:24},
  {name:'presidio',near:4.5,s:MAP.turn,pos:[-3893,139,-3651],look:[-5401,40,-3494],fov:16.8},
  {name:'bay-west',near:4.5,s:MAP.turn,pos:[-807,20,-2665],look:[-5550,110,-4792],fov:16.4},
  {name:'suspension',near:4.5,s:MAP.turn,pos:[-1997,25,-3416],look:[-5581,120,-4438],fov:6.75},
  {name:'fort-point',near:4.5,s:MAP.turn,pos:[-3607,105,-4047],look:[-5618,94,-4001],fov:11.94},
  {name:'telegraph-hill',near:4.5,s:ST.Lombard,pos:[-732,105,-2060],look:[469.37,94,-1909.65],fov:18},
  {name:'union-square',s:320,pos:[1,26.85,-317],look:[56,35,-355],fov:58},
  {name:'crooked-street',s:ST.Lombard,pos:[-728,103.6,-2059],look:[-686,75,-2059],fov:52},
  {name:'market-turntable',s:4.19,pos:[-5.6,15.55,10.56],look:[0,13.19,-1],fov:54},
  {...preset('beach-turntable',MAP.turn-17,-5,4.5,16,-.19),s:TERMINAL}
];
window.__setCam=p=>{
  redraw();camera.clearViewOffset();camera.up.set(0,1,0);
  if(typeof p==='string') p=window.__cams.find(c=>c.name===p);
  // A narrow view across the bay reaches more than 5 km. Reserve
  // sub-metre depth precision for cab shots and the street only.
  camera.near=p?.near||.09;
  if(!p){tripod=null;root.classList.remove('clean');eye.add(camera);camera.position.set(0,0,0);camera.rotation.set(0,0,0);resize();return;}
  tripod=p;scene.add(camera);camera.position.fromArray(p.pos);if(p.up)camera.up.fromArray(p.up);camera.lookAt(...p.look);camera.fov=p.fov||55;camera.updateProjectionMatrix();root.classList.add('clean');
};
window.__lesson=(id,options={})=>{window.__setCam(null);startLesson(typeof id==='number'?'L'+id:id,options);};
window.__sim=window.__grip.sim;
window.__state=()=>turning?{...S,lesson:L?.id||null,paused:true,view:'turntable',turntable:turnStatus(turning),population:{...observed}}:S?{...S,lesson:L.id,look:{yaw:lookYaw,pitch:lookPitch},brakes:{wheel:S.wheel},weather,paused,road:roadView(visibleRoad(),S.t),view:studio?(studio.replay?"replay":"photo"):"cab",grade:P(S.s).g,schedule:S.shift?shiftStatus():null,share:L.date&&S.done?dailyLine():null,next:L.stops[S.stopIdx]||null,population:{...observed},cue:drivingCue(),coach:signalCode().action,headsUp:routeBriefing(),gripGoal:pickupAim(),band:gripBand(),passed:S.done&&passedRun()}:{lesson:null,paused:true};
window.__quality=selectQuality;
window.__fps=window.__tris=0;
window.__perf=()=>({...perf,viewport:perf.viewport.slice(),fps:window.__fps});
let perfT=performance.now(),perfFrames=0;
function updatePerf(now){
  if(now-lastPaint>630){perfT=now;perfFrames=-1;}
  perf.frames++;perf.calls=renderer.info.render.drawCalls??renderer.info.render.calls;
  perf.lastInterval=Math.round(Math.min(999,now-lastPaint)*10)/10;
  window.__tris=perf.triangles=renderer.info.render.triangles;
  ++perfFrames;
  if(now-perfT>600){window.__fps=Math.round(1e4*perfFrames/(now-perfT))/10;perfT=now;perfFrames=0;}
}

window.__grip.turn=(site,at=0)=>startTurn(site,null,at);
window.__grip.skip=()=>{if(turning?.canSkip)finishTurn();};
window.__grip.menu=showMenu;
window.__grip.photo=enterStudio;
window.__grip.exitPhoto=closeStudio;
if(document.fonts)Promise.all([...document.fonts].map(f=>f.load())).catch(()=>{});
showMenu();

// Renderer checks sample the final canvas, in CSS pixels. Expose only the
// actual draws, so a missing row or an unrendered test colour can't pass.
if(window.location?.search&&new URLSearchParams(window.location.search).get('diagnostics')==='1'){
 window.__curbSample=()=>{
    const matrix=new THREE.Matrix4(),cars=[];
    const project=(x,y,z)=>{
       const p=new THREE.Vector3(x,y,z).applyMatrix4(matrix).project(camera);
       return [view.clientWidth*(1+p.x)*.5,view.clientHeight*(1-p.y)*.5];
    };
    for(const [id,mesh] of roadAutos.entries()){
       const [style,tint]=carStyles[id];
       const {cap}=steeringDimensions(style,tint);
       const width=style===3?.963:style===2?.943:.884;
       const nose=style===3?2.596:style===2?2.339:2.164;
       for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,matrix);
          const distance=camera.getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3().setFromMatrixPosition(matrix));
          const corners=[];
          for(const x of [-width,width])for(const z of [-nose,nose])for(const y of [0,cap])corners.push(project(x,y,z));
          const xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1]);
          const box=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
          cars.push({id,distance,paint:style===3?'#e7e3d8':style===1?'#e5a430':carFinishes[tint],box});
       }
    }
    return cars;
 };
}
