import assert from 'node:assert/strict';
import {stage} from './stage.mjs';
const {westGrid,coveGrid,westernSlopes,westFacilities,demAt,bayGroup,BAYDATA,reliefLibrary}=
  stage('westGrid,coveGrid,westernSlopes,westFacilities,demAt,bayGroup,BAYDATA,reliefLibrary');
assert.equal(westGrid[2],16);assert.equal(coveGrid[2],4);
assert.equal(BAYDATA.cove.homes.filter(h=>h[6]).length,3);
assert(BAYDATA.cove.homes.length>43&&BAYDATA.west.homes.length>395);
for(const [x,z]of BAYDATA.cove.homes.filter(h=>h[6]))assert(demAt(coveGrid,x,z)<0,'solid terrain under pavilion');
for(const [x,z] of [[-1380,-3033],[-1575,-3125],[-1318,-2902]])assert(demAt(coveGrid,x,z)<0);
assert(demAt(coveGrid,-1414,-2689)>11);
const seams=new Map();
let shared=0,above=0,triangles=0;
for(const o of westernSlopes){
   const close=o.name.startsWith('Black Point');
   const grid=close?coveGrid:westGrid;
   const [x,z,s,w,h,y]=grid;
   assert.equal(o.parent,bayGroup);
   assert.equal(o.material.map,close?reliefLibrary.cove:reliefLibrary.west);
   const {position:p,color:c,normal:n,uv}=o.geometry.attributes;
   for(let i=0;i<p.count;i++){
      const u=(p.getX(i)-x)/s,v=(p.getZ(i)-z)/s;
      assert(u>=0&&v>=0&&u<w&&v<h);
      assert(Number.isFinite(c.getY(i))&&Number.isFinite(n.getX(i)));
      if(p.getY(i)===-12){assert(u===0||u===w-1||v===0||v===h-1);continue;}
      const k=u+v*w,tag=(close?'c':'w')+k;
      if(seams.has(tag)){assert.equal(seams.get(tag),p.getY(i));shared++;}
      seams.set(tag,p.getY(i));
      assert.equal(p.getY(i),y[k]);
      if(y[k]>0)above++;
      assert(Math.abs(uv.getX(i)*w-u-.125)<.0001);
   }
   triangles+=o.geometry.index.count/3;
}
assert(above>23000&&shared>60&&triangles<118000);
for(const [x,z,y,h]of BAYDATA.cove.trees){
   assert(h>4&&h<23);
   assert(y>.3&&Math.abs(demAt(coveGrid,x,z)-y)<15);
}
assert(westFacilities.every(x=>x.parent===bayGroup));
console.log('Western shore ·',triangles,'triangles,',shared,'seam heights,',BAYDATA.cove.trees.length,'trees and three clear pier basins');
