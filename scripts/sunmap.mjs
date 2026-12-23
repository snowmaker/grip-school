// Offline orthographic raster of the full street grid, in the sun basis
// used by Car 27. The game interpolates visibility, never wall depth.
import {stage} from '../tests/stage.mjs';
import {writeFileSync,mkdirSync,renameSync}from 'node:fs';
const {cityLight,sectors,distantCity,pioneerHomes,coitLandmark}=stage('cityLight,distantCity,pioneerHomes,coitLandmark');
const {across:U,high:V,centre,scale,size}=cityLight;
const w=size.x,h=size.y;
const sun=new Float32Array(w*h);
function raster(mesh){
 const {index,attributes}=mesh.geometry;
 const n=attributes.position.count,points=attributes.position.array;
 const a=new Float32Array(n),b=new Float32Array(n);
 for(let i=0;i<n;i++){
    const x=points[3*i],y=points[3*i+1],z=points[3*i+2];
    a[i]=(x*U.x+y*U.y+z*U.z-centre.x)*scale.x;
    b[i]=(x*V.x+y*V.y+z*V.z-centre.y)*scale.y;
 }
 let count=0;
 const ix=index.array;
 for(let i=0;i<ix.length;i+=3){
    const p=ix[i],q=ix[i+1],r=ix[i+2];
    const x=a[p],y=b[p],dx=a[q]-x,dy=b[q]-y,ex=a[r]-x,ey=b[r]-y;
    const det=dx*ey-ex*dy;
    if(Math.abs(det)<.012)continue;
    const k=1/det;
    const a0=Math.max(0,Math.floor(Math.min(x,a[q],a[r]))),b0=Math.max(0,Math.floor(Math.min(y,b[q],b[r])));
    const a1=Math.min(w,Math.ceil(Math.max(x,a[q],a[r]))),b1=Math.min(h,Math.ceil(Math.max(y,b[q],b[r])));
    const base=points[3*p+1],dz=points[3*q+1]-base,ez=points[3*r+1]-base;
    for(let j=b0;j<b1;j++)for(let l=a0;l<a1;l++){
       const u=l+.5-x,v=j+.5-y,m=(u*ey-v*ex)*k;
       if(m<0||m>1)continue;
       const n=(v*dx-u*dy)*k;
       if(n<0||m+n>1)continue;
       const at=j*w+l;
       sun[at]=Math.max(sun[at],base+dz*m+ez*n);
    }
    count++;
 }
 return count;
}
let faces=0;
const selected=sectors.map(s=>s.mesh).filter(m=>m.userData.photoRadius||m.parent===distantCity||m.userData.prop==='Chestnut 1000');
const parts=new Set([...selected,...pioneerHomes.plots,coitLandmark.shaftMesh]);
for(const part of parts)faces+=raster(part);
const result=new Uint8Array(w*h*4);
let lit=0;
const depth=new Uint8ClampedArray(w*h);
for(let i=0;i<w*h;i++){
   if(sun[i]>0)lit++;
   depth[i]=sun[i]*.8;
}
for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){
   const k=j*w+i;
   result[k*4]=depth[k];result[k*4+1]=depth[k+1];
   result[k*4+2]=depth[k+w];result[k*4+3]=depth[k+w+1];
}
mkdirSync('work/surfaces',{recursive:true});
const dest='work/surfaces/sunmap.raw';
writeFileSync(dest+'.part',result);
renameSync(dest+'.part',dest);
console.log(parts.size,'meshes',faces,'faces',lit,'cells · node scripts/pack-surfaces.mjs sunmap='+w+'x'+h);
