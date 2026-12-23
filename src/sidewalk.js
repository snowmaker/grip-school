// The package includes an idle_stand clip and a separate 3,400 triangle
// version of each passenger. Retarget that clip to the existing sidewalk
// paths. The car and the pedestrians share the meshes and the textures,
// but never a skeleton, animation clock or joint transforms.
const pedestrians=[],publicRigs=new Map(),publicUse=new Map();
const footwayCast=['priya','caleb','emi','darius','rosa','inez','jean','walt','maya'];
function footwayMotion(person){
 const b=person.bones,pelvis=b.pelvis,root=b.Root;
 if(!root||!pelvis)return null;
 const v=()=>new THREE.Vector3(),q=()=>new THREE.Quaternion();
 const yAxis=v().set(0,1,0),ground=v(),hips=v(),pos=v(),rootRest=v(),knee=v(),axis=v(),pole=v();
 const hipQ=q(),uphill=q(),upperQ=q(),lowerQ=q(),stepQ=q(),swing=q(),tmp=q();
 const edited=[b.head,pelvis],legs=[];
 for(const side of [-1,1]){
    const key=side<0?'_l':'_r';
    const thigh=b['thigh'+key],calf=b['calf'+key],foot=b['foot'+key],ankle=b['ball'+key],arm=b['upperarm'+key];
    if(!thigh||!calf||!foot||!arm)return null;
    const a=calf.position.length(),f=foot.position.length();
    // The ball marker sits about 36 mm above the tread. Keep each shoe's
    // individual distance to the ankle and modest natural toe-out.
    const sole=-ankle.position.y+Math.min(.039,(a+f)*.0472);
    legs.push({thigh,calf,foot,arm,sole,a,f,side,hip:v(),to:v(),shoe:q(),planted:false});
    edited.push(thigh,calf,foot,arm);
 }
 const rest=edited.map(q);
 let active=false;
 function clear(){
    if(!active)return;
    root.position.copy(rootRest);
    for(let j=0;j<edited.length;j++)edited[j].quaternion.copy(rest[j]);
    active=false;
 }
 function target(leg,u,step,weight,scale){
    const {side,thigh,hip,to,sole,shoe}=leg;
    const hold=.554,air=Math.max(0,(u-hold)/(1-hold));
    // During stance the foot moves backward in local space at precisely
    // the travel speed. A cubic swing matches both endpoint velocities.
    const z=step*(u-hold*.5-smooth(air))*weight/scale;
    const lift=weight*Math.sin(PI*air)**2;
    const toe=weight*.225*Math.sin(2*PI*air);
    leg.planted=air===0;
    hip.copy(thigh.position).applyQuaternion(hipQ).add(hips);
    const x=side*(.107-.024*weight);
    const off=z-.048*side*(1-weight);
    to.set(x,0,off).addScaledVector(ground,sole);
    to.y+=-(ground.x*x+ground.z*off)/ground.y+.123*lift;
    shoe.copy(uphill).multiply(tmp.setFromAxisAngle(yAxis,-side*(.122-.057*weight)));
    shoe.multiply(tmp.setFromAxisAngle(axis.set(1,0,0),-toe));
    return (z/step)*weight;
 }
 function plant(leg,lower){
    const {hip,to,side,thigh,calf,foot,a,f}=leg;
    hip.y-=lower;
    axis.subVectors(to,hip);
    const d=clamp(axis.length(),Math.abs(a-f)+.001,a+f-.00015);
    axis.normalize();
    const x=(d*d+a*a-f*f)/(2*d),r=Math.sqrt(Math.max(0,a*a-x*x));
    pole.set(side*.106,0,-1);
    pole.addScaledVector(axis,-pole.dot(axis)).normalize();
    knee.copy(hip).addScaledVector(axis,x).addScaledVector(pole,r);
    upperQ.multiplyQuaternions(hipQ,thigh.quaternion);
    lowerQ.multiplyQuaternions(upperQ,calf.quaternion);
    swing.setFromUnitVectors(pos.copy(calf.position).normalize().applyQuaternion(upperQ),axis.subVectors(knee,hip).normalize());
    upperQ.premultiply(swing);
    swing.setFromUnitVectors(pos.copy(foot.position).normalize().applyQuaternion(lowerQ),axis.subVectors(to,knee).normalize());
    lowerQ.premultiply(swing);
    thigh.quaternion.copy(tmp.copy(hipQ).invert()).multiply(upperQ);
    calf.quaternion.copy(tmp.copy(upperQ).invert()).multiply(lowerQ);
    foot.quaternion.copy(tmp.copy(lowerQ).invert()).multiply(leg.shoe);
 }
 function follow(time,data,yaw,size){
    rootRest.copy(root.position);
    for(let j=0;j<edited.length;j++)rest[j].copy(edited[j].quaternion);
    active=true;
    const {rate,phase,weight,rise,heading}=data;
    const step=clamp(rate*.99,.917,1.226)*size;
    const cycle=time*rate/step+phase/TAU;
    const turn=yaw-heading;
    ground.set(-rise*Math.sin(turn),1,rise*Math.cos(turn)).normalize();
    uphill.setFromUnitVectors(yAxis,ground);
    const gait=Math.sin((cycle-.013)*TAU);
    b.head.rotateY(.167*Math.sin(phase+time*.85)-.092*weight*gait);
    root.position.x=mix(root.position.x,-.023*gait,weight);
    root.position.z*=1-weight;
    pelvis.rotateY(-.114*weight*Math.cos(cycle*TAU));
    hipQ.multiplyQuaternions(root.quaternion,pelvis.quaternion);
    hips.copy(pelvis.position).applyQuaternion(root.quaternion).add(root.position);
    let lower=.004*weight;
    for(const leg of legs){
       const phase=cycle+(leg.side<0?0:.5);
       const extension=target(leg,phase-Math.floor(phase),step,weight,size);
       // The hand opposite the advancing foot swings forward.
       stepQ.setFromAxisAngle(axis.set(1,0,0),.94*extension);
       leg.arm.quaternion.premultiply(stepQ);
       const {a,f,hip,to}=leg;
       const dx=to.x-hip.x,dz=to.z-hip.z;
       const reach=Math.sqrt(Math.max(.01,(a+f-.006)**2-dx*dx-dz*dz));
       lower=Math.max(lower,hip.y-to.y-reach);
    }
    root.position.y-=lower;
    for(const leg of legs)plant(leg,lower);
 }
 return {clear,follow,legs};
}
function pavementPlayer(model){
 const key=model.id+model.level,idx=publicUse.get(key)||0;
 let pool=publicRigs.get(key);
 if(!pool){pool=[];publicRigs.set(key,pool);}
 let entry=pool[idx];
 if(!entry){
    entry=instantiateActor(model);
    entry.motion=footwayMotion(entry);
    if(!entry.motion)return null;
    pool.push(entry);
    roadPopulation.add(entry.mesh);
 }
 publicUse.set(key,idx+1);
 return entry;
}
function publicCast(time){
 for(const old of pedestrians)old.mesh.visible=false;
 pedestrians.length=0;publicUse.clear();
 if(!carriage||!stageCompany.size)return;
 const low=options.graphics==='fast'||quality>=2;
 for(let i=0;i<observed.walking;i++){
    const extra=actorPool[i],data=extra?.footway;
    if(!data)continue;
    const old=extra.mesh;
    passengerBound.center.copy(old.position);
    passengerBound.center.y+=.85;
    if(!passengerView.intersectsSphere(passengerBound))continue;
    const dist=passengerBound.center.distanceTo(castEye);
    if(dist>(low?40:65))continue;
    const id=footwayCast[data.style%footwayCast.length];
    const bundle=stageCompany.get(id);
    if(!bundle)continue;
    const near=dist<(low?4.3:9.2);
    const m=near?bundle[1]||bundle[2]:bundle[2]||(dist<18?bundle[1]:null);
    if(!m)continue;
    const player=pavementPlayer(m);
    if(!player)continue;
    old.visible=false;
    player.motion.clear();
    sampleActor(player,'idle_stand',time+data.phase*.84);
    const size=.956+.06*(.5+.5*Math.sin(data.phase*31.7));
    const yaw=old.rotation.y+PI;
    player.motion.follow(time,data,yaw,size);
    player.mesh.rotation.set(0,yaw,0);
    player.mesh.scale.setScalar(size);
    player.mesh.position.copy(old.position);
    player.mesh.visible=true;
    player.traveller=data;
    player.index=i;pedestrians.push(player);
 }
}
