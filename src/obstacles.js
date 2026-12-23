// Reuse the coffee roaster's van, wheels and driver from the normal traffic
// pools. The bodywork, lift, dolly and flashing lights belong to one delivery.
function deliveryBody(){
 const body=group(roadPopulation),b=new Batch(),f=new Frame(b,[0,0,0]);
 const silver='#b4bdbd',rim='#595f60',cream='#ece8d5',iron='#272e32',teal='#216461';
 body.name='Double-parked coffee delivery';
 f.box(0,1.829,1.077,2.19,2.284,3.62,cream);
 f.box(0,.683,1.09,2.249,.193,3.71,iron);
 f.box(0,2.98,1.069,2.27,.093,3.736,silver);
 f.box(0,1.777,2.894,2.23,2.16,.09,rim);
 f.box(0,1.767,2.947,1.937,2.063,.042,cream);
 for(let side of [-1,1]){
    for(let a of [1.134,.82])f.rod([side*.57,.22,a+1.67],[side*.57,.61,a+1.67],.05,iron);
    f.box(side*1.064,1.76,2.953,.115,2.217,.125,silver);
    f.box(side*.974,1.48,3.012,.028,1.474,.035,iron);
    for(let zz of [-.68,2.838])f.box(side*1.096,1.831,zz,.054,2.182,.082,silver);
    for(let y of [.831,2.863])f.box(side*1.112,y,1.12,.045,.091,3.627,silver);
    for(let j=0;j<12;j++)f.box(side*1.105,1.726,-.57+j*.293,.019,1.987,.031,'#dad9cb');
    const wall=f.child(side*1.134,1.94,1.06,side*PI/2);
    wall.face(0,0,0,2.79,1.257,WHITE,'vanMark');
    wall.face(0,-.76,0,3.561,.183,teal);
    for(let j=0;j<4;j++)wall.box(.93*j-1.41,-1.02,.006,.34,.058,.032,'#c64128');
    for(let y of [1.112,1.782,2.543]){
       f.box(side*.925,y,3.002,.156,.071,.048,silver);
       f.rod([side*.968,y-.059,3.041],[side*.968,y+.059,3.041],.023,rim,7);
    }
    f.box(side*.871,.611,2.995,.399,.227,.13,iron);
    f.box(side*.94,.617,3.067,.161,.151,.051,'#ed3e21');
    f.box(side*.77,.617,3.071,.15,.138,.05,'#ffaf22');
 }
 for(let i=0;i<12;i++)f.box(0,.846+i*.168,2.974,1.91,.014,.014,'#b6b7ad');
 f.face(0,2.27,3.004,1.61,.744,WHITE,'vanMark');
 f.box(0,1.691,2.997,1.897,.142,.041,teal);
 f.box(0,.432,3.011,2.273,.109,.271,iron);
 f.box(0,.477,3.017,2.216,.05,.281,silver);
 f.box(.626,1.091,3.032,.412,.178,.056,iron);
 f.face(.626,1.091,3.063,.386,.164,WHITE,'motorPlate10');
 for(let j=-2;j<=2;j++)f.box(j*.377,2.912,2.987,.105,.053,.054,'#a64923');
 b.mesh(body,worldMaterial);
 const lights=new Batch(),p=new Frame(lights,[0,0,0]);
 for(const q of [-1,1]){
    p.box(q*.768,.619,3.102,.166,.142,.017,WHITE);
    p.box(q*1.069,2.736,3.042,.107,.187,.042,WHITE);
 }
 const flashers=lights.mesh(body,new THREE.MeshBasicMaterial({color:'#ffe381',toneMapped:false,fog:false}),false,false);
 for(const q of [-1,1])for(const [x,y] of [[.768,.618],[1.064,2.742]]){
    const glint=new THREE.Mesh(new THREE.PlaneGeometry(1.22,1.22),new THREE.MeshBasicMaterial({
        color:'#ff9e16',fog:false,map:signalGlass,depthWrite:false,transparent:true,toneMapped:false,blending:THREE.AdditiveBlending}));
    glint.position.set(q*x,y,3.154);glint.renderOrder=16;flashers.add(glint);
 }
 // The driver secures the load on the rear lift before getting back in.
 const lift=group(body,-.56,0,3.39),boxes=new Batch(),d=new Frame(boxes,[0,0,0]);
 d.box(0,.079,-.01,1.331,.084,.623,rim);
 for(let j=0;j<9;j++)d.box(-.615+j*.153,.081,.311,.131,.081,.025,j%2?'#ffb839':iron);
 d.box(0,.174,-.052,.525,.041,.382,silver);
 for(let q of [-1,1]){
    d.rod([q*.18,.173,.175],[q*.18,1.271,.175],.023,'#b32720',10,.02,true);
    d.rod([q*.18,1.24,.175],[q*.18,1.324,.296],.023,iron,8,.026,true);
    const x=q*.226;
    d.rod([x-.043,.239,.131],[x+.043,.239,.131],.119,iron,16,.119,true);
    d.rod([x-.046,.239,.131],[x+.046,.239,.131],.067,silver,12,.067,true);
 }
 for(const y of [.39,.73,1.08,1.25])d.box(0,y,.173,.374,.04,.034,'#ad3927');
 for(let j=0;j<3;j++){
    const y=.351+j*.29,w=j===2?.41:.527;
    d.box(0,y,-.026,w,.286,.356,['#aa713f','#c18855','#d19559'][j]);
    d.box(0,y,.155,.073,.287,.014,'#deae72');
    d.box(0,y+.146,-.023,.073,.005,.378,'#ddac75');
    d.face(-.114,y+.014,.156,.133,.09,'#fff6dc');
    for(let k=0;k<6;k++)d.box(-.163+k*.017,y+.017,.159,.004+.003*(k%3),.057,.004,iron);
 }
 boxes.mesh(lift,worldMaterial);
 return {body,lift,flashers};
}
// All clocks are derived from recorded simulation timestamps. A paused
// replay or a seek back through a wave should give the same footfalls.
function obstaclePose(e,t){
 const age=e.moveAt==null?-1:t-e.moveAt;
 if(e.kind==='tourist'){
    const turn=smooth((age-.076)/.36),{leave,x,advance}=touristPath(e,t);
    return {actor:'rosa',x,s:e.s+.266+advance,
       yaw:-.043+turn*1.706,walk:clamp(leave*(1-leave)*7.6),
       showPhone:1-smooth((age+.047)/.389),wave:0,age};
 }
 const walk=smooth((age-.827)/2.171),enter=smooth((age-2.741)/.513);
 const {advance,x,yaw}=truckPath(e,t),s=e.s+3.732+advance;
 const lift=smooth((age-.649)/1.267);
 const wave=smooth(age/.193)*(1-smooth((age-.633)/.278));
 const swing=smooth((age-.565)/.65);
 return {actor:'caleb',s:e.s+.212+walk*4.558,x:-.351-.472*swing+enter*1.253,
    yaw:.87-.821*smooth(age/.225)-3.191*swing-enter*1.56,
    walk:clamp(walk*(1-walk)*7.8+enter*(1-enter)*3.7),showPhone:0,wave,age,
    load:1-smooth((age-.484)/.349),cab:age>=3.149,
    truck:{s,x,yaw,lift,advance}};
}
let deliveryRig=null;
function truckPosition(e,pose,t,front){
 const rig=deliveryRig??=deliveryBody(),{body,lift,flashers}=rig;
 const {s,x,yaw,lift:height,advance}=pose.truck;
 const p=P(s),th=p.th+yaw,pitch=Math.atan(p.g)*Math.cos(yaw);
 const pos=offsetPoint(s,x,.019);
 body.visible=true;body.position.fromArray(pos);
 body.rotation.set(pitch,th,0,'YXZ');
 lift.position.y=height*.61+.021*(1-height)*Math.cos(t*1.72);
 flashers.visible=roadView(e,t).flash;
 const lampScale=1+1.17*smooth((s-front-20)/61);
 for(const lens of flashers.children)lens.scale.setScalar(lampScale);
 carPlace({kind:pose.cab?'delivery':'park',id:10,sign:-1,s:e.s},0,t,null,
    {pos,yaw:th+PI,pitch:-pitch,x:advance-e.s*.471*.363});
}

