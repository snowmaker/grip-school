const turnDuration=24.5;
const turnOn=2.6,turnOff=21.6,turnEase=.23;
function turnPosition(time){
 // Ease for 23 per cent of the trip, move at a steady walking pace, check the roll.
 const t=clamp((time-turnOn)/(turnOff-turnOn)),edge=turnEase;
 const u=t<edge?t*t/(2*edge):t>1-edge?1-edge-(1-t)**2/(2*edge):t-edge*.5;
 return PI*u/(1-edge);
}
// The animation follows distance, never the other way around. Velocity
// and acceleration use degrees and seconds. Three.js consumes radians.
const tablePace=11.5,alignPace=7.8,tableDrive=6,tableDrag=4.2;
const pinWindow=.06,greenWidth=5.6;
const coastAngle=speed=>speed*speed/(2*tableDrag);
function pushWindow(a){
 const angle=a.angle*180/PI;
 // Until the crew have slowed for alignment, show where the release
 // band will be at their final pace. On the last few feet a nudge can
 // give a shorter roll, so use the actual speed, including from rest.
 const start=180-coastAngle(angle<162?alignPace:a.speed);
 return {start:Math.max(0,start-pinWindow),end:Math.min(180,start+greenWidth),
    projected:angle+coastAngle(a.speed),angle};
}
function turnTime(angle){
 // Invert the original camera timing so pauses also stop the crew's feet.
 const x=angle/PI*(1-turnEase);
 const t=x<turnEase*.5?Math.sqrt(2*x*turnEase):
         x>1-1.5*turnEase?1-Math.sqrt(Math.max(0,2*(1-turnEase-x)*turnEase)):x+.5*turnEase;
 return mix(turnOn,turnOff,t);
}
function advanceTable(a,dt,pushing){
 if(a.locked||dt<=0)return;
 const degrees=a.angle*180/PI;
 if(pushing){
    a.prediction=null;
    a.started=true;
 }else if(a.speed>0&&a.prediction===null){
    a.prediction=degrees+coastAngle(a.speed);
 }
 // Use constant acceleration up to the walking speed, and integrate
 // only until the deck comes to rest. A stopped deck cannot drift.
 const cap=pushing?(degrees>=150?alignPace:tablePace):0;
 const rate=pushing?tableDrive:tableDrag;
 const ramp=Math.min(dt,Math.abs(cap-a.speed)/rate);
 const velocity=a.speed+Math.sign(cap-a.speed)*rate*ramp;
 const next=degrees+(a.speed+velocity)*.5*ramp+cap*(dt-ramp);
 a.speed=ramp<dt?cap:velocity;
 if(next>=180-pinWindow&&a.started){
    a.locked=true;a.angle=PI;a.time=turnOff;a.speed=0;
    const over=a.prediction===null?Infinity:Math.abs(a.prediction-180);
    a.grade=over<=.9?'A+':over<=3?'A':over<=greenWidth?'B':'C';
 }else if(next>degrees){
    a.angle=next*PI/180;a.time=turnTime(a.angle);
 }
}
