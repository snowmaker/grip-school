// Check the delivered rig against the actual corner posts in both
// directions as well as the fallback controls exercised by turn.mjs.
import {strict as assert} from 'node:assert';
import {localGame} from './local-game.mjs';
import {mountLocal,mountCast} from './import-local.mjs';
import {setupPose} from './poses.mjs';
const {glue:g,G,window:w,tick}=localGame({expose:'prepareCoach,useCoach,registerActor,actingSlots,turnCrew,pushers,turnActors,updateCast,turnPosition,get clock(){return turning},THREE'});
await mountLocal(g);await mountCast(g);
const V=g.THREE.Vector3,pt=new V();
for(const [name,id]of [['post-grip','lou'],['turn-front','caleb']]){
   setupPose(name,w);tick(.016);
   const shown=w.__crew().find(a=>a.id===id);
   assert.equal(shown?.lod,0,name+' must show the full rig');
   assert.equal(shown.clip,'push_turntable');
}
for(const site of ['market','beach']){
 G.turn(site,13);tick(.016);
 const table=g.clock.table;
 let worst=0,maxGap=0,drift=0,stands=0,n=0;
 const contact=new Map();
 for(let j=0;j<=224;j++){
    const t=4+j/14;
    g.clock.time=t;g.clock.angle=g.turnPosition(t);
    g.turnActors();
    g.camera.position.set(table.x,table.y+13,table.z+4);
    g.camera.lookAt(table.x,table.y+1,table.z);
    g.camera.fov=66;g.camera.updateProjectionMatrix();
    g.updateCast(t);g.car.updateMatrixWorld(true);
    assert.equal(g.actingSlots.length,2);
    assert(g.pushers.every(p=>!p.mesh.visible));
    for(const actor of g.actingSlots){
       assert.equal(actor.clip,'push_turntable');
       const rear=actor.asset.id==='lou';
       for(const side of ['l','r']){
          const h=actor.bones['hand_'+side];
          g.car.worldToLocal(h.localToWorld(pt.fromArray(h.userData.grip)));
          const gap=Math.hypot(pt.x-(rear?-.995:.995),pt.z-(rear?3.917:-3.888));
          if(rear)worst=Math.max(worst,gap);else maxGap=Math.max(maxGap,gap);
          n++;
          const toe=actor.bones['ball_'+side];
          toe.getWorldPosition(pt);
          const id=actor.seat+side;
          const prev=contact.get(id);
          // The ball marker is not the sole. During heel strike and toe
          // off it moves horizontally within centimetres of the floor.
          // Use the stance interval of the 1.6 second push cycle instead.
          const stance=(actor.phase/1.6+(side==='l'?0:.5))%1;
          if(stance>=.225&&stance<=.716){
             assert(Math.abs(pt.y-g.car.position.y-.036)<.012,"toe should be down");
             if(prev){drift=Math.max(drift,prev.distanceTo(pt));stands++;}
             contact.set(id,pt.clone());
          }else contact.delete(id);
       }
    }
 }
 const mm=x=>(1000*x).toFixed(2)+' mm';
 console.log(site,n,'palms. Rear',mm(worst),'front',mm(maxGap),stands,'successive planted shoes, largest motion',mm(drift));
 assert(worst<.002&&maxGap<.004);
 assert(stands>250&&drift<.008);
}
