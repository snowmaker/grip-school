// A flat, joint-local rig. The wrist stays on its post while the upper body moves.
// Solve two segments analytically and bias the line of the knee or elbow with a pole.
const v3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const boneDown=v3(0,-1,0),legDir=v3(),legPole=v3(),legBend=v3(),reach=v3();
function bendPair(first,second,start,end,a,b,pole){
 const u=legDir.subVectors(end,start);
 const d=clamp(u.length(),Math.abs(a-b)+.001,a+b-.0001);u.normalize();
 const p=legPole.copy(pole);
 p.addScaledVector(u,-p.dot(u)).normalize();
 const along=(a*a-b*b+d*d)/(2*d);
 const elbow=legBend.copy(u).multiplyScalar(along).addScaledVector(p,Math.sqrt(Math.max(0,a*a-along*along)));
 first.position.copy(start);
 first.quaternion.setFromUnitVectors(boneDown,reach.copy(elbow).normalize());
 second.position.copy(start).add(elbow);
 const tail=reach.copy(u).multiplyScalar(d).sub(elbow);
 second.quaternion.setFromUnitVectors(boneDown,tail.normalize());
}
// Three stamps the skinning cache before incrementing the frame number,
// then stamps it again while drawing shadows. If this actor cast a shadow
// last frame only, refresh the joints now. A pooled walker may be a new
// person at a different corner after a seek or a camera cut.
function afterActorShadow(renderer){
 this.lastShadowFrame=renderer.info.render.frame;
}
function beforeActorDraw(renderer){
 if(this.lastShadowFrame===renderer.info.render.frame-1)this.skeleton.update();
}
function newActor(parent,id,small=false,working=false){
 const cut=characterPattern(id,small,working),mesh=new THREE.SkinnedMesh(cut.geometry,clothMaterial);
 const joints=Array.from({length:JOINTS},()=>new THREE.Bone());
 mesh.add(...joints);
 mesh.bind(new THREE.Skeleton(joints));
 if(typeof renderer!=='undefined'&&renderer.isWebGPURenderer)mesh.skeleton.previousBoneMatrices=mesh.skeleton.boneMatrices.slice();
 mesh.onAfterShadow=afterActorShadow;mesh.onBeforeRender=beforeActorDraw;
 mesh.boundingSphere=cut.geometry.boundingSphere.clone();
 parent.add(mesh);mesh.castShadow=mesh.receiveShadow=true;
 mesh.scale.setScalar(cut.scale);
 return {mesh,joints,small,id,working,wd:cut.wd,scale:cut.scale};
}
function dress(actor,id){
 const cut=characterPattern(id,actor.small,actor.working);
 actor.mesh.geometry=cut.geometry;actor.id=id;actor.wd=cut.wd;actor.scale=cut.scale;
 actor.mesh.scale.setScalar(cut.scale);
}
const spineV=v3(),skullV=v3(),shoulderV=v3(),hipV=v3(),ankleV=v3(),palmV=v3(),guideV=v3();
// seat is a continuous fraction, stride is a walk cycle in radians.
// lean and list displace the shoulders fore/aft and laterally about the pelvis.
function pose(actor,config={}){
 const {mesh,joints:J,wd}=actor;
 const {t=0,stride=0,walk=0,seat=0,lean=0,list=0,twist=0,glance=0,nod=0,hold=[],foot=[],stance=.121,drop=0}=config;
 const breath=Math.sin(t*2.02+actor.id)*.003;
 const gait=Math.sin(stride),tilt=.046*gait*walk;
 const hip=spineV.set(tilt*.5,hipY-.019*walk*(1+Math.cos(stride*2))-drop,0);
 const torso=J[TORSO];
 torso.position.copy(hip);
 torso.rotation.set(lean+breath+walk*.055,twist-tilt*1.5,list+tilt,'YXZ');
 const skull=J[HEAD];
 skull.position.copy(skullV.set(0,neckY+breath,0).applyQuaternion(torso.quaternion).add(hip));
 skull.rotation.set(nod+.59*lean+breath*2,glance+twist-tilt*.7,.64*list+.19*tilt,'YXZ');
 for(let k=0;k<2;k++){
    const q=k*2-1;
    // The soles anchor each stride. The knee passes in front of the ankle.
    const h=hipV.set(q*.089+hip.x,hip.y,0);
    const raised=Math.max(q*Math.cos(stride),0)*walk;
    const toe=foot[k];
    if(toe)ankleV.fromArray(toe);
    else ankleV.set(q*(stance+seat*.016),footY+seat*.311+raised*.128,seat*(.526+q*.022)+q*gait*.292*walk);
    bendPair(J[THIGH+k],J[SHIN+k],h,ankleV,.429,.403,guideV.set(q*.123,0,1));
    const boot=J[SHOE+k];boot.position.copy(ankleV);boot.rotation.set(.32*seat+.38*raised-.19*q*gait*walk,q*.108,0);
    const s=shoulderV.set(q*.188*wd,shoulderY+breath,.002).applyQuaternion(torso.quaternion).add(hip);
    const grip=hold[k];
    if(grip)palmV.fromArray(grip);
    else if(seat>.01){
      palmV.set(q*mix(.225,.101,seat),hip.y+mix(-.125,.057,seat),mix(.089,.31,seat));
    }else{
      palmV.set(q*(.232+walk*.026),hip.y-.121+.077*walk+.042*q*Math.sin(t+actor.id)*walk,.081-q*gait*.175*walk+.071*walk);
    }
    // Keep the elbow outside the torso, behind the wrist and below the shoulder.
    const pole=guideV.set(q*(grip?.49:.44),-.96,-.69);
    bendPair(J[UPPER+k],J[FORE+k],s,palmV,.307,.323,pole);
    const hand=J[HAND+k];
    hand.position.copy(J[FORE+k].position).addScaledVector(reach,.323);
    hand.quaternion.copy(J[FORE+k].quaternion);
 }
}
