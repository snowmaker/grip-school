// A photo uses the frozen car, or one of the route's fixed scenic viewpoints.
// The replay interpolates the same transforms that were sent to the live car.
const filmViews=[
 ['tail','Following'],['road-ahead','Track ahead'],['front','Front platform'],['curb','Running board'],
 ['crew','Conductor'],['bench','Jean and Walt'],['west-board','West platform'],['visitor','Rosa'],['driver','Gripman'],['driver-hands','Grip lever'],['wheel-pedal','Wheel pedal'],
 ['wheels','Wheelset'],['aerial','Overhead'],['stop-line','Stop line']
];
const stillViews=[
 ['hyde-crest-cab','Over the crest'],['hyde-crest-hero','Hyde Street'],['cable-car-at-crest','Russian Hill'],
 ['market-turntable','Market'],['beach-turntable','Beach'],['golden-gate','Golden Gate'],
 ['telegraph-hill','Coit Tower'],['crooked-street','Lombard'],['union-square','Union Square'],
 ['powell-climb','Nob Hill'],['california-crossing','California'],['broadway','Broadway'],['broadway-bridge','Above the tunnel'],
 ['broadway-tunnel','Under Hyde'],['west-corridor','Broadway west'],['pacific-heights','Pacific Heights']
];
// Both positions live in the car's own frame. Compute it at the requested
// time, since a seek or a PNG export can occur before placeCar draws a frame.
function onboardCamera(name,s){
 const {x,y,z,pitch,yaw}=carAlignment(s);
 const sp=Math.sin(pitch),cp=Math.cos(pitch),sn=Math.sin(yaw),cs=Math.cos(yaw);
 const at=(dx,dy,dz)=>{
   const q=dy*sp+dz*cp;
   return [x+dx*cs+sn*q,y+dy*cp-dz*sp,z-dx*sn+cs*q];
 };
 if(name==='hyde-crest-cab'){
    // The lighthouse is seven hundredths of a radian east of the tracks.
    // Keep both the lower rails and the full island in the central pane.
    const pos=carriage?at(-.068,2.601,-2.583):at(-.12,2.19,-1.44);
    return {name,s,pos,look:[pos[0]+1.245,pos[1]-3.252,pos[2]-39],fov:31.45};
 }
 if(name==='west-board')return {name,s,pos:at(-.324,2.253,-3.051),look:at(-1.239,1.936,-1.766),fov:37.46,up:[sn*sp,cp,cs*sp]};
 if(name==='visitor')return {name,s,pos:at(-2.301,2.114,-3.645),look:at(-.837,1.782,-2.965),fov:30.52,up:[sn*sp,cp,cs*sp]};
 if(name==='bench'){
    return {name,s,pos:at(2.363,2.622,-2.618),look:at(.829,1.887,-2.073),fov:26.31,up:[sn*sp,cp,cs*sp]};
 }
 const hands=name==='driver-hands';
 if(carriage){
    const theta=.95*(S?.grip||0);
    const y=.776+1.204*Math.cos(theta)+.562*Math.sin(theta);
    const z=-2.824+1.204*Math.sin(theta)-.562*Math.cos(theta);
    const pos=hands?at(.351,2.736,z-.298):at(.512,1.367,-2.966);
    const look=hands?at(.026,y-.003,z+.137):at(.211,.927,-2.232);
    return {name,s,pos,look,up:[sn*sp,cp,cs*sp],fov:hands?49:53};
 }
 const pos=hands?at(.47,2.366,-3.591):at(-.017,1.278,-2.512);
 const look=hands?at(.119,1.745,-2.655):at(.23,.827,-2.473);
 return {name,s,pos,look,up:[sn*sp,cp,cs*sp],fov:hands?44:57};
}
function locateCamera(track,front){
 // A clear view from the nose for the few seconds before a road incident.
 // Use only the taped car position and the line's grade, including on seeks.
 if(track==='road-ahead'){
    const e=S?.events?.find(a=>a.kind!=='signal'&&S.t>=a.seenAt&&a.s>front-4&&a.s<front+24);
    // Keep the rails and the person's feet above the timeline while stopped.
    // Ease the view back to the street as the path clears.
    const d=e?e.s-front:24;
    const passed=e?.doneAt==null?0:smooth((S.t-e.doneAt)/2);
    const close=smooth((24-d)/18)*smooth((d+4)/7)*(1-passed);
    const along=mix(13.4,clamp(d,3.6,13.4),close);
    const person=['scooter','flag','santa','crowd','tourist'].includes(e?.kind);
    const y=mix(1.41,person?.81:e?.kind==='crossing'?2.1:1.355,close);
    return {name:track,s:front,pos:offsetPoint(front+.11,-.13,2.223),
       look:offsetPoint(front+along,.08+(e?.kind==='flag'?1.17:.161)*close,y),fov:49-(e?.kind==='tourist'?7*close:0)};
 }
 if(track==='driver-hands'||track==='wheel-pedal'||track==='bench'||track==='west-board'||track==='visitor')return onboardCamera(track,front);
 const center=front-4.19;
 const f=routeFrame(null,center);
 const z=(at,h)=>h+P(center-at).y-P(center).y;
 const at=(x,y,depth)=>f.at(x,z(depth,y),depth);
 const location={
   tail:[at(-1.96,4.58,13.72),at(0,1.455+1.23*smooth(-P(center).g/.2),-1.88),45],
   front:[at(-3.16,2.873,-11.471),at(0,1.603,-1.81),45],
   curb:[at(3.38,2.24,-3.725),at(.57,1.31,-2.815),55],
   wheels:[at(-2.7,.182,-1.03),at(-.552,.246,-2.337),38],
   crew:[at(1.625,2.475,5.359),at(.178,2.104,3.524),35],
   driver:[at(2.787,2.417,-3.636),at(0,1.97,-2.24),51],
   'stop-line':[at(-4.48,5.6,-3.26),at(-.6,-.42,-4.62),59],
   aerial:[at(-2.58,11.751,9.402),at(0,.035,-1.747),47]
 }[track];
 if(!location)return window.__cams.find(cam=>cam.name===track);
 return {name:track,s:front,pos:location[0],look:location[1],fov:location[2]};
}
function aimStudio(){
 if(!studio)return;
 const opts=locateCamera(studio.track,S.s);
 if(!opts)return;
 if(!tripod||tripod.name!==opts.name){
   window.__setCam(opts);root.classList.remove('clean');
 }
 tripod=opts;
 camera.position.fromArray(opts.pos);
 if(opts.up)camera.up.fromArray(opts.up);else camera.up.set(0,1,0);
 camera.lookAt(...opts.look);
 camera.rotateY(studio.pan);camera.rotateX(studio.tilt);
 const fov=clamp(opts.fov*studio.zoom,13,79);
 if(fov!==camera.fov){camera.fov=fov;camera.updateProjectionMatrix();}
}
function updateStudio(dt){
 if(!studio)return;
 const st=studio;
 if(st.replay){
   if(st.playing){
      st.time=Math.min(st.length,st.time+dt*st.rate);
      if(st.time>=st.length){st.playing=false;ui('play').textContent=st.note?'Again':'Play';}
   }
   readFrame(st.time,S);
   ui('position').value=st.time;
   ui('when').textContent=fmt(st.time)+' / '+fmt(st.length);
   if(st.note){
      const read=(id,value)=>{const el=ui(id);if(el.textContent!==value)el.textContent=value;};
      const ahead=st.length-st.time;
      read('clip-time',ahead>.004?'−'+(Math.max(.1,ahead)).toFixed(1)+' s':fmt(st.length));
      read('clip-grip',gripLabel());
      read('clip-wheel',Math.round(100*S.wheel)+'%');
      read('clip-speed',(S.v/VC*9.5).toFixed(1)+' mph');
   }
 }
 aimStudio();
}
function selectView(id){
 studio.track=id;studio.pan=studio.tilt=0;studio.zoom=1;
 const choices=ui('lens');
 if(choices.selectedIndex!=null)choices.value=id;
 aimStudio();
}
function savePicture(){
 if(!studio||lostSurface)return;
 // An angle change, resize or seek may precede this click by less than a frame.
 updateStudio(0);scaleScene(true);redraw();
 webEngine?.beginPhoto();
 drawScene(performance.now(),0,modeNow());
 const a=document.createElement('a');
 a.download='Grip-School-'+studio.track+'-'+Math.floor(S.t)+'.png';
 a.href=renderer.domElement.toDataURL('image/png');document.body.appendChild(a);a.click();a.remove();
}
function closeStudio(restore=true){
 if(!studio)return;
 const note=studio.note;
 S=studio.live;studio=null;root.classList.remove('viewing');
 ui('studio').classList.add('hide');ui('studio').replaceChildren();window.__setCam(null);
 if(restore){
   if(S.done){
      ui('result').classList.remove('hide');
      if(note){
         const events=ui('log-body').querySelector('.events');
         events.scrollTop=note.scroll;
         note.row.focus?.({preventScroll:true});
      }
   }
   else setPaused(true);
 }
}
function roll(){
 if(!studio||!studio.replay||studio.length<=studio.start)return;
 if(studio.time>=studio.length)studio.time=studio.start;
 studio.playing=!studio.playing;ui('play').textContent=studio.playing?'Pause':'Play';
}
function incidentView(code){
 if(code==='red'||Object.hasOwn(roadLabel,code))return 'road-ahead';
 if(code==='lurch')return 'curb';
 if(['skid','downhill','back'].includes(code))return 'wheel-pedal';
 if(['stall','early','burn','pullgrip'].includes(code))return 'driver-hands';
 return 'stop-line';
}
function enterStudio(replay=false,note=null){
 if(!S||studio)return;
 const keep=S;paused=true;cancelVoice();clearControls();quietAudio();
 if(!S.done)takeFrame(true);
 S={...S,done:false};
 const start=Math.max(keep.resumeAt||0,note?note.t-6:0),end=note?note.t:keep.t;
 if(note)note.scroll=ui('log-body').querySelector('.events').scrollTop||0;
 studio={replay,live:keep,track:'tail',note,start,time:start,length:end,rate:1,playing:replay&&end>0,zoom:1,pan:0,tilt:0};
 root.classList.add('viewing');
 ui('result').classList.add('hide');ui('pause').classList.add('hide');
 const panel=ui('studio');panel.classList.remove('hide');
 const pair=(occupants[L?.id]??0)>=4&&stageCompany.has('jean')&&stageCompany.has('walt');
 const n=occupants[L?.id]??0;
 const views=(replay?filmViews:[...filmViews,...stillViews]).filter(([id])=>
    id==='road-ahead'?!!S.events.length:id==='bench'?pair:id==='visitor'?n>7&&stageCompany.has('rosa'):id==='west-board'?n>4&&stageCompany.has('darius'):true);
 panel.innerHTML='<div class="film-bar enamel">'+
 '<strong>'+(replay?'Replay · Space':'Photo mode')+'</strong>'+
 (replay?'<button id="play" class="tag-btn">Pause</button><input id="position" type="range" min="'+start+'" step="'+(note?'any':'.008333')+'" max="'+Math.max(.001,end)+'" value="'+start+'" aria-label="Replay time"><span id="when"></span><button id="speed" class="tag-btn">1×</button>':'<span class="film-help">Drag to look · scroll to zoom</span>')+
 '<select id="lens" aria-label="Camera angle">'+views.map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')+
 '</select><button title="Save a clean frame" id="snap" class="tag-btn">Save PNG</button><button class="tag-btn" id="exitStudio">Back · Esc</button></div>';
 ui('snap').onclick=savePicture;ui('exitStudio').onclick=()=>closeStudio();
 ui('lens').onchange=e=>selectView(e.target.value);
 if(replay){
   ui('position').oninput=e=>{
      studio.time=clamp(Number(e.target.value),start,end);studio.playing=false;
      if(end-studio.time<1/240)studio.time=end;
      ui('play').textContent=note&&studio.time>=end?'Again':'Play';updateStudio(0);
   };
   ui('play').onclick=roll;
   ui('speed').onclick=()=>{studio.rate=studio.rate===8?.5:studio.rate*2;ui('speed').textContent=studio.rate+'×';};
 }
 if(note){
    const card=document.createElement('div');
    card.className='clip-card enamel';
    card.innerHTML='<header><time id="clip-time"></time><strong></strong></header>'+
      '<div><b id="clip-speed"></b><span>Grip <b id="clip-grip"></b></span><span>Wheel <b id="clip-wheel"></b></span></div>';
    card.querySelector('strong').textContent=note.short||note.text;panel.appendChild(card);
    if(!end){
       ui('play').disabled=ui('position').disabled=ui('speed').disabled=true;ui('play').textContent='Still';
    }
    ui('exitStudio').textContent='Trip log';
    ui(end?'play':'exitStudio').focus?.({preventScroll:true});
    selectView(incidentView(note.code));
 }
 updateStudio(0);
}
let framing=null;
ui('view').addEventListener('pointerdown',e=>{
 if(!studio||framing)return;
 framing={id:e.pointerId,x:e.clientX,y:e.clientY,pan:studio.pan,tilt:studio.tilt};
 ui('view').setPointerCapture(e.pointerId);
});
ui('view').addEventListener('pointermove',e=>{
 if(!studio||framing?.id!==e.pointerId)return;
 studio.pan=framing.pan-(e.clientX-framing.x)*.0037*studio.zoom;
 studio.tilt=clamp(framing.tilt-(e.clientY-framing.y)*.0037*studio.zoom,-1.115,1.115);
});
ui('view').addEventListener('lostpointercapture',()=>framing=null);
ui('view').addEventListener('wheel',e=>{
 if(!studio)return;
 e.preventDefault();studio.zoom=clamp(studio.zoom*Math.exp(.0012*e.deltaY),.33,2.2);
},{passive:false});
