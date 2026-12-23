// Optional pixel check using the local ANGLE pbuffer. No browser or network.
// Run with taskset -c 1,2 node tests/occlusion.mjs on a shared machine.
import assert from 'node:assert/strict';
import {localGame} from './local-game.mjs';
import {localContext} from './native-gl.mjs';
import {setupPose} from './poses.mjs';
import {Vector3} from 'three';
const width=304,height=171;
// Render the exact same path twice. Comparing a temporally accumulated,
// tone-mapped scene against a direct draw measures optics, not culling.
const store=new Map([['grip_options',JSON.stringify({graphics:'fast'})]]);
const {window:w,G,tick,glue:g}=localGame({width,height,store,context:localContext,expose:'perf,skyU,bayGroup,sun,cullCity,updateHarbour,get elevated(){return !!tripod&&camera.position.y>44&&weather!=="fog"},get weather(){return weather},setAim(yaw,pitch){lookYaw=yaw;lookPitch=pitch;}'});
// Hold traffic and the parked row still across repeat runs. Select a
// different service seed with VISIBILITY_SEED for a second pair of views.
const start=w.__lesson,seed=Number(process.env.VISIBILITY_SEED||28504);
w.__lesson=(id,settings)=>start(id,{seed,...settings});
g.sun.shadow.mapSize.set(512,512);
const gl=g.renderer.getContext(),scan=()=>{
 const buf=new Uint8Array(width*height*4);
 gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,buf);
 return buf;
};
let total=0,over=0,max=0;
for(const name of ['market',298,574,'powell',713,'california','hyde-crest-hero','descent','first-shift','fog-class','service','beach-turntable']){
 if(typeof name==='number'){
    w.__lesson('L2');G.S.s=name;
    g.setAim(name===298?.389:name===574?-.39:0,-.116);
 }else setupPose(name,w);
 g.renderer.shadowMap.needsUpdate=true;
 tick(.016);
 assert.equal(g.perf.post,'Direct');
 const current=scan(),tris=w.__tris;
 // Panorama mode extends the range of the distant blocks at Lombard.
 // Removing the frustum must keep those blocks in the reference too.
 g.cullCity(g.camera.getWorldPosition(new Vector3()),null,null,false,g.elevated);
 g.bayGroup.visible=g.weather!=='fog';g.updateHarbour(g.skyU.clock.value);
 g.renderer.shadowMap.needsUpdate=true;
 g.renderer.render(g.scene,g.camera);
 const reference=scan();let count=0,worst=0;
 for(let i=0;i<reference.length;i+=4){
   let d=0;
   for(let j=i;j<i+3;j++)d=Math.max(d,Math.abs(reference[j]-current[j]));
   if(d>3)count++;
   worst=Math.max(worst,d);
 }
 total+=width*height;over+=count;max=Math.max(worst,max);
 console.log(name,g.elevated?'panorama':'street',count+'/'+width*height,'pixels changed >3/255, maximum',worst,'triangles omitted',g.renderer.info.render.triangles-tris);
 assert.equal(gl.getError(),0);
}
gl.close();
console.log({seed,total,over,max});
assert(over<total*.003&&max<28,'visible change due to culling');
