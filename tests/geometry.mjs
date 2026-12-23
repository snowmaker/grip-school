// Fast CPU mesh validation for the actual scene construction code. The browser tests supply the visual checks.
import * as THREE from 'three';
import {stage} from './stage.mjs';
import assert from 'node:assert/strict';
const start=performance.now(),data=stage(),scene=data.scene;
const {ST,P,NODES,ART,TERMINAL}=data;
console.log('build',Math.round(performance.now()-start)+' ms','lots',data.blockLots.length,'atlas',ART.cells.reduce((a,b)=>a+b,0),'of',ART.cells.length);
let bytes=0,triangles=0,seen=new Set();
scene.traverse(o=>{
 if(!o.isMesh||seen.has(o.geometry))return;
 const g=o.geometry;seen.add(g);const p=g.attributes.position;
 if(g.index)bytes+=g.index.array.byteLength;
 triangles+=(g.index?.count||p.count)/3;
 for(let attr of Object.values(g.attributes)){
    bytes+=attr.array.byteLength;
    if(attr.array instanceof Float32Array)for(const v of attr.array)if(!Number.isFinite(v))throw Error('bad coordinate '+v);
 }
});
console.log('buffers',(bytes/1e6).toFixed(1)+' MB',triangles.toLocaleString()+' tris total',seen.size+' unique geometries');
assert.ok(TERMINAL>3300&&TERMINAL<3450);
for(let [name,g]of [['Bush',.17],['Lombard',-.21]])assert.ok(Math.abs(P(ST[name]+40).g-g)<.001,name);
for(let n of NODES)assert.ok(Math.abs(P(n.s).g)<.005&&Number.isFinite(n.s));
for(let s of [8,ST.Bush+20,ST.Mason-12,ST.Lombard+12,TERMINAL]){
 const p=P(s),cam=new THREE.PerspectiveCamera(60,16/9,.08,20000);cam.position.set(p.x,p.y+3,p.z);cam.rotation.set(Math.atan(p.g),p.th,0,'YXZ');cam.updateMatrixWorld();
 const fr=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 data.cullCity(cam.position);let t=0,d=0;
 scene.updateMatrixWorld();scene.traverseVisible(o=>{if(o.isMesh&&fr.intersectsObject(o)){d++;t+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}});
 console.log('view',Math.round(s),'calls',d,'tris',t);
}
