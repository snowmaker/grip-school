import {localGame} from './local-game.mjs';
import assert from 'node:assert/strict';
const {window:w,G,glue}=localGame({expose:'brakeShoes,moveControls,readFrame,locateCamera,filmViews,autoTransform,trafficRoutes,ST'});
const {brakeShoes,moveControls,readFrame,locateCamera,filmViews,autoTransform,trafficRoutes,ST}=glue;
w.__lesson('L4');
const s=ST.Lombard+23;
Object.assign(G.S,{s,v:4.247,lastV:4.247,state:'running',cleared:true,dwelling:false,locked:true,grip:1,stopIdx:1});
assert.equal(brakeShoes.length,4);
const amount=()=>{moveControls(0);return brakeShoes.map(({brake,j})=>Math.round(1000*(brake.position.z*j-.633)));};
w.__sim(.95);assert.deepEqual(amount(),Array(4).fill(29));
G.keys[' ']=true;w.__sim(2.36);const t=G.S.t;
assert.equal(G.S.wheel,.62,'contact at service pressure while the cable governs');
assert.deepEqual(amount(),Array(4).fill(0));
G.keys[' ']=false;w.__sim(1.3);assert.deepEqual(amount(),Array(4).fill(29));
readFrame(t-.2,G.S);assert.deepEqual(amount(),Array(4).fill(0));
readFrame(t,G.S);assert(amount().every(x=>x>=0&&x<=3),'release interpolation at 12 Hz');
for(const pressure of [.1,.5,.62,1]){
 G.S.wheel=pressure;
 assert.deepEqual(amount(),Array(4).fill(0),'shoes remain seated throughout the pressure range');
}
G.S.wheel=.05;assert(amount().every(x=>x>=14&&x<=15),'partial take-up of free travel');
console.log('Four wheelsets. Brake shoes travel 29 mm, release and repeat on seek ✓');
// Check every film viewpoint against even the cars hidden by lower difficulties.
const park=trafficRoutes().autos.filter(row=>row.kind==='park');
let n=0,cuts=[];
for(const row of park){
 const {pos,yaw,pitch}=autoTransform(row,row.s);
 for(let k=-56;k<=68;k++){
    const front=row.s+k*.25;
    for(const [id] of filmViews){
       const camera=locateCamera(id,front).pos;
       const x=camera[0]-pos[0],y=camera[1]-pos[1],z=camera[2]-pos[2];
       const across=x*Math.cos(yaw)-z*Math.sin(yaw);
       const along=x*Math.sin(yaw)+z*Math.cos(yaw);
       const height=y*Math.cos(pitch)+along*Math.sin(pitch);
       if(Math.abs(across)<1.13&&Math.abs(along)<2.65&&height<2.01)cuts.push({id,front,across,along,height});
       n++;
    }
 }
}
console.log(n,'parked vehicle / camera placements',cuts.length,'overlaps',cuts.slice(0,2));
assert.equal(cuts.length,0);
