import * as THREE from 'three';
import assert from 'node:assert/strict';
import {stage} from './stage.mjs';
const {trolleyBays,alignWires,wireSkin,routeFrame,P}=stage('trolleyBays,alignWires,wireSkin');
const count=trolleyBays.length;
assert.equal(count,8);
// A dark wire at half a pixel should have half the integrated opacity of
// a dark wire at one pixel. Test actual texture samples, including the edges.
const {data,width:w}=wireSkin.map.image;
for(let y=0;y<w;y++){
 const sample=x=>data[(y*w+x)*4+3]/255;
 let sum=0;
 for(let x=0;x<w;x++){
   sum+=sample(x);
   assert.equal(sample(x),sample(w-1-x));
 }
 assert(Math.abs(sum-y*(w-1)/w)<.09,'aliasing at coverage '+y);
}
let total=0,clear=Infinity,drift=0;
const eye=new THREE.PerspectiveCamera(56,16/9,.08,16000),frustum=new THREE.Frustum();
for(const {s,mesh,points,pos,uv}of trolleyBays){
 const f=routeFrame(null,s);
 const target=new THREE.Vector3(...f.at(0,6.4,-2));
 for(const {v}of points){
   if(Math.hypot(v.x-f.origin[0],v.z-f.origin[2])<12)clear=Math.min(clear,v.y-P(s).y);
 }
 for(const H of [420,720,1440,2160]){
    for(const back of [6,28,76,225]){
       eye.position.fromArray(f.at(.15,2.09,back));eye.lookAt(target);eye.updateMatrixWorld();
       frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
       alignWires(eye,eye.position,frustum,H);
       assert(mesh.visible);
       for(let i=0;i<points.length;i++){
          const {v,r}=points[i],n=i*2;
          const a=new THREE.Vector3().fromBufferAttribute(pos,n),b=new THREE.Vector3().fromBufferAttribute(pos,n+1);
          const out=new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes.normal,n);
          assert(Math.abs(out.length()-1)<1e-6&&Math.abs(out.dot(points[i].axis))<1e-6);
          const half=a.distanceTo(b)/2;
          const center=a.add(b).multiplyScalar(.5);
          drift=Math.max(drift,center.distanceTo(v));
          const u=uv.getY(n)-.5/w;
          assert(u>0&&u<1);
          assert(Math.abs(half*u-r)<.0002,'diameter changed');
          total++;
       }
    }
 }
}
assert(drift<.0003);
assert(clear>5.8,'contact wire too low for a car');
console.log(count,'crossings,',total,'sample points.',clear.toFixed(2),'m minimum height over the line,',(drift*1000).toFixed(2),'mm maximum projected centre movement. Integrated opacity matches distance ✓');
