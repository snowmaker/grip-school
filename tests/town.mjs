import {stage} from './stage.mjs';
import {strict as assert} from 'node:assert';
const {townGrid,streetsBeyond,districtSkin,townSheet,FAR_ROOFS,THREE,scene,sectors,distantCity,districtBlocks,cullCity,ST,P}=
 stage('townGrid,streetsBeyond,districtSkin,townSheet,FAR_ROOFS,THREE,distantCity,districtBlocks');
const [X,Z,S,W,H,Y]=townGrid;
assert.equal(S,8);assert.equal(Y.length,W*H);assert(Y.every(Number.isFinite));
assert(streetsBeyond.length>=16);
assert(districtSkin.fog,'remote terrain sticking out of the mist beside the Broadway van');
assert(FAR_ROOFS.length>5900);
let towns=0,lanes=0,vertices=0;
for(let [x,z,w,d,h,points,site] of FAR_ROOFS){
   assert(Number.isFinite(site)&&site>0&&h>=3);
   assert(!(x>280&&x<770&&z>-2180&&z<-1690));
   assert(points.length>=6&&points.length%2===0);
   assert(points.every(Number.isFinite));
   let twiceArea=0;
   for(let j=0;j<points.length;j+=2){
      const k=(j+2)%points.length;
      twiceArea+=points[j]*points[k+1]-points[k]*points[j+1];
   }
   assert(twiceArea<0,'clockwise surveyed parcel');
   towns++;
}
assert(districtBlocks.every(mesh=>mesh.parent===distantCity));
for(const mesh of streetsBeyond){
   assert.equal(mesh.material.map,townSheet);
   const {position:p,uv}=mesh.geometry.attributes;
   for(let j=0;j<p.count;j++){
      const u=(p.getX(j)-X)/S,v=(p.getZ(j)-Z)/S;
      if(p.getY(j)===-12)continue;
      assert(Math.abs(u+.125-uv.getX(j)*W)<.0001);
      assert(Math.abs(v+.125-uv.getY(j)*H)<.0001);
      assert.equal(Y[u+v*W],p.getY(j));vertices++;
   }
}
for(const {mesh}of sectors){
   if(mesh.material!==districtSkin)continue;
   const {position:p,uv}=mesh.geometry.attributes;
   assert(uv.normalized&&uv.array instanceof Uint16Array);
   for(let j=0;j<p.count;j++){
      // Batch stores two UNORM16 components. Allow half a code step
      // across 3.4 km, the exact maximum error of rounding to nearest.
      assert(Math.abs((p.getX(j)-X+.125*S)/(W*S)-uv.getX(j))<.50001/65535);
      assert(Math.abs((p.getZ(j)-Z+.125*S)/(H*S)-uv.getY(j))<.50001/65535);
   }
   lanes++;
}
const eye=new THREE.PerspectiveCamera(26,16/9,.09,15000);
eye.position.set(-110,108,-2213);eye.lookAt(797,108,-537);eye.updateMatrixWorld();
scene.updateMatrixWorld();
const roofs=sectors.filter(m=>m.mesh.userData.photoRadius===2770);
const visible=()=>roofs.filter(m=>m.mesh.visible);
cullCity(eye.position,eye);const base=visible();
cullCity(eye.position,eye,null,false,true);const added=visible().filter(row=>!base.includes(row));
assert(added.length>16,'Nob Hill disappears from an aerial camera');
cullCity(eye.position,eye);assert.deepEqual(visible(),base);
let driving=0;
for(const s of [12,ST.Bush+21,ST.Lombard,ST.Chestnut]){
   const pos=P(s);
   eye.position.set(pos.x,pos.y+2.64,pos.z);eye.rotation.set(Math.atan(pos.g),pos.th,0,'YXZ');eye.updateMatrixWorld();
   cullCity(eye.position,eye);
   const cost=districtBlocks.filter(m=>m.visible).map(m=>m.geometry.index.count/3);
   driving=Math.max(driving,cost.reduce((a,b)=>a+b,0));
}
assert(driving<255000);
console.log(towns,'survey plots,',vertices,'outer vertices,',lanes,'street sectors,',added.length,'aerial roof groups restored,',driving,'max extra triangles in sampled driving views');
