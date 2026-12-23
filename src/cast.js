// Actor clocks are sampled from the run tape, including backwards seeks. A
// performance frame is never allowed to advance a bell, a fall or a boarding.
const stageCompany=new Map(),seatPlayers=new Map();
const nearRiders=['felix','emi','jean','walt','darius','caleb','maya','rosa','priya','inez'];
const reservations=['board_R_01','seat_01','seat_11','seat_12','board_L_02',
  'board_R_05','seat_05','seat_02','saloon_L_01','saloon_R_01','board_L_06',
  'saloon_R_02','saloon_L_03','seat_16','saloon_R_04','saloon_L_05','saloon_L_04','saloon_R_05','saloon_L_02','saloon_R_03'];
const actingSlots=[],castLook=new THREE.Vector3(),castEye=new THREE.Vector3();
const passengerView=new THREE.Frustum(),passengerVP=new THREE.Matrix4();
const passengerBound=new THREE.Sphere(new THREE.Vector3(),1.195);
const castPi=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),PI);
let animationSerial=0;
function registerActor(file,gltf){
 const clips=new Map(gltf.animations.map(a=>[a.name,a]));
 // The conductor grades a stop verbally while punching a ticket. Use
 // only the mouth and expression channels from the supplied speech take.
 // In particular, leave the punch's Perforate track on lou_Goods intact.
 if(file.id==='lou'&&clips.has('talk')&&clips.has('punch_ticket')){
    const word=new Map(clips.get('talk').tracks
        .filter(t=>/^(jaw[.]quaternion|lou_(Skin|Hair)[.]morphTargetInfluences)$/.test(t.name))
        .map(t=>[t.name,t]));
    const fare=clips.get('punch_ticket'),key='punch_and_talk';
    clips.set(key,new THREE.AnimationClip(key,fare.duration,fare.tracks.map(t=>word.get(t.name)||t)));
 }
 const essential=file.id==='lou'?['idle_stand','talk','bell_pull','push_turntable']:
   ['sit_idle','stand_hold_pole_idle','lurch_fwd','lurch_back','sit_lurch_fwd','sit_lurch_back','board','alight'];
 if(essential.some(name=>!clips.get(name)?.duration))throw Error('Incomplete clips for '+file.id);
 let skins=0,tally=0;
 gltf.scene.traverse(mesh=>{
    if(!mesh.isMesh)return;
    if(mesh.isSkinnedMesh)skins++;
    // Actors are culled once at the shoulder instead of checking each prop:
    // the bind-pose sphere is wrong for a seated or alighting passenger.
    mesh.frustumCulled=false;
    const mat=mesh.material=actorFinish(mesh.material,file.lod);
    mesh.castShadow=file.lod!==2&&mat.name!=='Crystal';mesh.receiveShadow=true;
    if(mat.map)mat.map.anisotropy=Math.min(4,renderer.capabilities?.getMaxAnisotropy?.()??4);
    tally+=(mesh.geometry.index?.count||mesh.geometry.attributes.position.count)/3;
 });
 if(!skins||!Number.isFinite(tally))throw Error('Damaged skeleton for '+file.id);
 let parts=stageCompany.get(file.id);
 if(!parts){
    stageCompany.set(file.id,parts=[]);fleetInfo.people.push(file.id);
 }
 parts[file.lod]={id:file.id,level:file.lod,root:gltf.scene,clips,triangles:tally};
 if(file.lod===2&&typeof fitMotorists==="function")fitMotorists(parts[2]);
 if(carriage&&contacts27[0]!==reservations[0]){
    contacts27.splice(0,contacts27.length,...reservations);
    useCoach(carriage,true);
 }
}
// The WebGL morph shader blends COLOR_0 as well as position. The node
// renderer bundled here reads those deltas but only applies position and
// normals. Keep its lap occlusion in lockstep with the supplied cloth take.
// A clone needs its own colours, even when two riders share the same GLB.
const palmDeltas=new WeakMap();
function lapShade(child){
 const source=child.geometry,keys=child.morphTargetDictionary;
 const colours=source?.morphAttributes.color;
 if(!colours||keys?.PalmL==null||keys.PalmR==null||!source.morphTargetsRelative)return;
 const base=source.attributes.color;
 if(!base)return;
 const size=base.itemSize;
 let patch=palmDeltas.get(source);
 if(!patch){
    const pixels=new Float32Array(size*base.count),rows=[];
    // New clothing can add more channels (e.g. day pack compression).
    // Store only nonzero components and keep the original GLTF order.
    const channels=new Set();
    for(let i=0;i<base.count;i++)for(let j=0;j<size;j++){
       const index=i*size+j;
       pixels[index]=base.getComponent(i,j);
       const deltas=[];
       for(let k=0;k<colours.length;k++){
          const attribute=colours[k];
          const a=(attribute&&j<attribute.itemSize)?attribute.getComponent(i,j):0;
          if(a){channels.add(k);deltas.push(k,a);}
       }
       if(deltas.length)rows.push([index,...deltas]);
    }
    palmDeltas.set(source,patch={pixels,rows,channels:[...channels]});
 }
 if(!patch.rows.length)return;
 const geometry=new THREE.BufferGeometry();
 for(const key of ['index','groups','morphTargetsRelative','boundingBox','boundingSphere','drawRange','name'])
    geometry[key]=source[key];
 const colour=new THREE.BufferAttribute(patch.pixels.slice(),size).setUsage(THREE.DynamicDrawUsage);
 geometry.attributes={...source.attributes,color:colour};
 geometry.morphAttributes={...source.morphAttributes};
 delete geometry.morphAttributes.color; // Device recovery must not apply it a second time.
 child.geometry=geometry;
 const last=colours.map(()=>0);
 return ()=>{
    const current=child.morphTargetInfluences;
    let changed=false;
    for(const k of patch.channels){
       if(current[k]===last[k])continue;
       changed=true;last[k]=current[k];
    }
    if(!changed)return;
    for(const row of patch.rows){
       let value=patch.pixels[row[0]];
       for(let j=1;j<row.length;j+=2)value+=last[row[j]]*row[j+1];
       colour.array[row[0]]=value;
    }
    colour.needsUpdate=true;
 };
}
function instantiateActor(asset){
 const mesh=cloneRig(asset.root),mixer=new THREE.AnimationMixer(mesh);
 const actions=new Map(),bones={},cloth=[];
 mesh.traverse(child=>{
    if(child.isBone)bones[child.name]=child;
    if(renderer.isWebGPURenderer&&child.isSkinnedMesh){
       child.skeleton.previousBoneMatrices??=child.skeleton.boneMatrices.slice();
       const shade=lapShade(child);
       if(shade)cloth.push(shade);
    }
 });
 const instance={mesh,mixer,bones,asset,actions,cloth,lastUsed:0,playing:[],clip:'',phase:0,influence:0};
 mesh.visible=false;
 return instance;
}
function wishLevel(distance,seat,id){
 if(distance>12.9&&id!=='lou'||distance>21)return 2;
 if(distance>5.15)return 1;
 if(seat>=10&&distance>3.9)return 1;
 return 0;
}
function actorFor(key,id,seat,source,local,standing=false){
 const lods=stageCompany.get(id);
 if(!lods)return null;
 source.updateWorldMatrix(true,false);
 passengerBound.center.copy(local).addScaledVector(THREE.Object3D.DEFAULT_UP,standing?.96:.396).applyMatrix4(source.matrixWorld);
 const distance=passengerBound.center.distanceTo(castEye);
 const lead=key==='operator'&&distance<7?0:wishLevel(distance,seat,id);
 const model=lods[lead]||lods[1]||lods[0]||lods[2];
 if(!model)return null;
 if(!passengerView.intersectsSphere(passengerBound))return {omitted:true};
 const name=key+'-'+id+'-'+model.level;
 let player=seatPlayers.get(name);
 if(!player){
    player=instantiateActor(model);
    seatPlayers.set(name,player);
 }
 if(player.mesh.parent!==source){
    source.add(player.mesh);
    if(source.userData.handhold){
       const post=new THREE.Vector3().fromArray(source.userData.handhold).sub(source.position)
           .applyQuaternion(source.quaternion.clone().invert());
       player.mesh.scale.x=post.x<0?-1:1;
       player.hand=boardGrip(player.mesh,player.bones,post);
    }
 }
 player.mesh.position.copy(local);player.mesh.quaternion.copy(castPi);
 player.mesh.visible=true;player.lastUsed=animationSerial;
 player.seat=key;actingSlots.push(player);
 return player;
}
function sampleActor(player,idle,time,clip=null,at=0,influence=0,gesture=null){
 const {asset,mixer,actions,playing}=player;
 player.hand?.clear();
 if(player.stride){
    for(const [joint,rest] of player.stride)joint.quaternion.copy(rest);
    player.stride=null;
 }
 if(!asset.clips.has(clip))influence=0;
 if(!asset.clips.has(idle))idle='stand_hold_pole_idle';
 const showing=influence>.001?clip:idle;
 const holding=gesture?.weight>.001&&gesture.key!==idle&&gesture.key!==showing&&asset.clips.has(gesture.key)?gesture.key:null;
 for(let k=playing.length-1;k>=0;k--){
    const key=playing[k];
    if(key!==idle&&key!==showing&&key!==holding){
       actions.get(key).stop();playing.splice(k,1);
    }
 }
 function poseClip(key,t,weight,loop){
    const sequence=asset.clips.get(key);
    let act=actions.get(key);
    if(!act){
       act=mixer.clipAction(sequence);
       actions.set(key,act);
    }
    if(!playing.includes(key)){
       act.reset();act.setLoop(THREE.LoopOnce,1);act.clampWhenFinished=true;
       act.play();playing.push(key);
    }
    act.paused=true;act.enabled=true;act.setEffectiveWeight(weight);
    act.time=loop?(t%sequence.duration+sequence.duration)%sequence.duration:clamp(t,0,sequence.duration-.00001);
    return act.time;
 }
 const blend=showing===idle?0:clamp(influence);
 const remaining=holding?gesture.weight*(1-blend):0;
 const drive=poseClip(idle,time,1-blend-remaining,true);
 if(holding)poseClip(holding,gesture.at,remaining,false);
 player.phase=blend?poseClip(showing,at,blend,false):drive;
 player.clip=showing;player.influence=blend;
 mixer.update(0);
 for(const shade of player.cloth)shade();
 player.hand?.solve(actions.get(showing));
}
const bellKeys=[[0,0],[.71,0],[.919,1],[1.021,.954],[1.225,0],[1.31,.038],[1.41,0]];
function signalDepth(t){
 for(let i=1;i<bellKeys.length;i++){
   const [a,x]=bellKeys[i-1],[b,y]=bellKeys[i];
   if(t<=b)return mix(x,y,smooth((t-a)/(b-a)));
 }
 return 0;
}
function conductorAction(t){
 const edge=t-(S?.pulseAt??-20);
 const dwell=S?.state==='boarding'?S.boardT:9;
 // Anticipate the first departure bell. The successive short pulses use
 // the pull portion of the clip so Lou only raises the arm once.
 if(edge>=0&&edge<1.11){
    const at=edge<.27?.71+edge*(.515/.27):1.225+(edge-.27)*.858;
    const wasReady=S?.bellsRung>1||S?.state==='boarding'||S?.t<2.6;
    return ['bell_pull',at,Math.min(wasReady?1:smooth(edge/.076),smooth((1.11-edge)/.2))];
 }
 if(dwell<1.077)return ['bell_pull',.71*clamp((1.077-dwell)/.76),1];
 if(S?.state==='boarding'&&S.exchangeNow){
    const at=(S.boardDur-dwell)*Math.max(1,2.5/Math.max(1,S.boardDur-1.077));
    if(at>=0&&at<2.5){
       return [S.subUntil>t?'punch_and_talk':'punch_ticket',at,smooth(at/.194)*smooth((2.5-at)/.213)];
    }
 }
 if(S?.subUntil>t){
    const at=t-S.lastVoice;
    return ['talk',at%3.6,smooth(at/.16)*smooth((S.subUntil-t)/.27)];
 }
 const inspect=(t+9.7)%18.32;
 if(inspect<3.25)return ['lean_out_look',inspect,smooth(inspect/.25)*smooth((3.25-inspect)/.33)];
 return [null,0,0];
}
// The delivered push is authored at Car 27's rear corner. Reuse that
// stride at the matching front corner on the shared skeleton. Isolate the
// retargeted clip from Caleb's passenger and boarding animation library.
function fitFrontPusher(actor){
 if(actor.frontStep)return;
 const options=stageCompany.get('lou');
 const source=options[actor.asset.level]||options[1]||options[0]||options[2];
 const push=source.clips.get('push_turntable');
 const scale=1.786/1.879;
 const tracks=[];
 for(const track of push.tracks){
   const name=track.name.split('.')[0];
   if(!actor.bones[name])continue;
   if(track.name==='Root.position'){
      const offset=track.clone();
      for(let k=0;k<offset.values.length;k++)offset.values[k]/=scale;
      tracks.push(offset);
   }else if(track.name.endsWith('.quaternion'))tracks.push(track);
 }
 const clip=new THREE.AnimationClip('push_turntable',push.duration,tracks);
 actor.asset={...actor.asset,clips:new Map(actor.asset.clips).set(clip.name,clip)};
 actor.mesh.scale.setScalar(scale);
 actor.frontStep=true;
}
function turnStaff(t){
 const effort=smooth((t-.74)/2.11)*smooth((23.77-t)/1.95);
 const stride=turning.angle/PI*16;
 for(const number of [0,1]){
    const at=pushers[number].mesh;
    const actor=actorFor(number?'turn':'turn-front',number?'lou':'caleb',-1,turnCrew,at.position,true);
    at.visible=!actor;
    if(!actor||actor.omitted)continue;
    actor.mesh.quaternion.copy(at.quaternion).multiply(castPi);
    if(!number){
       fitFrontPusher(actor);
       // The centre of the front grab at shoulder height in the actual
       // coach is 303 mm aft. The uncorrected palms fall on its outer lip.
       actor.mesh.position.x+=.014;
       actor.mesh.position.z+=.023;
       actor.mesh.position.y+=.004;
    }
    sampleActor(actor,'idle_stand',t,'push_turntable',((stride+.33)%1)*1.6,effort);
 }
}
function showLou(t){
 if(!stageCompany.has('lou'))return;
 veteran.mesh.visible=false;fareBook.visible=false;
 if(turning){turnStaff(t);return;}
 const chain=conductorAction(t);
 carriage.nodes.signal_ring.position.y=carriage.ringRest-(chain[0]==='bell_pull'?signalDepth(chain[1])*.086*chain[2]:0);
 const actor=actorFor('rear','lou',-1,carriage.nodes.spot_conductor,castLook.set(0,0,0),true);
 if(actor&&!actor.omitted)sampleActor(actor,'idle_stand',t,...chain);
}
function manifestName(seat,round){
 if(seat===0||seat===5){
   const queue=['felix','caleb','inez','priya'];
   return queue[((round*2+(seat===5?1:0))%4+4)%4];
 }
 if(seat===8||seat===9)return manifestName(seat===8?5:0,round+1);
 return nearRiders[seat]||['priya','caleb','darius','rosa','felix','inez','emi','darius','rosa','emi'][seat-10];
}
// The view first opens to the left. Rosa draws her phone first, then
// the riders on the boards notice the bay. No synchronized crowd pose.
// Use places, since the people on the steps change at passenger stops.
const pictureDelay=[6.64,10.97,null,null,3.31,null,null,.566];
function swayActor(person,seat,standing,marker,t){
 const idle=standing?'stand_hold_pole_idle':'sit_idle',family=standing?'':'sit_';
 const phase=t+seat*1.413;
 const age=t-(S?.bumpAt??-12);
 // Jean laughs at something in the window. Walt hears her, turns,
 // and catches her eye. Both clocks use the recording time so the short
 // exchange survives a quality change or scrub through a stop replay.
 const pair=(occupants[L?.id]??5)>3&&(seat===2&&person.asset.id==='jean'||seat===3&&person.asset.id==='walt');
 const still=t%78.62;
 const start=still>=37.515?37.515:still>=11.26?11.26:-12;
 const paired=pair&&still>=start&&still<start+8;
 const delay=pictureDelay[seat];
 const since=S?.bayAt>0&&delay!=null?t-S.bayAt-delay:-100;
 const snap=family+'photo',length=person.asset.clips.get(snap)?.duration??0;
 const frame=since>=0&&since<length;
 const idleAt=paired?still-start-(seat===3?.355:0):pair?still-(seat===3?60.245:67.76):(phase+seat*2.65)%24.53;
 const elsewhere=person.asset.id==='rosa'&&seat===7&&Math.floor((phase+seat*2.65)/24.53)%3===0;
 const at=frame?since:idleAt;
 const key=frame?snap:family+(elsewhere?'photo':pair?paired&&seat===2?'laugh':'look_around':seat%4===2?'laugh':'look_around');
 const end=person.asset.clips.get(key)?.duration??0;
 const transition=frame||!length?1:smooth(Math.max(-since,since-length)/.42);
 const weight=at>=0&&at<end?smooth(at/.24)*smooth((end-at)/.27)*transition:0;
 if(age>=0&&age<1.22&&S?.bump){
    const side=person.mesh.scale.x*Math.sign(marker.position.x);
    const forward=(standing||marker.name.startsWith('saloon')?-side:side)*S.bump<0;
    const lurch=family+(forward?'lurch_fwd':'lurch_back');
    const hit=smooth(age/.158)*smooth((1.22-age)/.214)*clamp((Math.abs(S.bump)-.56)/1.73);
    // Blend against the actual pose. A sudden brake during a picture must
    // not teleport both hands (and the phone) back to the lap in one frame.
    if(hit>.001){
       sampleActor(person,idle,phase,lurch,age,hit,{key,at,weight});return;
    }
 }
 sampleActor(person,idle,phase,key,at,weight);
}
// Alight and board are authored at the step. Finish the two short strides
// to the curb only while both shoes have left the step. Undo this additive
// offset before re-sampling a clip or seeking in a saved trip.
function continueStep(player,progress,side){
 const amp=smooth(progress*7)*smooth((1-progress)*7);
 const phase=side*progress*TAU*1.66;
 player.stride=[];
 for(const leg of ['l','r']){
    const step=phase+(leg==='l'?0:PI);
    const stride=.37*Math.sin(step)*amp,flex=.39*Math.max(0,Math.cos(step))*amp;
    for(const [name,rad] of [['thigh',stride+.35*flex],['calf',-flex],['foot',.65*flex-stride]]){
       const joint=player.bones[name+'_'+leg];
       if(!joint)continue;
       player.stride.push([joint,joint.quaternion.clone()]);joint.rotateX(rad);
    }
 }
}
function clearSteps(i){
 for(const k of [i,4+i*2,5+i*2])footprints[k].visible=false;
}
const waitZ=new THREE.Vector3(0,0,1),waitTilt=new THREE.Quaternion(),waitPlane=new THREE.Quaternion(),waitX=new THREE.Vector3(1,0,0);
function shadeSteps(player,i,waiting){
 for(const [k,name] of ['foot_l','foot_r'].entries()){
    const joint=player.bones[name];
    if(!joint)continue;
    const p=coachPoint(joint);
    if(waiting){
       const spot=footprints[4+2*i+k];
       // Follow the stationary shoe under a tilted car. Each soft contact
       // lies parallel to the grade instead of hanging above the boot.
       const q=P(waiting.station),base=waiting.mesh.position;
       waitPlane.copy(waiting.mesh.quaternion).multiply(castPi);
       spot.position.copy(p).sub(base).applyQuaternion(waitPlane.invert());
       const rise=q.g*spot.position.x;
       spot.position.y=rise+.007;
       spot.position.applyQuaternion(waitPlane.invert()).add(base);
       spot.quaternion.copy(waitPlane).multiply(waitTilt.setFromAxisAngle(waitZ,Math.atan(q.g)))
          .multiply(waitTilt.setFromAxisAngle(waitX,-PI*.5));
       spot.scale.set(.355,.661,1);spot.visible=true;
       continue;
    }
    const ground=groundAt(p.z),d=p.y-ground;
    if(p.x<1.32||d>.279)continue;
    const spot=footprints[4+2*i+k],weight=clamp((.279-d)*5,.12,1);
    spot.position.set(p.x-.07,ground+.033,p.z);spot.rotation.set(-PI*.5,PI/2,0,'YXZ');
    spot.scale.set(.425*weight,.71*weight,1);spot.visible=true;
 }
}
function changeRider(i,seat,round,marker,t){
 const oldID=manifestName(seat,round-1),incoming=manifestName(seat,round);
 if(!stageCompany.has(oldID)||!stageCompany.has(incoming))return false;
 const u=clamp((S.boardDur-S.boardT-i*.105)/(S.boardDur-.105));
 const offset=S.s-(L.stops[S.stopIdx-1]?.s??S.s);
 const waiting=Math.abs(offset)<=L.tolerance?offset:0;
 // Their baked root paths include the entire 39 cm step. Once both feet
 // are on the street, separate the departing and approaching passengers.
 for(let out=0;out<=1;out++){
    const t0=out?u:1-u;
    if(out&&u>.984)continue;
    // Platform and pavement animation roots differ by the tread height
    // and one shoe length. Transfer both offsets as the idle blends in.
    const rest=smooth((t0-.352)/.116),walk=smooth((t0-.351)/.597);
    const side=out?1:-1;
    // Meet shoulder to shoulder on opposite sides of the same upright.
    const pass=side*.525*smooth((t0-.292)/.228);
    const lane=mix(pass,out?.96:waiting-laneGap,smooth((t0-.55)/.39));
    const position=castLook.set(lane,0,-walk*(out?2.54:2.016)-.432*rest);
    if(walk>0)position.y=groundAt(places[seat][1]+position.x)-coachOffset.y-.39*rest;
    const person=actorFor((out?'off':'on')+i,out?oldID:incoming,seat,marker,position,true);
    if(!person||person.omitted)continue;
    const s=clamp(t0/.352);
    sampleActor(person,rest?'idle_stand':'stand_hold_pole_idle',t+i*2.7,
      out?'alight':'board',(out?s:1-s)*1.55,smooth(t0/.05)*(1-rest));
    const yaw=out?2.78*smooth((t0-.413)/.226):
      Math.atan2(waiting-laneGap,2.016)*rest*smooth((1-t0)/.13);
    person.mesh.rotation.set(0,PI+yaw,0);
    if(walk>0&&walk<1)continueStep(person,walk,side);
    shadeSteps(person,i+out*2);
 }
 return true;
}
function showRiders(t){
 const active=occupants[L?.id]??5;
 const exchange=S?.state==='boarding'&&S.exchangeNow;
 const round=S?.exchanges||0;
 for(let k=0;k<active;k++){
    const marker=carriage.nodes[reservations[k]];
    if(!marker)continue;
    const standing=marker.name.startsWith('board');
    const lane=k===0?0:k===5&&['EX','SHIFT'].includes(L?.id)?1:-1;
    const extra=spareRiders[lane];
    if(lane>=0&&exchange&&stageCompany.has(manifestName(k,round))&&stageCompany.has(manifestName(k,round-1))){
       clearSteps(lane);clearSteps(lane+2);
       changeRider(lane,k,round,marker,t);
       riders[k].mesh.visible=extra.mesh.visible=false;
       continue;
    }
    const id=manifestName(k,lane<0?0:round);
    const person=actorFor(k,id,k,marker,castLook.set(0,0,0),standing);
    if(!person)continue;
    riders[k].mesh.visible=false;
    if(!person.omitted)swayActor(person,k,standing,marker,t);
    if(extra?.mesh.visible){
       const next=actorFor('waiting'+lane,manifestName(k,round+1),k,body,extra.mesh.position,true);
       if(!next)continue;
       extra.mesh.visible=false;
       if(!next.omitted){
          next.mesh.quaternion.copy(extra.mesh.quaternion).multiply(castPi);
          sampleActor(next,'idle_stand',t+lane);
          clearSteps(lane);clearSteps(lane+2);shadeSteps(next,lane+2,extra);
       }
    }
 }
}
function updateCast(t){
 if(!carriage||!stageCompany.size)return;
 animationSerial++;
 for(const player of actingSlots)player.mesh.visible=false;
 actingSlots.length=0;
 camera.updateWorldMatrix(true,false);
 passengerVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
 passengerView.setFromProjectionMatrix(passengerVP,camera.coordinateSystem);
 castEye.setFromMatrixPosition(camera.matrixWorld);
 if(showOperator(t)&&tripod){veteran.mesh.visible=false;fareBook.visible=false;}else showLou(t);
 if(!turning)showRiders(t);
 if(animationSerial%181===0){
    for(const [key,player] of seatPlayers){
       if(animationSerial-player.lastUsed<720)continue;
       player.mesh.removeFromParent();
       player.mixer.stopAllAction();player.mixer.uncacheRoot(player.mesh);
       const skeletons=new Set();
       player.mesh.traverse(o=>{if(o.skeleton)skeletons.add(o.skeleton);});
       for(const s of skeletons)s.dispose();
       seatPlayers.delete(key);
    }
 }
}
function crewLog(){
 return actingSlots.map(p=>({seat:p.seat,id:p.asset.id,lod:p.asset.level,triangles:p.asset.triangles,
   clip:p.clip,phase:+p.phase.toFixed(3),weight:+p.influence.toFixed(3)}));
}
