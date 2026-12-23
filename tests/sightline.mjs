// Verify that the actual cab and traffic lights do not cover the letters of
// the mast-mounted sign as we approach the dip from Jackson at normal FOV.
import assert from 'node:assert/strict';
import {mountLocal,mountCast} from './import-local.mjs';
import {localGame} from './local-game.mjs';
import {setupPose} from './poses.mjs';
const {window:w,G,tick,glue:g}=localGame({width:1280,height:720,expose:'registerActor,prepareCoach,useCoach,THREE,offsetPoint,sectors,routeFrame,DIPS'});
if(!process.env.STANDBY){await mountLocal(g);await mountCast(g,{levels:[0]});}
const {Vector3,Raycaster}=g.THREE;
const cam=g.camera,from=new Vector3(),target=new Vector3(),ray=new Raycaster();
const sign=g.sectors.find(s=>s.mesh.userData.prop==='Sign DIP').mesh;
const f=g.routeFrame(null,g.DIPS[0].s,0,.048),z=.438;
const xy=(x,y)=>{
  const v=new Vector3(...f.at(x,y,z)).project(cam);
  return [(1+v.x)*640,(1-v.y)*360];
};
for(const pose of ['mason-40','mason-let-go']){
 setupPose(pose,w);tick();
 g.scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);
 cam.getWorldPosition(from);
 const a=xy(-1.755,7.035),b=xy(1.755,4.765);
 let clear=0,total=0,blocked=[];
 const objs=[];
 g.scene.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent)objs.push(o);});
 for(const y of [5.51,5.9,6.29]){
   for(let k=-4;k<=4;k++){
      target.fromArray(f.at(k*.339,y,z));
      const distance=target.distanceTo(from);
      ray.set(from,target.sub(from).normalize());ray.far=distance+.025;
      const hit=ray.intersectObjects(objs,false)[0];
      if(hit?.object===sign&&Math.abs(hit.distance-distance)<.025)clear++;
      else blocked.push([hit?.object.name||hit?.object.userData.prop||'unknown',hit?.distance]);
      total++;
   }
 }
 console.log(pose,'sign (px)',(b[0]-a[0]).toFixed(1),'×',(b[1]-a[1]).toFixed(1),'visible rays',clear,'/',total);
 assert(b[0]-a[0]>45&&b[1]-a[1]>18);assert(a[1]>102&&b[1]<490);
 const textWidth=xy(1.602,5.9)[0]-xy(-1.602,5.9)[0];
 assert(textWidth>42&&b[1]-a[1]>29);
 assert.equal(clear,total,JSON.stringify(blocked));
}
