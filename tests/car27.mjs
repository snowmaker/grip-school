import {localGame} from './local-game.mjs';
import {mountLocal} from './import-local.mjs';
import {strict as assert} from 'node:assert';
const {glue:g,window:w,G,tick,key}=localGame({expose:'prepareCoach,useCoach,driveCarriage,coachPoint,driverEye,standbyCar,riders,places,contacts27,eye,trainee,sandRails,placeCrew,HAND,SHOE,THREE'});
for(let lod of [0,1]){
 const unit=await mountLocal(g,{lod,decode:!!process.env.DECODE});
 const {nodes:n,coach}=unit;
 const close=(actual,expected)=>assert(Math.abs(actual-expected)<1e-4,actual+' != '+expected);
 w.__lesson('L2');tick();
 assert(!g.standbyCar.some(o=>o.visible));
 assert(!n.sand_assembly.visible);assert(coach.visible);
 assert.equal(w.__fleet().lod,lod);
 close(g.camera.fov,66);close(g.driverEye.y,2.447);
 const oldCam=w.__cams.find(c=>c.name==='cable-car-at-crest');
 w.__setCam(oldCam);
 let gap=0;
 const right=new g.THREE.Vector3(),left=new g.THREE.Vector3();
 for(let k=0;k<=80;k++){
    G.S.wheel=1-k/80;G.S.grip=k/80;
    g.driveCarriage(430,3);
    close(n.lever_grip.rotation.x,.95*k/80);close(n.pedal_wheel.rotation.x,-.43*(1-k/80));
    close(n.wheelset_01.rotation.x,-430/.319);
    const hands=[g.coachPoint(n.hand_grip_L),g.coachPoint(n.hand_grip_R)];
    close(hands[0].x,-hands[1].x);close(hands[0].z,hands[1].z);
    for(const j of [-.31,0,.31]){
       g.placeCrew(3,j);
       const glove=i=>g.trainee.joints[g.HAND+i].position.clone().applyMatrix4(g.trainee.mesh.matrix);
       g.trainee.mesh.updateMatrix();
       for(let h=0;h<2;h++)gap=Math.max(gap,glove(h).distanceTo(hands[1-h]));
    }
 }
 console.log('486 driver contacts, max wrist miss',gap.toFixed(5),'m');
 assert(gap<.003);
 // Check the wheel profile independently of the support function, in
 // truck space, at many phases between the exported tyre vertices.
 const rim=[[],[]],pt=new g.THREE.Vector3(),axle=n.wheelset_01;
 axle.traverse(o=>{
    if(!o.isMesh)return;
    const p=o.geometry.getAttribute('position');
    for(let i=0;i<p.count;i++){
       pt.fromBufferAttribute(p,i);
       // The 70 mm tread straddles the rail. Its outer edges are 36
       // and 34 mm from the centre, just beyond the rail cap itself.
       if(Math.abs(Math.abs(pt.x)-.535)<.042)rim[+(pt.x>0)].push(pt.clone());
    }
 });
 assert(rim.every(r=>r.length>24));
 let railGap=0;
 for(let step=0;step<61;step++){
    g.driveCarriage(25+2.005*step/61,3);
    axle.updateMatrix();
    for(const side of rim){
       let contact=1;
       for(const v of side)contact=Math.min(contact,pt.copy(v).applyMatrix4(axle.matrix).y);
       railGap=Math.max(railGap,Math.abs(contact));
    }
    for(const other of [n.wheelset_02,n.wheelset_03,n.wheelset_04])close(other.position.y,axle.position.y);
 }
 console.log('61 axle phases, max tread gap',railGap.toFixed(6),'m');
 assert(railGap<.00015);
 w.__setCam(null);
 const handle=new g.THREE.Vector3();
 for(const grip of [0,.38,.75,.92,1]){
    G.S.grip=grip;tick();g.scene.updateMatrixWorld(true);
    n.hand_grip_R.getWorldPosition(handle).project(g.camera);
    const y=(1-handle.y)/2;
    console.log('hand',grip,'screen Y',y.toFixed(3));
    assert(y<.751&&y>.29);
 }
 w.__lesson('L5');G.S.t=12;G.S.pulseAt=12;G.gong();key('x');w.__sim(.125);tick();
 assert(n.sand_assembly.visible&&n.lever_sand.rotation.x>.4);
 assert(n.pedal_gong.position.y<unit.gongRest-.03);assert(n.signal_ring.position.y<unit.ringRest-.073);
 key('x',false);
 assert(g.places.every(([q,z,type,at,x,y])=>q*x!==0&&Number.isFinite(y+z)));
 console.log('LOD',lod,w.__fleet().models.at(-1),'eye',g.driverEye.toArray(),'standby hidden',g.standbyCar.length);
}
