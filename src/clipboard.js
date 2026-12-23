// The class card is also the full-resolution image the player can take away.
// 700 × 774 points, rendered at double resolution with the two local alphabets.
function seal(c,x,y,s,color,stock){
 panelAt(c,x,y,s);
 dot2(c,0,0,46,stock,color,3);dot2(c,0,0,41,null,color,1.2);
 for(let sign of [-1,1]){
   etch(c,sign*22,-17,sign*22,18,color,3.3);
   etch(c,sign*9,-17,sign*9,13,color,2.7);
   etch(c,sign*14,19,sign*15,26,color,6);
   dot2(c,sign*16,10,2.1,stock);
   etch(c,sign*25,18,sign*22,21,color,3);
 }
 c.beginPath();c.moveTo(-29,-18);c.quadraticCurveTo(0,-31,29,-18);c.closePath();c.fillStyle=color;c.fill();
 etch(c,-28,-16,28,-16,color,2);
 enamel(c,-24,1,48,17,2,color);etch(c,-27,19,27,19,color,2.3);
 etch(c,-24,24,24,24,color,2.2);dot2(c,0,-6,3.5,color);dot2(c,0,-6,1.9,stock);
 letter(c,'27',0,14,13,stock,20,'center',SLAB);
 c.restore();
}
function springClip(c){
 const shine=brass(c,233,0,235,0,'#644b33','#dab678','#a7824f','#d4af70','#f8d894','#a07842','#d6ab65','#725330');
 c.save();c.shadowBlur=15;c.shadowColor='#2914089c';c.shadowOffsetY=7;
 enamel(c,234,12,232,53,8,shine,'#392e23',2);
 enamel(c,336,2,28,28,12,shine,'#342b21',2);
 c.restore();
 dot2(c,350,14,6.5,'#2b211e','#e3bf7e',1.5);
 enamel(c,229,27,242,17,7,brass(c,0,27,0,17,'#654419','#f6d993','#bb8642','#795323','#422c19'),'#53391c',1.6);
 for(let x of [242,276,424,458])etch(c,x,28,x,44,'#66431d',1.8);
 for(let x of [249,451])fasten(c,x,54,5);
 enamel(c,218,62,264,14,5,brass(c,0,62,0,14,'#e7c078','#714c29','#3a2818'),'#492f1b');
 etch(c,222,65,477,65,'#ffeab1',1);
}
function rubberStamp(c,pass,r){
 const dye=pass?'#11614e':'#a12c25';
 panelAt(c,499,270);c.rotate(-.119);
 enamel(c,-110,-38,220,76,7,null,dye,5);
 enamel(c,-103,-31,206,62,4,null,dye,1.8);
 letter(c,pass?'PASSED':'FAILED',0,18,50,dye,189,'center',SLAB);
 for(let i=0;i<480;i++){
    c.fillStyle=r()<.25?'#eadcb3ea':'#fff9d660';
    c.fillRect(r()*220-110,r()*78-39,.5+3*r(),.2+2*r());
 }
 c.restore();
}
function boardBacking(c,r){
 enamel(c,4,17,692,754,23,'#351e19','#190d0b',4);
 enamel(c,5,14,690,750,22,brass(c,4,20,690,705,'#93643d','#562d1d','#76482f','#794123','#431e14'),'#c3874c',3);
 c.save();c.clip();
 for(let j=0;j<1500;j++){
   const x=r()*700,y=r()*774,dx=r()*5;
   etch(c,x,y,x+dx,y+180*r(),r()>.5?'#fabb7a33':'#22100d33',r()*1.65);
 }
 c.restore();
 enamel(c,14,23,672,732,15,null,'#f49f6255',2);
 c.save();c.shadowColor='#160c0980';c.shadowBlur=16;c.shadowOffsetY=6;
 enamel(c,36,45,636,695,2,'#d9c69e','#382821');c.restore();
 polygon2(c,'#efe6ce',30,55,656,40,674,722,41,740);
 c.save();c.shadowBlur=5;c.shadowColor='#38211599';
 enamel(c,32,41,636,694,2,brass(c,24,38,654,630,'#f4e7c9','#fff8e2','#faf0da','#f5e8c9'),'#9a8661');c.restore();
 c.save();c.beginPath();c.rect(32,41,636,694);c.clip();
 noiseInk(c,690,747,r,.066,.036);
 for(let i=0;i<162;i++){
   let x=r()*650,y=r()*708;
   etch(c,x,y,x+6*r(),y+r()*6,'#40231e1c',.55);
 }
 c.restore();
 springClip(c);
}
// Keep the most expensive mistake and the closest stop visible even on the
// longest route. The complete dated log remains available beside the card.
function reportRemarks(){
 const lines=[];
 const near=S.stopLog.filter(s=>s.off!=null&&!s.corrected&&!s.blocked&&!s.beyond).sort((a,b)=>Math.abs(a.off)-Math.abs(b.off))[0];
 const long=S.stopLog.filter(s=>s.off!=null&&!s.blocked&&s.beyond>0).sort((a,b)=>b.beyond-a.beyond)[0];
 const late=long?stopName(long.label)+'  '+long.grade+'  '+overrunText(long.beyond)+'.':'';
 const blocked=S.stopLog.find(n=>n.blocked),fix=S.stopLog.find(n=>n.corrected);
 const specific=blocked?stopName(blocked.label)+' · Blocking the crosswalk.':
    fix?stopName(fix.label)+' · '+fix.grade+', corrected. First stop counts.':'';
 const worst=S.notes.filter(n=>n.delta<0).sort((a,b)=>a.delta-b.delta)[0];
 const off=n=>Math.abs(n)<.05?'on the mark':(n>=0?'+':'')+n.toFixed(1)+' m';
 const marks=near?'Best stop at '+stopName(near.label)+'  '+off(near.off)+'.':'';
 const snag=S.failCode==='snag'?LETGO.find(drop=>S.fail.includes(drop.label)):null;
 const reasons={
   red:['Ran the red light at '+S.roadLog.at(-1)?.name+'.', 'Hold before the white line until green.'],
   snag:[snag?'Held the rope at '+snag.label+'.':'Held the rope past LET GO.', 'Open the grip fully before the red paint.'],
   rollback:['Car rolled back down the hill.', 'Hold the wheel brake until the rope bites.'],
   runaway:['Over 20 mph on the hill.', 'Let the rope govern. Brake early.']
 };
 if(S.fail){
   const reason=reasons[S.failCode];
   return [S.failCode==='snag'&&S.fail.includes('California')?'Snagged the California rope.':reason?.[0]||S.fail,reason?.[1]||'Come back for another run.',specific||late||marks||'Wait for two bells before you pull.'];
 }
 const roadFault=S.roadLog.find(e=>e.penalty);
 if(roadFault)lines.push(roadFault.kind==='signal'?'Red at '+roadFault.name+'. Stop before the line.':
    roadFault.kind==='crossing'?'Yield to the California car before LET GO.':
    roadFault.kind==='flag'?roadFault.reason+'.':roadFault.grade==='F'?'Contact. Open the grip earlier.':'Leave more room behind the '+roadFault.label.toLowerCase()+'.');
 else if(L.id==='L6'&&S.roadLog.length>1){
    const last=S.roadLog.at(-1);
    lines.push(last.reason.includes('gong')?'Good eyes. The gong cleared the track.':'Good eyes. Plenty of room behind the '+last.label.toLowerCase()+'.');
 }
 if(specific)lines.push(specific);
 if(S.missed)lines.push(S.missed+' required stop'+(S.missed>1?'s':'')+' missed. Make a full stop.');
 else if(L.date&&near)lines.push('Chestnut  '+(near.off<0?'−':'+')+Math.abs(near.off).toFixed(2)+' m from the mark.');
 else if(marks)lines.push(marks);
 if(late)lines.push(late);
 if(worst&&worst.code!=='crosswalk'&&!(roadFault&&worst.code===roadFault.kind)&&!(worst.code==='mark'&&(S.missed||late||specific))){
   const braking=worst.text.startsWith('Rough stop');
   const shorter={lurch:braking?'Rough stop. Ease onto that pedal.':'Rough pull. Let the grip slip a beat.',
     schedule:'Late on the sheet. Watch that clock.',downhill:'Set the brake earlier on the descent.',burn:'Too much slip. Pull tight when you lock.',
     push:'Coast a little longer before braking.',early:'Wait for my second bell before you pull.',
     dropgrade:'Keep your grip until the hill levels out.',
     dip:'Come to rest before you take the rope.'};
   if(worst.code==='precision')lines.push(Math.abs(near.off)<.23?'Close enough to step off dry.':near.off<0?'Give it a hair longer before you brake.':'Start braking a little sooner.');
   else lines.push(shorter[worst.code]||worst.text);
 }else if(late&&!S.missed)lines.push('Start braking a little earlier.');
 else if(S.lurches===0&&!S.missed&&!roadFault&&L.id!=='L6')lines.push('Smooth start. Nobody spilled a drop.');
 if(passedRun()){
   if(L.id==='EX')lines.push('You’ve earned that first shift.');
   else if(L.id==='SHIFT')lines.push(S.shift.served===5?'All five calls. See you on the line.':'See you out on the line.');
   else if(L.id==='L4')lines.push('You had that hill in hand.');
   else if(S.lurches)lines.push('You’ll feel it sooner on the next run.');
   else if(S.gpa>=3.7)lines.push('Good hands. Keep them that way.');
   else lines.push('That’ll do. Let’s work on the stops.');
 }else lines.push('Back on the platform. We’ll try again.');
 return lines.slice(0,3);
}
function classTitle(l){
 return l.id.startsWith('L')?'LESSON '+l.n+'   /   '+l.title.toUpperCase():l.title.toUpperCase();
}
function drawReport(canvas,pass){
 const r=rand(679+Math.round(S.t));canvas.width=1400;canvas.height=1548;
 const c=canvas.getContext('2d');c.scale(2,2);
 const rule='#375153',blue='#173e5a',burgundy='#7c241f',grey='#546868';
 boardBacking(c,r);
 seal(c,110,127,.91,burgundy,'#fff3d9');
 letter(c,'GRIP SCHOOL',172,135,49,burgundy,384,'left',SLAB);
 letter(c,'POWELL & HYDE STS.    ·    SAN FRANCISCO',175,160,15,rule,408);
 letter(c,'CAR',627,108,14,rule,65,'right');letter(c,'27',627,142,33,rule,68,'right',SLAB);
 etch(c,69,182,630,182,burgundy,3);etch(c,69,187,630,187,burgundy);
 letter(c,classTitle(L),70,217,23,rule,S.resumed?156:532,'left',SLAB);
 if(S.resumed){
    etch(c,234,201,234,218,grey,1.2);
    letter(c,'RESUMED',249,216,17,blue,126,'left',SLAB);
 }
 const grade=S.fail?'F':S.lessonGrade;
 letter(c,grade,69,313,98,pass?blue:burgundy,146,'left',SLAB);
 letter(c,gpaText(S.gpa),282,284,39,rule,114,'center',SLAB);
 letter(c,'STOP GPA',282,310,15,rule,110,'center');
 rubberStamp(c,pass,r);
 etch(c,69,337,630,337,rule,1.6);etch(c,69,414,630,414,rule,1.6);
 const stats=[['TIME',fmt(S.t)],['STOPS',S.stopsMade+' / '+L.stops.length],['LURCHES',S.lurches],['TOP MPH',(S.maxV*2.23694).toFixed(1)]];
 stats.forEach(([label,count],i)=>{
   const x=139+i*140;
   letter(c,label,x,361,15,grey,113,'center');
   letter(c,count,x,397,30,rule,118,'center',SLAB);
   if(i>0)etch(c,x-70,348,x-70,404,'#839185',.9);
 });
 const road=S.roadLog,rows=S.gradeTrail.length>13?2:1;
 const cell=Math.min(58,458/Math.max(1,Math.ceil(S.gradeTrail.length/rows)));
 const count=Math.ceil(S.gradeTrail.length/rows);
 letter(c,'MARKS',71,road.length?442:450,16,grey,81);
 if(!count)letter(c,road.length?'No passenger stops yet':'No stops graded',170,road.length?442:450,19,grey,392);
 S.gradeTrail.forEach((grade,i)=>{
   const x=170+cell*(i%count+.5),y=rows===1?(road.length?444:452):436+Math.floor(i/count)*24;
   letter(c,grade,x,y,rows===1?25:19,grade==='F'||grade==='D'?burgundy:blue,cell-3,'center',SLAB);
 });
 const roadRows=Math.ceil(road.length/5);
 const bottom=road.length?(rows===1?493:508)+Math.max(0,roadRows-1)*21:rows===1?471:480;
 if(road.length){
    const top=bottom-14-(roadRows-1)*21,across=Math.ceil(road.length/roadRows),span=463/across;
    etch(c,70,top-24,630,top-24,'#80938999');
    letter(c,'ROAD',71,top,16,grey,84);
    road.forEach((n,i)=>{
       const x=167+span*(i%across),y=top+21*Math.floor(i/across);
       if(i%across)etch(c,x-6,y-17,x-6,y+2,'#87928291');
       const ink=n.penalty?burgundy:blue;
       if(road.length<=2){
          const label=n.label.toUpperCase()+(n.grade?'   '+n.grade:'   CLEAR');
          letter(c,label,x+2,y,17,ink,span-13);
          letter(c,n.name,x+155,y,15,grey,span-164);
       }else{
          // Wrap longer shifts before the type labels become illegible.
          // Draw the tick in ink so it also prints without a symbol font.
          const dx=x+span-21;
          letter(c,n.label,x+(span-34)*.5,y,16,ink,span-39,'center');
          if(n.grade)letter(c,n.grade,dx,y,19,ink,17,'center',SLAB);
          else{
             etch(c,dx-7,y-6,dx-2,y-1,'#146047',3.1);
             etch(c,dx-3,y-1,dx+7,y-14,'#146047',3.1);
          }
       }
    });
 }
 etch(c,69,bottom,630,bottom,rule,1.6);
 letter(c,'INSTRUCTOR’S NOTES',71,bottom+28,18,burgundy,321,'left',SLAB);
 const status=S.fail?'AUTOMATIC FAIL':S.shift?S.shift.onTime+'/'+L.stops.length+' ON TIME':L.book?'RULEBOOK':weather==='fog'?'WET RAILS':'GOLDEN HOUR';
 letter(c,status,630,bottom+27,15,S.fail?burgundy:grey,228,'right');
 const remarks=reportRemarks();
 for(let i=0;i<3;i++){
    const y=road.length?bottom+(roadRows>1?52+i*28:60+i*32):bottom+64+i*38;
    etch(c,69,y+7,631,y+7,'#749391a1',1.2);
    c.save();c.translate(79+r()*5,y);c.rotate((r()-.65)*.013);
    letter(c,remarks[i]||'',0,0,28,i===0&&S.fail?burgundy:blue,544,'left',NOTES);
    c.strokeStyle=c.fillStyle;c.lineWidth=.64;c.strokeText(remarks[i]||'',0,0,544);
    c.restore();
 }
 c.save();c.translate(393,roadRows>1?679:road.length?670:665);c.rotate(-.061);letter(c,'Lou Moreno',0,0,40,blue,230,'left',NOTES);
 c.beginPath();c.moveTo(-11,7);c.bezierCurveTo(92,-9,240,9,213,7);c.strokeStyle=blue;c.lineWidth=1.6;c.stroke();c.restore();
 letter(c,'CONDUCTOR   /   25 YEARS',629,695,14,grey,251,'right');
 letter(c,L.date||'OUTBOUND',70,661,17,rule,282,'left',SLAB);
 letter(c,L.book?'RULEBOOK   ·   GRIP SCHOOL':'FIELD REPORT   /   27',70,689,14,grey,267);
 etch(c,69,710,630,710,burgundy,1);
}
