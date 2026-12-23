// Each riding place has a side, its distance from the centre and a post to hold.
// Outboard standees face inward. The open seats face the street.
const places=[
 [1,-3.521,'seat'],[-1,-.591,'seat'],[-1,-3.502,'seat'],
 [1,-.582,'stand',-.195],[-1,-2.351,'stand',-2.682],
 [1,-2.364,'seat'],[-1,.306,'inside'],
 [1,-1.176,'stand',-1.443],[-1,-1.755,'seat'],
 [1,1.186,'inside'],[-1,-2.94,'stand',-2.682],
 [1,-1.77,'seat'],[-1,1.736,'inside'],[1,-2.956,'stand',-2.682],
 [1,2.532,'inside'],[-1,-1.157,'stand',-1.443],
 [-1,2.53,'inside'],[1,.335,'inside'],[-1,.975,'inside'],[1,1.862,'inside']
];
const occupants={L1:2,L2:4,L3:7,L4:10,L5:12,L6:13,EX:15,SHIFT:20,DAILY:11};
const veteran=newActor(body,0,false,true),trainee=newActor(body,1,false,true);
const onRing=new THREE.Quaternion().setFromAxisAngle(v3(0,1,0),-.764);
const relaxedFingers=new THREE.Quaternion().setFromAxisAngle(v3(1,0,0),PI);
for(let i=0;i<places.length;i++){
 const a=newActor(body,i+2,places[i][2]==='inside');
 riders.push(a);
}
function placeCrew(t,kick){
 const dt=t-(S?.pulseAt??-23);
 const waiting=S?.state==='boarding'?clamp(1.39-S.boardT*1.41):0;
 const pull=Math.max(waiting,dt<.353?clamp(dt/.115):clamp(1-(dt-.353)/.528));
 const signal=smooth(pull);
 const swing=dt>=0&&dt<.283?-Math.sin(PI*dt/.283)*.086:0;
 const inspect=S?.state==='boarding'?Math.sin((S.boardDur-S.boardT)*2.85)*.747:0;
 veteran.mesh.position.set(.157,.72,3.598);veteran.mesh.rotation.y=.764;
 if(carriage){
    coachPoint(carriage.nodes.spot_conductor,veteran.mesh.position);
    veteran.mesh.quaternion.copy(carriage.nodes.spot_conductor.quaternion);
 }
 const vs=veteran.scale,cv=Math.cos(.764),sv=Math.sin(.764);
 const hook=[(.322*cv-.027*sv)/vs,(2.612+swing-.065-.72)/vs,(.322*sv+.027*cv)/vs];
 if(carriage){
    const pt=coachPoint(carriage.nodes.signal_ring).sub(veteran.mesh.position).applyAxisAngle(boneDown,.764);
    hook[0]=pt.x/vs;hook[1]=(pt.y-.04)/vs;hook[2]=pt.z/vs;
 }
 pose(veteran,{t,stance:.192,list:kick*.64,glance:.449*Math.sin(t*.54)-.074+inspect,twist:-.181+inspect*.227,
      hold:[[-.144,1.175,.282],[mix(.123,hook[0],signal),mix(1.122,hook[1],signal),mix(.254,hook[2],signal)]]});
 veteran.joints[HAND+1].quaternion.multiply(relaxedFingers).slerp(onRing,signal);
 fareBook.position.set(.319,1.883,3.861);
 fareBook.rotation.set(-.53,.734,.044);
 rearPull.position.y=2.612+swing;
 trainee.mesh.visible=!!tripod&&!['controls','grip-detail','hyde-crest-cab'].includes(tripod.name);
 if(!trainee.mesh.visible)return;
 if(carriage){
   const n=carriage.nodes;
   const feet=coachPoint(n.spot_gripman_feet);
   const p=S?.grip||0,lean=.204+.498*(1-p)-kick*.088;
   // Follow the rod instead of reaching through it. The trailing foot can
   // advance while the braking boot stays planted on the pedal.
   const right=coachPoint(n.hand_grip_R);
   feet.z=Math.min(feet.z-.295,right.z+.538+trainee.scale*shoulderY*Math.sin(lean));
   trainee.mesh.position.copy(feet);trainee.mesh.rotation.y=PI;
   const sz=trainee.scale;
   const at=node=>coachPoint(node).sub(feet).applyAxisAngle(boneDown,PI).divideScalar(sz).toArray();
   const pedal=at(n.foot_wheel);
   const pitch=.43*(S?.wheel||0);
   pedal[1]+=.078*Math.cos(pitch)+.098*Math.sin(pitch);
   pedal[2]+=.078*Math.sin(pitch)-.098*Math.cos(pitch);
   pose(trainee,{t,lean,nod:-.105,drop:.052,
      hold:[at(n.hand_grip_R),at(n.hand_grip_L)],foot:[pedal,[.152,.079,-.187]]});
   trainee.joints[HAND].rotation.x=trainee.joints[HAND+1].rotation.x=.437-.95*p;
   trainee.joints[SHOE].rotation.set(pitch,0,0);
   return;
 }
 const g=gripPivot.rotation.x,sz=trainee.scale;
 const grip=g/.362,w=S?.wheel||0;
 const baseZ=-2.272+.123*grip;
 trainee.mesh.position.set(0,.775,baseZ);trainee.mesh.rotation.y=PI;
 const at=(x,y,z)=>[-x/sz,(y-.775)/sz,(baseZ-z)/sz];
 const hand=at(-.104,.692+1.28*Math.cos(g),-2.937+1.28*Math.sin(g));
 const right=at(.104,.692+1.28*Math.cos(g),-2.937+1.28*Math.sin(g));
 // Anchor the ball of the boot to the moving pad. Solve for the ankle
 // after accounting for shoe thickness, size and the pedal's pivot.
 const theta=.473*w,sn=Math.sin(theta),cs=Math.cos(theta);
 const dy=.216+sz*.078,dz=-.248+sz*.094;
 const ankle=at(.234,.754+dy*cs+dz*sn,-2.275-dy*sn+dz*cs);
 pose(trainee,{t,lean:.117+(1-grip)*.211-.15*kick,nod:-.098,
      twist:.074*grip-.042,drop:.027+.016*w,
      hold:[right,hand],foot:[ankle,at(-.151,.775+sz*.078,-2.086)]});
 trainee.joints[HAND].rotation.set(-g,0,0);
 trainee.joints[HAND+1].rotation.set(-g,0,0);
 trainee.joints[SHOE].rotation.set(theta,0,0);
}
function ride(a,index,t,kick,bend){
 const [q,z,post,at,realX,realY]=places[index],sz=a.scale,inside=post==='inside',seat=post!=='stand',side=seat&&!inside?q:-q;
 const bob=Math.sin(t*1.53+index*1.43),glance=Math.sin(t*.338+index*3.72);
 const sway=kick*(.826+.045*(index%6))+bob*.012;
 const x=q*(realX??(inside?.765:seat?(index===2?.881:.83):1.308));
 a.mesh.position.set(x,seat?(realY??(inside?1.122:1.144))-sz*(hipY-.088):(realY??.39),z);
 a.mesh.rotation.y=side*PI*.5;
 const hold=[],foot=[];
 if(seat){
    const read=index%4;
    if(read===1)hold.push([-.052,.988,.214],[-.009,1.031,.21]);
    if(read===0)hold.push([-.124,.983,.273],[.059,1.036,.208]);
    if(read===2)hold.push([-.198,1.004,.209],[.165,.942,.289]);
 }
 if(!seat){
     foot.push([-.135,.081,.146/sz],[.146,.081,.136/sz]);
     const dx=(at-z)*q/sz;
     const anchor=carriage?.nodes[contacts27[index]]?.userData.handhold;
     hold[dx>0?1:0]=anchor?[dx,(anchor[1]+coachOffset.y-a.mesh.position.y)/sz,(x-anchor[0])*q/sz]:[dx,1.476+.159*Math.sin(2.23*index+.77),.211/sz];
     hold[dx>0?0:1]=[-.077*Math.sign(dx),1.064,.205];
 }
 pose(a,{t,seat:seat?1:0,list:sway*side,hold,foot,drop:seat?0:.027,lean:seat?.036+bend*side:.054+bend*side,stance:seat?.104:.157,
     glance:clamp(glance*.682+(seat?.371:.627)*side,-1.02,1.02),nod:bob*.057+.025,twist:glance*(seat?.121:.144)});
}
function updatePassengers(t){
 const count=occupants[L?.id]??5;
 const acc=clamp((S?.aS||0)*.101,-.331,.331);
 const s=S?.s??ST.Lombard;
 const bend=clamp((P(s+1).th-P(s-1).th)*(S?.v||0)**2*.028,-.16,.16);
 for(let i=0;i<riders.length;i++){
    const a=riders[i];a.mesh.visible=i<count;
    if(a.mesh.visible)ride(a,i,t,acc,bend);
 }
 exchangePassengers(t,acc,bend);
 placeCrew(t,acc);
 for(let j=0;j<2;j++){
    const ring=pullRings[j];
    ring.rotation.set(-acc*.913-car.rotation.x+Math.sin(6.73*t+j*.491)*.024,0,-bend*.46);
 }
}

