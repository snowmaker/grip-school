// The instructor demonstrates the grip for the close cameras. All targets
// live in car space, so the same pose works on a turn, at 21% and in reverse
// playback. No elapsed-time integrator and no changes to the imported clips.
function demonstration(actor){
 const {bones:b,mesh}=actor;
 const {Vector3:V,Quaternion:Q}=THREE;
 const v=()=>new V(),q=()=>new Q(),xAxis=v().set(1,0,0);
 
 const tmp=v(),swing=q(),base=v(),ray=v(),pole=v(),elbow=v();
 const current=v(),dest=v(),att=q(),origin=q(),jointQ=q();
 const first=q(),second=q(),angle=q(),wrist=v(),palm=v(),toe=v();
 // Avoid world-space round trips through the car, the slope and map origin.
 function orientation(node,out){
   out.identity();
   for(let parent=node;parent&&parent!==body;parent=parent.parent)out.premultiply(parent.quaternion);
   return out;
 }
 function aim(axis,direction,rest,out){
   current.copy(axis).applyQuaternion(rest).normalize();
   swing.setFromUnitVectors(current,direction.normalize());
   return out.multiplyQuaternions(swing,rest);
 }
 function reach(a,c,d,end,endQ,bend,refUpper,refLower){
   const lenA=c.position.length(),lenB=d.position.length();
   coachPoint(a,base);
   ray.subVectors(end,base);
   const dist=clamp(ray.length(),Math.abs(lenA-lenB)+.00001,lenA+lenB-.00001);
   ray.normalize();
   pole.copy(bend).addScaledVector(ray,-bend.dot(ray)).normalize();
   const along=(dist*dist+lenA*lenA-lenB*lenB)/2/dist;
   elbow.copy(ray).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,lenA*lenA-along*along)));
   // Preserve roll about the two long bones from the authored reach.
   aim(c.position,tmp.copy(elbow),refUpper,first);
   aim(d.position,dest.copy(ray).multiplyScalar(dist).sub(elbow),refLower,second);
   a.quaternion.copy(orientation(a.parent,origin).invert()).multiply(first);
   c.quaternion.copy(first).invert().multiply(second);
   d.quaternion.copy(second).invert().multiply(endQ);
 }
 // Curve the finger segments over the fluted brass cylinder. Targets are
 // tangents at each knuckle. Both hands share one solution, mirrored in X.
 const curves={
    thumb:[[.235,-.958,-.015],[-.072,-.961,-.22],[-.091,-.459,-.881]],
    index:[[0,-.37,-.944],[0,-.941,-.144],[0,-.931,.392]],
    middle:[[0,-.48,-.94],[0,-.99,-.05],[0,-.86,.52]],
    ring:[[0,-.195,-.944],[0,-.941,-.51],[0,-.931,.214]],
    pinky:[[0,-.06,-.944],[0,-.941,-1.47],[0,-.931,-.139]]
 };
 function fingerChains(id,sign){
   const out=[];
   for(const [name,curve] of Object.entries(curves)){
      const joints=curve.map((_,i)=>b[name+'_0'+(i+1)+'_'+id]);
      if(joints.some(o=>!o))continue;
      const bones=joints.map((joint,i)=>{
        const tangent=v().fromArray(curve[i]);tangent.x*=-sign;
        const axis=joints[Math.min(i+1,2)].position;
        return {joint,axis,tangent:tangent.normalize()};
      });
      out.push(bones);
   }
   return out;
 }
 function fingers(limb,palmQ){
   for(const chain of limb.digits){
     att.copy(palmQ);
     for(const {joint,axis,tangent} of chain){
       aim(axis,tangent,palmQ,jointQ);
       joint.quaternion.copy(att).invert().multiply(jointQ);
       att.copy(jointQ);
     }
   }
 }
 const limbs=['l','r'].map((id,index)=>{
   const sign=index?1:-1;
   return {id,sign,digits:fingerChains(id,sign),
    target:index?'hand_grip_R':'hand_grip_L',
    near:b['upperarm_'+id],mid:b['lowerarm_'+id],hand:b['hand_'+id],
    shoulder:b['upperarm_'+id].position.clone(),elbow:b['lowerarm_'+id].position.clone(),
    upper:q().set(.196,.352*sign,.047*sign,.914).normalize(),
    lower:q().set(.189,.345*sign,.047*sign,.918).normalize(),
    grasp:q().set(.602,.027*sign,.46*sign,.652).normalize(),
    socket:v().fromArray(b['hand_'+id].userData.grip),
    armPole:v().set(.76*sign,-1,.22),legPole:v().set(.29*sign,0,-1),
    thigh:b['thigh_'+id],shin:b['calf_'+id],ankle:b['foot_'+id],
    leg:q(),footQ:q().setFromAxisAngle(THREE.Object3D.DEFAULT_UP,-sign*.118)
   };
 });
 const up=v().set(0,1,0);
 return (t,p,brake,n)=>{
   const lean=.19+.72*(1-p),breath=Math.sin(t*1.56)*.004;
   mesh.quaternion.identity();mesh.position.set(.002,.747-.082-.124*p*p+breath,0);
   b.pelvis.quaternion.identity();
   b.spine_01.quaternion.setFromAxisAngle(xAxis,-lean+breath);
   b.spine_02.quaternion.identity();b.spine_03.quaternion.identity();
   b.clavicle_l.quaternion.identity();b.clavicle_r.quaternion.identity();
   b.neck_01.quaternion.setFromAxisAngle(xAxis,lean*.68+.081);
   b.head.quaternion.setFromAxisAngle(up,Math.sin(.653*t)*.076);
   b.instrument?.scale.setScalar(.0001);b.ticket?.scale.setScalar(.0001);
   for(const part of limbs){
      part.near.position.copy(part.shoulder);
      part.mid.position.copy(part.elbow);
   }
   const pivot=coachPoint(n.hand_grip_L,palm);
   mesh.position.z=pivot.z+.504-.063*p*p-coachPoint(b.upperarm_l,base).z;
   for(const limb of limbs){
     const {sign,grasp,socket}=limb;
     angle.setFromAxisAngle(xAxis,-1.046+.116*(.5-p)).multiply(grasp);
     coachPoint(n[limb.target],palm);
     // The supplied grasp assumes a narrow upright. Car 27 has a thicker
     // horizontal 67 mm handle. The palm rests over the crown of its ribs.
     palm.y+=.021;palm.z-=.011;
     wrist.copy(palm).sub(tmp.copy(socket).applyQuaternion(angle));
     reach(limb.near,limb.mid,limb.hand,wrist,angle,limb.armPole,limb.upper,limb.lower);
     if(actor.sleeves){
        // In first person the top of the jacket must end behind the
        // view plane. Keep the wrists, elbows and full external rig fixed.
        const shift=tmp.set(.023*sign,-.081,.198+.07*(1-p)).applyQuaternion(orientation(limb.near.parent,origin).invert());
        limb.near.position.add(shift);
        limb.mid.position.sub(shift.applyQuaternion(first.copy(limb.near.quaternion).invert()));
     }
     fingers(limb,angle);
     if(sign>0){
        angle.setFromAxisAngle(xAxis,-.43*brake);
        coachPoint(n.foot_wheel,toe);
        toe.sub(tmp.set(0,-.107,-.111).applyQuaternion(angle));
     }else{
        const step=smooth((p-.12)/.71);
        angle.copy(limb.footQ);
        toe.set(-.203,.847+.061*Math.sin(PI*step),mix(-2.278,-1.747,step));
     }
     reach(limb.thigh,limb.shin,limb.ankle,toe,angle,limb.legPole,limb.leg,limb.leg);
   }
 };
}
// First-person shares the same skin, joint solution and geometry buffers.
// Limit the index to the limbs to keep Lou's head out of the driver's eye.
const sleeveGeometry=new WeakMap();
function gripSleeves(person,enabled){
 if(person.sleeves===enabled)return;
 person.sleeves=enabled;
 person.mesh.traverse(node=>{
    if(!node.isSkinnedMesh)return;
    const geo=node.fullMesh??=node.geometry;
    if(!enabled){node.visible=true;node.geometry=geo;return;}
    if(!sleeveGeometry.has(geo)){
       const joints=node.skeleton.bones.map(b=>/^(upperarm|lowerarm|thigh|calf|foot|ball|hand|thumb|index|middle|ring|pinky)_/.test(b.name));
       const {skinIndex:idx,skinWeight:wt}=geo.attributes;
       const arms=new Uint8Array(idx.count);
       for(let i=0;i<idx.count;i++){
          let weight=0;
          for(let k=0;k<4;k++)if(joints[idx.getComponent(i,k)])weight+=wt.getComponent(i,k);
          arms[i]=weight>.57;
       }
       const tri=[],original=geo.index.array;
       for(let i=0;i<original.length;i+=3){
          const a=original[i],b=original[i+1],c=original[i+2];
          if(arms[a]&&arms[b]&&arms[c])tri.push(a,b,c);
       }
       const part=new THREE.BufferGeometry();
       part.attributes=geo.attributes;part.morphAttributes=geo.morphAttributes;
       part.morphTargetsRelative=geo.morphTargetsRelative;
       part.setIndex(tri);
       sleeveGeometry.set(geo,part);
    }
    const mesh=sleeveGeometry.get(geo);
    node.visible=mesh.index.count>0;
    if(node.visible)node.geometry=mesh;
 });
}
const platformEye=new THREE.Vector3();
function showOperator(t){
 if(!stageCompany.has('lou')||turning)return false;
 // A custom photo looking at the back platform must have a conductor
 // even when it can also see the front through the saloon windows.
 if(tripod)body.worldToLocal(platformEye.copy(castEye));
 const back=platformEye.z>1.61&&platformEye.z<10.5&&Math.abs(platformEye.x)<7.25;
 const rear=tripod&&(back||['crew','conductor','conductor-wide','back-platform','crew-check','tail','aerial'].includes(tripod.name));
 const own=!tripod;
 if(rear||tripod?.name==='hyde-crest-cab'){
    trainee.mesh.visible=false;
    return false;
 }
 const actor=actorFor('operator','lou',-1,body,castLook.set(0,.747,-2.21),true);
 if(!actor)return false;
 trainee.mesh.visible=false;
 if(actor.omitted)return false;
 gripSleeves(actor,own);
 sampleActor(actor,'idle_stand',t);
 actor.driver??=demonstration(actor);
 actor.driver(t,clamp(S?.grip||0),clamp(S?.wheel||0),carriage.nodes);
 actor.clip='grip';
 return true;
}
