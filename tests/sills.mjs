// Sample the actual street and sidewalk triangles at the foot of each
// plumb jamb. A centre-line profile alone misses chord and setback errors.
import {strict as assert} from 'node:assert';
import {stage} from './stage.mjs';
const {sectors,garageSills,wallFinishes,dampPaving,nearestStation,P,ST}=stage('garageSills,wallFinishes,dampPaving,nearestStation');
const surface=wallFinishes.get('concrete').material;
const ground=new Map();
const key=(x,z)=>z*1e5+x;
let total=0;
for(const {mesh}of sectors){
 const concrete=mesh.material===surface;
 if(!concrete&&mesh.material!==dampPaving)continue;
 const p=mesh.geometry.attributes.position,ix=mesh.geometry.index;
 mesh.updateWorldMatrix(true,false);
 assert(mesh.matrixWorld.equals(mesh.matrixWorld.clone().identity()));
 for(let i=0;i<(ix?.count??p.count);i+=3){
    const a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,c=ix?ix.getX(i+2):i+2;
    const x=p.getX(a),y=p.getY(a),z=p.getZ(a);
    const u=p.getX(b)-x,v=p.getZ(b)-z,r=p.getX(c)-x,t=p.getZ(c)-z;
    const d=u*t-v*r;
    if(Math.abs(d)<.000005)continue;
    const face={x,y,z,u,v,r,t,d,h:p.getY(b)-y,k:p.getY(c)-y,concrete};
    ++total;
    const x0=Math.floor(Math.min(x,x+u,x+r)/4),x1=Math.floor(Math.max(x,x+u,x+r)/4);
    const z0=Math.floor(Math.min(z,z+v,z+t)/4),z1=Math.floor(Math.max(z,z+v,z+t)/4);
    for(let m=x0;m<=x1;m++)for(let n=z0;n<=z1;n++){
       const j=key(m,n);
       if(!ground.has(j))ground.set(j,[]);
       ground.get(j).push(face);
    }
 }
}
function project(X,Z){
 let top=-Infinity,sidewalk=false;
 for(const {x,y,z,u,v,r,t,d,h,k,concrete} of ground.get(key(Math.floor(X/4),Math.floor(Z/4)))??[]){
    const f=((X-x)*t-(Z-z)*r)/d,g=(u*(Z-z)-v*(X-x))/d;
    if(f<-.00001||g<-.00001||f+g>1.00001)continue;
    const H=y+f*h+g*k;
    if(H>top){top=H;sidewalk=concrete;}
 }
 return {top,sidewalk};
}
const results={walk:[],edge:[],outside:[]},onHill=[];
for(const [a,b]of garageSills){
 const [x,y,z]=a,U=b[0]-x,V=b[2]-z,L=Math.hypot(U,V);
 for(let t of [.03,.5,.97]){
    const X=x+U*t-V/L*.026,Y=y+(b[1]-y)*t,Z=z+V*t+U/L*.026;
    const {top,sidewalk}=project(X,Z);
    const s=nearestStation(X,Z),p=P(s),offset=Math.hypot(X-p.x,Z-p.z);
    const o={s,d:(Y-top)*1e3,off:offset,X,Z};
    results[sidewalk?'walk':isFinite(top)?'edge':'outside'].push(o);
    if(Math.abs(s-ST.Lombard-17)<13)onHill.push(o.d);
 }
}

const all=[...results.walk,...results.edge];
assert.equal(results.outside.length,0,'Missing driveway '+JSON.stringify(results.outside[0]));
assert.equal(all.length,garageSills.length*3);
assert(all.length>5000&&onHill.length>40);
const range=values=>Math.min(...values).toFixed(1)+' to '+Math.max(...values).toFixed(1)+' mm';
console.log(total,'ground triangles,',all.length,'samples over',garageSills.length,'garage panels');
console.log('Sill datum relative to visible paving',range(all.map(o=>o.d)), 'Lombard block',range(onHill));
// Rubber extends below the datum by 203 mm, then turns under the door.
// No open air and no concrete clipping the first row of panels.
for(const o of all)assert(o.d<=.3&&o.d>=-52,JSON.stringify(o));