// The sidewalk cast already has a phone prop, a posed wrist and a photo
// clip. Keep an independent pair of the 3,400-triangle bodies so scrubbing
// can't borrow a pedestrian's pose or interrupt a boarding animation.
const roadWalkers=new Map();
function hazardWalker(id){
 const model=stageCompany.get(id)?.[2];
 let a=roadWalkers.get(id);
 if(a&&(!model||a.asset))return a;
 if(a)a.mesh.visible=false;
 if(model){
    a=instantiateActor(model);a.motion=footwayMotion(a);
    roadPopulation.add(a.mesh);
    a.mesh.traverse(m=>{if(m.isSkinnedMesh)m.castShadow=true;});
 }else{
    a=newActor(roadPopulation,id==='rosa'?15:6,true);
    if(id==='rosa'){
       a.phone=new THREE.Mesh(phoneMesh,worldMaterial);
       a.mesh.add(a.phone);
    }
 }
 roadWalkers.set(id,a);
 return a;
}
// Solve a driver's reach from the current elbow and wrist. This only changes
// the two arm rotations, keeping the authored proportions and walking gait.
function streetReach(actor,side,point,bend,weight){
 if(!weight)return;
 const bones=actor.bones;
 const upper=bones['upperarm_'+side],lower=bones['lowerarm_'+side],hand=bones['hand_'+side];
 const get=bone=>bone.getWorldPosition(new THREE.Vector3());
 const start=get(upper),fore=get(lower),wrist=get(hand);
 const arm=fore.distanceTo(start),dist=wrist.distanceTo(fore);
 const along=point.clone().sub(start),d=clamp(along.length(),Math.abs(arm-dist)+.001,arm+dist-.001);
 along.normalize();
 const projection=(arm*arm-dist*dist+d*d)/(2*d);
 const elbow=along.clone().multiplyScalar(projection).add(start)
    .addScaledVector(bend.addScaledVector(along,-bend.dot(along)).normalize(),Math.sqrt(Math.max(0,arm*arm-projection*projection)));
 function aim(base,tip,target){
    const origin=get(base),parent=base.parent.getWorldQuaternion(new THREE.Quaternion());
    const turn=new THREE.Quaternion().setFromUnitVectors(get(tip).sub(origin).normalize(),target.clone().sub(origin).normalize());
    const q=turn.multiply(base.getWorldQuaternion(new THREE.Quaternion())).premultiply(parent.invert());
    actor.edits.push([base,base.quaternion.clone()]);
    base.quaternion.slerp(q,weight);base.updateWorldMatrix(false,true);
 }
 aim(upper,lower,elbow);
 aim(lower,hand,point);
}
function positionWalker(e,p,t){
 if(p.cab)return;
 const a=hazardWalker(p.actor),mesh=a.mesh,r=P(p.s),yaw=r.th+p.yaw;
 const curb=widths(p.s)[1];
 mesh.visible=true;
 mesh.position.fromArray(offsetPoint(p.s,p.x,.028+(p.lift||0)+.15*smooth((p.x-curb+.08)/.23)));
 const photo=p.showPhone,driver=p.actor==='caleb';
 if(a.asset){
    if(a.edits)for(const [joint,rest] of a.edits)joint.quaternion.copy(rest);
    a.edits=[];
    a.motion.clear();
    sampleActor(a,'idle_stand',t,'photo',2.037+.26*Math.sin(t*1.52),photo);
    const path={rate:driver?1.83:1.79,phase:1.635,weight:p.walk,heading:r.th,rise:r.g};
    const clock=p.age<0?0:p.age;
    a.motion.follow(clock,path,yaw+PI,1);
    mesh.rotation.set(0,yaw+PI,0);
    mesh.updateWorldMatrix(true,true);
    const local=(x,y,z)=>new THREE.Vector3(x,y,z).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);
    if(driver||p.wave>0){
       if(p.wave>0){
          const angle=Math.cos(p.age*17.28);
          streetReach(a,'r',local(-.4+.13*angle,1.854+.03*angle,.165).add(mesh.position),local(-1,-1,-.35),p.wave);
       }
       if(driver){
          const handle=deliveryRig.lift.localToWorld(new THREE.Vector3(-.18,1.296,.317));
          streetReach(a,'l',handle,local(.4,-1,-.2),p.load);
       }
    }else if(photo>.001&&a.bones.phone){
       // Raise the existing phone to the eye line. Hold the wrist still while
       // aiming it so that the plate on the back stays square to the cab.
       const hand=a.bones.hand_r,rotation=hand.getWorldQuaternion(new THREE.Quaternion());
       streetReach(a,'r',local(-.123,1.494+.008*Math.sin(t*1.47),.272).add(mesh.position),local(-.9,-.8,-.25),photo);
       a.edits.push([hand,hand.quaternion.clone()]);
       hand.quaternion.copy(hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(rotation));
       hand.updateWorldMatrix(false,true);
       const handset=a.bones.phone.getWorldPosition(new THREE.Vector3());
       streetReach(a,'l',handset.add(local(.08,-.091,0)),local(.32,-1,-.2),photo);
    }
 }else{
    mesh.rotation.y=yaw;
    const wave=[-.408+.171*Math.cos(p.age*16),1.884,.11];
    const arms=driver||p.wave>0?[p.wave>.25?wave:null,p.load?[.24,1.248,.3]:null]:
       photo>.38?[[-.091,1.501,.257],[.091,1.501,.257]]:[];
    pose(a,{t,walk:p.walk,stride:t*9.32,glance:-.27*Math.sin(yaw-r.th),hold:arms});
    if(a.phone)a.phone.visible=photo>.38;
 }
 roadDummy.position.copy(mesh.position);roadDummy.position.y+=.028;
 roadDummy.rotation.set(Math.atan(r.g),r.th,0,'YXZ');roadDummy.updateMatrix();
 pedestrianShades.setMatrixAt(pedestrianShades.count++,roadDummy.matrix);
}
function updateObstructions(events,front,t){
 hideServiceProps();
 if(deliveryRig)deliveryRig.body.visible=false;
 for(const a of roadWalkers.values())a.mesh.visible=false;
 if(!events)return;
 for(const e of events){
    if(e.kind==='signal'||!(t>=e.seenAt)||e.s<front-29||e.s>front+103)continue;
    if(e.kind==='flag'){wavingRider(e,t);continue;}
    if(!canHurry(e)){serviceEncounter(e,t);continue;}
    const p=obstaclePose(e,t);
    if(p.truck)truckPosition(e,p,t,front);
    positionWalker(e,p,t);
 }
}
