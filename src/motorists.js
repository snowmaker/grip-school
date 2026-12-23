// Reuse the low-detail riders at the wheel. The hands on their original
// rig are fitted once in vehicle coordinates, then the posed vertices are
// instanced with the moving cars. No extra animation mixers run in traffic.
const roadDrivers=['priya','jean','caleb','inez','walt','priya','emi','walt','inez','emi','caleb','jean'];
const motoristSeats=[],driverBatches=[];
function motoristModel(asset,style,tint){
 const player=instantiateActor(asset);
 const {mesh,bones:b}=player,{x,z,eye,cap,floor,at}=steeringDimensions(style,tint);
 const v=(...args)=>new THREE.Vector3(...args),q=()=>new THREE.Quaternion();
 const point=o=>o.getWorldPosition(v()),turn=o=>o.getWorldQuaternion(q());
 const orient=(bone,quat)=>{
   bone.quaternion.multiplyQuaternions(turn(bone.parent).invert(),quat);
   bone.updateWorldMatrix(false,true);
 };
 const faceAhead=(bone,l,r,yaw)=>{
   const across=point(l).sub(point(r));
   const correction=q().setFromAxisAngle(v(0,1,0),Math.atan2(across.z,across.x)+yaw);
   orient(bone,correction.multiply(turn(bone)));
 };
 // Stand the rider at the pole to recover the grip pose from their own
 // fingers. Its socket is defined on the hand in local metres.
 mesh.rotation.y=PI;
 sampleActor(player,'stand_hold_pole_idle',0);
 mesh.updateMatrixWorld(true);
 const palm=turn(b.hand_l);
 const fingers=Object.entries(b).filter(([key])=>/^(index|middle|pinky|ring|thumb)_0[123]_l$/.test(key))
     .map(([name,bone])=>[name,bone.quaternion.clone()]);
 sampleActor(player,'sit_idle',.129*tint);
 mesh.updateMatrixWorld(true);
 faceAhead(b.spine_03,b.upperarm_l,b.upperarm_r,0);
 faceAhead(b.head,b.eye_l,b.eye_r,(tint%5-2)*.023);
 const middle=point(b.eye_l).lerp(point(b.eye_r),.5);
 mesh.position.set(x-middle.x,eye-middle.y,z+.104-middle.z);
 mesh.updateMatrixWorld(true);
 const grips=[];
 for(const sign of [1,-1]){
    const side=sign>0?'l':'r';
    const arm=b['upperarm_'+side],elbow=b['lowerarm_'+side],hand=b['hand_'+side];
    const socket=v().fromArray(hand.userData.grip);
    const contact=v(...at(sign>0?1:5));
    const tangent=v(-sign*.0845,.153*.8660254,.071*.8660254).normalize();
    const rotation=q().setFromUnitVectors(v(0,1,0),tangent);
    rotation.multiply(q().set(palm.x,palm.y*sign,palm.z*sign,palm.w));
    const origin=point(arm),wrist=contact.clone().sub(socket.clone().applyQuaternion(rotation));
    const along=wrist.clone().sub(origin),dist=along.length();along.normalize();
    const len=point(elbow).distanceTo(origin),forearm=point(hand).distanceTo(point(elbow));
    if(!(dist>Math.abs(len-forearm)&&dist<len+forearm))throw Error(asset.id+' steering wheel out of reach at '+dist);
    const a=(len*len-forearm*forearm+dist*dist)/(2*dist);
    const down=v(sign*.336,-1,-.23);
    down.addScaledVector(along,-down.dot(along)).normalize();
    const bend=origin.clone().addScaledVector(along,a).addScaledVector(down,Math.sqrt(Math.max(0,len*len-a*a)));
    function aim(base,tip,target){
       const p=point(base);
       const rot=q().setFromUnitVectors(point(tip).sub(p).normalize(),target.clone().sub(p).normalize());
       orient(base,rot.multiply(turn(base)));
    }
    aim(arm,elbow,bend);aim(elbow,hand,wrist);
    orient(hand,rotation);
    for(const [name,r]of fingers)b[name.slice(0,-1)+side].quaternion.set(r.x,r.y*sign,r.z*sign,r.w);
    grips.push(hand.localToWorld(socket).distanceTo(contact));
 }
 mesh.updateMatrixWorld(true);
 const parts=[];
 mesh.traverse(o=>{if(o.isSkinnedMesh)parts.push(o)});
 if(parts.length!==1)throw Error('Use the one-draw crowd file');
 const actor=parts[0],raw=actor.geometry;
 const geometry=new THREE.BufferGeometry();
 const coords=[],uv=[],colour=[],indices=[],p=v();
 const st=raw.attributes.uv,c=raw.attributes.color;
 let high=0;
 for(let i=0;i<st.count;i++){
    actor.getVertexPosition(i,p).applyMatrix4(actor.matrixWorld);
    coords.push(p.x,p.y,p.z);high=Math.max(high,p.y);
    uv.push(st.getX(i),st.getY(i));
    const indirect=.62+.31*smooth((p.y-eye+.43)/.36);
    colour.push(c.getX(i)*indirect,c.getY(i)*indirect,c.getZ(i)*indirect);
 }
 // The dashboard closes the cabin at belt height. All facets strictly
 // below it are hidden by the sheet metal and floor.
 const ix=raw.index.array;
 for(let j=0;j<ix.length;j+=3){
    const i=ix[j],k=ix[j+1],m=ix[j+2];
    if(Math.max(coords[3*i+1],coords[3*k+1],coords[3*m+1])>floor-.092)indices.push(i,k,m);
 }
 if(high>cap+.043||!Number.isFinite(high)||!indices.length)throw Error(asset.id+' upper clearance '+(cap-high));
 geometry.setIndex(indices);
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colour,3));
 geometry.computeVertexNormals();
 geometry.computeBoundingSphere();
 player.mixer.stopAllAction();player.mixer.uncacheRoot(mesh);actor.skeleton.dispose();
 return {material:actor.material,geometry,grips,high,headroom:cap-high,id:asset.id};
}
function fitMotorists(asset){
 for(let i=0;i<roadDrivers.length;i++){
    if(asset.id!==roadDrivers[i]||motoristSeats[i])continue;
    try{
       const model=motoristModel(asset,...carStyles[i]);
       const draw=vehiclePool(model.geometry,model.material,false);
       draw.visible=false;draw.receiveShadow=true;
       const source=movingAutos[i];
       source.geometry=roadAutos[i].geometry;
       model.wheel=steeringDimensions(...carStyles[i]);
       motoristSeats[i]=model;
       driverBatches.push({draw,source,i});
    }catch(e){
       // A changed hand socket must leave the standby occupant intact.
       console.warn('Retaining the standard driver for '+i,e.message);
    }
 }
}
const roadDriverMatrix=new THREE.Matrix4(),driverBound=new THREE.Sphere(new THREE.Vector3(),1.28);
function placeMotorists(){
 for(const {draw,source,i}of driverBatches){
    draw.count=0;
    for(let j=0;j<source.count;j++){
       source.getMatrixAt(j,roadDriverMatrix);
       const {x,z,eye}=motoristSeats[i].wheel;
       const center=driverBound.center.set(x,eye-.2,z).applyMatrix4(roadDriverMatrix);
       if(center.distanceToSquared(castEye)>87*87||!passengerView.intersectsSphere(driverBound))continue;
       draw.setMatrixAt(draw.count++,roadDriverMatrix);
    }
    draw.visible=draw.count>0;
    if(draw.visible)draw.instanceMatrix.needsUpdate=true;
 }
}
