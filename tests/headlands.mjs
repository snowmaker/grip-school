// Validate the RLE-decoded heights, the border between patches and the
// route-specific exclusions. In particular Alcatraz has a separate surface.
import assert from 'node:assert/strict';
import {stage} from './stage.mjs';
const {northGrid,northSegments,demAt,ridgeMaterial,bayGroup,BAYDATA}=stage('northGrid,northSegments,demAt,ridgeMaterial,bayGroup,BAYDATA');
const [X,Z,step,W,H,Y]=northGrid;
assert.equal(step,20);
assert.equal(Y.length,W*H);
assert.equal(BAYDATA.marin.buildings.length,62);
assert(northSegments.length>6);
let peak=0,angel=0,sea=0,land=0,tris=0;
const shared=new Map();
let links=0,curtains=0;
for(let k=0;k<Y.length;k++){
   const x=X+(k%W)*step,z=Z+Math.floor(k/W)*step;
   const h=Y[k];
   assert(h>=-4&&h<=360);
   if(h>0)land++;else sea++;
   peak=Math.max(peak,h);
   if(x>-2100&&x<680&&z<-7550&&z>-9810)angel=Math.max(angel,h);
   if(Math.hypot(x+614,z+4825)<303)assert.equal(h,-4);
}
assert(peak>335&&angel>232&&angel<260);
assert(land>50000&&sea>146000);
for(const [x,z]of [[-5366,-4065],[-5366,-5365],[-724,-4035],[-112,-6970]]){
  assert(demAt(northGrid,x,z)<=0);
}
for(const patch of northSegments){
  assert.equal(patch.parent,bayGroup);
  assert.equal(patch.material,ridgeMaterial);
  const {geometry}=patch,{position:p,color,uv}=geometry.attributes;
  assert.equal(color.count,p.count);
  assert.equal(uv.count,p.count);
  assert.equal(geometry.index.count%3,0);
  for(const k of geometry.index.array)assert(k<p.count);
  tris+=geometry.index.count/3;
  for(let i=0;i<p.count;i++){
     const a=(p.getX(i)-X)/step,b=(p.getZ(i)-Z)/step,y=p.getY(i);
     const k=a+W*b;
     if(y===-12){assert(a===0||b===0);curtains++;continue;}
     assert.equal(Y[k],y);
     if(shared.has(k)){assert.equal(shared.get(k),y);links++;}
     shared.set(k,y);
     assert(Math.abs(uv.getX(i)*W-a-.125)<.00005);
     assert(Math.abs(uv.getY(i)*H-b-.125)<.00005);
     assert(Number.isFinite(color.getZ(i)));
  }
}
assert(curtains>70&&links>300);
assert(tris<154000&&tris>100000);
console.log(northSegments.length,'sectors ·',land,'land heights · Angel Island',angel,'m ·',tris,'triangles ·',links,'seams ·',curtains,'edge vertices');
