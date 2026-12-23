const GAMEKEYS=['arrowup','arrowdown',' ','b','x','r','escape','v'];
function active(){return root.offsetParent!==null;}
function driving(){return !!S&&!S.done&&!paused;}
function keyCommand(k){
 if(k==='b')ringGong();
 if(k==='x'&&!S.sandHeld){sandRails();S.sandHeld=true;}
 if(k==='v'){lookYaw=0;lookPitch=-.116;}
}
addEventListener('keydown',e=>{
 if(!active()||e.altKey||e.ctrlKey||e.metaKey)return;
 const k=e.key.toLowerCase();
 if(turning){
   if(k==='escape'){if(!e.repeat)exitTurn();e.preventDefault();}
   else if(k==='enter'&&turning.canSkip){if(!e.repeat)finishTurn();e.preventDefault();}
   else if(k===' '){
      e.preventDefault();
      if(turning.locked||e.repeat&&!physical.has(k))return;
      physical.add(k);keys[k]=true;
   }
   return;
 }
 if(studio){
   if(k==='escape'){e.preventDefault();closeStudio();}
   else if(k===' '&&!e.repeat&&e.target?.tagName!=='BUTTON'){e.preventDefault();roll();}
   return;
 }
 if(k==='escape'){if(!e.repeat)retreat();e.preventDefault();return;}
 if(!S){
   classKey(e,k);
   if(k==='enter'&&!e.repeat&&sheet==='home'&&e.target?.tagName!=='BUTTON'){e.preventDefault();launchClass(latestCheckpoint()?.id||nextClass().id);}
   return;
 }
 if(k==='r'){if(!e.repeat)restartRun();e.preventDefault();return;}
 if(!driving()||!GAMEKEYS.includes(k)||k==='x'&&L.id!=='L5')return;
 e.preventDefault();
 // A key held across pause or tab changes must be pressed again.
 if(e.repeat&&!physical.has(k))return;
 audio();physical.add(k);keys[k]=true;
 if(!e.repeat)keyCommand(k);
});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();physical.delete(k);if(GAMEKEYS.includes(k))keys[k]=false;if(k==='x'&&S)S.sandHeld=false;});
function loseFocus(){
 typed='';
 releasePush();
 if(driving())setPaused(true);
 else clearControls();
}
addEventListener('blur',loseFocus);
document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus();});
const view=ui('view');
view.addEventListener('wheel',e=>{
 if(!driving()||e.ctrlKey||e.metaKey||e.altKey||!e.deltaY)return;
 e.preventDefault();
 // Line mode and a full detent move one tooth. Fractional pixel deltas
 // from a trackpad accumulate smoothly, including the inertial tail.
 const travel=e.deltaMode?Math.sign(e.deltaY):clamp(e.deltaY/40,-1,1);
 audio();S.grip=clamp(S.grip-travel*.05);
 if(jawsOpen())S.grip=0;
},{passive:false});

view.addEventListener('pointerdown',e=>{
 if(!driving()||drag)return;
 drag={start:performance.now(),id:e.pointerId,x:e.clientX,y:e.clientY,yaw:lookYaw,pitch:lookPitch};
 view.setPointerCapture(e.pointerId);audio();
});
view.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId||!driving())return;
 lookYaw=clamp(drag.yaw-(e.clientX-drag.x)*.004,-3.15,3.15);
 lookPitch=clamp(drag.pitch-(e.clientY-drag.y)*.004,-1.26,.84);
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
ui('break').onclick=()=>setPaused(true);
