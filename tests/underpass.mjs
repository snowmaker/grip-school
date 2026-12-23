// Sample the four lanes in each direction of travel on the approach,
// under the deck and just inside the portal. Test the wheel contacts in
// world coordinates so an inverted pitch cannot pass a height-only check.
import {stage}from './stage.mjs';
import assert from 'node:assert/strict';
const {tunnelLanes,boreTraffic,boreFloor,halfAxleSpacing,carStyles,ST,P,THREE,sectors}=stage('tunnelLanes,boreTraffic,boreFloor,halfAxleSpacing,carStyles,THREE');
const centre=P(ST.Broadway);
const pose=new THREE.Object3D(),wheel=new THREE.Vector3();
const ray=new THREE.Raycaster(),u=new THREE.Vector3(0,1,0);
const span=sectors.find(s=>s.mesh.userData.crossCourse==='Broadway').mesh;
let seen=0,checks=0,dz=0,err=0,head=100,min=100,test=0;
for(const seed of [28504,70311])for(let i=0;i<625;i++){
 const t=i*.047;
 const lanes=new Map();
 for(const row of tunnelLanes){
   const path=boreTraffic(row,t,seed);
   if(!path)continue;
   const {pos,yaw,pitch,x}=path;
   assert(x>=-145.8&&x<=81);
   const level=boreFloor(x);
   if(lanes.has(row.z))min=Math.min(min,Math.abs(x-lanes.get(row.z)));
   lanes.set(row.z,x);
   assert(Math.abs(x+3)>250||level< -5.5);
   const local=(pos[0]-centre.x)*Math.sin(centre.th)+(pos[2]-centre.z)*Math.cos(centre.th);
   dz=Math.max(dz,Math.abs(local-row.z));
   const d=Math.min(Math.abs(local-5.34),Math.abs(local-12.53),Math.abs(local-19.76));
   assert(d>1.52);
   pose.rotation.set(pitch,yaw,0,'YXZ');pose.position.fromArray(pos);pose.updateMatrix();
   const length=halfAxleSpacing(carStyles[row.id][0]);
   for(const side of [-1,1]){
      wheel.set(0,0,side*length).applyMatrix4(pose.matrix);
      const xWorld=(wheel.x-centre.x)*Math.cos(centre.th)-(wheel.z-centre.z)*Math.sin(centre.th);
      err=Math.max(err,Math.abs(wheel.y-centre.y-.003-boreFloor(xWorld)));
      checks++;
   }
   if(i%38===0&&(Math.abs(x)<8||x>55.5)){
      ray.set(new THREE.Vector3(...pos),u);
      const ceiling=ray.intersectObject(span,false).find(hit=>hit.distance>.687);
      assert(ceiling,'roof missing at '+x+' m');
      head=Math.min(head,ceiling.distance);test++;
   }
   seen++;
 }
}
assert(min>45&&dz<1e-5&&err<.00027&&head>4.1&&seen>8300&&test>26);
console.log(seen,'poses',checks,'wheel contacts, maximum error',(err*1000).toFixed(3),'mm,',test,'overhead checks, closest',head.toFixed(3),'m, minimum separation',min.toFixed(1),'m');
