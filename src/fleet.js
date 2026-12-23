// The track model puts the centre of a car at the road surface. The delivered
// GLB uses its front face at rail top. Keep a single rigid transform between
// those frames so anchors, steering, inspection cameras and feet all agree.
const coachOffset=new THREE.Vector3(0,.027,-4.191);
const standbyCar=[...car.children.filter(o=>o!==body&&o.material!==chassisWash),
 ...body.children.filter(o=>o!==eye&&o!==fareBook)];
const driverEye=new THREE.Vector3(0,2.269,-1.421);
const coachFleet=new Map();
let carriage=null;
const contacts27=['seat_09','seat_06','seat_01','board_R_05','board_L_02','seat_11',
 'saloon_L_01','seat_13','seat_05','saloon_R_02','board_L_06','saloon_R_01',
 'saloon_L_03','board_R_06','saloon_R_04','saloon_L_05','saloon_L_04','saloon_R_05','saloon_L_02','saloon_R_03'];
const fleetInfo={cab:'procedural',lod:null,models:[],people:[],surfaces:[],issues:[],loading:false,progress:0};
function coachPoint(node,target=new THREE.Vector3()){
 target.set(0,0,0);
 for(let part=node;part&&part!==body;part=part.parent){
    target.multiply(part.scale).applyQuaternion(part.quaternion).add(part.position);
 }
 return target;
}
// The two deliveries have different facet counts. Sample the actual tread
// once per model and keep its bottom point on the rail during a slow roll.
function axleSupport(nodes){
 const rim=new Map();
 nodes.wheelset_01.traverse(o=>{
    if(!o.isMesh)return;
    const p=o.geometry.getAttribute('position');
    for(let i=0;i<p.count;i++){
       if(Math.abs(p.getX(i)-.535)>.04)continue;
       const y=p.getY(i),z=p.getZ(i);
       if(Math.hypot(y,z)>.3189)rim.set(y+' '+z,[y,z]);
    }
 });
 const trace=Array.from(rim.values()).flat();
 const axles=[1,2,3,4].map(i=>nodes['wheelset_0'+i]);
 return distance=>{
    const phase=-distance/.319,c=Math.cos(phase),s=Math.sin(phase);
    let height=0;
    for(let i=0;i<trace.length;i+=2)height=Math.max(height,-trace[i]*c+trace[i+1]*s);
    for(const axle of axles){
       axle.rotation.x=phase;
       if(height>.30&&height<.32)axle.position.y=height;
    }
 };
}
async function prepareCoach(gltf,lod){
 const coach=gltf.scene.getObjectByName('car27');
 if(!coach)throw Error('Missing car root');
 const nodes={},assigned=new Set(),panes=[];
 coach.traverse(o=>{if(o.name)nodes[o.name]=o;});
 for(const key of ['lever_grip','pedal_wheel','gong','lever_sand','sand_assembly','pedal_gong','signal_ring',
    'truck_front','truck_rear','wheelset_01','wheelset_02','wheelset_03','wheelset_04','eye_gripman',
    'spot_gripman_feet','spot_conductor','hand_grip_L','hand_grip_R','foot_wheel',...contacts27]){
   if(!nodes[key])throw Error('Car 27 has no '+key);
 }
 const light=coach.userData.lightMap==null?null:await gltf.parser.getDependency('texture',coach.userData.lightMap);
 if(light){light.colorSpace=THREE.NoColorSpace;light.channel=1;}
 const sharpness=Math.min(8,renderer.capabilities?.getMaxAnisotropy?.()??renderer.getMaxAnisotropy?.()??4);
 let triangles=0,draws=0;
 coach.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.material;
    if(!o.geometry.attributes.position)throw Error('Invalid carriage geometry');
    triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;draws++;
    o.castShadow=o.receiveShadow=!m.transparent;
    if(assigned.has(m))return;
    assigned.add(m);
    if(m.map){m.map.anisotropy=sharpness;m.map.needsUpdate=true;}
    if(m.transparent){
       m.depthWrite=false;
       // Linear blending otherwise adds the bright HDR sky twice at the
       // sash. Preserve the supplied transparency on the direct path.
       if(m.name==='Window glass')panes.push({material:m,transmission:m.opacity});
    }
    if(light&&m.aoMap&&m.userData.car27LightMap!=null){
       m.lightMap=light;m.lightMapIntensity=1.48;
    }
    m.needsUpdate=true;
 });
 if(draws<1||!Number.isFinite(triangles)||triangles<1000)throw Error('Empty car');
 coach.position.copy(coachOffset);coach.visible=false;
 const cab={coach,nodes,light,lod,panes,roll:axleSupport(nodes),gongRest:nodes.pedal_gong.position.y,ringRest:nodes.signal_ring.position.y};
 coachFleet.set(lod,cab);
 body.add(coach);
 fleetInfo.models.push({lod,draws,triangles,maps:assigned.size,irradiance:!!light});
 return cab;
}
function useCoach(next,refresh=false){
 if(!next||carriage===next&&!refresh)return;
 if(carriage)carriage.coach.visible=false;
 carriage=next;
 for(const part of standbyCar)part.visible=false;
 carriage.coach.visible=true;
 const rig=carriage.nodes;
 coachPoint(rig.eye_gripman,driverEye);
 const seat=new THREE.Vector3();
 contacts27.forEach((name,i)=>{
    const a=rig[name];coachPoint(a,seat);
    const type=name.startsWith('saloon')?'inside':name.startsWith('seat')?'seat':'stand';
    const target=a.userData.handhold;
    places[i]=[Math.sign(seat.x),seat.z,type,Array.isArray(target)?target[2]+coachOffset.z:seat.z,Math.abs(seat.x),seat.y];
 });
 fleetInfo.cab='car27';fleetInfo.lod=next.lod;
 const crest=window.__cams?.find(c=>c.name==='hyde-crest-cab');
 if(crest)Object.assign(crest,onboardCamera(crest.name,crest.s));
 redraw();resize();
}
function driveCarriage(s,t){
 if(!carriage)return;
 const n=carriage.nodes,grip=clamp(S?.grip||0),pedal=clamp(S?.wheel||0);
 n.lever_grip.rotation.x=.95*grip;
 if(n.grip_latch)n.grip_latch.rotation.x=-.21*(grip>0&&grip<1?1:0);
 n.pedal_wheel.rotation.x=-.43*pedal;
 n.sand_assembly.visible=L?.id==='L5';
 const sand=t-(S?.sandTime??-10);
 n.lever_sand.rotation.x=.46*(S?.sandHeld?1:sand>=0&&sand<.47?Math.sin(PI*sand/.47):0);
 const gong=t-(S?.gongTime??-10);
 const press=gong>=0&&gong<.26?Math.sin(PI*gong/.26):0;
 n.pedal_gong.position.y=carriage.gongRest-.038*press;
 if(n.gong_striker)n.gong_striker.rotation.x=.24*press;
 const d=t-(S?.pulseAt??-12);
 n.signal_ring.position.y=carriage.ringRest-(d>=0&&d<.283?.086*Math.sin(PI*d/.283):0);
 n.truck_front.quaternion.copy(trucks[0].quaternion);
 n.truck_rear.quaternion.copy(trucks[1].quaternion);
 carriage.roll(s);
}
