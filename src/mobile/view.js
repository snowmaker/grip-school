const root=document.getElementById('game');
const ui=id=>document.getElementById('p-'+id);
const glyphs={
 gong:'<path d="M4 16c2-1 2-4 2-7a6 6 0 0 1 12 0c0 3 0 6 2 7l1 1H3l1-1ZM10 20q2 3 4 0M11 3V2h2v1M2 10q0-4 2-6M22 10q0-4-2-6"/>',
 brake:'<circle cx="12" cy="12" r="7"/><path d="M4 4a11 11 0 0 0 0 16M20 4a11 11 0 0 1 0 16M12 8v5m0 3h.01"/>',
 start:'<path d="M3 4h18M5 7h14v11H5zm-2 13h18M8 9v5h8V9zm1 11-2 2m8-2 2 2M8 2h8M2 9v6m20-6v6"/>',
 routes:'<path d="M5 6h14a3 3 0 1 1 0 6H5a3 3 0 1 0 0 6h14"/><circle cx="4" cy="6" r="2.4" fill="currentColor"/><circle cx="20" cy="18" r="2.4" fill="currentColor"/>',
 next:'<path d="m9 5 7 7-7 7"/>',
 pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
 back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 sound:'<path d="M3 9h4l6-5v16l-6-5H3zM16 9q2.6 3 0 6m3-9q5 6 0 12"/>',
 silent:'<path d="M3 9h4l6-5v16l-6-5H3zM17 9l5 6m0-6-5 6"/>',
 expand:'<path d="M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5"/>',
 shrink:'<path d="M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5"/>',
 sand:'<path d="m4 11 9-8 7 7-8 8zM8 15l-4 5m10 1H3M19 14v1m-3 2v1m5-1v1m-3 2v1"/>',
 hand:'<path d="M9 14V4c0-2.8 3.4-2.8 3.4 0v7-2c0-2.7 3.1-2.5 3.1 0v2.7-1.1c0-2.4 3-2.6 3-.1v2.2c.7-2.2 3.1-1.9 3.1.3v3.2c0 3.3-2.2 5.8-5.2 5.8H12c-1.6 0-2.6-.5-3.9-2L3 13c-1-1.5.7-3.5 2.3-2.2L9 14Z"/>',
 repeat:'<path d="M4 10a8.3 8.3 0 1 1 1.1 7M4 4v6h6"/>',
 time:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 10v7m0-11h.01"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 hill:'<path d="M2 18 20 6v12zM3 11l7-5"/>',
 sun:'<path d="M2 17h20M5 20h14M5 17a7 7 0 0 1 14 0M3 6l2 2m14 0 2-2M12 3v3"/>',
 road:'<rect x="7" y="1.5" width="10" height="21" rx="3"/><path stroke-width="3.4" d="M12 6h.01M12 12h.01M12 18h.01"/>',
 fog:'<path d="M3 13a4 4 0 0 1 4-6 5.5 5.5 0 0 1 10.6 1 3 3 0 0 1 3 5M3 16h15M7 20h14"/>',
 turn:'<path d="M19 6a9 9 0 0 0-16 5m2 7a9 9 0 0 0 16-5M19 2v5h-5M5 22v-5h5"/><circle cx="12" cy="12" r="3"/>',
 day:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M7 3v4m10-4v4m-9 8 2.5 2.5L16 13"/>',
 copy:'<rect x="8" y="7" width="12" height="15" rx="1.5"/><path d="M15 4V2H4v14h1"/>'
};
function icon(name){
 return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round">${glyphs[name]||''}</svg>`;
}
function control(id,label,content,style=''){
 return `<button type="button" data-do="${id}" aria-label="${label}" class="${style}">${content}</button>`;
}
function smallControl(id,label,name=id){return control(id,label,icon(name),'p-key');}
function paceFace(){
 let marks='';
 for(let i=0;i<=30;i++){
   const a=-124+248*i/30;
   marks+=`<path d="M50 8v${i%2?3:6}" transform="rotate(${a} 50 50)" stroke="${i>19?'#ea7753':'#e0bc82'}" stroke-width="${i%2?1:1.5}"/>`;
 }
 return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="none" stroke="#c59758" stroke-width=".6"/>
 ${marks}<path d="M42 12 50 19 58 12Z" fill="#f5db9d" id="p-needle"/></svg><div><strong id="p-mph">0.0</strong><small>MPH</small></div>`;
}
function signboard(){
 return `<div id="p-brand">
 <span class="p-fret">San Francisco</span>
 <h1>Grip School</h1><span class="p-line">Powell &amp; Hyde Sts.</span>
 <b aria-hidden="true"></b><b aria-hidden="true"></b><b aria-hidden="true"></b><b aria-hidden="true"></b></div>`;
}
function installs(){
 root.innerHTML=`<main id="p-shell" class="p-loading">
   <div id="p-hill"></div>
   <div id="p-scene" hidden>
     <canvas id="p-street" aria-label="Powell–Hyde cable car line"></canvas>
     <div id="p-halo"></div>
     <div id="p-aim" aria-hidden="true"><i></i><b></b><span></span></div>
     <div id="p-arch"></div>
   </div>
   <div id="p-bench"></div>
   <div id="p-flash"></div>
   <div id="p-controls" hidden>
    <div id="p-header">
      <div id="p-board" class="p-panel">
       <div id="p-light" hidden aria-hidden="true"><i></i><i></i><i></i></div>
       <div id="p-track"><small id="p-label"></small><strong id="p-next"></strong></div>
       <span id="p-gap"></span>
       <div id="p-road-bar"><i></i></div>
       <div id="p-stop-scale" hidden aria-hidden="true"><i></i><b></b><em></em></div>
      </div>
      ${smallControl('pause','Pause ride')}
    </div>
    <div id="p-prompt" aria-live="polite" aria-atomic="true"><strong></strong><span></span></div>
    <div id="p-machine">
     <div id="p-instrument"><div id="p-speed">${paceFace()}</div><span id="p-grade"></span></div>
     <div id="p-mechanism">
       <div id="p-section"><i class="p-die"></i><i class="p-strand"></i><i class="p-die"></i></div><span id="p-motion">Grip open</span>
     </div>
     <div id="p-gongs">
      ${control('gong','Ring the gong',`<i>${icon('gong')}</i><span>Gong</span>`)}
      ${control('sand','Lay sand',`<i>${icon('sand')}</i><span>Sand</span>`)}
     </div>
     <div id="p-lever">
      <div id="p-slide">
       <div class="p-slot"><div></div></div>
       ${control('go','Take the rope','<span>Grip</span>')}
       ${control('coast','Coast','<span>Coast</span>')}
       <i id="p-guide" aria-hidden="true"></i>
       <i id="p-handle" aria-hidden="true"><b></b></i>
      </div>
      ${control('brake','Wheel brake',icon('brake')+'<span>Brake</span>')}
      <aside id="p-finger" aria-hidden="true">${icon('hand')}</aside>
     </div>
    </div>
    <div id="p-turn">
     <div class="p-panel" id="p-table-meter">
       <span><small>Rails</small><b id="p-degrees"></b></span>
       <div id="p-meter"><div id="p-sweet"></div><div id="p-fill"></div><i></i></div>
     </div>
     ${control('push','Push the car',icon('hand')+'<span>Hold to push</span>','p-primary')}
    </div>
   </div>
   <div id="p-home" hidden></div>
   <div id="p-desk" hidden role="dialog" aria-modal="true"></div>
   <div id="p-loading" hidden role="status"><div class="p-panel">
    <span id="p-loading-title"></span><div><b></b></div>
   </div></div>
   <div id="p-toast" hidden></div>
 </main>`;
 ui('shell').style.setProperty('--tall','url("'+plates.hill+'")');
 ui('shell').style.setProperty('--wide','url("'+plates.wide+'")');
 ui('arch').style.backgroundImage='url("'+plates.arch+'")';
}
const supportedFull=()=>!!document.fullscreenEnabled&&!!document.documentElement.requestFullscreen;
function preferences(){
 return `<div class="p-prefs">
 ${smallControl('sound',options.sound?'Mute sound':'Turn on sound',options.sound?'sound':'silent')}
 ${smallControl('hand',phonePrefs.left?'Move grip to right hand':'Move grip to left hand','hand')}
 ${supportedFull()?smallControl('expand',document.fullscreenElement?'Exit fullscreen':'Fullscreen',document.fullscreenElement?'shrink':'expand'):''}
 </div>`;
}
function titlePage(){
 ui('home').innerHTML=`<div id="p-title">
 ${signboard()}
 <div id="p-actions">
  <p>Two stops · One minute</p>
  ${control('ride-L4','Ride Hyde Street','<span>Ride Hyde Street</span>'+icon('next'),'p-primary')}
  <div class="p-row">${control('rides','Choose a ride',icon('routes')+'More rides','p-secondary')}
  ${preferences()}</div>
 </div></div>`;
}
const rideIcons={L4:'sun',L1:'start',L2:'hill',L3:'routes',L5:'fog',L6:'road',DAILY:'day',TURN:'turn'};
function folio(){
 const pass=rides.map(r=>{
    const best=marks[recordKey(r.id)];
    const mark=best?`<span class="p-medal">${best.grade}</span>`:'';
    const label=r.id==='DAILY'?dailyPlan().date.slice(5).replace('-',' / '):r.time;
    return control('ride-'+r.id,r.name,
       `<span class="p-row">${icon(rideIcons[r.id])}<small>${label}</small>${mark}</span>
         <strong>${r.name}</strong><span>${r.skill}</span>`,'p-ride');
 }).join('');
 return `<div class="p-paper p-folio"><div class="p-bar">${smallControl('home','Return to title','back')}<h2>Choose a ride</h2>${smallControl('about','How to ride','info')}</div>
   <div id="p-rides">${pass}</div>
   <p class="p-caption">Exam, First Shift, Rulebook and cameras are on desktop.</p></div>`;
}
function instructions(){
 const lines=[
    ['grip','Slide up to green','Catch the rope after two bells. It pulls at 9½ mph.'],
    ['coast','Slide down to coast','Open the grip before the red stripe. Lou holds it on steep hills.'],
    ['brake','Tap the brake','Aim for the white stripe. Keep both ends off the red hatching. Tap green to restart.'],
    ['gong','Ring for the street','A gong clears a blocked track. In fog, tap sand before braking.']
 ];
 return `<div class="p-paper p-about"><div class="p-bar">${smallControl('rides','Back to rides','back')}<h2>How to ride</h2></div>
  <div id="p-manual">${lines.map(([k,a,b],i)=>`<div><b>${i+1}</b> <strong>${a}</strong><p>${b}</p></div>`).join('')}</div>
  <p class="p-caption">The phone rides are assisted. Your desktop record is separate.</p>
  <p class="p-credit">Map data © OpenStreetMap contributors · ODbL</p></div>`;
}
function pauseNotice(){
 const text=turning?'Press and hold to turn the car. Let go as the marker reaches green.':
   L.id==='L5'?'Tap Sand once about 25 m before the stop. One dose covers 40 m.':
   'Slide up to grip the rope. Slide down to coast. Tap the brake to stop on the stripe.';
 return `<div class="p-paper p-pause">
  <div><span class="p-fret">Car 27</span><h2>Ride paused</h2><p>${text}</p>
   ${preferences()}
   <div class="p-status">${phonePrefs.left?'Left':'Right'} hand · Sound ${options.sound?'on':'off'}</div>
  </div>
  <div class="p-stack">${control('resume','Resume','Resume'+icon('next'),'p-primary')}
   ${control('restart','Start over',icon('repeat')+'Start over','p-secondary')}
   ${control('rides','Choose a ride',icon('routes')+'More rides','p-secondary')}</div>
 </div>`;
}
function resultNotice(){
 const id=turning?'TURN':L.id,r=cardFor(id),grade=turning?turning.grade:S.lessonGrade||'F';
 const pass=turning||passedRun();
 const row=(what,how,mark)=>`<div class="p-row"><b>${what}</b><span>${how}</span><strong>${mark}</strong></div>`;
 const trail=turning?row('Turntable','Aligned',grade):
    S.roadLog.map(e=>row(e.label,e.penalty?'Too close':e.kind==='signal'?'Held clear':'Good eyes',e.grade||'✓')).join('')+
    S.stopLog.map(e=>row(e.label,e.off==null?'Missed':e.blocked?'Crosswalk blocked':distanceText(e.off)+(e.corrected?' · corrected':''),e.grade)).join('');
 const remark=turning?grade[0]==='A'?'“That’s the sweet spot.”':'“Roll a little sooner next time.”':
   !pass?'“A little earlier next time.”':grade.startsWith('A')?'“You could set a watch by that.”':'“That’ll do. Try for the stripe.”';
 return `<section class="p-paper p-report" aria-label="Ride results">
    <div class="p-ticket">
      <span class="p-fret">Grip School · 27</span>
      <div class="p-row"><div><small>${pass?'Ride complete':'Try another run'}</small><h2>${r.name}</h2></div>
      <div id="p-stamp" class="${pass?'':'p-retry'}">${grade}</div></div>
      <div class="p-trail">${trail}</div>
      <div class="p-badges">${hand.newBest?'New best':'Best '+(marks[recordKey(id)]?.grade||'—')}${hand.replied?' · Crowd cheered':!turning&&!S.lurches?' · Smooth ride':''}</div>
      <p>${remark} <i>Lou</i></p>
    </div>
    <div class="p-stack">
     ${control('restart','Ride again',icon('repeat')+'Ride again','p-primary')}
     ${control('rides','Choose a ride',icon('routes')+'More rides','p-secondary')}
     ${id==='DAILY'?control('copy','Copy result',icon('copy')+'Copy result','p-secondary'):''}
     ${control('home','Return to title','Home','p-spare')}
    </div>
 </section>`;
}
function recoveryNotice(){
 return `<div class="p-paper p-problem"><h2>Street paused</h2>
   <p>${viewLost?'Reconnecting the street view. Your ride is paused.':'This view needs WebGL 2. Open this page in a browser with graphics enabled.'}</p>
   ${control('reload','Reload','Reload','p-primary')}</div>`;
}

const actuator=k=>ui('controls').querySelector('[data-do="'+k+'"]');
function writeLabel(el,str){
 const txt=String(str);
 if(el.textContent!==txt)el.textContent=txt;
}
function cssNumber(node,k,v){
 const txt=String(v);
 if(node.style.getPropertyValue(k)!==txt)node.style.setProperty(k,txt);
}
function applyHand(){
 const el=ui('shell');
 el.classList.toggle('p-left',!!phonePrefs.left);
}
let lastCue='',lastAction='',lastKnob='',lastAim='';
function resetDial(){
 lastCue=lastAction=lastKnob=lastAim='';
 const el=ui('controls');
 el.classList.toggle('p-wheel',!!turning);
 el.classList.toggle('p-wet',L?.id==='L5');
 ui('scene').classList.toggle('p-wheel',!!turning);
 ui('scene').classList.toggle('p-grey',weather==='fog');
 actuator('sand').hidden=L?.id!=='L5';
 ui('lever').classList.remove('p-drag');
 ui('light').hidden=true;
 ui('stop-scale').hidden=true;
 ui('board').classList.remove('p-reading','p-near');
 applyHand();
}
function promptBoard(c){
 const box=ui('prompt');
 const token=[c.kind,c.action,c.detail,c.accent].join('|');
 if(token!==lastCue){
   const kind=c.kind;
   ui('controls').dataset.cue=kind;
   box.hidden=!c.action;
   box.dataset.accent=c.accent;
   writeLabel(box.firstElementChild,c.action);
   writeLabel(box.lastElementChild,c.detail);
   if(['go','coast','brake','sand','gong','rest'].includes(kind)&&kind!==lastAction){
      haptic(kind==='brake'||kind==='rest'?22:8);
      lastAction=kind;
   }
   lastCue=token;
 }
}
function pointLever(t){
 const pos=clamp(t).toFixed(3);
 if(lastKnob===pos)return;
 cssNumber(ui('slide'),'--grip',pos);lastKnob=pos;
}
function readStopScale(stop){
 const ruler=ui('stop-scale'),off=stop&&S.s-stop.s;
 const active=!!stop&&off>=-21&&off<10;
 ui('board').classList.toggle('p-reading',active);
 if(ruler.hidden===active)ruler.hidden=!active;
 if(!active)return;
 const point=relative=>(clamp((relative+30)/40)*100).toFixed(2)+'%';
 cssNumber(ruler,'--walk-start',point(stop.walk?stop.walk.a-stop.s:10));
 cssNumber(ruler,'--walk-end',point(stop.walk?stop.walk.b-stop.s:10));
 cssNumber(ruler,'--band',L.tolerance*2.5+'%');
 cssNumber(ruler,'--length',CAR_LENGTH*2.5+'%');
 cssNumber(ruler,'--nose',point(off));
 ruler.classList.toggle('p-blocking',!!blockingCrossing(S.s));
}
function drawPanel(){
 const cue=pocketCue();
 promptBoard(cue);
 const el=ui('controls');
 if(turning){
    const p=pushWindow(turning);
    // A continuous scale with more room for the final degrees.
    const scale=x=>.62*(x/180)+.38*(x/180)**8;
    const u=clamp(scale(p.angle));
    const level=x=>(scale(x)*100).toFixed(2)+'%';
    const fill=ui('meter');
    cssNumber(fill,'--push',u.toFixed(5));
    cssNumber(fill,'--sweet',level(p.start));
    cssNumber(fill,'--limit',level(p.end));
    el.classList.toggle('p-pushing',!!hand.press);
    writeLabel(ui('label'),'HYDE & BEACH');
    writeLabel(ui('next'),'Turntable');
    writeLabel(ui('gap'),Math.round(p.angle/1.8)+'%');
    writeLabel(ui('degrees'),turning.locked?'Locked':Math.ceil(180-p.angle)+'° left');
    writeLabel(actuator('push').lastElementChild,turning.locked?'Aligned':cue.kind==='rest'?'Let go':hand.press?'Pushing':'Hold to push');
    return;
 }
 const g=drivePhase(),{d,road}=g;
 const landing=cue.kind==='grade';
 const left=landing?S.stopLog.at(-1)?.off??0:d;
 const name=landing?S.feedback.label:g.title;
 const far=left>9.95;
 const signed=left<-.05?'+'+(-left).toFixed(1):Math.abs(left)<.05?'0':left.toFixed(1);
 const text=landing?S.feedback?.grade:far?Math.ceil(left)+' m':signed+' m';
 const title=road?'Street stop':L.id==='DAILY'?'Daily drop':(landing?'Stop ':'Next stop ')+Math.min(S.stopIdx+(landing?0:1),L.stops.length)+' of '+L.stops.length;
 // The overhead mast can pass behind the header on a short windshield.
 // Repeat the actual lamp and its name here, including the green at rest.
 const prior=S.roadLog.at(-1);
 const clear=prior?.kind==='signal'&&(S.roadGoAt||S.roadPickup);
 const aspect=clear?'green':g.light?roadView(road,S.t).color:'';
 const light=ui('light');
 light.hidden=!aspect;
 if(light.dataset.phase!==aspect)light.dataset.phase=aspect;
 writeLabel(ui('label'),aspect?aspect+' light':title);
 writeLabel(ui('next'),aspect?'Geary':name);
 writeLabel(ui('gap'),clear?prior.grade:text||'');
 const start=S.stopIdx?L.stops[S.stopIdx-1].s:L.start;
 const from=Math.max(start,S.events[S.roadIndex-1]?.target||0);
 const fraction=landing?1:clamp(1-d/Math.max(1,g.station-from));
 cssNumber(ui('road-bar'),'--route',fraction.toFixed(4));
 const station=landing?L.stops[S.stopIdx-1]:road||clear?null:g.stop;
 readStopScale(station);
 const near=road?d>=0&&d<=4:Math.abs(d)<=L.tolerance;
 ui('board').classList.toggle('p-near',!landing&&near);
 const speed=Math.abs(S.v)*2.236936;
 writeLabel(ui('mph'),speed.toFixed(1));
 cssNumber(ui('needle'),'--mph',(clamp(speed/15)*248-124).toFixed(1)+'deg');
 const grade=Math.round(Math.abs(g.p.g)*100);
 writeLabel(ui('grade'),grade<1?'Level':grade+'% '+(g.p.g<0?'down':'up'));
 const grip=hand.mode==='grip'||hand.armed;
 const braking=hand.mode==='brake'||S.roadStep===3||hand.hold;
 const l=ui('lever');
 if(!l.classList.contains('p-drag'))pointLever(grip?1:0);
 l.classList.toggle('p-caught',grip);
 l.classList.toggle('p-braking',braking);
 el.classList.toggle('p-gong',S.t-S.gongTime<.41);
 el.classList.toggle('p-sanded',S.sandM>0||S.sandLead>0);
 if(L.id==='L5')writeLabel(actuator('sand').lastElementChild,S.sandLead>0?'In '+Math.ceil(S.sandLead)+' m':S.sandM>0?Math.ceil(S.sandM)+' m':'Sand ×'+S.sand);
 const jaw=ui('mechanism');
 const load=S.locked?1:clamp(S.grip*2);
 cssNumber(jaw,'--jaw',load.toFixed(2));
 jaw.classList.toggle('p-locked',!!S.locked);
 writeLabel(ui('motion'),!S.onRope?'No rope':S.locked?'Locked':S.grip>.08?'Slipping':'Grip open');
 const aim=boardPosition(),pin=ui('aim');
 pin.hidden=!aim||turning||landing;
 if(aim&&!pin.hidden){
    pin.style.left=(100*aim.x).toFixed(2)+'%';
    pin.style.top=(100*aim.y).toFixed(2)+'%';
    pin.classList.toggle('p-call',aim.urgent);
    if(lastAim!==aim.text){writeLabel(pin.querySelector('b'),aim.text);lastAim=aim.text;}
 }
}
