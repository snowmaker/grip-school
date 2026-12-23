// Derive a single, small cutout sheet from the original rigged cast and the
// actual procedural foliage. No external art is needed, including at runtime.
import {localGame} from '../tests/local-game.mjs';
import {mountCast} from '../tests/import-local.mjs';
import {localContext} from '../tests/native-gl.mjs';
import {createCanvas,ImageData} from '@napi-rs/canvas';
import {writeFileSync,mkdirSync} from 'node:fs';
const w=3072,h=1536;
const {glue:g}=localGame({width:w,height:h,context:localContext,expose:'registerActor,THREE,treeAt,groves,groveAt,treeSkin,worldMaterial,leafMaterial,sampleActor,instantiateActor,stageCompany,streetReach'});
const {THREE,renderer}=g;
const gl=renderer.getContext(),scene=new THREE.Scene();
const key=new THREE.DirectionalLight(0xffdbac,3.2),fill=new THREE.HemisphereLight(0xfff6e8,0xc9ccdd,1.6);
key.position.set(-12,16,6);
scene.add(key,fill);
scene.environment=g.scene.environment;scene.environmentIntensity=.3;
const camera=new THREE.OrthographicCamera(-24,24,24,0,.1,96);
camera.position.set(0,0,25);
g.groves.clear();
for(const [j,type] of ['fig','cypress','fig','small'].entries()){
 const x=j*12-18;
 g.treeAt([x,7.17,0],12.55,[3467,60019,2865,4055][j],type,j===0?.787:type==='cypress'?1.17:.953);
}
for(const {branch,skin,spray} of g.groves.values()){
 skin.mesh(scene,g.treeSkin);branch.mesh(scene,g.worldMaterial);spray.mesh(scene,g.leafMaterial);
}
await mountCast(g,{levels:[1],decode:true});
for(const [j,id] of ['lou','felix','inez','jean','maya','caleb','priya','rosa','darius','walt','emi','caleb'].entries()){
 const a=g.instantiateActor(g.stageCompany.get(id)[1]);scene.add(a.mesh);
 const root=a.mesh;root.visible=true;
 root.rotation.y=Math.PI+[.16,.1,-.7,-.2,.55,.035,-1.067,.35,1.19,2.74,-.074,.2][j];
 root.position.set(j*4-22,.17,0);
 g.sampleActor(a,'idle_stand',j*.087,'photo',2.143,j===10?1:0);
 root.updateWorldMatrix(true,true);
 if(j===10){
    a.edits=[];
    const hand=a.bones.hand_r,rot=hand.getWorldQuaternion(new THREE.Quaternion());
    g.streetReach(a,'r',new THREE.Vector3(-.125,1.461,.277).add(root.position),new THREE.Vector3(-.9,-.8,-.26),1);
    hand.quaternion.copy(hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(rot));
    hand.updateWorldMatrix(false,true);
    if(a.bones.phone)g.streetReach(a,'l',a.bones.phone.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(.074,-.085,0)),new THREE.Vector3(.32,-1,-.2),1);
 }
 if(j===11){
    a.edits=[];
    const dest=new THREE.Vector3(-.385,1.835,.25).add(root.position);
    g.streetReach(a,'r',dest,new THREE.Vector3(-1,-1,-.35),1);
 }
 root.scale.setScalar(3.24);
}
renderer.setPixelRatio(1);renderer.setSize(w,h,false);renderer.setClearColor(0,0);renderer.toneMappingExposure=1.07;
renderer.shadowMap.enabled=false;
renderer.render(scene,camera);
const raw=new Uint8ClampedArray(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,raw);
const temp=createCanvas(w,h),ctx=temp.getContext('2d');
ctx.putImageData(new ImageData(raw,w,h),0,0);
const sheet=createCanvas(1536,768),p=sheet.getContext('2d');
p.translate(0,768);p.scale(1,-1);p.imageSmoothingQuality='high';
p.drawImage(temp,0,0,1536,768);
mkdirSync('data/mobile',{recursive:true});
writeFileSync('data/mobile/people.webp',sheet.toBuffer('image/webp',82));
p.resetTransform();p.globalCompositeOperation='destination-over';p.fillStyle='#efcfad';p.fillRect(0,0,1536,768);
writeFileSync('work/mobile/cast.jpg',sheet.toBuffer('image/jpeg',95));
console.log(renderer.info.render,gl.getError());
gl.close();
