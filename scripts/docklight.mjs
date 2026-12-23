// Directional and sky visibility at individual vertices of the pier, vessels,
// salvaged metal, railings and lamps. Offline CPU rasterisation. Bake before
// regenerating basin.mjs when changing boat geometry.
import {stage} from '../tests/stage.mjs';
import {writeFileSync,mkdirSync,renameSync}from 'node:fs';
const {pier,mooredDraws}=stage('pier,mooredDraws');
const objects=[pier,...mooredDraws];
const verts=[],index=[];
for(const o of objects){
  const shift=verts.length/3;
  const {attributes:a,index:ix}=o.geometry;
  for(const k of ix.array)index.push(k+shift);
  for(const x of a.position.array)verts.push(x);
}
const n=verts.length/3;
const x=new Float32Array(n),y=new Float32Array(n),z=new Float32Array(n);
const direct=new Float32Array(n),shade=new Float32Array(n);
const levels=new Uint8Array(4*256*Math.ceil((64+n)/1024));
const table=new DataView(levels.buffer);
table.setUint32(0,n,true);table.setUint32(4,objects.length,true);
objects.forEach((o,j)=>table.setUint32(8+4*j,o.geometry.attributes.position.count,true));
let sunlight=0,sky=0;
function view(a,b,c,sun=false){
 const h=Math.hypot(a,c),s=Math.hypot(h,b),A=c/h,C=-a/h;
 const resolution=sun?6.24:2.86;
 let minX=1e5,minY=1e5,maxX=-1e5,maxY=-1e5;
 for(let i=0;i<n;i++){
    const p=verts[i*3],q=verts[i*3+1],r=verts[i*3+2];
    const u=resolution*(p*A+r*C),v=resolution*((-b*(p*a+r*c)/h+q*h)/s);
    x[i]=u;y[i]=v;z[i]=(p*a+q*b+r*c)/s;
    minX=Math.min(minX,u);minY=Math.min(minY,v);
    maxX=Math.max(maxX,u);maxY=Math.max(maxY,v);
 }
 const w=5+Math.ceil(maxX-minX),rows=5+Math.ceil(maxY-minY);
 const depth=new Float32Array(w*rows).fill(-1e7);
 for(let i=0;i<n;i++){x[i]+=2-minX;y[i]+=2-minY;}
 for(let i=0;i<index.length;i+=3){
    const p=index[i],q=index[i+1],r=index[i+2];
    const u=x[p],v=y[p],dx=x[q]-u,dy=y[q]-v,ex=x[r]-u,ey=y[r]-v;
    const scale=dx*ey-dy*ex;
    if(Math.abs(scale)<.007)continue;
    const x0=Math.floor(Math.min(u,x[q],x[r])),x1=Math.ceil(Math.max(u,x[q],x[r]));
    const y0=Math.floor(Math.min(v,y[q],y[r])),y1=Math.ceil(Math.max(v,y[q],y[r]));
    const k=1/scale,base=z[p],dz=z[q]-base,ez=z[r]-base;
    for(let j=y0;j<y1;j++)for(let l=x0;l<x1;l++){
       const s=l+.5-u,t=j+.5-v;
       const m=(s*ey-t*ex)*k;
       if(m<0||m>1)continue;
       const o=(t*dx-s*dy)*k;
       if(o<0||m+o>1)continue;
       const off=j*w+l,d=base+m*dz+o*ez;
       if(d>depth[off])depth[off]=d;
    }
 }
 if(sun)sunlight++;else sky++;
 const shadow=(ix,near)=>{
    const diff=depth[ix]-near;
    if(diff<=0)return 0;
    if(sun)return Math.min(1,diff*5);
    return Math.min(1,diff*3)/(1+.024*diff*diff);
 };
 for(let i=0;i<n;i++){
    const u=x[i]-.5,v=y[i]-.5,k=u|0,j=v|0,off=j*w+k;
    const m=u-k,l=v-j,near=z[i]+(sun?.107:.226);
    const t=(1-l)*((1-m)*shadow(off,near)+m*shadow(off+1,near))
       +l*((1-m)*shadow(off+w,near)+m*shadow(off+w+1,near));
    if(sun)direct[i]+=t;else shade[i]+=t;
 }
}
for(const da of [-.021,0,.021])view(-.422+da,.326-.18*da,-.851-da*.4,true);
for(let j=0;j<12;j++){
  const u=(j+.5)/12,y=.115+.816*u,r=Math.sqrt(1-y*y),angle=j*2.39996;
  view(r*Math.cos(angle),y,r*Math.sin(angle));
}
let bright=0,shadow=0;
for(let i=0;i<n;i++){
   const ao=Math.min(1,shade[i]/sky*1.42),sun=direct[i]/sunlight;
   const amount=(1.-ao*.558)*(1.-sun*.431);
   levels[i+64]=Math.floor(255*amount);
   if(amount>.91)bright++;if(amount<.61)shadow++;
}
console.log(n,'vertices ·',index.length/3,'triangles ·',bright,'in sun ·',shadow,'in shade');
mkdirSync('work/surfaces',{recursive:true});
writeFileSync('work/surfaces/docklight.part',levels);
renameSync('work/surfaces/docklight.part','work/surfaces/docklight.raw');
console.log('docklight=256x'+(levels.length/1024));
