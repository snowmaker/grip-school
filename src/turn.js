// A free turn of the empty car. The crew walk on the stationary iron apron.
// At each footfall the shoe stays at the same world angle until it lifts again.
let turning=null;
const turnCrew=group(car);
const pushers=[newActor(turnCrew,1),newActor(turnCrew,0)];
const bootShadows=pushers.map(()=>{
 const m=new THREE.Mesh(footShade,contactMaterial);
 m.rotation.x=-PI*.5;turnCrew.add(m);return m;
});
turnCrew.visible=false;
function turnBody(index,time,angle,effort){
 const person=pushers[index],sz=person.scale,front=index===0,q=front?1:-1;
 const reach=smooth((time-.37-index*.198)/1.45)*(1-smooth((time-turnOff-.31)/1.35));
 const walking=smooth((time-turnOn+.376)/1.89)*(1-smooth((time-turnOff+1.751)/2.15));
 const load=smooth((time-turnOn+1.14)/1.04)*(1-smooth((time-turnOff+.556)/1.29));
 const x=q*1.766,z=-q*4.307,R=Math.hypot(x,z);
 const yaw=Math.atan2(z,-x)+.312,cos=Math.cos(yaw),sin=Math.sin(yaw);
 const local=(X,Y,Z)=>[((X-x)*cos-(Z-z)*sin)/sz,Y/sz,((X-x)*sin+(Z-z)*cos)/sz];
 person.mesh.position.set(x,-.001,z);person.mesh.rotation.y=yaw;
 const shadow=bootShadows[index];shadow.position.set(x,.006,z);
 const at=angle/PI*32+index*.707;
 const stride=at*PI;
 const xPost=q*(front?1.174:1.146),zPost=-q*(front?4.041:3.949);
 const foot=[],hold=[],lifts=[];
 for(let j=0;j<2;j++){
   const side=j*2-1;
   const n=(at+2-j+.5)%2-.5;
   const jump=clamp(n-.5);
   const phi=(2*smooth(jump)-n)*PI/32;
   const c=Math.cos(phi),s=Math.sin(phi),spread=1-side*.112/R;
   const raise=.106*Math.sin(PI*jump)*walking;
   const toe=local((x*c+z*s)*spread,sz*footY+raise,(-x*s+z*c)*spread);
   foot.push(toe);
   lifts.push([raise,phi]);
   const post=local(xPost,1.351+side*.129,zPost);
   hold.push([mix(side*.213,post[0],reach),mix(.824,post[1],reach),mix(.123,post[2],reach)]);
 }
 pose(person,{t:time,hold,foot,lean:.042+.314*load+.104*reach+walking*(.019*Math.sin(2*stride)+.046*effort),
   walk:walking*.77,stride,list:-.041*load,drop:.018+.063*load,twist:.322*reach,
   glance:.182+Math.cos(time*.77+index)*.163+.396*(1-load),nod:.083-.21*load+.26*smooth((time-20)/2)});
 for(let j=0;j<2;j++)person.joints[SHOE+j].rotation.set(lifts[j][0]*2.51,lifts[j][1]-.201,0);
}
function turnCamera(turn){
 const {time:t,table:table,site}=turn;
 const beach=site==='beach',f=table.frame;
 let eye,target,fov;
 if(t<6.45){
    const k=t/6.45;
    eye=f.at(beach?-7.02+1.93*k:-4.72+3.43*k,5.134-k*1.6,11.059-.69*k);
    target=f.at(.12,1.554,0);fov=49;
 }else if(t<9.26&&typeof stageCompany!=='undefined'&&stageCompany.has('lou')&&carriage){
    const on=f.child(0,0,0,turn.offset+turn.angle),k=(t-6.45)/2.81;
    eye=on.at(-4.21+.76*k,2.51+.34*k,2.49-.53*k);
    target=on.at(-1.346,1.21,4.201);fov=43;
 }else if(t<11.96){
    // Travel with the forward post, inside the guard.
    const on=f.child(0,0,0,turn.offset+turn.angle),k=(t-6.45)/5.51;
    eye=on.at(-2.31+2.217*k,3.06-.413*k,-7.253);
    target=on.at(1.15,1.026,-3.948);
    fov=49;
 }else if(t<17.91){
    const k=(t-11.96)/5.95;
    eye=f.at(1.86-4.76*k,12.03-1.67*k,4.773+3.69*k);
    target=f.at(0,.746,-.5);fov=55;
 }else{
    const k=(t-17.91)/(turnDuration-17.91);
    eye=f.at(beach?-7.26+1.936*k:-5.085+1.977*k,3.874+k*.877,10.815+1.677*k);
    target=f.at(0,1.79,-.224);fov=43;
 }
 tripod.pos=eye;tripod.look=target;tripod.fov=fov;
 camera.position.fromArray(eye);camera.lookAt(...target);
 camera.fov=fov+clamp((1.34-camera.aspect)*58,0,40);camera.updateProjectionMatrix();
}
function turnActors(){
 const {table,offset,time,angle,effort}=turning;
 const th=table.th+offset+angle;
 car.position.set(table.x,table.y+tableRise,table.z);car.rotation.set(0,th,0,'YXZ');
 for(let truck of trucks)truck.rotation.set(0,0,0);
 table.deck.rotation.y=th;
 for(let i=0;i<2;i++)turnBody(i,time,angle,effort);
 turnCamera(turning);
}
const completedTurns={...readLocal('grip_turns',{})};
function startTurn(site,done=null,at=0){
 if(turning)finishTurn(false);
 const table=turntables[site];if(!table)return;
 clearControls();paused=true;cancelVoice();audio();
 const practice=!S&&sheet==='guide';
 const canSkip=completedTurns[site]===true;
 turning={site,table,done,practice,canSkip,time:at,offset:site==='market'?-PI:0,
   angle:turnPosition(at),speed:0,push:false,pointer:null,effort:0,said:-1,
   elapsed:0,started:at>turnOn,locked:at>=turnOff,grade:at>=turnOff?'A':null,prediction:null};
 for(const name of ['intro','result','pause'])ui(name).classList.add('hide');
 window.__setCam({name:'turning',s:table.s+CAR_HALF,pos:table.frame.at(-5,4,10),look:table.frame.at(0,1,0)});
 root.classList.remove('clean');root.classList.add('viewing');
 turnCrew.visible=true;
 for(const who of [trainee,veteran,...riders,...spareRiders])who.mesh.visible=false;
 for(const g of [...footprints,fareBook])g.visible=false;
 ui('turn').classList.remove('hide');
 ui('place').textContent=site==='market'?'Powell & Market':'Hyde & Beach';
 ui('turn-name').textContent=site==='market'?'Outbound · Car 27':'End of the line · Car 27';
 ui('skip').classList.toggle('hide',!canSkip);ui('skip').disabled=!canSkip;
 ui('leave-turn').classList.toggle('hide',canSkip);
 ui('leave-turn').textContent=practice?'Back · Esc':'All lessons · Esc';
 ui('push').disabled=false;
 updateTurn(0);
}
function finishTurn(proceed=true){
 if(!turning)return;
 const {table,done}=turning;turning=null;
 cancelVoice();clearControls();
 turnCrew.visible=false;
 veteran.mesh.visible=fareBook.visible=true;
 ui('turn').classList.add('hide');root.classList.remove('viewing');
 table.deck.rotation.y=table.th;
 window.__setCam(null);
 if(proceed)(done||(()=>showMenu('home')))();
}
function exitTurn(){
 if(!turning)return;
 if(turning.canSkip||turning.locked){finishTurn();return;}
 const back=turning.practice?'guide':'classes';
 finishTurn(false);showMenu(back);
}
function releasePush(){
 if(!turning)return;
 turning.push=false;turning.pointer=null;
 keys[' ']=false;physical.delete(' ');
}
function turnStatus(a){
 const {angle,start,end,projected}=pushWindow(a);
 const pushing=!a.locked&&!!(keys[' ']||a.push||a.pointer!=null);
 return {site:a.site,time:a.time,elapsed:a.elapsed,angle:a.angle,degrees:angle,
   speed:a.speed,effort:a.effort,pushing,locked:a.locked,grade:a.grade,
   canSkip:a.canSkip,releaseStart:start,releaseEnd:end,projected,
   inWindow:!a.locked&&a.speed>0&&angle>=start&&angle<=end};
}
function drawTurn(a){
 const {pushing,degrees,releaseStart:start,releaseEnd:end,inWindow,projected}=turnStatus(a);
 const rolling=a.speed>0,stopped=a.started&&!rolling&&!a.locked;
 const coast=rolling&&!pushing,late=degrees>end&&rolling;
 const line=a.locked?4:stopped?3:degrees>=126?2:degrees>=26?1:0;
 if(line!==a.said){
    const caption=[a.site==='market'?'Empty car. You take the front. I’ll take the back.':'Last rider’s off. Give us a push.',
     'Easy now. She’ll keep rolling after you let go.',
     'Let go in the green. We want those rails lined up.',
     'A little short. Give her another push.',
     a.grade==='C'?'That was a bump. Let go sooner next time.':'Hear that clunk? That’s the pin.'][line];
    a.said=line;
    ui('turn-caption').textContent=caption;
    speakLocal(caption);
 }
 const aligned=coast&&projected>=180-pinWindow;
 const action=a.locked?'Rails aligned · pin locked':coast?
   (projected>=180-pinWindow?'Coasting into alignment':'Coasting · push again to keep turning'):
   inWindow?'Release Space now':late?'Let go now':stopped?'Stopped short · push again':
   !pushing?'Push with the crew to turn the car':
   degrees>150?'Get ready to release in green':'Release in green to line up the rails';
 if(ui('turn-action').textContent!==action)ui('turn-action').textContent=action;
 const progress=Math.min(179.9,Math.floor(degrees*10)/10);
 ui('turn-angle').textContent=a.locked?'180° / 180°':(degrees>150?progress.toFixed(1):Math.floor(progress))+'° / 180°';
 ui('rotation').style.transform='scaleX('+(a.angle/PI)+')';
 ui('turn-meter').style.setProperty('--heading',(a.angle/PI*100)+'%');
 ui('turn-meter').setAttribute('aria-valuenow',a.locked?180:progress);
 const zone=ui('turn-zone');
 // Once released, leave the target where it was, so the moving indicator
 // rolls through the band to the alignment pin.
 if(pushing||!rolling){
    const rest=stopped||a.locked?180-coastAngle(alignPace):start;
    zone.style.left=Math.min(99,rest/1.8)+'%';
    zone.style.width=Math.max(.9,(Math.min(180,rest+greenWidth)-rest)/1.8)+'%';
 }
 ui('turn').classList.toggle('release',pushing&&(inWindow||late));
 ui('turn').classList.toggle('aligned',a.locked);
 ui('push-force').style.transform='scaleX('+a.effort+')';
 ui('push').classList.toggle('pressed',pushing);
 const prompt=a.locked?'Grade '+a.grade:aligned?'Let it coast':(inWindow||late)&&pushing?'Release Space':pushing?'Pushing · Space':'Hold Space to push';
 if(ui('push-label').textContent!==prompt)ui('push-label').textContent=prompt;
 ui('push').disabled=a.locked;
 if(a.locked&&!a.practice&&!a.canSkip)ui('leave-turn').textContent='Continue · Esc';
}
function updateTurn(dt,paint=true){
 const a=turning;
 if(!a)return;
 const pushing=!a.locked&&!!(keys[' ']||a.push||a.pointer!=null);
 a.elapsed+=dt;
 a.effort+=(Number(pushing)-a.effort)*(1-Math.exp(-dt*6));
 if(a.locked){
    a.time+=dt;
    if(a.time>=turnDuration){finishTurn();return;}
 }else{
    // Crew lean into the posts, then the deck waits for actual effort.
    if(a.time<turnOn){
       const rate=pushing?2:1,slack=Math.min(dt,(turnOn-a.time)/rate);
       a.time=Math.min(turnOn,a.time+slack*rate);dt-=slack;
    }
    // Substeps keep the release window the same on slow and fast displays.
    while(dt>1e-9&&!a.locked){
       const h=Math.min(dt,1/120);advanceTable(a,h,pushing);dt-=h;
    }
    if(a.locked){
       bell('pin');
       completedTurns[a.site]=true;storeLocal('grip_turns',completedTurns);
       releasePush();a.effort=0;
    }
 }
 if(paint)drawTurn(a);
}
function depart(id){
 if(id==='EX'||id==='SHIFT'){
    const preset=LESSONS.find(l=>l.id===id);
    setWeather(preset.weather||options.weather);
    startTurn('market',()=>startLesson(id));
 }else startLesson(id);
}
ui('skip').onclick=()=>{if(turning?.canSkip)finishTurn();};
ui('leave-turn').onclick=exitTurn;
ui('push').onpointerdown=e=>{
 if(!turning||turning.locked||turning.pointer!=null||e.button!==0)return;
 e.preventDefault();ui('push').setPointerCapture?.(e.pointerId);turning.pointer=e.pointerId;
};
for(const k of ['pointerup','pointercancel','lostpointercapture'])ui('push').addEventListener(k,e=>{
 if(turning&&e.pointerId===turning.pointer)turning.pointer=null;
});