// A standing exchange on the right of the car. Boarding happens on the same clock
// as the conductor's clearance, so pausing does not let anyone walk through a pole.
const spareRiders=[newActor(body,22),newActor(body,23)];
const turnOver=[0,5];
const laneGap=.352;
const footShade=new THREE.PlaneGeometry(1.02,.79);
const footprints=Array.from({length:12},()=>{
  const pad=new THREE.Mesh(footShade,contactMaterial);
  pad.rotation.x=-PI*.5;body.add(pad);return pad;
});
function groundAt(z){
 return (P(S.s-CAR_HALF-z).y+.043-car.position.y+Math.sin(car.rotation.x)*z)/Math.cos(car.rotation.x);
}
function contactAt(actor,index){
 const p=actor.mesh.position,pad=footprints[index];
 pad.visible=actor.mesh.visible&&p.x>1.47;
 if(!pad.visible)return;
 pad.position.set(p.x,groundAt(p.z)+(p.x<2.02?.034:0),p.z);
 pad.scale.x=clamp((p.x-1.47)*6);
 const theta=actor.mesh.rotation.y,sn=Math.sin(theta),cs=Math.cos(theta);
 for(let j=0;j<2;j++){
    const ankle=actor.joints[SHOE+j].position,sz=actor.scale;
    const v=ankle.z+.039;
    const x=p.x+sz*(cs*ankle.x+sn*v),z=p.z+sz*(-sn*ankle.x+cs*v);
    const spot=footprints[4+2*index+j];
    const y=groundAt(z),above=p.y+(ankle.y-footY)*sz-y;
    if(x<1.41||above>.154)continue;
    spot.visible=true;spot.position.set(x,y+.031,z);
    spot.rotation.set(-PI*.5,theta,0,'YXZ');
    const pressure=clamp(1.03-above*5.48,.13,1);
    spot.scale.set(.373*pressure,.66*pressure,1);
 }
}
function ticketHolder(i,round){
 if(!round)return 2+turnOver[i];
 const profile=[22,23,15,11,8,20,4,17,18,14,5,12];
 return profile[((round-1)*2+i)%profile.length];
}
function stepDown(a,index,phase,t,incoming){
 const [,z]=places[index],sz=a.scale;
 // Reverse the movement for an incoming passenger. Turn around on the tread
 // rather than turning the body in midair.
 const stand=smooth(phase/.235),down=smooth((phase-.235)/.252),walk=clamp((phase-.487)/.513);
 const walkBlend=smooth(walk*5),bench=(places[index][5]??1.144)-sz*(hipY-.088);
 const dir=incoming?-1:1;
 const x=mix(places[index][4]??.83,1.201,stand)+.38*down+walk*1.972;
 const lift=mix(bench,.39,stand)-.342*down;
 const moving=walkBlend*smooth((1-walk)*9);
 const twist=incoming?-PI*smooth((phase-.109)/.36):-.34*down;
 // Four people use two boarding bays at rush hour. Shift sideways just
 // enough to pass an opposing shoulder without entering the adjacent bay.
 const dist=.082*down+(laneGap-.082)*smooth(walk/.379);
 a.mesh.position.set(x,mix(lift,groundAt(z+dir*dist)-.007,down),z+dir*dist);
 a.mesh.rotation.y=PI*.5+twist;
 const config={t,seat:1-stand,walk:moving,stride:dir*walk*10.691,nod:.217*down,glance:-dir*.19,lean:.31*Math.sin(stand*PI)+.163*Math.sin(down*PI)};
 if(walk>0){
    const busy=L.id==='SHIFT'||L.id==='EX';
    if(busy)config.hold=[[-.178,.914,.125+.065*Math.sin(config.stride)],[.178,.927,.145-.065*Math.sin(config.stride)]];
 }
 if(phase>.184&&phase<.487){
    const dy=.342/sz,dd=down*(1-down);
    config.foot=[[-.109,footY+dy*down,.012-.434*down],[.109,footY+dy*(1-down),.321*(1-down)]];
    config.drop=dd*.24;
    config.hold=[[-.257,1.014,.194],[.225,1.017,.237]];
 }
 pose(a,config);
}
function exchangePassengers(t,kick,bend){
 footprints.forEach(p=>p.visible=false);
 const round=S?.exchanges||0,board=S?.state==='boarding'&&S.exchangeNow;
 const p=board?clamp(1-S.boardT/S.boardDur):0;
 const stop=L?.stops[S?.stopIdx||0],gap=stop?stop.s-(S?.s||0):Infinity;
 const n=(L?.id==='EX'||L?.id==='SHIFT')?2:1;
 for(let i=0;i<2;i++){
    const out=spareRiders[i],idx=turnOver[i],a=riders[idx];
    out.mesh.visible=false;
    if(i>=n){if(a.id!==idx+2)dress(a,idx+2);continue;}
    const id=ticketHolder(i,round);
    if(id!==a.id){dress(a,id);ride(a,idx,t,kick,bend);}
    if(board){
       const prev=ticketHolder(i,round-1);
       if(out.id!==prev)dress(out,prev);
       const off=clamp((p-(n-1-i)*.061)/.757);
       out.mesh.visible=off<1;
       if(off<1)stepDown(out,idx,off,t,false);
       if(p<.95)stepDown(a,idx,clamp((.95-p)/.689),t,true);
       contactAt(a,i);contactAt(out,i+2);
    }else if(stop&&gap<55&&gap>-.5&&stop.kind!=='dip'&&stop.kind!=='end'&&S?.s>0){
       const next=ticketHolder(i,round+1);
       if(out.id!==next)dress(out,next);
       out.mesh.visible=true;
       // The passenger belongs to the street until the doors open.
       // Convert the complete position (including the slope under the
       // boots) to the moving car frame. Along-track distance alone
       // displaces them vertically by 8 cm while the trucks climb Pine.
       const foot=stop.s-CAR_HALF-places[idx][1]+laneGap;
       const target=P(foot);
       out.station=foot;
       out.mesh.position.fromArray(offsetPoint(foot,3.55,.008));
       body.worldToLocal(out.mesh.position);
       out.mesh.rotation.set(-car.rotation.x,target.th-car.rotation.y-PI*.5,0,'XYZ');
       contactAt(out,i);
       pose(out,{t,glance:-.29,twist:-.077,hold:[[-.041,1.04,.19],[.053,1.055,.199]]});
    }
 }
}
