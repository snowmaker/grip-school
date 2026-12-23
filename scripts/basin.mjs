// Offline shadow and reflection data for Aquatic Park. Rasterize actual
// triangles, including gaps between piles, in two projections. No depth
// readback or secondary camera is needed in the running game.
import {stage} from '../tests/stage.mjs';
import {writeFileSync,renameSync,mkdirSync} from 'node:fs';
import {createCanvas,ImageData} from '@napi-rs/canvas';
const {mooredDraws,pier}=stage('mooredDraws,pier');
const w=1728,h=896,s=1.6,count=w*h;
const plane=()=>new Float32Array(count);
const deck=plane(),shadow=plane(),low=plane(),high=plane(),lowZ=plane();
let triangles=0;
function fill(vertices,n,cast,lum){
  const [[x,y,z],[a,b,c],[d,e,f]]=vertices;
  if(Math.max(y,b,e)<.01)return;
  const p=(x+cast*y*.422/.326+1320)*s,q=(z+cast*y*.851/.326+3220)*s;
  const u=(a+cast*b*.422/.326+1320)*s,v=(c+cast*b*.851/.326+3220)*s;
  const l=(d+cast*e*.422/.326+1320)*s,m=(f+cast*e*.851/.326+3220)*s;
  const area=(u-p)*(m-q)-(v-q)*(l-p);
  if(Math.abs(area)<.005)return;
  const left=Math.max(0,Math.floor(Math.min(p,u,l)));
  const right=Math.min(w-1,Math.ceil(Math.max(p,u,l)));
  const first=Math.max(0,Math.floor(Math.min(q,v,m)));
  const last=Math.min(h-1,Math.ceil(Math.max(q,v,m)));
  const inv=1/area;
  for(let j=first;j<=last;j++)for(let i=left;i<=right;i++){
     const t=i+.5-p,r=j+.5-q;
     const a1=((m-q)*t-(l-p)*r)*inv;
     if(a1<0||a1>1)continue;
     const a2=(-(v-q)*t+(u-p)*r)*inv;
     if(a2<0||a1+a2>1)continue;
     const height=y+a1*(b-y)+a2*(e-y);
     if(height<0)continue;
     const id=j*w+i;
     if(cast){shadow[id]=1;continue;}
     if(height<5.73&&height>lowZ[id]){
        low[id]=lum;
        lowZ[id]=height;
     }
     if(height>deck[id]){
        deck[id]=height;
        high[id]=lum;
     }
  }
}
for(const obj of [pier,...mooredDraws]){
  const g=obj.geometry,{position:p,color:t}=g.attributes,idx=g.index.array;
  for(let j=0;j<idx.length;j+=3){
     const v=Array.from(idx.subarray(j,j+3),k=>[p.getX(k),p.getY(k),p.getZ(k)]);
     const n=idx[j];
     const lum=Math.sqrt(.25*t.getX(n)+.59*t.getY(n)+.16*t.getZ(n));
     fill(v,n,0,lum);fill(v,n,1,lum);triangles++;
  }
}
function blur(data,r){
 const out=plane(),tmp=plane();
 for(let j=0;j<h;j++){
    let t=0;
    for(let i=-r;i<w;i++){
       if(i+r<w)t+=data[j*w+i+r];
       if(i>r)t-=data[j*w+i-r-1];
       if(i>=0)tmp[j*w+i]=t/(2*r+1);
    }
 }
 for(let i=0;i<w;i++){
    let t=0;
    for(let j=-r;j<h;j++){
       if(j+r<h)t+=tmp[(j+r)*w+i];
       if(j>r)t-=tmp[(j-r-1)*w+i];
       if(j>=0)out[j*w+i]=t/(2*r+1);
    }
 }
 return out;
}
const direct=blur(shadow,1),light=blur(shadow,4),contact=deck.map(v=>Math.min(1,v*2.8));
const narrow=blur(contact,2),broad=blur(contact,11),pad=blur(contact,28);
const color=new Uint8ClampedArray(count*4),preview=new Uint8ClampedArray(count*4);
let cells=0;
for(let i=0;i<count;i++){
  const x=i%w,z=(i/w)|0,k=4*i;
  const edge=Math.min(x,z,w-1-x,h-1-z);
  if(edge<5)continue;
  const occlusion=.17*shadow[i]+.288*direct[i]+.115*light[i]+.183*contact[i]+.345*narrow[i]+.4*broad[i]+.21*pad[i];
  if(occlusion>.015)cells++;
  color[k]=Math.round(occlusion*255);
  color[k+1]=Math.round(deck[i]*5);
  color[k+2]=Math.round((low[i]||high[i]*.4)*110)*2;
  color[k+3]=Math.round(high[i]*116)*2;
  preview[k]=Math.max(0,63-65*occlusion)+high[i]*166;
  preview[k+1]=Math.max(0,115-129*occlusion)+high[i]*146;
  preview[k+2]=Math.max(0,148-155*occlusion)+high[i]*134;
  preview[k+3]=255;
}
const file='work/surfaces/basin';
mkdirSync('work/surfaces',{recursive:true});
writeFileSync(file+'.part',color);
renameSync(file+'.part',file+'.raw');
const can=createCanvas(w,h);can.getContext('2d').putImageData(new ImageData(preview,w,h),0,0);
const small=createCanvas(w/2,h/2);
small.getContext('2d').drawImage(can,0,0,w/2,h/2);
writeFileSync(file+'-check.jpg',small.toBuffer('image/jpeg',94));
console.log(triangles,'source triangles,',cells,'shadow samples.');
