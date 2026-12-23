// Survey the actual deck, retaining walls and both tunnel lanes. The lower
// road is deliberately absent from traffic physics, which runs on the rim.
import assert from 'node:assert/strict';
import {stage} from './stage.mjs';
import * as THREE from 'three';
const {routeFrame,ST,P,sectors,boreFloor,lotHeight}=stage('boreFloor,lotHeight');
const span=sectors.find(s=>s.mesh.userData.crossCourse==='Broadway').mesh;
span.updateWorldMatrix(true,false);
const f=routeFrame(null,ST.Broadway);
const probe=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),up=new THREE.Vector3(0,1,0);
const point=(x,y,z)=>new THREE.Vector3(...f.at(x,y,z));
let road=0,max=0,side=0,arch=0,min=1e3;
for(let z of [6.91,10.62,14.08,17.32]){
    for(let x=-139.345;x<57.2;x+=1.613){
       const h=boreFloor(Math.min(54.31,x));
       probe.set(point(x,h+1.641,z),down);
       const hit=probe.intersectObject(span,false)[0];
       assert(hit,'void in lower road at '+x+', '+z);
       max=Math.max(max,Math.abs(hit.distance-1.641));
       road++;
       if(x>-11&&x<9||x>54.42){
          probe.set(point(x,h+1.641,z),up);
          const ceiling=probe.intersectObject(span,false)[0];
          assert(ceiling);
          min=Math.min(min,1.641+ceiling.distance);
          arch++;
       }
    }
}
console.log(road,'samples of west approach, grade error',max.toFixed(5),'m, minimum of',arch,'headrooms',min.toFixed(3),'m');
assert(max<.006&&min>4.18);
let tyre=0;
for(let z of [-6.62,-1.86,1.842,22.18,24.74,26.34,27.68]){
    for(let x=-101.97;x<103.87;x+=1.709){
       if(x>-12.91&&x<10.088)continue;
       const [X,Y,Z]=f.at(x,0,z),h=lotHeight(X,Z);
       probe.set(new THREE.Vector3(X,h+.992,Z),down);
       const hit=probe.intersectObject(span,false)[0];
       assert(hit,'missing frontage street at '+x+', '+z);
       const error=Math.abs(hit.point.y-h-(z>26?.151:z>20?-.015:-.008));
       assert(error<.063,'incorrect slope by '+error+' at '+x+', '+z);
       tyre=Math.max(tyre,error);side++;
    }
}
console.log(side,'upper road and sidewalk contacts, maximum DEM chord error',tyre.toFixed(3),'m');
for(let k=-10;k<=10;k++)assert(Math.abs(P(ST.Broadway+k).g)<.001);

// An outlet once transformed its conduits through the street frame twice.
// The geometry was finite, but its bounds moved under another district
// and the visibility pass removed the entire bridge.
const walls=sectors.find(s=>s.mesh.userData.prop==='Broadway tunnel walls').mesh;
const lamps=sectors.find(s=>s.mesh.userData.prop==='Underpass reflected light').mesh;
const sizes=[];
for(const row of sectors.filter(s=>s.mesh===span||s.mesh===walls||s.mesh===lamps)){
   const {center:c,radius:r}=row.mesh.geometry.boundingSphere;
   const p=P(ST.Broadway);
   assert(r<212&&Math.hypot(c.x-p.x,c.z-p.z)<91,'misplaced bridge geometry');
   assert((c.x-p.x)**2+(c.z-p.z)**2<row.r2);
   sizes.push(r.toFixed(2));
}
assert.equal(sizes.length,3);
let sides=0;
for(const direction of [-1,1]){
  const across=new THREE.Vector3(...f.at(0,0,direction)).sub(new THREE.Vector3(...f.origin)).normalize();
  for(let x=-142.14;x<54;x+=2.43){
    const [X,,Z]=f.at(x,0,direction>0?19.76:5.34);
    const rim=lotHeight(X,Z)-f.origin[1]+.327;
    const floor=boreFloor(x);
    assert(rim>floor+.2,'inverted wall at '+x+' '+(rim-floor));
    probe.set(point(x,floor+Math.min(1.48,(rim-floor)*.54),12.55),across);
    const hit=probe.intersectObject(walls,false)[0];
    assert(hit&&hit.distance>7&&hit.distance<7.32,'missing road wall at '+x);
    sides++;
  }
}
console.log(sides,'sidewall checks, bridge and lighting radii',sizes,'m');

let yard=0,deviation=0;
for(let x=31.43;x<42.6;x+=1.27){
    for(let z=30.716;z<42.99;z+=.924){
        const [X,,Z]=f.at(x,0,z),h=lotHeight(X,Z);
        probe.set(new THREE.Vector3(X,h+.98,Z),down);
        const hit=probe.intersectObject(span,false)[0];
        assert(hit,'missing paving in side yard '+[x,z]);
        const error=Math.abs(hit.point.y-h-.146);
        assert(error<.05,'side yard error '+error+' at '+[x,z]);
        deviation=Math.max(error,deviation);yard++;
    }
}
console.log(yard,'courtyard probes, maximum level deviation',deviation.toFixed(4),'m');
