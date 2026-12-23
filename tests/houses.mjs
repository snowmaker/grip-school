// Validate real-world course pitch after packing the city mesh. The atlas
// clamps UVs. The physically based street materials must continue past 1.
import {stage} from './stage.mjs';
import {strict as assert} from 'node:assert';
const {sectors,roomGlass,fasciaSkin,insignia,wallFinishes,garageSills,lotHeight,nearestStation,P}=stage('roomGlass,fasciaSkin,insignia,wallFinishes,garageSills,lotHeight,nearestStation');
const surfaces=new Map();
for(const [name,f] of wallFinishes){
 if(name==='concrete')continue; // evaluated on the curved pavement in walks.mjs
 assert(f.material.isMeshStandardMaterial&&f.material.map===f.map&&f.material.normalMap===f.normal);
 surfaces.set(f.material,{...f,name,quads:0,worst:0});
}
function side(p,i,k){
 return Math.hypot(p.getX(i)-p.getX(k),p.getY(i)-p.getY(k),p.getZ(i)-p.getZ(k));
}
for(const {mesh}of sectors){
 const wall=surfaces.get(mesh.material);
 if(!wall)continue;
 const {position:p,uv}=mesh.geometry.attributes;
 assert.equal(p.count%4,0);
 for(let j=0;j<p.count;j+=4){
    wall.quads++;
    const dx=Math.abs(uv.getX(j+1)-uv.getX(j))*wall.w;
    const dy=Math.abs(uv.getY(j+2)-uv.getY(j))*wall.h;
    wall.worst=Math.max(wall.worst,Math.abs(side(p,j,j+1)-dx),Math.abs(side(p,j+1,j+2)-dy));
 }
}
for(const w of surfaces.values()){
 assert(w.quads>100&&w.worst<.0005,w.name+' course continuity '+w.worst);
 console.log(w.name,w.quads,'panels, max UV length error',(w.worst*1000).toFixed(3),'mm');
}
let largest=0,grade=0;
for(const [a,b]of garageSills){
 const len=Math.hypot(a[0]-b[0],a[2]-b[2]);
 grade=Math.max(grade,Math.abs(a[1]-b[1])/len);
 for(const [x,y,z]of [a,b]){
    const s=nearestStation(x,z),p=P(s);
    const pos=s-(x-p.x)*Math.sin(p.th)-(z-p.z)*Math.cos(p.th);
    const ground=Math.hypot(x-p.x,z-p.z)<12.3?P(pos).y:lotHeight(x,z);
    largest=Math.max(largest,Math.abs(ground+.166-y));
 }
}
console.log(garageSills.length,'garage sill sections, largest endpoint error',(largest*1000).toFixed(3),'mm, max rise',(grade*100).toFixed(2)+'%');
assert(largest<.0001&&grade>.14);

// UVs are packed into normalized shorts. An edge crossing an atlas
// boundary will mix whole apartments when viewed from a moving car.
let count=0,blocks=0,minimum=Infinity,smallest=Infinity;
const flats=new Set();
for(const {mesh} of sectors){
 if(mesh.material!==roomGlass)continue;
 blocks++;
 assert(!mesh.castShadow&&mesh.receiveShadow);
 const {position:p,uv,normal:n}=mesh.geometry.attributes;
 assert.equal(p.count%4,0);
 for(let j=0;j<p.count;j+=4){
    const x=4*uv.getX(j),y=8*uv.getY(j);
    count++;
    flats.add(Math.floor(y)*4+Math.floor(x));
    const w=side(p,j,j+1),h=side(p,j,j+3);
    minimum=Math.min(w,h,minimum);
    assert(w>.13&&h>.25,'Degenerate sash at '+p.getX(j)+' by '+p.getZ(j));
    assert(Math.abs(p.getY(j)-p.getY(j+1))<.001);
    assert(Math.abs(n.getY(j))<.01);
    const facing=(p.getX(j+1)-p.getX(j))*n.getZ(j)-(p.getZ(j+1)-p.getZ(j))*n.getX(j);
    assert(Math.abs(facing/w-1)<.01,'Inside-out sash');
    for(let k=0;k<4;k++){
       const u=uv.getX(j+k)*4-Math.floor(x),v=uv.getY(j+k)*8-Math.floor(y);
       smallest=Math.min(smallest,u,v,1-u,1-v);
    }
 }
}
console.log(count,'sashes across',blocks,'groups,',flats.size,'apartment and shop interiors. Minimum width',minimum.toFixed(3),'m, texture edge',smallest.toFixed(5));
assert(smallest>.003&&count>1300&&flats.size===32);

// A badly packed sign will show the neighbour's letters along a seam.
// Check all four corners of every sign and awning after quantization.
const labels=new Map();
for(const {mesh} of sectors){
 if(mesh.material!==fasciaSkin)continue;
 const {uv}=mesh.geometry.attributes;
 for(let i=0;i<uv.count;i+=4){
    const item=[...insignia.entries()].find(([,b])=>Math.abs(uv.getX(i)-b[0])<.00002&&Math.abs(uv.getY(i)-b[1])<.00002);
    assert(item,'unknown fascia artwork');
    const [key,box]=item;
    labels.set(key,(labels.get(key)||0)+1);
    for(let j=0;j<4;j++){
       assert(Math.abs(uv.getX(i+j)-box[j===1||j===2?2:0])<.00002);
       assert(Math.abs(uv.getY(i+j)-box[j<2?1:3])<.00002);
    }
 }
}
const signs=[...labels].filter(([key])=>typeof key==='number');
console.log(signs.length,'shop designs mounted on',signs.reduce((sum,[,count])=>sum+count,0),'facades');
assert(signs.length>=21);

// The upper wraparound corner is a sightline anchor from Lombard.
// Keep all paired window sills level across the east and south walls.
const sills=[[],[]];
let litWindows=0,nearest=Infinity;
for(const {mesh}of sectors){
 if(mesh.userData.prop!=='Chestnut 1000')continue;
 const p=mesh.geometry.attributes.position;
 for(let i=0;i<p.count;i++){
   nearest=Math.min(nearest,Math.abs(p.getX(i)-P(nearestStation(p.getX(i),p.getZ(i))).x));
 }
 if(mesh.material!==roomGlass)continue;
 for(let i=0;i<p.count;i+=4){
   const x=p.getX(i),z=p.getZ(i);
   if(p.getY(i)<72)continue;
   litWindows++;
   if(x>-746&&z> -2174&&p.getY(i+2)-p.getY(i)>1.94)
     sills[1].push(p.getY(i));
   if(p.getX(i+1)>-745.6&&z>-2174&&x< -747)
     sills[0].push(p.getY(i));
 }
}
assert(litWindows>=360&&nearest>8.54,'tower clearance '+nearest);
assert.equal(sills[0].length,14);
assert.deepEqual(sills[1],sills[0]);
console.log('Chestnut ·',litWindows,'upper lights, 14 matched glass corners,',nearest.toFixed(2),'m to the track centre.');
