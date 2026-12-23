import {packaged} from './packaged.mjs';
// Compare the indexed coast to the sampled elevations, all the way
// through the shoreline at y=0, and verify the distributed relief.
import assert from 'node:assert/strict';
import {stage} from './stage.mjs';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const {rockTerrain,islandBed,islandSites,shoreH,bayGroup,coastMaterial}=stage('rockTerrain,islandBed,islandSites,shoreH,bayGroup,coastMaterial');
const d=JSON.parse(readFileSync('data/bay.json'));
assert.equal(d.rock.walls.length,25);
assert.equal(d.rock.works.length,8);
assert.equal(islandSites.length,d.roofs.length);
const [x0,z0,k,w,h,heights]=islandBed;
assert.equal(heights.length,w*h);
assert.equal(k,2);
assert.equal(rockTerrain.parent,bayGroup);
assert.equal(rockTerrain.material,coastMaterial);
const g=rockTerrain.geometry,{position:p,uv,normal:n}=g.attributes;
const {array:idx}=g.index;
const entry=JSON.parse(readFileSync('data/fleet.json')).surfaces.find(s=>s.id==='island');
const colour=gunzipSync(readFileSync(packaged(entry.path)));
assert.equal(colour.length,w*h*64);
const samples=new Set();
for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const a=(x-x0)/k,b=(z-z0)/k;
   assert(Math.abs(heights[b*w+a]-y)<.00001);
   if(y>1)assert(Math.abs(shoreH(x,z)-y)<.001);
   const sx=Math.floor(uv.getX(i)*entry.width),sy=Math.floor(uv.getY(i)*entry.height);
   assert.equal(sx,4*a);assert.equal(sy,4*b);
   if(y>1)samples.add(colour.readUInt32LE((sx+sy*entry.width)*4));
   assert(n.getY(i)>0);
}
let coast=0;
for(let j=0;j<idx.length;j+=3){
   const y=[p.getY(idx[j]),p.getY(idx[j+1]),p.getY(idx[j+2])];
   if(Math.min(...y)<0&&Math.max(...y)>0)coast++;
}
assert(islandSites.find(v=>v.id===99202294).y>38);
assert(islandSites.find(v=>v.id===128245373).roof>55);
assert(coast>1150&&samples.size>2400);
console.log(p.count,'vertices,',idx.length/3,'triangles,',coast,'waterline crossings,',samples.size,'surface colours');
