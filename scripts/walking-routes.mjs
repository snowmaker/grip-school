// Export traversable footpath segments after buildings and fixed furniture are baked.
// Re-run after changing footprints, tree locations or street furniture.
import {stage} from '../tests/stage.mjs';
import {writeFileSync} from 'node:fs';
const {P,NODES,blockLots,widths,offsetPoint,trunks,fixturePoints,routeFrame}=stage();
function distanceSquared(x,z,points){
 let min=Infinity,inside=false;
 for(let j=0;j<points.length;j++){
   const [ax,az]=points[j],[bx,bz]=points[(j+1)%points.length],dx=bx-ax,dz=bz-az;
   if((az>z)!=(bz>z)&&x<ax+(z-az)*dx/dz)inside=!inside;
   const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/((dx*dx+dz*dz)||1)));
   min=Math.min(min,(x-ax-t*dx)**2+(z-az-t*dz)**2);
 }
 return inside?0:min;
}
const routes=[],sides=[];
for(let i=0;i<NODES.length-1;i++){
 const {s,name}=NODES[i],end=NODES[i+1].s;
 const near=blockLots.filter(l=>l.d<17&&l.s>=s-82&&l.s<end+82);
 const polygons=near.map(l=>{
   const xs=l.points.map(a=>a[0]),zs=l.points.map(a=>a[1]);
   return {l,x0:Math.min(...xs)-2,x1:Math.max(...xs)+2,z0:Math.min(...zs)-2,z1:Math.max(...zs)+2};
 });
 const inBuilding=(x,z,r)=>polygons.some(({l,x0,x1,z0,z1})=>x>=x0&&x<=x1&&z>=z0&&z<=z1&&distanceSquared(x,z,l.points)<r*r);
 const posts=fixturePoints.filter(([a])=>a>s-9&&a<end+9);
 const origin=P((s+end)/2);
 const trees=trunks.filter(([x,y,z])=>Math.abs(x-origin.x)<142&&Math.abs(z-origin.z)<142);
 for(let sign of [-1,1]){
  const selected=[];
  function clear(d,o){
     const [x,,z]=offsetPoint(d,o);
     if(trees.some(([u,h,v,r])=>(x-u)**2+(z-v)**2<(.528+r)**2))return false;
     if(posts.some(([t,l,w,len])=>Math.abs(t-d)<.42+Math.min(.86,.33*len)&&Math.abs(l-o)<.38+Math.min(w*.33,.58)))return false;
     if(inBuilding(x,z,.96))return false;
     return true;
  }
  for(let rel of [1.85,1.23,2.43,.81,2.98]){
    let current;
    const close=()=>{
      if(current&&current[1]-current[0]>=4.1)selected.push([...current,sign*rel]);
      current=null;
    };
    const from=Math.ceil((s+([12,17].includes(i)?22:11))*2),to=Math.floor((end-([11,16].includes(i)?22:11))*2);
    for(let m=from;m<=to;m++){
      const d=m/2;
      const o=widths(d)[sign===1?1:0]+sign*rel;
      if(clear(d,o)){if(!current)current=[d,d];current[1]=d;}else close();
    }
    close();
  }
  // Prefer room for a whole stride and fairly long segments, with two metres
  // between the endpoints of successive walks.
  selected.sort((a,b)=>b[1]-b[0]-a[1]+a[0]);
  const spans=[];
  for(let [a,b,o]of selected){
    while(a+4<=b){
       const cross=spans.find(t=>a<=t[1]+1.65&&b>=t[0]-1.65);
       if(!cross){spans.push([a,b,o]);break;}
       if(b-cross[1]>cross[0]-a)a=cross[1]+2;else b=cross[0]-2;
    }
  }
  if(!spans.length)sides.push(name+(sign>0?' right':' left'));
  for(let [a,b,o] of spans.sort((u,v)=>u[0]-v[0]))routes.push([i,a,b,Math.round(o*100)]);
 }
}
console.log('Footpaths',routes.length,Math.round(routes.reduce((n,[i,a,b])=>n+b-a,0))+' m clear. No clear stretch above 4 m on',sides);
writeFileSync('data/walks.json',JSON.stringify(routes));
