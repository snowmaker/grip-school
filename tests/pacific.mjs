// Validate the relatively large western layer in its compressed form and
// again after triangulation. Point coordinates follow the Market origin.
import assert from 'node:assert/strict';
import {stage} from './stage.mjs';
const {broadwayStrip,avenueAxis,avenueStart,avenueEnd,avenueWidth,BAYDATA,THREE,distantCity,pacificGroup,pacificGrid,pacificMap,pacificBlocks,pacificGround,
       readPacific,avenueMeshes,readAvenues,nearestStation,P,sectors}=
 stage('broadwayStrip,avenueAxis,avenueStart,avenueEnd,avenueWidth,BAYDATA,THREE,distantCity,pacificGroup,pacificGrid,pacificMap,pacificBlocks,pacificGround,readPacific,avenueMeshes,readAvenues,nearestStation');
assert.equal(pacificGroup.parent,distantCity);
const [x0,z0,s,w,h,grid]=pacificGrid;
assert.equal(w,288);assert.equal(h,176);assert.equal(s,20);
assert.equal(grid.length,w*h);assert(grid.every(Number.isFinite));
assert(Math.max(...grid)>116);
assert.equal(atob(BAYDATA.pacific.rows).length%13,0);
assert.equal(atob(BAYDATA.pacific.trees).length%5,0);
const plans=new Set(),trunks=new Set();
let buildings=0,shade=0,high=0,min=Infinity,vertices=0,checked=0;
readPacific((x,z,width,depth,t,y,ground,light)=>{
   assert([x,z,width,depth,t,y,ground,light].every(Number.isFinite));
   assert(x>=x0&&x<=-1310&&z>=z0&&z<455&&t>=0&&t<=Math.PI);
   assert(width>=depth&&depth>=1.75&&width<=212&&y>2&&y<150&&ground>=1.4);
   assert(light>=.4&&light<=1);
   const key=[x,z,width,depth].join(',');
   assert(!plans.has(key),'duplicate parcel '+key);
   plans.add(key);
   buildings++;if(y>=20)high++;if(light<.6)shade++;
});
assert(buildings>=8550&&high>130&&shade>300);
readAvenues((x,z,height,tree)=>{
   const key=[Math.floor(x/4),Math.floor(z/4)].join(',');
   assert(!trunks.has(key));trunks.add(key);
   assert(height>=4&&height<=20&&tree>=0&&tree<8);
   const p=P(nearestStation(x,z));
   min=Math.min(min,Math.hypot(x-p.x,z-p.z));
});
assert(trunks.size>10000&&min>165,'street tree overlapping close scenery');
for(const mesh of pacificGround){
   assert(mesh.material.map===pacificMap&&mesh.parent===pacificGroup);
   const {position:p,uv}=mesh.geometry.attributes;
   for(let i=0;i<p.count;i++){
      const u=(p.getX(i)-x0)/s,v=(p.getZ(i)-z0)/s;
      if(p.getY(i)===-12)continue;
      assert.equal(p.getY(i),grid[u+v*w]);
      assert(Math.abs(uv.getX(i)*w-u-.125)<1e-4);
      assert(Math.abs(uv.getY(i)*h-v-.125)<1e-4);
      vertices++;
   }
}
assert(pacificBlocks.length<65&&avenueMeshes.length<70);
for(const m of [...pacificBlocks,...avenueMeshes]){
   assert(m.parent===pacificGroup&&!m.castShadow&&!m.receiveShadow);
   assert(sectors.some(x=>x.mesh===m));
   const g=m.geometry;
   assert(g.boundingBox&&g.boundingSphere);
   for(const {array:a}of Object.values(g.attributes))assert(a.every(Number.isFinite));
   checked+=g.index.count/3;
}
assert(checked<420000);
console.log(buildings,'western roof masses,',high,'over 20 m,',shade,'in shade,',vertices,'DEM and UV matches');
console.log(trunks.size,'surveyed crown sites, closest',min.toFixed(1),'m,',pacificBlocks.length,'roof sectors and',avenueMeshes.length,'tree sectors,',checked,'triangles');

// Check the painted lane and divider against both overlapping terrain
// grids at the seam between the last two city surveys.
assert(broadwayStrip.length>=3);
let uvCount=0,minT=1e6,maxT=0;
for(const m of broadwayStrip){
   const {position:p,uv}=m.geometry.attributes;
   for(let i=0;i<p.count;i++){
      const t=-p.getX(i),z=p.getZ(i);
      assert(Math.abs(t-avenueStart-(1-uv.getY(i))*(avenueEnd-avenueStart))<.001);
      assert(Math.abs(z-avenueAxis(t)-(uv.getX(i)-.5)*avenueWidth)<.001);
      minT=Math.min(minT,t);maxT=Math.max(maxT,t);uvCount++;
   }
}
assert(minT<=avenueStart&&maxT>=avenueEnd&&uvCount>900);
console.log(uvCount,'vertices aligned across',broadwayStrip.length,'Broadway pavement sectors');
