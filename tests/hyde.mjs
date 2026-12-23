// Sightlines are measured against the authored cab, including the curved
// top of the sash. The island and beacon come from the route's real shore data.
import assert from 'node:assert/strict';
import {localGame} from './local-game.mjs';
import {mountLocal,mountCast} from './import-local.mjs';
import {setupPose} from './poses.mjs';
const {G,tick,glue:g,window:w}=localGame({width:1280,height:720,expose:'sectors,registerActor,prepareCoach,useCoach,driverEye,eye,BAYDATA,unpack,shoreH,THREE,trainee'});
const {coach,nodes}=await mountLocal(g);await mountCast(g);
const {Vector3,Raycaster}=g.THREE;
const shape=g.unpack(g.BAYDATA.roofs.find(a=>a[0]===99202294)[1]).slice(0,-1);
const x=shape.reduce((a,b)=>a+b[0],0)/shape.length,z=shape.reduce((a,b)=>a+b[1],0)/shape.length;
const lighthouse=new Vector3(x,g.shoreH(x,z)+31,z);
const edge=g.unpack(g.BAYDATA.shore).sort((a,b)=>a[0]-b[0]);
const point=([x,z])=>new Vector3(x,2,z);
const targets=[lighthouse,point(edge[0]),point(edge.at(-1))];
const ray=new Raycaster(),eye=new Vector3(),hitPoint=new Vector3();
const mesh=[];coach.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent)mesh.push(o);});
const trees=g.sectors.filter(a=>['Street bark','Trunks','Foliage'].includes(a.mesh.userData.prop)).map(a=>a.mesh);
assert(trees.length>50,'No street trees');
const occluded=[];
let observations=0;
let clear=0,top=1,end=0,gripLow=0;
const screen=v=>{const p=v.clone().project(g.camera);return [.5+.5*p.x,.5-.5*p.y];};
const step=()=>{
   tick();g.scene.updateMatrixWorld(true);g.camera.updateMatrixWorld(true);
   g.camera.getWorldPosition(eye);
   assert.equal(g.trainee.mesh.visible,false);
   for(const target of targets){
      ray.set(eye,hitPoint.copy(target).sub(eye).normalize());
      ray.far=9;
      const h=ray.intersectObjects(mesh,false)[0];
      assert(!h,'Cab obstruction '+h?.object.name+' at '+(G.S.s-G.ST.Lombard).toFixed(2)+' m');
      clear++;
   }
   canopy();
   const [x,y]=screen(lighthouse);
   assert(x>.42&&x<.59&&y>.19&&y<.47,'Beacon under UI at '+[x,y]);
   top=Math.min(top,y);end=Math.max(end,y);
};
function canopy(){
   // Test the entire cutout, even clear texels. No alpha threshold or
   // temporal jitter may close the gap as a rider looks down the track.
   for(let i=0;i<=10;i++){
      const t=targets[1].clone().lerp(targets[2],i/10);
      t.y=2+35*Math.sin(Math.PI*i/10);
      ray.set(eye,hitPoint.copy(t).sub(eye).normalize());
      ray.far=142;
      const h=ray.intersectObjects(trees,false)[0];
      observations++;
      if(h){
         occluded.push([G.S.s-G.ST.Lombard,i,h.distance,h.point.x,h.point.y,h.point.z,h.point.y-G.P(G.S.s+h.distance).y].map(v=>v.toFixed(1)).join(' '));
      }
   }
}
setupPose('crest',w);
for(let i=-4;i<=72;i+=2){
   G.S.s=G.ST.Lombard+i;
   G.S.t=47+i/4.247;
   step();
   const [x,y]=screen(nodes.hand_grip_L.getWorldPosition(new Vector3()));
   assert(x>.31&&x<.69&&y<.769,'Grip under subtitles at '+[x,y]);
   gripLow=Math.max(gripLow,y);
}
setupPose('hyde-crest-cab',w);step();
const islandSpan=screen(targets[2])[0]-screen(targets[1])[0];
assert(islandSpan>.109&&islandSpan<.22);
console.log(clear,'rays clear, lighthouse Y',top.toFixed(3),'to',end.toFixed(3),'grip Y ≤',gripLow.toFixed(3),'scenic island',Math.round(1280*islandSpan),'px at 1280w');

setupPose('hyde-crest-hero',w);tick();
g.scene.updateMatrixWorld(true);
g.camera.getWorldPosition(eye);canopy();
assert.equal(observations,451);
assert.equal(occluded.length,0,'Obstruction at station, ray, distance and point '+occluded.slice(0,6).join(' / '));
console.log(observations,'tree sightlines clear at moving cab and both scenic presets.');
