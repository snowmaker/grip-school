// A CPU check of what Three sees. No timing assertions that depend on the
// development machine. For a real framebuffer comparison run occlusion.mjs.
import * as THREE from 'three';
import {localGame} from './local-game.mjs';
import {setupPose} from './poses.mjs';
import assert from 'node:assert/strict';
const {window:w,G,tick,glue:g}=localGame({expose:'bayGroup,skyU,distantCity,sun,ships,sails,sectors,cullCity,get elevated(){return !!tripod&&camera.position.y>44&&weather!=="fog"},get weather(){return weather},aim(y){lookYaw=y;}'});
const {camera:cam,scene,sun,sectors,bayGroup}=g;
const start=w.__lesson,seed=Number(process.env.VISIBILITY_SEED||28504);
w.__lesson=(id,settings)=>start(id,{seed,...settings});
const fr=new THREE.Frustum(),projection=new THREE.Matrix4();
const count=()=>{
 let tris=0,calls=0;
 scene.updateMatrixWorld(true);
 scene.traverseVisible(o=>{
   if(!o.isMesh||(o.frustumCulled&&!fr.intersectsObject(o)))return;
   tris+=Math.min(o.geometry.drawRange.count,(o.geometry.index?.count||o.geometry.attributes.position.count))/3*(o.isInstancedMesh?o.count:1);
   calls++;
 });
 return {tris,calls};
};
for(const name of ['market','powell','california','hyde-crest-hero','descent','first-shift','fog-class','service','beach-turntable']){
 setupPose(name,w);tick();
 cam.updateMatrixWorld();fr.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const reduced=count();
 assert.equal(g.skyU.clock.value,G.S.t);
 const fog=g.weather==='fog';
 if(fog)assert.equal(g.distantCity.visible,false,'towers submitted within fog bank');
 assert.equal(bayGroup.visible,!fog&&!['market','powell'].includes(name));
 const omitted=sectors.filter(row=>!row.mesh.visible);
 g.cullCity(cam.getWorldPosition(new THREE.Vector3()),null,null,false,g.elevated);bayGroup.visible=!fog;
 const full=count();
 const shadow=sun.shadow.getFrustum();
 for(const {mesh} of omitted){
    if(!mesh.visible||!mesh.parent.visible)continue;
    const box=mesh.geometry.boundingBox;
    assert(!mesh.castShadow||!shadow.intersectsBox(box),'removed visible shadow caster');
    assert(!fr.intersectsBox(box)||(fog&&box.clone().applyMatrix4(cam.matrixWorldInverse).max.z<=-180),'removed a visible building');
 }
 const saved=Math.round(full.tris-reduced.tris);
 if(name==='market'||name==='powell')assert(saved>40000);
 console.log(name,Math.round(reduced.tris),'triangles,',reduced.calls,'draws,',saved,'triangles omitted');
}
w.__lesson('L1');g.aim(1.22);tick();assert(bayGroup.visible,'side view clipped');
const sceneAt=()=>[...g.ships,...g.sails].map(row=>[...row.boat.position.toArray(),...row.boat.quaternion.toArray()]);
setupPose('bay-hero-804',w);tick();const a=sceneAt();
setupPose('bay-hero-65',w);tick();assert.notDeepEqual(sceneAt(),a);
setupPose('bay-hero-804',w);tick();assert.deepEqual(sceneAt(),a);
