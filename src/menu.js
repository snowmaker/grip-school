// The home screen is a live view from Hyde. Never change physics to create it.
let sheet='home',subPage='controls',previousSheet='home';
// Access is separate from certificates. Turning it off restores exactly
// the classes the player earned, including any passed during this session.
let allClasses=readLocal('grip_all_classes',false)===true;
let typed='',accessTimer;
let fromInvite=new URLSearchParams(window.location?.search).get('unlock')==='all';
if(fromInvite){
 allClasses=true;storeLocal('grip_all_classes',true);
 // Don't unlock it again after a deliberate relock followed by a reload.
 try{
   const address=new URL(window.location.href);
   address.searchParams.delete('unlock');
   window.history.replaceState(window.history.state,'',address.href);
 }catch(e){/* Local documents may not allow history changes. */}
}
function accessNotice(){
 fromInvite=false;
 const label=ui('access-note');
 label.textContent=allClasses?'All classes unlocked':'Class locks restored';
 clearTimeout(accessTimer);
 accessTimer=setTimeout(()=>{label.textContent='';},2400);
}
function classKey(e,k){
 if(e.repeat||e.isComposing||e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName))return;
 if(sheet!=='home'&&sheet!=='classes'||k==='shift')return;
 typed=/^[a-z]$/.test(k)?(typed+k).slice(-7):'';
 if(typed!=='gripman')return;
 allClasses=!allClasses;
 storeLocal('grip_all_classes',allClasses);
 renderMenu();accessNotice();
}
const lessonList=()=>schoolOrder.map(id=>LESSONS.find(l=>l.id===id)).filter(Boolean);
// An old certificate keeps the next class open after a v1 upgrade.
const certified=id=>bestGrades[id]?.pass||save[id]>=70;
// Keep the exam available on existing devices where Fog had already
// unlocked it. New students take Red Ahead between Fog and the exam.
const admittedBeforeRed=readLocal('grip_pre_v22_exam',null)??!!certified('L5');
storeLocal('grip_pre_v22_exam',admittedBeforeRed);
function unlocked(id){
 if(id==='DAILY'||allClasses)return true;
 const lineup=lessonList(),index=lineup.findIndex(l=>l.id===id);
 return index>=0&&lineup.slice(0,index).every(l=>certified(l.id)||l.id==='L6'&&admittedBeforeRed);
}
function nextClass(){
 const options=lessonList();return options.find(l=>!(certified(l.id)))||options.at(-1);
}
function latestCheckpoint(){
 return ['EX','SHIFT'].filter(unlocked).map(checkpointFor).filter(Boolean).sort((a,b)=>b.savedAt-a.savedAt)[0];
}
let offeredClass=null;
function offerCheckpoint(id,inCab=false){
 if(!checkpointFor(id))return false;
 offeredClass=id;
 previousSheet=inCab?'pause':sheet==='home'?'home':'classes';
 sheet='checkpoint';renderMenu(inCab);return true;
}
function checkpointPanel(){
 const r=checkpointFor(offeredClass);
 if(!r)return '<div class="enamel list-board">'+panelTop('No saved run',previousSheet)+'</div>';
 const lesson=LESSONS.find(l=>l.id===r.id);
 const avg=courseAverage(r.grades,r.road?.log||[]);
 const where=r.name,mode=r.book?'Rulebook':'Standard';
 const when=temporarySaves.has(r.id)?'In this tab only':'Saved on this device';
 const count=r.stops.length+' of '+r.total+' stops graded';
 const restart=hillGrade(P(r.last.s).g)?
   'Hold Space. After two bells, take the rope before you release the brake. You need a B average to pass.':
   'Keep these marks and wait for two bells at '+where+'. You need a B average across all '+r.total+' stops to pass.';
 return '<section class="enamel list-board saved-trip" role="dialog" aria-label="Saved run">'+
   '<div class="book-title"><h2>'+lesson.title+'</h2><button class="tag-btn" data-screen="'+previousSheet+'">'+(previousSheet==='classes'?'All lessons':'Back')+'</button></div>'+
   '<div class="eyebrow">'+when+' · '+mode+'</div>'+
   '<div class="saved-facts"><strong>'+where+'</strong><span>'+fmt(r.last.t)+'</span></div>'+
   '<div class="saved-count">'+count+'<b>'+gpaText(avg.gpa)+' GPA</b></div>'+
   gradeStrip(r.grades,lesson.id,r.book)+roadSummary(r.road?.log)+
   '<p>'+restart+'</p>'+
   '<button class="fare main" data-trip="resume">Resume from '+where+' <span>→</span></button>'+
   '<button class="fare" data-trip="new">Start over <span>Market</span></button></section>';
}
function restartRun(){
 if(!S||!L)return;
 if(!S.done&&checkpointFor(L.id)){
    if(!paused)setPaused(true);
    offerCheckpoint(L.id,true);return;
 }
 startLesson(L.id,{book:L.book});
}
function launchClass(id){
 if(!unlocked(id))return;
 if(offerCheckpoint(id))return;
 depart(id);
}
function lessonTag(l){return l.id.startsWith('L')?'Lesson '+l.n:l.title;}
function masthead(){
 return '<div class="headboard"><span class="rivets"></span><div class="rule-label">San Francisco</div><h1>GRIP SCHOOL</h1><div class="line-name">POWELL &amp; HYDE STS.</div></div>';
}
function titlePanel(){
 const saved=latestCheckpoint(),next=saved?LESSONS.find(l=>l.id===saved.id):nextClass(),l=next.id;
 const verb=l==='L1'?'Start':l==='EX'?'Take the':'Begin';
 const action=saved?'Resume '+lessonTag(next):verb+' '+lessonTag(next);
 const subtitle=saved?'From '+saved.name+' · '+saved.stops.length+'/'+saved.total+' graded':next.id.startsWith('L')?next.title:next.place;
 const house='<div class="ticket-board enamel">'+masthead()+
    '<div class="waybill"><p class="pitch">The rope runs at 9.5 mph. Bring Car 27 over Nob Hill and down to the bay.</p>'+
    '<button class="fare main depart" data-l="'+l+'"><span>'+action+'<small>'+subtitle+'</small></span><i>Enter ↵</i></button>'+
    '<div class="controls-row"><button class="rail-btn" data-screen="classes">All lessons</button><button class="rail-btn" data-screen="guide">How to drive</button></div>'+
    dailyTicket()+
    '<div class="foot-links"><button data-screen="settings">Settings</button><b>◆</b><button data-screen="settings">'+(options.book?'Rulebook':'Standard')+'</button><b>◆</b><button data-screen="settings">'+(options.weather==='fog'?'Fog':'Golden hour')+'</button></div></div></div>';
 return house;
}
function panelTop(title,back='home'){
 return '<div class="book-title"><h2>'+title+'</h2><button class="tag-btn" data-screen="'+back+'">Back</button></div>';
}
function lessonRows(){
 const classes=lessonList(),next=nextClass();
 return '<div class="enamel list-board">'+panelTop('Grip School')+'<p class="class-tip">Average C in class, B on the exam and First Shift.</p><div id="lessons">'+classes.map(l=>{
   const open=unlocked(l.id),code=l.id.startsWith('L')?l.n:l.id==='EX'?'★':'S';
   const saved=open&&checkpointFor(l.id);
   const place=saved?'Resume from '+saved.name:l.id==='SHIFT'?'Timed service · Fog · 20 riders':l.place.replace(' (full line)','');
   return '<button data-l="'+l.id+'" class="lesson '+(l.id===next.id?'selected':'')+'" '+(open?'':'disabled')+'>'+
     '<span class="num">'+code+'</span><span class="route-text"><b>'+l.title+'</b><small>'+place+'</small></span>'+
     (certified(l.id)?'<span class="best">'+(bestGrades[l.id]?.grade||'')+' ✓</span>':open?'<span class="play">→</span>':'<span class="lock" role="img" aria-label="Locked"></span>')+'</button>';
 }).join('')+'</div><div class="controls-row"><button class="rail-btn" data-screen="guide">Field guide</button><button class="rail-btn" data-screen="settings">Settings</button></div></div>';
}
function toggleBox(key,name,info=''){
 return '<button class="switch-row" data-option="'+key+'" role="switch" aria-checked="'+!!options[key]+'"><span><b>'+name+'</b>'+(info?'<small>'+info+'</small>':'')+'</span><span class="switch"></span></button>';
}
function settingsPanel(inCab){
 return '<div class="enamel list-board settings">'+panelTop('Settings',inCab?'pause':previousSheet)+
  '<div class="controls-row weather"><button data-weather="golden" class="rail-btn '+(weather==='golden'?'on':'')+'">Golden hour</button><button data-weather="fog" class="rail-btn '+(weather==='fog'?'on':'')+'">Fog</button></div>'+
  '<section class="quality"><h3>Graphics</h3><div class="controls-row">'+
   [['auto','Auto'],['high','High'],['fast','Performance']].map(([k,label])=>'<button data-quality="'+k+'" class="rail-btn '+(options.graphics===k?'on':'')+'" aria-pressed="'+(options.graphics===k)+'">'+label+'</button>').join('')+
   '</div></section>'+
  toggleBox('coach','Driving cues','Full help in Lessons 1, 2 and 6. Brief reminders on the exam.')+
  toggleBox('sound','Sound','Cable, street, brake and bells.')+
  toggleBox('voice','Lou’s voice','Uses an English voice on this device. Captions always on.')+
  toggleBox('book','Rulebook mode','Adds compulsory stops. Running a red ends your run.')+
  (!inCab?'<button class="tag-btn full" data-screen="credits">Map &amp; credits</button>':'')+
  '</div>';
}
function drivingGuide(){
 return '<h3>The first pull</h3><p>Wait for two bells. Hold <kbd>↑</kbd> until the grip reaches the green band. Release the key. The rope slips as the car gathers speed. Once it locks, hold <kbd>↑</kbd> to pull the lever all the way tight. A loose grip can stall on a hill.</p>'+
 '<h3>Stopping on the mark</h3><p>On the flat, start opening at about 12 m. Hold <kbd>↓</kbd> to open fully. At about 7 m, hold <kbd>Space</kbd> to put your foot on the wheel brake. Aim the front of the car at the bright stripe in the green zone. The ruler below shows the same zone. A plus sign means you’re past the middle.</p>'+
 '<h3>Starting on a hill</h3><p>Keep <kbd>Space</kbd> down while riders board. After two bells, hold <kbd>↑</kbd> to the green band. Release both together. Taking the rope before you lift your foot keeps the car from rolling back.</p>'+
 '<h3>Going downhill</h3><p>Keep the grip tight and hold <kbd>Space</kbd> the whole way down. The rope keeps you at 9.5 mph. Your brake is ready and takes over as you open the grip on level track.</p>'+
 '<h3>Red lights and blocked tracks</h3><p>Watch for yellow. Open fully with <kbd>↓</kbd>, coast, then hold <kbd>Space</kbd> to stop before the white line. Give people and vehicles a few metres. Ring <kbd>B</kbd> to hurry the delivery driver or tourist. A stalled robotaxi clears on its own. Keep the brake on until Lou rings twice, then take the rope gently. On a hill take the rope before releasing the brake.</p>'+
 '<h3>Surprises in service</h3><p>Expect four to six interruptions on the exam and six to eight on First Shift. Watch for a scooter or a crowd at a crossing. For a waving rider, one bell means stop where it’s safe. Keep holding the brake while they board.</p>'+
 '<p>If a California car is crossing, stop at the amber sign before LET GO. After two bells, take a short pull and open the grip fully before the painted drop. Coast across and stop on the far side.</p>'+
 '<h3>Stop grades</h3><p>Your first full stop counts, short or long. A+ within 0.5 m · A within 1 m · A− within 1.5 m · B+ within 2 m · B within 2.5 m · B− within 3 m. A lurch costs a grade. From Lesson 3, hot grip dies can cost one too.</p>'+
 '<p>Further out, a <b>C</b> extends to 2 m outside the green zone. More than 2 m and up to 5 m outside earns a <b>D</b>. Missing by more than 5 m beyond the zone or rolling through earns an <b>F</b>.</p>'+
 '<p>Stopped short? Ease up to the stripe to board riders. Your first grade stays on the sheet as “corrected”. You cannot back up.</p>'+
 '<h3>Keep the crossing clear</h3><p>The orange pointer marks your front. The thin line behind it runs to your rear platform. If either end stops on the striped red section, you block a crosswalk or traffic. The best possible grade there is D.</p>'+
 '<h3>Other controls</h3><div class="key-grid">'+[
   ['Wheel / trackpad','Scroll up to close, down to open'],...(L?.id==='L5'?[['X','Sand the rails']]:[]),['B','Ring the gong'],['Drag','Look around'],['V','Look ahead'],['R','Restart'],['Esc','Pause or resume']
 ].map(([k,label])=>'<kbd>'+k+'</kbd><span>'+label+'</span>').join('')+'</div>';
}
function ruleGuide(){
 return '<h3>Rules of the road</h3><ol>'+
 ['Wait for the conductor’s two bells before you move. A single bell on the move calls the next stop.',
  'Start gently. Slipping too long burns the rope. Watch for riders on the running board.',
  'Stop on the stripe at each scheduled stop. Let the riders finish boarding.',
  'Open the grip completely before every red LET GO. Coast across California, through the two Jackson releases and into the terminal at Beach.',
  'After the Jackson stop, grip through the turn. The Powell rope ends at Mason. Open before LET GO, coast and brake gently. Stop in the dip before taking the Hyde rope.',
  'Avoid stopping on a steep upgrade. On a steep descent set the wheel brake, hold the rope, and wait for level track before opening.',
  'In Fog, tap X once about 25 m before each stop. Allow 4 m for the wheels to reach the sand. The bar counts down the next 40 m.',
  'A rolling car cannot back up to a stop it has passed.'].map(t=>'<li>'+t+'</li>').join('')+
 '</ol><h3>How to pass</h3><p>Average at least C (2.0) in class and B (3.0) on the exam and First Shift. An automatic fail ends your run for snagging a cable from Lesson 2, rolling away backwards from Lesson 3 or going over 20 mph from Lesson 4.</p>'+
 '<h3>Safety marks</h3><p>Stop within four metres of a red for an A. Stopping further back or creeping up is fine. Running a red earns a D and ends a Rulebook run. Stopping within 2.2 m of an obstacle or failing to yield at California earns a D. Contact earns an F. Safety penalties count as extra marks in the average. The waving rider is a graded pickup. Stop from 20 m before to 5 m beyond the rider, clear of any crosswalk. A smooth pickup gets an A, a rough one a B, leaving during boarding a D and a miss an F. Other safe interruptions leave your average unchanged. In Red Ahead the signal grade counts too.</p>'+
 '<h3>Coming back to a run</h3><p>The exam and First Shift each save your last completed stop in this browser. If you leave or fail, resume with the grip open and wait for two bells. All marks through that stop count, including earlier misses. Start over for a clean sheet.</p>';
}
function bellGuide(){
 return '<h3>Lou’s signal bell</h3><ol><li><b>One bell</b> means the next stop, or stay put if stopped.</li><li><b>Two bells</b> mean go. Wait for both before taking the rope.</li><li><b>Three bells</b> mean stop now. Open the grip and use the wheel brake.</li></ol>'+
 '<h3>On the line</h3><p>Two bells also release you after a red light or an obstruction. Watch the lamps above the windscreen. The signal works even with the sound off. On First Shift the conductor calls out five extra passenger stops.</p>'+
 '<p>Rulebook mode adds compulsory stops. Signals follow the supplied 1976 operating instructions, simplified for play.</p>';
}
function fieldGuide(inCab){
 const tabs={controls:'Controls',rules:'Rules',bells:'Bell code'};
 return '<div class="enamel list-board">'+panelTop('Field guide',inCab?'pause':previousSheet)+
 '<div class="tabs controls-row">'+Object.keys(tabs).map(k=>'<button data-tab="'+k+'" class="rail-btn '+(k===subPage?'on':'')+'">'+tabs[k]+'</button>').join('')+'</div>'+
 '<div class="pages" tabindex="0">'+(subPage==='rules'?ruleGuide():subPage==='bells'?bellGuide():drivingGuide())+
 (!inCab&&subPage==='controls'?'<h3>Turn the car</h3><p>Hold <kbd>Space</kbd> to push with the crew. Release as the white line enters the green band. The car rolls on until the pin drops at 180°. If it stops short, give it another push. Practice at either end of the line. Your turntable grade is separate from your stop average.</p><div class="controls-row"><button class="rail-btn" data-site="market">Powell &amp; Market</button><button class="rail-btn" data-site="beach">Hyde &amp; Beach</button></div>':'')+'</div></div>';
}
function creditBoard(){
 return '<div class="enamel list-board">'+panelTop('Credits')+'<div class="pages" tabindex="0"><h3>Car 27 · Powell–Hyde</h3><p>An original training game set on the San Francisco cable car line. Lou Moreno and the class reports are fictional. This is a game interpretation of the route.</p>'+
 '<h3>Source material</h3><p>San Francisco Municipal Railway, <em>Instructions for Cable Car Operations</em> (1976). Routes, grades, stop boards, limits and signals have been adapted for play.</p>'+
 '<h3>Street and building data</h3><p>© OpenStreetMap contributors · ODbL 1.0<br>openstreetmap.org/copyright</p><p>Building height infill from DataSF Building Footprints. Relief from Mapzen Terrain Tiles, including USGS data.</p>'+
 '<h3>Made for this line</h3><p>Three.js under the MIT license. All scenery, sound and the Hyde Slab and Conductor Notes alphabets are generated in code.</p></div></div>';
}
function scheduleRows(){
 const records=L.stops.map((stop,i)=>{
   const name=stop.kind==='dip'?'Mason dip':crossName(stop.label);
   const log=S.stopLog[i];
   const delta=log?.late;
   const time=!log?'—':log.off==null?'Missed':fmt(log.t);
   const status=delta==null?'':delta>5?'+'+Math.round(delta)+' s':'✓';
   return '<tr class="'+(log&&(!Number.isFinite(delta)||delta>5)?'behind':i===S.stopIdx?'next-mark':'')+'"><td>'+name+(stop.call?' ◆':'')+'</td><td>'+fmt(stop.due)+'</td><td>'+time+'</td><td>'+status+'</td></tr>';
 });
 return '<table class="schedule"><thead><tr><th>Stop</th><th>Due</th><th>Actual</th><th>Late</th></tr></thead><tbody>'+records.join('')+'</tbody></table>';
}
function timeBook(){
 return '<div class="enamel list-board">'+panelTop('Timetable','pause')+
   '<p class="class-tip">◆ Passenger requests · '+S.shift.served+' of 5 made<br>You have 5 seconds of grace, then lose 1 point per 5 seconds. Only the longest delay counts.</p>'+
   '<div class="pages" tabindex="0">'+scheduleRows()+'</div></div>';
}
function pausedPanel(){
 const label=L.date||(['EX','SHIFT'].includes(L.id)?'Market → Beach':lessonTag(L));
 const mode=(L.book?' · Rulebook':'')+(S.resumed?' · Resumed':'');
 const goals=[...L.goals];
 if(L.id==='EX')goals[0]='Aim within 2.5 m of the stripe at all '+L.stops.length+' stops';
 if(L.id==='SHIFT')goals[0]='Make '+L.stops.length+' stops including five rider calls';
 const last=hasCheckpoints(L.id)&&S.stopLog.findLast(m=>m.off!=null);
 const detail=last?(temporarySaves.has(L.id)?'Saved in this tab at ':'Saved at ')+stopName(last.label)+'. If you leave, resume there with your grades.':
   hasCheckpoints(L.id)?'Your run saves at each stop. You can leave and resume in this browser.':L.blurb;
 const at=S.stopsMade+' / '+L.stops.length+' '+(L.id==='L6'?'passenger stop':L.stops.length>1?'stops':'stop');
 const paper='<section class="briefing"><div class="brief-label"><span class="eyebrow">'+label+mode+'</span><span>'+fmt(S.t)+'</span></div>'+
   '<h2>'+L.title+'</h2><p>'+detail+'</p><ol class="checkpoints">'+goals.map(g=>'<li>'+g+'</li>').join('')+'</ol>'+
   '<div class="line-progress"><b>'+at+'</b><span class="rail-progress" aria-hidden="true">'+L.stops.map((m,i)=>'<i class="'+(i===S.stopIdx?'target':i<S.stopIdx?S.stopLog[i]?.off==null?'absent':'checked':'')+'"></i>').join('')+'</span><strong>'+(S.lessonGrade||'—')+'</strong></div></section>';
 return '<div class="enamel list-board stopsheet">'+paper+'<div class="pause-controls">'+
 (S.shift?'<button class="tag-btn" data-screen="schedule">Timetable · '+S.shift.onTime+' on time</button>':'')+
 '<button class="fare main" data-screen="resume">Resume <span>Esc</span></button><div class="controls-row"><button class="rail-btn" data-screen="guide">Field guide</button><button class="rail-btn" data-screen="settings">Settings</button></div>'+
 '<div class="controls-row"><button class="rail-btn" data-screen="camera" aria-label="Photo mode">Photo<span class="wide-text"> mode</span></button><button class="rail-btn" data-screen="restart">Restart · R</button><button class="rail-btn" data-screen="classes"><span class="wide-text">All </span>Lessons</button></div></div></div>';
}
function bindPanel(container,inCab){
 const on=screen=>{
   if(screen==='camera'){enterStudio();return;}
   if(screen==='resume'){setPaused(false);return;}
   if(screen==='restart'){restartRun();return;}
   if(inCab&&['home','classes'].includes(screen)){
      const id=L.id;showMenu(screen);offerCheckpoint(id);return;
   }
   if(['home','classes','pause'].includes(sheet))previousSheet=sheet;
   sheet=screen;renderMenu(inCab);
 };
 for(const b of container.querySelectorAll('[data-screen]'))b.onclick=()=>on(b.dataset.screen);
 for(const b of container.querySelectorAll('[data-l]'))b.onclick=()=>launchClass(b.dataset.l);
 for(const b of container.querySelectorAll('[data-trip]'))b.onclick=()=>{
   if(b.dataset.trip==='resume'){
      if(!startLesson(offeredClass,{resume:true}))renderMenu(inCab);
   }else if(inCab)startLesson(offeredClass,{book:L.book});
   else depart(offeredClass);
 };
 for(const b of container.querySelectorAll('[data-site]'))b.onclick=()=>startTurn(b.dataset.site,()=>showMenu('guide'));
 for(const b of container.querySelectorAll('[data-tab]'))b.onclick=()=>{subPage=b.dataset.tab;renderMenu(inCab);};
 if(inCab&&L.weather){
   const box=container.querySelector('.weather');
   if(box)box.innerHTML='<p class="class-tip">'+(L.date?'The '+L.date+' daily has '+(L.weather==='fog'?'fog and treated rails':'dry rails')+' and standard rules.':L.id==='L5'?'Wet rails for this lesson. Press X ahead of your stops.':'Fog with treated rails. Choose your usual weather from the school menu.')+'</p>';
 }
 for(const b of container.querySelectorAll('[data-weather]'))b.onclick=()=>{
   options.weather=b.dataset.weather;storeLocal('grip_options',options);setWeather(options.weather);renderMenu(inCab);
 };
 for(const b of container.querySelectorAll('[data-quality]'))b.onclick=()=>{
   selectQuality(b.dataset.quality);renderMenu(inCab);
 };
 for(const b of container.querySelectorAll('[data-option]'))b.onclick=()=>{
   const k=b.dataset.option;options[k]=!options[k];storeLocal('grip_options',options);
   if(!options.voice||!options.sound)cancelVoice();
   if(!options.sound)quietAudio();else if(!paused)audio();
   b.setAttribute('aria-checked',String(options[k]));
 };
}
function renderMenu(inCab=false){
 typed='';
 const el=ui(inCab?'pause':'dispatch');
 const views={home:titlePanel,classes:lessonRows,checkpoint:checkpointPanel,credits:creditBoard,pause:pausedPanel,schedule:timeBook,guide:fieldGuide,settings:settingsPanel};
 el.innerHTML=(views[sheet]||titlePanel)(inCab);
 bindPanel(inCab?el:ui('intro'),inCab);
 if(sheet==='schedule'){
    const row=el.querySelector('.next-mark');
    if(row&&row.offsetTop)el.querySelector('.pages').scrollTop=Math.max(0,row.offsetTop-89);
 }
}
function showMenu(open='home'){
 menuTide=performance.now()/1000;
 if(turning)finishTurn(false);
 if(studio)closeStudio(false);
 paused=true;clearControls();cancelVoice();S=null;L=null;
 quietAudio();
 ui('pause').replaceChildren();setStopPaint(LESSONS.find(l=>l.id==='EX'));
 sheet=open;previousSheet='home';subPage='controls';
 ui('pause').classList.add('hide');ui('result').classList.add('hide');ui('intro').classList.remove('hide');
 window.__setCam('title');root.classList.remove('clean');resize();
 setWeather(options.weather);renderMenu();
}
function setPaused(value){
 if(!S||S.done)return;
 clearControls();paused=value;ui('pause').classList.toggle('hide',!value);
 if(value){
   cancelVoice();quietAudio();
   sheet=previousSheet='pause';subPage='controls';renderMenu(true);
 }else audio();
}
function retreat(){
 if(!ui('ledger').classList.contains('hide')){closeLog();return;}
 if(!ui('intro').classList.contains('hide')){
    if(sheet!=='home'){sheet=sheet==='classes'?'home':previousSheet;renderMenu();}return;
 }
 if(S?.done){if(ui('result').classList.contains('zoom'))ui('result').classList.remove('zoom');else showMenu('classes');return;}
 if(paused&&sheet!=='pause'){sheet='pause';renderMenu(true);return;}
 setPaused(!paused);
}
