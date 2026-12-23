// Western row houses. Check the measured roof outline, not its bounds.
// Dormers must fall inside. Reserve an overhang only for exposed cornices.
import assert from 'node:assert/strict';
import {stage} from './stage.mjs';
const {hillDetails:h,marinaStrip,westGroveSites,blockLots,roofLayout,roofClear,fittedRidge,Batch,frontOnGrid,Frame,readPacific,THREE,nearestStation,P}=
    stage('hillDetails,marinaStrip,westGroveSites,roofLayout,roofClear,fittedRidge,Batch,frontOnGrid,Frame,readPacific,THREE,nearestStation');
const before={...h};
console.log('Sloped roofs',JSON.stringify(before));
assert.equal(h.near+h.town+h.far,h.hips+h.gables);
assert(h.near>35&&h.town>100&&h.far>1800);
assert(h.bays>160&&h.dormers>75&&h.chimneys>140);
let points=0,allowed=0,exposed=0,odd=0,models=0,faces=0,min=Infinity;
const probe=(p,a,c)=>{
 let inside=false;
 for(let j=0,k=p.length-1;j<p.length;k=j++){
    const [x,z]=p[k],[u,v]=p[j];
    if((z>c)!==(v>c)&&a<x+(u-x)*(c-z)/(v-z))inside=!inside;
 }
 return inside;
};
for(const lot of blockLots){
 if(lot.tower||lot.s<1345||lot.d<=36||lot.h>=17.2||lot.centroid[0]>=-610)continue;
 const p=roofLayout(lot),b=new Batch();
 if(!fittedRidge(lot,b,'near',p))continue;
 models++;
 for(let i=0;i<b.count;i++){
    const x=b.xyz[i*3],y=b.xyz[i*3+1],z=b.xyz[i*3+2];
    const v=P(nearestStation(x,z));
    min=Math.min(min,Math.hypot(x-v.x,z-v.z));
    assert(y>=lot.top-.19&&y<lot.top+4.5);
    assert(Number.isFinite(x+y+z));
    if(!probe(lot.points,x,z)){
       // Small rake board and vent lips may sit ahead of the gable.
       const dx=x-lot.centroid[0],dz=z-lot.centroid[1];
       const u=dx*p.rx+dz*p.rz,v=dz*p.rx-dx*p.rz;
       assert(u>p.x0-.262&&u<p.x0+p.width+.262&&v>p.z0-.262&&v<p.z0+p.depth+.262,'overhang '+lot.id);
       allowed++;
    }
    points++;
 }
 for(let i=0;i<b.i.length;i+=3){
   const grab=t=>new THREE.Vector3().fromArray(b.xyz,b.i[i+t]*3);
   const a=grab(0),u=grab(1).sub(a),v=grab(2).sub(a);
   assert(u.cross(v).length()>.0001,'degenerate roof at '+lot.id);
   faces++;
 }
}
assert.equal(models,before.near);
assert(min>22);
readPacific((x,z,w,d,t,h)=>{
 if(x< -4180||z> -740||z< -2750)return;
 const f=new Frame(null,[x,h,z],Math.cos(t),Math.sin(t));
 const q=frontOnGrid(f,w);
 if(!q)return;
 const point=f.child(q*w*.5,0,0,q*Math.PI*.5).at(0,0,.9);
 const dot=(point[0]-x)*f.rx+(point[2]-z)*f.rz;
 if(Math.abs(q*dot-w*.5-.9)>.003)odd++;
 exposed++;
});
console.log(faces,'pitched faces,',points,'vertices on detailed roofs,',allowed,'projecting trim vertices, closest to the line',min.toFixed(2),'m');
console.log(exposed,'possible street faces across the western neighbourhoods,',odd,'reversed');
assert(odd===0&&exposed>450);

assert(westGroveSites.length>1480);
let small=0;
const keys=new Set();
for(const [x,z,h,y] of westGroveSites){
   assert(y>6&&h>=8&&h<=31);
   const key=x+':'+z;
   assert(!keys.has(key));
   keys.add(key);
   if(h<13)small++;
}
console.log(keys.size,'hill plantings,',small,'under 13 metres');

const street=marinaStrip.geometry.attributes;
assert(street.uv.count>900&&street.position.count===street.uv.count);
for(let i=0;i<street.position.count;i++){
 const t=(-street.position.getX(i)-1322)/1617;
 const z=street.position.getZ(i)+2051-2*t;
 assert(Math.abs(street.uv.getX(i)-.5-z/29.2)<.0001);
 assert(Math.abs(street.uv.getY(i)-1+t)<.0001);
}
console.log(street.uv.count,'vertices projected on the eleven blocks of Lombard west');
