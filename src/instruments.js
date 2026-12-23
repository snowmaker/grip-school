// A single canvas keeps the wheel, moving jaws and the bell pulses on one clock.
const instruments=ui('instruments'),ig=instruments.getContext('2d');
let lastSpeech='',lastSignal='',lastLabel='',instrumentStamp=-100,wasDriving=false;
let routePlot=null;
function buildProfile(){
 const a=L.start,b=L.stops.at(-1).s;
 const pts=Array.from({length:241},(_,i)=>{const s=mix(a,b,i/240);return {y:P(s).y,s,bare:inNoRope(s)};});
 const lo=Math.min(...pts.map(p=>p.y))-1,hi=Math.max(...pts.map(p=>p.y))+1;
 routePlot={a,b,pts,lo,hi};
 instrumentStamp=-100;
}
function crossName(str){
 return str.split(' (')[0].split(' ·')[0];
}
function showStopWindow(mark){
 // On the first call, Lou describes the green zone while the player can
 // still see the whole next block. Show the matching scale immediately.
 const first=L.id==='L1'&&S.stopIdx===0&&S.requested===0;
 return !!mark&&S.state==='running'&&mark.s-S.s<=(first?52:25);
}
function rulerRange(off,station){
 // A shrinking scale must still move the index towards the stripe.
 // Freeze the scale over the last five metres for fine adjustments.
 // At the two far-side stops it is the rear platform that must
 // leave the zebra. Keep its clearance visible even when creeping.
 const farSide=station===BERTH.Mason||station===BERTH.California;
 return (farSide?17:11)+.905*Math.max(0,Math.abs(off)-5);
}
// Zebra to zebra is one keep-clear area, including the traffic lanes.
// The orange index is the front of Car 27. Its thin tail is to scale.
function crossingPaint(c,mark,X,l,r){
 for(const node of NODES){
    if(!node.s||Math.abs(node.s-mark.s)>86)continue;
    const zone=junction(node),a=Math.max(l,X(zone.a-mark.s)),b=Math.min(r,X(zone.b-mark.s));
    if(b<=a)continue;
    const occupied=S.s>zone.a&&S.s-CAR_LENGTH<zone.b;
    c.save();c.beginPath();c.rect(a,23,b-a,17);c.clip();
    c.fillStyle=occupied?'#972d22':'#632f26';
    c.fillRect(a,23,b-a,17);
    for(let x=a-15;x<b;x+=10)etch(c,x,40,x+12,23,'#ffe0c044',4);
    const nose=X(S.s-mark.s);
    const left=nose>a&&nose<b&&nose<(a+b)*.5?nose+10:a;
    const right=nose>a&&nose<b&&nose>=(a+b)*.5?nose-10:b;
    if(right-left>65){
       const width=Math.min(92,right-left-4),middle=(left+right)*.5;
       enamel(c,middle-width*.5,23,width,17,2,occupied?'#85251d':'#49211b');
       letter(c,'CROSSWALK',middle,35.6,10.5,'#ffe4ba',width-4,'center');
    }
    c.restore();
    for(const x of [a,b])etch(c,x,23,x,40,'#ffb98c',1.6);
 }
}
function stopWindow(c,mark,w,h){
 const off=S.s-mark.s,tol=L.tolerance;
 const l=14,r=w-14,mid=(w+Math.min(98,w*.18))*.5;
 // The moving index is the front face at rail level. The centre and edges
 // are the same stations as the 3D overlay, even on a slope or in a curve.
 // Leave room for the pointer until the farthest recoverable overrun.
 const zoom=Math.max(rulerRange(off,mark.s),(tol+MAX_OVERRUN)*(mid-l)/(r-mid-10));
 const px=(mid-l)/zoom;
 const X=n=>mid+n*px;
 const inside=Math.abs(off)<=tol;
 const blocked=blockingCrossing(S.s);
 const accent=blocked&&inside?INK.fire:inside?INK.mint:off>0?INK.fire:INK.gilt;
 const long=pastZone(off,tol);
 const limit=long?overrunText(long):'±'+tol+' m';
 letter(c,crossName(mark.label).toUpperCase()+'  ·  '+limit,l,17,12,long?INK.gilt:INK.biscuit,w*.6,'left');
 letter(c,distanceText(off),r,19,17,accent,w*.35,'right',GOTHIC);
 c.save();c.beginPath();c.rect(l,21,r-l,24);c.clip();
 enamel(c,l,28,r-l,9,3,'#051519');
 enamel(c,X(-tol),26,tol*px*2,13,2,'#207956','#86e5b0cc');
 for(let i=-Math.floor(zoom);i<=zoom;i++){
    if(zoom>35&&i%5&&i%2&&Math.abs(i)>tol)continue;
    etch(c,X(i),i%5?31:28,X(i),37,Math.abs(i)<=tol?'#c6f5cf96':'#e5e1bf7c');
 }
 crossingPaint(c,mark,X,l,r);
 etch(c,mid,23,mid,42,'#fff7c6',3);
 const ix=X(off),rear=X(off-CAR_LENGTH);
 const carColour=blocked?'#ff9069':'#ffd98b';
 etch(c,rear,42,ix,42,'#031416',5);
 etch(c,rear,42,ix,42,carColour,2);
 etch(c,rear,38,rear,44,carColour,2.6);
 etch(c,ix,26,ix,41,'#091916',5);
 etch(c,ix,26,ix,41,'#ff8654',2.6);
 polygon2(c,'#ff9966',ix,32,ix-7,22,ix+7,22);
 c.restore();
}
// Reuse the ruler slot while a lamp or a person is the next thing on
// the rails. No passenger target or grade band is implied by an obstruction.
function roadIcon(c,e,x,y,k=1){
 panelAt(c,x,y,k);
 const color=roadView(e,S.t).color;
 const dark='#081a1d';
 if(color){
    enamel(c,-8,-17,16,34,4,dark,INK.metal,1.3);
    for(let [i,key] of ['red','yellow','green'].entries()){
       const col=['#ff564a','#ffd34a','#52ffb1'][i];
       dot2(c,0,(i-1)*10,4.05,color===key?col:'#41494a',color===key?'#fff2bf':null,1);
    }
 }else if(e.kind==='robotaxi'){
    enamel(c,-11,-7,22,17,4,INK.ivory,dark);
    enamel(c,-9,-5,18,7,2,dark);
    enamel(c,-5,-14,10,5,2,INK.mint);
    for(const x of [-8,8]){
       etch(c,x,10,x,14,INK.ivory,4);
       dot2(c,x,6,2.3,roadView(e,S.t).flash?'#ffb127':'#874715');
    }
 }else if(e.kind==='scooter'){
    for(const x of [-11,11])dot2(c,x,10,3,dark,INK.ivory,1.9);
    etch(c,-10,8,7,8,INK.gilt,3);
    etch(c,11,9,5,-10,INK.ivory,2.4);
    etch(c,7,-10,.5,-10,INK.ivory,2.4);
    etch(c,-7,2,-5,-7,INK.gilt,3.6);
    etch(c,-5,-6,2,-8,INK.gilt,2);
    dot2(c,-5,-12,3.4,INK.ivory);
 }else if(e.kind==='crowd'){
    for(const [x,y] of [[-9,-6],[9,-6],[0,-1]]){
       dot2(c,x,y-5,3.8,INK.ivory);
       etch(c,x,y,x,y+8,INK.gilt,6);
       for(const step of [-1,1])etch(c,x,y+7,x+3*step,y+15,INK.ivory,2.4);
    }
 }else if(e.kind==='santa'){
    for(const [x,y] of [[-9,1],[9,1],[0,6]]){
       dot2(c,x,y,6,INK.ivory,dark);
       polygon2(c,'#f75541',x-6,y-3,x+5,y-14,x+6,y-3);
       dot2(c,x+5,y-14,1.92,INK.ivory);
       etch(c,x-4,y-1,x+4,y-1,'#b47152',3);
    }
 }else if(e.kind==='crossing'){
    enamel(c,-14,-8,28,16,2,INK.gilt,dark);
    etch(c,-16,-10,16,-10,INK.ivory,3);
    for(let i=-9;i<=10;i+=6)enamel(c,i-2,-6,4,7,1,dark);
    for(const x of [-8,8])dot2(c,x,9,3,dark,INK.ivory,1.6);
    etch(c,-17,14,17,14,INK.ivory,1.3);
 }else if(e.kind==='flag'){
    dot2(c,-3,-9,4,INK.ivory);
    etch(c,-4,6,-4,-3,INK.mint,6);
    etch(c,-2,0,7,-5,INK.mint,3);
    etch(c,7,-5,9,-13,INK.ivory,3);
    for(const side of [-1,1])etch(c,-4,4,-4+side*4,14,INK.ivory,3);
    for(let x of [5,13])etch(c,x,-16,x+(x-9)*.52,-12,INK.gilt,1.6);
 }else if(e.kind==='truck'){
    enamel(c,-16,-10,20,17,2,INK.gilt,dark);
    polygon2(c,INK.ivory,5,-5,11,-5,16,1,16,7,5,7);
    polygon2(c,dark,7,-3,10,-3,13,1,7,1);
    for(const x of [-8,10])dot2(c,x,7,4,dark,INK.ivory,1.5);
 }else{
    dot2(c,0,-11,4.5,INK.ivory);
    for(const d of [-1,1]){
       etch(c,0,-3,d*6,1,INK.gilt,4);etch(c,d*6,1,d*4,-5,INK.gilt,3.5);
       etch(c,0,5,d*4.5,14,INK.ivory,3.6);
    }
    etch(c,0,-4,0,6,INK.gilt,7);
    enamel(c,-5,-9,10,6,1,dark,INK.biscuit);
    dot2(c,2,-6,1.15,INK.ivory);
 }
 c.restore();
}
function gapText(gap){
 // Avoid printing a safe 2.2 next to a penalty for a stop at 2.18.
 return insideGap(gap)&&gap>=KEEP_CLEAR-.05?'<'+KEEP_CLEAR:Math.abs(gap).toFixed(1);
}
function roadWindow(c,e,w,h){
 const gap=roadGap(e),light=e.kind==='signal';
 const {color:shade,moving}=roadView(e,S.t);
 const crossing=e.kind==='crossing',line=light||crossing,flag=e.kind==='flag';
 const pastYield=crossing&&S.t>=e.doneAt;
 const caution=light?shade==='red':flag?gap< -3:line?!pastYield&&gap<1:insideGap(gap);
 const tint=caution?'#ff9385':INK.gilt;
 const col=light?shade==='yellow'?'YELLOW':'RED':roadTitle[e.kind].toUpperCase();
 const label=light?col+'  ·  WHITE LINE':flag?moving?'FLAG STOP  ·  BOARDING':'FLAG STOP  ·  STOP WHERE SAFE':
    pastYield?'CALIFORNIA  ·  LET GO':crossing?'YIELD  ·  AMBER LINE':col+'  ·  '+(moving?'MOVING':'ON TRACK');
 roadIcon(c,e,25,h/2);
 letter(c,label,49,18,13,tint,w*.6);
 const distance=pastYield?Math.max(0,LETGO[0].s-S.s).toFixed(1)+' m to drop':flag?(gap<0?'+':'')+Math.abs(gap).toFixed(1)+' m':
    line?Math.abs(gap)<.05?'At line':Math.abs(gap).toFixed(1)+(gap>=0?' m to line':' m past'):gapText(gap)+' m gap';
 letter(c,distance,w-13,19,16,INK.ivory,w*.37,'right');
 // The second mark at California is the rope drop. Both marks must
 // remain in view after the nearer stripe slips under the front rail.
 const extra=crossing?LETGO[0].s-e.s:0;
 const a=50,end=w-24,scale=(end-a)/(extra+Math.max(flag?30:14,gap+(flag?9:6)));
 const b=end-extra*scale,x=crossing?end-Math.max(0,gap+extra)*scale:b-Math.max(0,flag?gap+5:gap)*scale;
 enamel(c,a,29,b-a+11,8,3,'#031414');
 for(let i=0;i<=(b-a)/scale;i+=gap>32?5:1)etch(c,b-i*scale,i%5?31:28,b-i*scale,37,'#e7e0c18c');
 if(flag){
    enamel(c,b-25*scale,27,25*scale,11,2,'#167c57');
    etch(c,b-5*scale,25,b-5*scale,40,INK.ivory,2);
 }else if(crossing){
    const left=Math.max(b+6,end-69);
    enamel(c,b,28,end-b,9,2,'#291815');
    if(!pastYield){
       etch(c,b,23,b,43,'#ffbf43',5);
       etch(c,b-4,24,b-4,42,'#fff3dd',1);
    }
    for(let i=1;i<extra;i++)etch(c,end-i*scale,29,end-i*scale,37,'#ffe7b783');
    if(end-left>=39&&x<left-8){
       enamel(c,left,24,end-left+1,17,2,'#962c23');
       letter(c,'LET GO',(left+end)*.5,36,10.5,'#fff5db',end-left-4,'center',SLAB);
    }
    etch(c,end,23,end,43,'#ff7359',3);
 }else if(line){
    etch(c,b,24,b,42,'#fffdef',3);
    etch(c,b+3,29,b+10,29,tint,2);
 }else{
    const left=b-KEEP_CLEAR*scale;
    enamel(c,left,27,b-left+7,12,2,'#9f3128');
    for(let u=left+4;u<b+6;u+=8)etch(c,u-3,37,u+1,29,'#ffab85',2);
 }
 etch(c,x,25,x,41,INK.coal,6);
 etch(c,x,25,x,41,INK.mint,2.6);
 polygon2(c,INK.mint,x,33,x-6,23,x+6,23);
}
// Reserve a separate end cap for the next block. Don't cover the
// passenger's signed distance or the active signal's white line.
function previewRoad(c,object,w,h){
 if(!object||!(S.t>=object.seenAt)||S.t>=object.doneAt)return w;
 const x=w-39;
 etch(c,x,7,x,h-7,'#d5b06e88');
 polygon2(c,INK.smoke,x+5,h/2-4,x+9,h/2,x+5,h/2+4);
 roadIcon(c,object,x+23,h/2,.79);
 return x;
}
function drawProfile(c,x,y,w,h){
 const {a,b,pts,lo,hi}=routePlot;
 panelAt(c,x,y);enamel(c,0,0,w,h,7,'#0f1e1feb','#d5b06eaa');
 const parked=feedbackLive(),prior=parked?.station;
 if(prior!=null&&Math.abs(S.s-prior)<20){
    stopWindow(c,{s:prior,label:parked.label},w,h);c.restore();return;
 }
 const mark=L.stops[S.stopIdx];
 const upcoming=nextRoad(),object=visibleRoad();
 if(upcoming&&(upcoming.calledAt!=null||upcoming.kind!=='signal')){
    roadWindow(c,upcoming,previewRoad(c,S.events[S.roadIndex+1],w,h),h);c.restore();return;
 }
 const previous=S.events[S.roadIndex-1];
 if(previous?.kind==='crossing'&&nextRelease()===LETGO[0]){
    roadWindow(c,previous,w,h);c.restore();return;
 }
 if(showStopWindow(mark)){
    stopWindow(c,mark,previewRoad(c,object,w,h),h);c.restore();return;
 }
 const left=17,span=w-left*2;
 const X=s=>left+clamp((s-a)/(b-a))*span,Y=v=>h-8-clamp((v-lo)/(hi-lo))*(h-28);
 c.beginPath();c.moveTo(left,h-6);
 for(const p of pts)c.lineTo(X(p.s),Y(p.y));
 c.lineTo(w-left,h-6);c.closePath();c.fillStyle='#cbab6a40';c.fill();
 c.beginPath();for(const p of pts)c.lineTo(X(p.s),Y(p.y));
 c.lineWidth=1.45;c.strokeStyle='#a8b3a3';c.stroke();
 let down=false;c.beginPath();
 for(const p of pts){
    const x=X(p.s),y=Y(p.y)+.3;
    if(!p.bare)down?c.lineTo(x,y):c.moveTo(x,y);down=!p.bare;
 }
 c.strokeStyle=INK.gilt;c.stroke();
 let last=-999;
 const seen=[];
 function stopName(s,name,color){
   const x=X(s);name=crossName(name);
   c.font='700 11px '+GOTHIC;
   const ww=Math.min(c.measureText(name).width,92),at=clamp(x,10+ww/2,w-ww/2-10);
   if(seen.some(([p,q])=>at+ww/2>p-9&&at-ww/2<q+9))return;
   seen.push([at-ww/2,at+ww/2]);letter(c,name,at,14,11,color,ww+1,'center');
 }
 const next=L.stops[S.stopIdx];
 if(next)stopName(next.s,next.label,INK.gilt);
 stopName(a,nodeAt(a)?.name||streetAt(a),INK.smoke);
 stopName(b,L.stops.at(-1).label,INK.ivory);
 for(const [i,stop] of L.stops.entries()){
   const x=X(stop.s),y=Y(P(stop.s).y);
   const col=i<S.stopIdx?INK.mint:i===S.stopIdx?INK.gilt:INK.ivory;
   if(i===S.stopIdx){
      const hw=Math.max(3,L.tolerance*span/(b-a));
      enamel(c,x-hw,18,hw*2,h-22,2,'#69e9ac3f','#99e0b07b');
   }
   if(x-last>4)etch(c,x,y,x,18,col+'66',1);
   dot2(c,x,y,i===S.stopIdx?4:3,col,INK.coal);
   stopName(stop.s,stop.label,col);last=x;
 }
 for(let i of L.letgo){
   const s=LETGO[i].s,x=X(s),y=Y(P(s).y);
   polygon2(c,'#ff735c',x,y,x-4,y-9,x+4,y-9);
 }
 const xNow=X(S.s),yNow=Y(P(S.s).y);
 dot2(c,xNow,yNow,5.3,'#a5211f','#fff4ce',2);dot2(c,xNow,yNow,1.65,INK.ivory);
 if(object){
    const x=clamp(Math.max(X(object.s),xNow+20),18,w-18);
    enamel(c,x-13,16,26,29,5,'#102122f7',INK.metal);
    roadIcon(c,object,x,30,.72);
 }
 c.restore();
}
function speedometer(c,x,y,r){
 const v=Math.abs(S.v*2.23694),rot=v=>Math.PI*(.75+1.5*v/20);
 panelAt(c,x,y);
 dot2(c,0,1.1,r+3,'#061012');dot2(c,0,0,r+1,'#0d181a',INK.metal,1.7);
 for(let i=0;i<=40;i++){
    const a=rot(.5*i),color=i>=30?'#ea775d':i===19?INK.mint:i%2===0?INK.biscuit:'#a09b7f';
    const l=r-(i%10?i%2?6:8:11);
    etch(c,(r-3)*Math.cos(a),(r-3)*Math.sin(a),l*Math.cos(a),l*Math.sin(a),color,i%10?.9:1.85);
 }
 const a=rot(clamp(v,0,20));
 c.save();c.rotate(a);polygon2(c,INK.fire,r-3,0,r-15,-4,r-15,4);c.restore();
 letter(c,v.toFixed(1),0,4,27,v>12?INK.fire:INK.ivory,52,'center',SLAB);
 letter(c,S.v<-.05?'BACK':'MPH',0,19,10,S.v<-.05?INK.fire:INK.smoke,42,'center');
 letter(c,'9.5',-3,-r+20,9,INK.mint,24,'center');
 c.restore();
}
function meter(c,x,y,label,key,value,width=91,col=INK.gilt){
 letter(c,label,x,y,11,INK.ivory,width-30);
 letter(c,key,x+width,y,10,INK.smoke,32,'right');
 enamel(c,x,y+5,width,6,2,'#081719','#82938788');
 if(value>0)enamel(c,x,y+5,Math.max(width*value,2),6,2,col);
}
function gripScale(c,x,y,width,height,{aim,visible,inside,opening}){
 const toY=g=>y+height*(1-g),value=S.grip;
 const col=opening?'#ffad6c':S.locked||inside?INK.mint:S.hot?INK.fire:INK.gilt;
 enamel(c,x,y,width,height,4,'#08181a','#7f9586');
 const h=height*value;
 if(h>1)enamel(c,x+2,toY(value),width-4,h,2,opening?'#b46438':S.locked?'#478d78':'#c9944b');
 const y1=toY(aim+.073),y2=toY(aim);
 if(visible)enamel(c,x-5,y1,width+10,y2-y1,1,inside?'#1c8763':'#52c58fdd',INK.mint,1.5);
 for(let i=0;i<=10;i++)etch(c,x+width+4,toY(i/10),x+width+(i%5?8:13),toY(i/10),'#ecd2a9ae');
 const y0=clamp(toY(value),y+1.25,y+height-1.25);
 polygon2(c,INK.ivory,x-6,y0-4,x-6,y0+4,x,y0);
 etch(c,x-4,y0,x+width+2,y0,'#142124',4);
 etch(c,x-4,y0,x+width+2,y0,col,2);
}
function cabInstruments(c,x,y,scale){
 panelAt(c,x,y,scale);faceplate(c,239,158,'#102d2ff7');
 speedometer(c,59,60,43);
 const pedal=!!keys[' '];
 const needFoot=S.rolling&&!S.bitten&&!pedal;
 const brake=needFoot||S.slide?INK.fire:pedal||S.wheel>.3?INK.mint:INK.gilt;
 const snow=L.id==='L5';
 const brakeY=snow?21:27;
 letter(c,'WHEEL BRAKE',116,brakeY,12,INK.ivory,106);
 enamel(c,116,brakeY+7,55,19,4,needFoot?'#a03722':pedal?'#cfa966':'#172022',INK.metal);
 letter(c,'SPACE',143.5,brakeY+21,11,needFoot?INK.ivory:pedal?INK.dark:INK.gilt,48,'center');
 letter(c,S.slide?'SLIDE':Math.round(S.wheel*100)+'%',219,brakeY+23,16,brake,44,'right',SLAB);
 enamel(c,116,brakeY+33,103,10,2,'#081719','#82938788');
 if(S.wheel>0)enamel(c,117,brakeY+34,101*S.wheel,8,1,brake);
 for(let i=1;i<12;i++)etch(c,117+i*101/12,brakeY+34,117+i*101/12,brakeY+42,'#0f232aab');
 if(snow){
   const lead=S.sandLead>0,left=S.sandM>0,ask=timeToSand();
   const tint=lead||ask?INK.gilt:left?INK.mint:INK.smoke;
   if(lead||left){
      letter(c,lead?'GRIT AHEAD':'Sanded ✓',116,84,11.5,tint,67);
      letter(c,Math.ceil(lead?S.sandLead:S.sandM)+' m',220,84,12.5,tint,39,'right');
      enamel(c,116,89,104,7,2,'#081719','#82938788');
      const f=lead?1-S.sandLead/SAND_LEAD:S.sandM/SAND_RUN;
      if(f>.005)enamel(c,117,90,102*f,5,1,tint);
   }else{
      enamel(c,116,74,22,21,4,ask?INK.gilt:'#172022',INK.metal);
      letter(c,'X',127,89,12,ask?INK.dark:INK.gilt,18,'center');
      letter(c,'SAND ×'+S.sand,143,89,11.5,ask?INK.gilt:INK.ivory,76);
   }
 }else{
   // The final mark freezes the wheel pressure and clears the player's
   // keys. During that interval the pedal is still holding the car.
   const state=S.finishAt?(S.wheel>.005?'HELD AT STOP':'RELEASED')
      :S.slide?'SLIDING':pedal?(brakeReady()?'READY':S.wheel<.995?'ENGAGING':'APPLIED'):S.wheel>.005?'RELEASING':'RELEASED';
   letter(c,state,116,92,11,pedal||S.wheel>.005?brake:INK.smoke,106);
 }
 etch(c,13,107,226,107,'#b7aa786c');
 const cue=drivingCue(),band=gripBand(cue);
 const teach=visibleCue(cue);
 const goal=teach&&(cue==='open'||cue==='brake'||cue==='wait')&&!jawsOpen()?'OPEN':teach&&cue==='tighten'?'TIGHT':'';
 band.opening=goal==='OPEN';
 const aimCol=goal==='OPEN'?'#ffad6c':INK.mint;
 letter(c,'GRIP',15,134,12,INK.ivory);letter(c,'↑   ↓',15,150,14,INK.biscuit,44);
 if(band.inside)enamel(c,181,119,46,26,4,INK.mint);
 letter(c,gripLabel(),204,139,18,band.inside?INK.dark:goal?aimCol:S.locked?INK.mint:INK.ivory,42,'center',SLAB);
 c.save();c.translate(65,140);c.rotate(Math.PI/2);gripScale(c,-14,-108,14,108,band);c.restore();
 if(goal){
    const end=goal==='OPEN'?65:173;
    const at=goal==='OPEN'?78:161;
    enamel(c,at-25,109,50,13,2,goal==='OPEN'?'#6c341a':'#14513c');
    letter(c,(goal==='OPEN'?'↓ ':'↑ ')+goal,at,120,11,aimCol,48,'center');
    polygon2(c,aimCol,end-4,122,end+4,122,end,126);
    etch(c,end,126,end,140,aimCol,2);
 }else if(band.visible){
    const aim=65+108*(band.aim+.036);
    enamel(c,aim-26,109,52,13,2,band.inside?'#075a41':'#0f3429');
    letter(c,band.inside?'IN BAND':'START',aim,120,11,band.inside?'#fff8db':INK.mint,48,'center');
    if(!band.inside)polygon2(c,INK.mint,aim-4,122,aim+4,122,aim,126);
 }
 fasten(c,10,10);fasten(c,229,10);c.restore();
}
// The front pipes sit behind the cab sill. For the short wait between
// the tap and contact, section the wheel on the existing cutaway panel.
// The tread turns with the axle, the grit with the street. Time alone
// cannot advance the sand to a stationary wheel.
function wheelSection(c,x,y,scale){
 const age=S.t-S.sandTime,lead=S.sandLead>0;
 const r=rand(2783);
 panelAt(c,x,y,scale);
 faceplate(c,239,136,'#10292af7');
 letter(c,'FRONT WHEEL',15,22,10,INK.smoke,97);
 letter(c,lead?'SANDING':'GRIP RESTORED',224,23,lead?15:12.3,lead?INK.gilt:INK.mint,112,'right',SLAB);
 c.save();enamel(c,9,30,221,80,4,'#081214');c.clip();
 c.fillStyle=brass(c,0,30,0,75,'#050d10','#2a3d3e','#152324');c.fillRect(9,30,221,80);
 for(let i=0;i<14;i++)etch(c,10+i*17,35,5+i*17,94,'#b1c9b412',1);
 // Iron wheel and bright machined tyre.
 const steel=brass(c,14,30,78,64,'#a5b0ac','#505e62','#111e28','#849ba2','#f5f6e9');
 dot2(c,59,48,47,'#182228',steel,6);
 dot2(c,59,48,39,'#142529','#535d5d',3);
 c.save();c.translate(59,48);c.rotate(S.s/.319);
 for(let i=0;i<9;i++){
    c.rotate(TAU/9);
    polygon2(c,'#374447',9,-5,38,-4,38,5,9,6);
    etch(c,13,-5,36,-4,'#708081',1.3);
    dot2(c,26,0,1.5,'#93a39a');
 }
 c.restore();
 dot2(c,59,48,15,'#475255','#93a19e',2);
 dot2(c,59,48,8,'#253139','#899086',1);
 dot2(c,59,48,3,INK.metal);
 // Flared brass sand pipe, extending through the frame.
 const metal=brass(c,142,0,21,0,'#5d3519','#f0c16a','#fff3bf','#c88b3c','#593214');
 enamel(c,144,26,17,30,2,metal,'#402c18');
 for(const h of [37,41,51])enamel(c,141,h,23,3,1,metal,'#4a3419',1);
 polygon2(c,metal,144,54,161,54,167,62,138,62);
 etch(c,138,62,167,62,INK.gilt,1.6);
 c.fillStyle=brass(c,0,98,0,11,'#f4fbff','#91abb4','#29454e','#0f1e21');c.fillRect(6,98,228,13);
 for(let i=0;i<21;i++){
    const at=9+((i*99.9+2250-S.s*32%224)%224);
    etch(c,at,99,at+6,99,'#dff6ff9a');
 }
 const boundary=59+S.sandLead*29.8;
 c.fillStyle='#bf8649';c.fillRect(lead?boundary:6,96,221,4);
 for(let i=0;i<294;i++){
    const px=8+(r()*226+2250-S.s*29.8%226)%226;
    if(lead&&px<boundary)continue;
    c.fillStyle=['#dbac69','#f4ca7a','#fff2c5','#915c29'][i%4];
    c.fillRect(px,94+r()*6,1+r()*2,1+r()*1.7);
 }
 const flow=clamp(age*14)*(1-smooth((age-1.13)/.82));
 for(let i=0;i<122*flow;i++){
    const u=(r()+age*(2.3+r()*.6))%1;
    const px=151+21*u+(r()-.5)*(7+16*u);
    c.fillStyle=['#fff0b7','#f6c86e','#d69842'][i%3];
    c.fillRect(px,62+u*u*34,1.1+r()*1.48,1.4+1.3*u);
 }
 for(let i=0;i<56*flow;i++){
    const u=(r()+age*2)%1,px=172+(r()-.5)*61*u;
    dot2(c,px,95-r()*52*u*(1-u),r()+.4,'#ffdda4b9');
 }
 c.restore();
 letter(c,lead?'Sand reaches wheel in':'Sanded ✓',15,126,11,lead?INK.biscuit:INK.mint,171);
 letter(c,Math.ceil(lead?S.sandLead:S.sandM)+' m',224,126,12,INK.ivory,40,'right');
 c.restore();
}
// Scale section through the street slot. The lay of the steel strands is driven
// by rope travel *relative* to the car. It stands still when the jaws hold.
function drawUnder(c,x,y,scale){
 if(L.id==='L5'&&S.sandTime>=0&&S.t>=S.sandTime&&S.t-S.sandTime<2.85&&(S.sandLead>0||S.sandM>0)){
    wheelSection(c,x,y,scale);return;
 }
 const contact=S.onRope,locked=S.locked&&!jawsOpen(),slip=contact&&!locked&&(S.slip>.12||S.straining)&&S.grip>.025;
 const feather=slip&&gripBand().inside&&Math.abs(S.aS)<1.92;
 const color=!contact?'#dcc8a7':S.hot||S.straining?INK.fire:locked||feather?INK.mint:!jawsOpen()?INK.gilt:INK.ivory;
 panelAt(c,x,y,scale);
 faceplate(c,239,136,'#10292af7');
 letter(c,'BELOW STREET',15,22,10,INK.smoke,98);
 const jawState=!contact?'NO ROPE':locked?'HOLDING':slip?'SLIPPING':jawsOpen()?'OPEN':S.grip<=.025?'PART OPEN':'TOUCHING';
 if(S.straining&&Math.floor(S.t*5)%2)enamel(c,128,6,103,22,3,'#8d321c');
 letter(c,jawState,224,23,15,S.straining?'#ffe6b0':color,102,'right',SLAB);
 c.save();enamel(c,9,31,221,81,4,'#091416');c.clip();
 const steel=brass(c,99,0,41,0,'#353d41','#667174','#d5d1b6','#727775','#d9e4dd','#434f4f','#252e30');
 c.fillStyle=brass(c,0,37,0,82,'#030c0d','#253437','#0b1619');c.fillRect(0,38,239,80);
 for(let i=-2;i<6;i++){
   const u=(i*65-(S.s*23)%65);
   c.fillStyle='#172328';c.fillRect(u,40,11,76);etch(c,u+11,43,u+11,116,'#4e605d');
   dot2(c,u+6,51,1.65,'#78807b');
 }
 for(const x0 of [5,133]){
   c.fillStyle='#766857';c.fillRect(x0,31,101,9);etch(c,x0,32,x0+101,32,'#c2b79d',2);
   for(let n=0;n<26;n++)etch(c,x0+n*4,39,x0+n*4+4,34,'#1d1d1e8e',1);
 }
 // Close the physical gap at contact. Further lever travel increases
 // pressure. In particular the jaws must touch the rope while slipping.
 const opening=locked||slip?0:1-smooth(clamp(S.grip/(contact?.025:.48)));
 const center=76,gap=(contact?4.95:2)+opening*(contact?9.65:12.6);
 c.fillStyle=steel;c.fillRect(109,28,21,center-9);
 enamel(c,93,51,53,44,5,'#121b1c','#565e60',1.6);
 if(contact){
   const rx=(VC*S.t-S.s)*23;
   for(let i=-1;i<=3;i++){
     const u=44+i*139-(S.s*23)%139;
     dot2(c,u,103,20,'#15222c','#b1aa8e',2.6);
     for(let j=0;j<6;j++){
        let a=j*TAU/6+rx/20;
        etch(c,u,103,u+Math.cos(a)*19,103+Math.sin(a)*19,'#747c72',3);
     }
     dot2(c,u,103,5,'#223033','#9da591',2);
   }
   c.fillStyle=brass(c,0,center-5,0,10,'#80653d','#fff2c7','#d2b574','#b1945f','#614b33');c.fillRect(8,center-5,226,10);
   for(let u=-9+rx%8;u<243;u+=8){
      etch(c,u,center+4,u+7,center-4,'#625037',2);etch(c,u+2,center+3,u+8,center-4,'#eee0b0',1);
      etch(c,u+5,center-1,u+7,center-3,'#fff3cc',2);
   }
 }
 for(const sign of [-1,1]){
   c.save();c.translate(119.5,center+sign*gap);c.scale(1,sign);
   enamel(c,-40,0,80,13.5,3,brass(c,0,0,0,14,'#2c3532','#89908a','#c8cdc3','#788386','#404c4d'),'#0d161a');
   c.fillStyle=locked?'#81b99a':slip?'#ed9658':'#c69860';c.fillRect(-32,0,64,3.1);
   for(let z of [-34,-14,14,34])dot2(c,z,8,2,'#172324','#d0d2c2',.9);
   etch(c,-9,8,9,8,'#232e30',4);etch(c,-8,8,8,8,color,2);
   c.restore();
 }
 if(slip)for(let i=0;i<8;i++){
   const t=(S.t*6+i*.19)%1;
   etch(c,158+t*20,76+Math.sin(i*4)*t*16,162+t*20,76+Math.sin(i*4)*(t*16+2),t>.54?'#df811d80':INK.gilt);
 }
 c.restore();
 const heat=clamp(S.heat/260),colorHeat=S.hot?INK.fire:heat>.48?INK.gilt:INK.mint;
 letter(c,'DIE HEAT',15,127,10,S.hot?INK.fire:INK.biscuit,57);
 enamel(c,75,120,47,7,2,'#061415','#698578');
 if(heat>.01)enamel(c,76,121,45*heat,5,1,colorHeat);
 letter(c,'WEAR   '+S.wear.toFixed(2),223,127,10,S.dieStress>=.85?INK.fire:INK.smoke,92,'right');
 c.restore();
}
function locationPlate(c,x,y,scale){
 panelAt(c,x,y,scale);faceplate(c,226,61,'#132e2ef9');
 const grade=Math.round(P(S.s).g*100)||0;
 const n=nodeAt(S.s),here=streetAt(S.s)+(n?' & '+n.name:' ST');
 dot2(c,32,30.5,21,INK.claret,INK.metal,1.5);dot2(c,32,30.5,18,null,'#f2d39a8c');
 const code=L.id.startsWith('L')?L.id.slice(1):L.id==='EX'?'EX':L.id==='DAILY'?'D':'S';
 letter(c,code,32,39,24,INK.ivory,28,'center',SLAB);
 letter(c,here.toUpperCase(),63,27,17,INK.ivory,150,'left',SLAB);
 const slope=grade>0?'+'+grade:grade;
 letter(c,slope+'%  SLOPE',63,46,11,Math.abs(grade)>=12?INK.gilt:INK.smoke,74);
 etch(c,145,35,145,47,'#bfa37094');
 letter(c,S.lessonGrade?'AVG  '+S.lessonGrade:'0 / '+L.stops.length+(L.stops.length===1?' STOP':' STOPS'),155,46,11,S.gpa==null?INK.smoke:S.gpa<passGpa()?INK.fire:INK.mint,57);
 c.restore();
}
function nextCard(){
 const mark=L.stops[S.stopIdx];
 const drop=nextRelease();
 const e=nextRoad();
 if(e&&(e.calledAt!=null||e.kind!=='signal')){
    const lamp=roadView(e,S.t).color;
    const flag=e.kind==='flag',line=e.kind==='crossing';
    const type=lamp?lamp==='yellow'?'YELLOW LIGHT':'RED LIGHT':flag?'RIDER REQUEST':line?'YIELD':'TRACK BLOCKED';
    const d=roadGap(e);
    return {type,label:lamp||line?e.name:roadLabel[e.kind],d,blocked:!lamp&&!flag&&!line,danger:lamp==='red'||!lamp&&!flag&&d<26};
 }
 if(drop&&drop.s-S.s<65)return {type:'LET GO',label:drop.label.replace(' St crossing',''),danger:!jawsOpen(),d:drop.s-S.s};
 if(mark)return {type:mark.kind==='dip'?'STOP IN DIP':mark.kind==='end'?'TERMINAL':mark.call&&S.requested===S.stopIdx?'RIDER REQUEST':mark.rule?'REQUIRED STOP':'CAR STOP',d:mark.s-S.s,label:crossName(mark.label)};
 return {type:'LAST STOP',label:crossName(L.stops.at(-1).label),d:L.stops.at(-1).s-S.s};
}
function destination(c,x,y,scale){
 const mark=nextCard(),d=mark.d,quiet=mark.type==='LET GO';
 panelAt(c,x,y,scale);
 faceplate(c,225,61,mark.danger?'#85241e':quiet||mark.type==='RIDER REQUEST'?'#124535':'#132e2ef7');
 letter(c,mark.type,15,23,11,quiet?INK.ivory:INK.gilt,122);
 letter(c,mark.label.toUpperCase(),15,46,19,INK.ivory,121,'left',SLAB);
 etch(c,144,12,144,49,'#dab8778c');
 const value=Math.abs(d)<9.95?(mark.blocked?gapText(d):Math.abs(d).toFixed(1)):Math.round(Math.abs(d));
 letter(c,(d<=-.05?'+':'')+value,194,39,25,d<5?INK.gilt:INK.ivory,45,'right',SLAB);
 letter(c,'m',198,39,15,INK.ivory,14);
 c.restore();
}
function shiftClock(c,x,y,scale){
 const {due,left,lag,text}=shiftStatus();
 panelAt(c,x,y,scale);
 enamel(c,0,0,226,32,6,lag>5?'#822a24':'#0d2023f7',lag>5?INK.fire:'#cfa568');
 const tint=lag>5?INK.ivory:left>4?INK.mint:INK.gilt;
 const seconds=S.t*TAU/60;
 dot2(c,17,16,8.55,null,INK.gilt,1.3);
 etch(c,17,16,17+Math.sin(seconds)*6,16-Math.cos(seconds)*6,INK.ivory,1.75);
 etch(c,17,16,14,12,INK.ivory,1.55);
 letter(c,'DUE '+fmt(due),34,21,13,INK.biscuit,77);
 etch(c,115,6,115,26,'#dabc7888');
 letter(c,text.toUpperCase(),213,21,14,tint,87,'right');
 c.restore();
}
function signalCode(){
 const current=S.signal&&S.t<S.pulseAt+3.1;
 const urgent=S.stopNow||S.slide&&!S.locked||S.hot||S.rolling||S.straining&&S.loadT>.5;
 let msg=S.t<S.replyUntil?S.reply:S.stopNow?'Stop now':current?S.signal.description:S.state==='boarding'?'Boarding':S.sandLead>0?'Sand in '+Math.ceil(S.sandLead)+' m':S.sandM>0?'Sanded ✓ '+Math.ceil(S.sandM)+' m':S.wet&&L.id==='L5'?'Wet rails':S.locked?'Rope locked':!S.onRope?'Off the rope':jawsOpen()?'Grip open':'On the rope';
 const lamps=current||S.stopNow?S.bells:2;
 const cue=drivingCue();
 const loose=S.slide&&!S.locked;
 const action=visibleCue(cue);
 const incoming=current&&S.bells===1&&['request','rider'].includes(S.signal.kind)&&S.t>=S.replyUntil;
 if(incoming)msg=nextRelease()?'One bell · stop after LET GO':msg;
 const event=nextRoad();
 if(event?.calledAt!=null&&!S.stopNow&&L.id!=='SHIFT'){
    const lamp=roadView(event,S.t).color;
    msg=lamp?lamp==='yellow'?'Yellow · '+event.name:'Red · '+event.name:
       event.moveAt!=null?event.kind==='flag'?'Rider boarding':event.kind==='crossing'?'California crossing':'Clearing the track':
       L.id==='EX'&&action&&event.kind!=='flag'?event.name:roadTitle[event.kind];
 }
 if(S.rolling)msg=action?Math.abs(S.v*2.237).toFixed(1)+' mph backwards':'Rolling back';
 else if(loose&&!S.stopNow)msg='Wheels sliding';
 else if(S.straining&&S.loadT>.4&&!S.stopNow)msg='Loose grip';
 return {msg,lamps,action,current,urgent,cue};
}
function showMark(c,f,w){
 const short=f.kind==='short',long=f.kind==='overrun',bad=f.kind==='miss'||f.kind==='road'&&f.grade==='D'||f.blocked||f.grade==='F';
 const tone=bad||long&&f.grade==='D'?INK.fire:short||long?INK.gilt:INK.mint;
 faceplate(c,w,61,bad?'#6c2320':short||long?'#32261c':'#0d4135',tone);
 let announced=f.text;
 if(short){
   const distance=f.grade+' · Stopped '+distanceText(f.off),cue=drivingCue();
   const recover=!S.onRope?'Open ↓ and release Space for a push':cue==='creep'?'Ease ↑ to creep up, then stop again':cueText(cue);
   letter(c,distance,w/2,25,18,tone,w-28,'center',GOTHIC);
   letter(c,recover,w/2,46,15,INK.ivory,w-24,'center');
   announced=distance+' · '+recover+(f.blocked?' · Blocking the crosswalk':'');
 }else{
   letter(c,f.grade,40,43,37,tone,53,'center',SLAB);
   etch(c,76,12,76,49,tone+'80');
   const where=f.blocked?distanceText(f.off):f.reasons.includes('corrected')?'First stop '+f.detail:f.detail;
   letter(c,f.label+'  ·  '+where,91,27,17,INK.ivory,w-107,'left',GOTHIC);
   const reason=f.reasons.length?f.reasons.join('   ·   '):bad?'No backing up':long?(f.grade==='D'?'Brake sooner':'A little long'):'Smooth stop';
   letter(c,reason+'    /    '+gpaText(S.gpa)+' GPA',91,46,12.5,tone,w-107);
 }
 if(announced!==lastLabel){
    ui('coach').textContent=announced;lastLabel=announced;lastSignal='';
 }
}
function instruction(c,x,y,scale,w){
 const {msg,lamps,action,current,urgent,cue}=signalCode();
 const brief=routeBriefing();
 const tipText=brief?brief.title+'. '+brief.text:'';
 if(ui('route-tip').textContent!==tipText)ui('route-tip').textContent=tipText;
 const shine=current||S.stopNow;
 panelAt(c,x-w*scale/2,y,scale);
 const feedback=feedbackLive();
 if(feedback&&!S.stopNow&&!S.rolling&&!S.straining){
    showMark(c,feedback,w);c.restore();return;
 }
 const go=current&&['go','clear'].includes(S.signal.kind)&&S.bellsRung>=2;
 const warn=urgent||action&&(timeToSand()||cue==='brake'||cue==='open'&&!jawsOpen());
 const dropping=action&&cue==='open'&&openingForDrop()&&!jawsOpen();
 const small=!action;
 if(small)c.translate(0,1);
 const top=small?37:61;
 const lines=brief?.lines||[];
 // A third line of text below the header would cover the hanging signal.
 const roadBrief=brief===redBrief||brief===truckBrief||brief===touristBrief;
 faceplate(c,w,roadBrief?80:top+(brief?35+lines.length*18:0),urgent||dropping?'#801e1c':go?'#0b4638':'#102224fa',warn?'#ff9559':INK.metal);
 if(roadBrief){
    const line=brief===redBrief?lines[0]:brief===touristBrief?'Ring B and be ready to stop.':'Open ↓ at the cue, then brake with Space.';
    letter(c,line,w/2,67,14,INK.biscuit,w-28,'center');
 }else if(brief){
    etch(c,17,top-1,w-17,top-1,'#cfaf7c83');
    letter(c,brief.title.toUpperCase(),w/2,top+18,13,INK.gilt,w-32,'center');
    lines.forEach((line,i)=>letter(c,line,w/2,top+40+i*18,15,INK.ivory,w-32,'center',GOTHIC,600));
 }
 const lit=go?INK.mint:urgent?'#ff9170':INK.gilt;
 const ledWidth=lamps*16+(lamps===4?6:0);
 c.font='bold 12px '+GOTHIC;
 const preview=brief===masonBrief||brief===taylorBrief;
 const display=roadBrief?brief.title:preview&&!shine?'Keep your grip · wait for the cue':msg;
 const msgw=Math.min(c.measureText(display.toUpperCase()).width,w-ledWidth-35);
 const start=(w-ledWidth-6-msgw)/2;
 for(let j=0;j<lamps;j++){
    const x=start+j*16+(lamps===4&&j>1?6:0)+8;
    const struck=shine&&j<S.bellsRung,flash=struck&&S.t-S.pulseAt<.17&&j===S.bellsRung-1;
    dot2(c,x,19,5.6,'#0b1112','#ac8d5b');
    if(struck){
       c.save();c.shadowColor=lit;c.shadowBlur=flash?16:8;
       dot2(c,x,19,flash?6.9:4.5,flash?'#fffacd':lit);
       c.restore();
    }else dot2(c,x,18,3.25,'#514e3a');
 }
 letter(c,display.toUpperCase(),start+ledWidth+6,23,12,shine?lit:INK.biscuit,msgw+1);
 if(action)letter(c,action,w/2,47,action.length>35?16:18,warn?'#ffd898':INK.ivory,w-28,'center');
 if(action!==lastLabel||display!==lastSignal){
    ui('coach').textContent=action?display+'. '+action:display;lastLabel=action;lastSignal=display;
 }
 c.restore();
}
function runningComment(c,x,base,width,scale,compact){
 const active=S.t<S.subUntil&&S.subtitle;
 if(active&&active!==lastSpeech){ui('voiceText').textContent='Lou. '+active;lastSpeech=active;}
 const recent=S.notes.at(-1),cost=recent&&S.t-recent.t<3.6&&recent.delta<0&&recent;
 const msg=ui('toast').textContent;
 const stale=/[0-9] m/.test(msg)&&(timeToSand()||S.sandLead>0||S.sandM>0);
 const tip=!stale&&!S.slide&&S.t<toastUntil&&options.coach&&L.tier<6&&msg;
 let copy=active||cost?.text||tip;
 if(!copy)return;
 const label=active?'LOU':cost?'NOTE':'TIP',accent=active?INK.gilt:cost?INK.fire:INK.mint;
 const size=compact?13:15;
 c.font='600 '+size+'px '+GOTHIC;
 const maxW=Math.max(190,width/scale);
 let rows=fitLines(c,copy,maxW-77,compact?2:3);
 if(rows.length===2&&c.measureText(rows[1]).width<c.measureText(rows[0]).width*.64){
   const half=c.measureText(copy).width*.5;
   rows=fitLines(c,copy,Math.min(maxW-77,half+18),2);
 }
 const textW=Math.min(maxW-77,Math.max(...rows.map(r=>c.measureText(r).width)));
 const w=textW+67,h=rows.length*(size+3)+15;
 panelAt(c,x-w*scale/2,base-h*scale,scale);
 enamel(c,0,0,w,h,7,'#101b1df2','#c5a56882',1);
 letter(c,label,12,h/2+4,11,accent,30);etch(c,46,8,46,h-8,'#caaf7b6b');
 rows.forEach((r,i)=>letter(c,r,55,5+size+i*(size+3),size,'#ffefd3',textW+1,'left',GOTHIC,600));c.restore();
}
const drivingKeys=[
 ['↑','Close grip',101,22],['↓','Open grip',99,22],['Space','Wheel brake',152,48],
 ['B','Gong',80,20],['V','Look ahead',108,20],['R','Restart',79,20],['Esc','Pause',80,31]
];
const fogKeys=[...drivingKeys.slice(0,3),['X','Sand',92,22],...drivingKeys.slice(3)];
function drawKeys(c,x,y,w,scale){
 const side=7,span=w-2*side;
 const wet=L.id==='L5',items=wet?fogKeys:drivingKeys,breakAt=wet?5:4;
 const total=items.reduce((v,t)=>v+t[2],0);
 const held={'↑':keys.arrowup,'↓':keys.arrowdown,Space:keys[' '],X:keys.x,B:keys.b||S.t-S.gongTime<.22,V:keys.v};
 panelAt(c,x,y,scale);
 enamel(c,0,0,w,26,6,'#102022fa','#cbb08388');
 let a=side;
 items.forEach(([key,label,weight,keyWidth],i)=>{
    const slot=span*weight/total;
    const width=keyWidth*clamp(span/total,.79,1);
    if(i===breakAt)etch(c,a-6,5,a-6,21,'#cbb08394');
    const pulse=key==='X'&&timeToSand(),accent=held[key]||pulse;
    if(key==='X'){
       label='Sand ×'+S.sand;
       if(pulse){
          c.save();
          const glow=.5+.5*Math.sin(6.8*S.t);
          c.shadowBlur=(4+9*glow)*scale;c.shadowColor='#ffc443';
          enamel(c,a-1,1.5,slot-1,23,5,'#754314','#ffd477',1+glow);
          c.restore();
       }
    }
    enamel(c,a+2,4,width,18,4,accent?INK.gilt:'#263e3c',accent?INK.ivory:'#81978b');
    letter(c,key,a+2+width/2,i<2?18:17,i<2?15:11.6,accent?INK.coal:INK.ivory,width-4,'center');
    letter(c,label,a+width+7,17,11.6,pulse?'#fff7d2':accent?INK.gilt:i<breakAt?INK.ivory:INK.smoke,slot-width-(i===breakAt-1?16:10));
    a+=slot;
 });
 c.restore();
}
function drawInstruments(now){

 const enabled=S&&!S.done&&!paused&&!tripod&&!root.classList.contains('clean');
 if(!enabled){if(wasDriving)ig.clearRect(0,0,instruments.width,instruments.height);wasDriving=false;return;}
 const W=view.clientWidth,H=view.clientHeight;
 const ratio=Math.min(1.75,devicePixelRatio),ww=Math.round(W*ratio),hh=Math.round(H*ratio);
 if(ww!==instruments.width||hh!==instruments.height){
    instruments.width=ww;instruments.height=hh;instrumentStamp=-100;
 }
 if(wasDriving&&now-instrumentStamp<29)return;
 instrumentStamp=now;wasDriving=true;
 const c=ig;c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,W,H);
 const compact=H<505||W<800;
 // Leave a wide view of the street on a laptop. On a large logical
 // desktop keep the brass stop strip and key labels within reading range.
 const extra=clamp(Math.min((W-1512)/1100,(H-854)/610));
 const pad=compact?8:15,scale=clamp(Math.min(W/1080,H/625),compact?.64:.78,compact?1.02:1.23+extra*.492);
 const left=pad,right=pad;
 const topScale=clamp(W/990,.5,1.18+extra*.402),side=226*topScale;
 locationPlate(c,left,pad,topScale);
 const pauseSize=compact?37:W>=2100&&H>=1100?60:45;
 destination(c,W-right-side-pauseSize-9,pad,topScale);
 const center=(W-pauseSize-9)*.5,centerWidth=Math.min(410,(2*(center-side-left)-24)/topScale);
 instruction(c,center,pad,topScale,centerWidth);
 if(S.shift){
    const sc=compact?Math.min(topScale,.767):topScale;
    shiftClock(c,compact?center-113*sc:pad,pad+67*topScale,sc);
 }
 const bottom=H-pad,edge=239*scale;
 if(!compact){
   cabInstruments(c,pad,bottom-158*scale,scale);
   drawUnder(c,W-pad-edge,bottom-136*scale,scale);
   const profileW=Math.min(W-2*edge-2*pad-28,760*scale);
   drawKeys(c,W/2-profileW/2,bottom-26*scale,profileW/scale,scale);
   panelAt(c,W/2-profileW/2,bottom-77*scale,scale);
   drawProfile(c,0,0,profileW/scale,47);c.restore();
   runningComment(c,W/2,bottom-86*scale,profileW,scale,compact);
 }else{
   cabInstruments(c,left,71*topScale+pad,scale);
   drawUnder(c,W-right-edge,71*topScale+pad,scale);
   const legendScale=clamp(W/560,.55,1),ww=Math.min(W-2*pad,535*legendScale);
   drawKeys(c,(W-ww)/2,H-pad-26*legendScale,ww/legendScale,legendScale);
   panelAt(c,(W-ww)/2,H-pad-77*legendScale,legendScale);
   drawProfile(c,0,0,ww/legendScale,47);c.restore();
   runningComment(c,W/2,H-pad-82*legendScale,ww,legendScale,compact);
 }
}
