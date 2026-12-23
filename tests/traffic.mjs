import {stage} from './stage.mjs';
import assert from 'node:assert/strict';
const {ART,NODES,ST,P,widths,offsetPoint,lifeLevels,trafficRoutes,autoTransform,streetLife,observed,roadDraws,actorPool,approachGates,movingAutos,windshields,carPlace,carStyles,halfAxleSpacing,fleetTyres,vehicleShades,roadAutos,parkedGlass,vehiclePaint,sectors,dampPaving,THREE}=stage('lifeLevels,trafficRoutes,autoTransform,streetLife,observed,roadDraws,actorPool,approachGates,movingAutos,windshields,carPlace,carStyles,halfAxleSpacing,fleetTyres,vehicleShades,roadAutos,parkedGlass,vehiclePaint,sectors,dampPaving,THREE');
let n=0,min=Infinity,one=Infinity,park=Infinity,tooNear=0,closest=null;
for(let seed of [28504,1922,49555,8888,240249]){
 const {walkers,corners,autos}=trafficRoutes(seed);
 const parked=autos.filter(v=>v.kind==='park');
 for(let v of parked){
    park=Math.min(park,Math.abs(v.lateral)-1.07-1.31);
 }
 for(let {s} of NODES){
   const group=autos.filter(v=>v.s===s&&v.kind!=='park');
   if(!group.length)continue;
   assert.equal(new Set(group.map(a=>a.id)).size,group.length,'duplicate queue licence');
   assert(group.every(a=>a.gate>=0&&a.gate===group[0].gate));
   const gates=new Float64Array(NODES.length*3).fill(NaN);
   for(let speed of [0,.44,4.247,8.94]){
    const now=900;
    for(let gap=-39;gap<142;gap+=speed===0?1.7:3.7){
      const front=s-gap;
      for(let stopped of speed===4.247?[0,4.4,12.83]:[0]){
        for(const [i,distance]of approachGates.entries())gates[group[0].gate+i]=distance<gap||!speed?NaN:now-(distance-gap)/speed-stopped;
        const positions=group.map(v=>({v,tr:autoTransform(v,front,now,gates)})).filter(p=>p.tr);
        for(let i=0;i<positions.length;i++){
           const a=positions[i],v=a.v,t=a.tr;
           if(!Number.isFinite(t.pos[1]))throw Error('bad ground height');
           for(let j=i+1;j<positions.length;j++){
             const b=positions[j];if(v.sign!==b.v.sign)continue;
             const distance=Math.abs(t.x-b.tr.x);
             if(distance<min){min=distance;closest={a:v.kind,b:b.v.kind,gap};}
           }
           const traversing=Math.abs(t.x)<4.05;
           if(traversing&&gap>-11)one=Math.min(one,Math.abs(gap));
           if(traversing&&gap>-12&&gap<11)tooNear++;
           n++;
        }
      }
    }
   }
 }
}
console.log(n,'samples. Cross-traffic spacing',min,'closest',closest,'minimum moving car lead',one,'parked clearance',park,'conflicts',tooNear);
assert.equal(tooNear,0);assert(min>5.6);assert(park>.35);assert(one>45);
for(const [id,pane] of windshields.entries()){
 // The shiny side of every window faces out toward the road. A single
 // vehicle transform controls both the cabin and all of its glass.
 assert.equal(pane.instanceMatrix,movingAutos[id].instanceMatrix);
 const {position:p,normal:a,uv}=pane.geometry.attributes;
 // A curved pane now has an indexed grid rather than four vertices.
 // Check every normal, painted UV area and every face winding independently.
 const index=pane.geometry.index.array;
 const V=THREE.Vector3,P=i=>new V().fromBufferAttribute(p,i);
 let area=0;
 for(let j=0;j<p.count;j++){
    assert(uv.getX(j)>=0&&uv.getX(j)<=1&&uv.getY(j)>=0&&uv.getY(j)<=1);
    const normal=new V().fromBufferAttribute(a,j);
    assert(Math.abs(normal.length()-1)<.008);
    assert(p.getX(j)*normal.x+p.getZ(j)*normal.z>0,'reversed glass on '+id+' vertex '+j);
 }
 for(let k=0;k<index.length;k+=3){
    const [i,j,l]=index.slice(k,k+3);
    const ab=P(j).sub(P(i)),ac=P(l).sub(P(i));
    assert(ab.cross(ac).dot(new V().fromBufferAttribute(a,i))>0);
    const x=n=>uv.getX(n)-uv.getX(i),y=n=>uv.getY(n)-uv.getY(i);
    area+=Math.abs(x(j)*y(l)-x(l)*y(j))/2;
 }
 assert(Math.abs(area-(carStyles[id][0]===3?3:6))<1e-5,'missing glass on '+id);
}
const max={ped:0,motor:0,perKind:0};
for(let s=0;s<=3380;s+=13.31){
 streetLife(s,s/4.24,7);
 assert.equal(windshields.reduce((n,a)=>n+a.count,0),observed.moving);
 assert.equal(parkedGlass.reduce((n,a)=>n+a.count,0),observed.traffic-observed.moving);
 assert.equal(fleetTyres.count,4*observed.traffic);
 max.motor=Math.max(max.motor,observed.traffic);
 max.ped=Math.max(max.ped,observed.walking);
 for(let mesh of roadDraws){
    assert(mesh.count<=mesh.instanceMatrix.count);
    max.perKind=Math.max(max.perKind,mesh.count);
    for(let j=0;j<mesh.count*16;j++)assert(Number.isFinite(mesh.instanceMatrix.array[j]));
 }
}
streetLife(8,0,1);console.log('Market opening',observed,'maximum',max);

assert(observed.traffic===0&&observed.walking<=3);
let prev=0;
for(let i=1;i<=7;i++){
 let sum=0;
 for(let s of [20,600,824,1200,2025,2600,2800,3240]){
   streetLife(s,34,i);
   sum+=observed.traffic+observed.walking;
 }
 assert(sum>prev,'density does not increase');prev=sum;
}

// A parked cabin is undriven but still has the same curved windscreens.
// Check the glass count and the exact four wheel transforms, including
// reverse visits to a crossing. No contact can depend on frame count.
for(const [i,body] of roadAutos.entries()){
   assert.equal(body.material,vehiclePaint);
   assert.equal(movingAutos[i].material,vehiclePaint);
   assert.equal(body.instanceMatrix,parkedGlass[i].instanceMatrix);
   assert.equal(parkedGlass[i].geometry,windshields[i].geometry);
   assert(body.geometry.index.count<movingAutos[i].geometry.index.count,'Driver in parked vehicle');
   for(const g of [body.geometry,movingAutos[i].geometry]){
      for(const a of Object.values(g.attributes)){
         assert(a.array.every(Number.isFinite),'Invalid panel in car '+i);
      }
   }
}
let poses=0,rotations=0;
const testRow=(r,front)=>{
   streetLife(8,0,1);carPlace(r,front,0,null);
   const pose=autoTransform(r,front);
   if(!pose)return null;
   poses++;
   const parked=r.kind==='park';
   const detail=(parked?roadAutos:movingAutos)[r.id];
   const body=new THREE.Matrix4(),wheel=new THREE.Matrix4(),p=new THREE.Vector3();
   detail.getMatrixAt(0,body);body.invert();
   assert.equal(fleetTyres.count,4);
   assert.equal(vehicleShades.count,1);
   const shadow=new THREE.Matrix4();
   vehicleShades.getMatrixAt(0,shadow);
   shadow.elements[13]-=.029;
   shadow.premultiply(body);
   assert.equal((parked?parkedGlass:windshields)[r.id].count,1);
   const ax=halfAxleSpacing(carStyles[r.id][0]);
   const rad=carStyles[r.id][0]===3?.363:carStyles[r.id][0]===2?.347:.312;
   for(let i=0;i<4;i++){
      fleetTyres.getMatrixAt(i,wheel);wheel.premultiply(body);
      p.setFromMatrixPosition(wheel);
      assert(Math.abs(p.z-(i%2?ax:-ax))<.0005);
      assert(Math.abs(p.y-rad+.011)<.0005);
      assert(Math.abs(p.x)>.813&&Math.sign(p.x)===(i>1?1:-1));
      assert(Math.abs(wheel.determinant()-rad**3)<1e-5);
      const centre=new THREE.Vector3((i>1?1:-1)*.829,0,(i%2?1:-1)*1.365).applyMatrix4(shadow);
      assert(Math.hypot(centre.x-p.x,centre.z-p.z)<.0005,'contact patch left the tyre');
   }
   const phase=Math.atan2(wheel.elements[6],wheel.elements[5]);
   return {phase,rad,x:pose.x,array:fleetTyres.instanceMatrix.array.slice(0,64)};
};
for(const r of trafficRoutes().autos.filter((r,i)=>i%7===0)){
   const f=r.s-(r.kind==='cross'?85:32);
   const a=testRow(r,f),b=testRow(r,f+.015),c=testRow(r,f);
   if(!a||!b||!c)continue;
   assert.deepEqual(a.array,c.array);
   if(r.kind==='park')assert.deepEqual(a.array,b.array);
   else{
      const advance=(b.x-a.x)*-r.sign;
      assert(Math.abs(Math.sin(b.phase-a.phase-advance/a.rad))<1e-5);
      if(Math.abs(advance)>.001)rotations+=4;
   }
}
assert(rotations>24&&poses>60);
console.log(poses*4,'axle and contact registrations,',rotations,'rolling checks. Parked cabins, glass and replay transforms agree.');

// Cast through the actual rendered traffic lanes. The Broadway van used
// to stand 73 mm above one corner of a banked DEM triangle in the fog.
{
 const lanes=sectors.filter(({mesh})=>mesh.material===dampPaving).map(({mesh})=>mesh);
 const ray=new THREE.Raycaster(),wheel=new THREE.Matrix4(),body=new THREE.Matrix4();
 const down=new THREE.Vector3(0,-1,0),start=new THREE.Vector3();
 let hits=0,worst=0,eye=0,vanHits=0;
 const front=ST.Broadway-22;
 // A new berth can change the random draw for a given parking space.
 // Include multiple real arrivals and require a van at the closest point.
 for(const seed of [28504,1922,49555,8888,240249,405614,783,134,7,8,14,36])for(const r of trafficRoutes(seed).autos){
    if(r.s!==ST.Broadway||r.kind==='park'||r.level>lifeLevels[5][r.kind==='tail'?'wait':r.kind])continue;
    for(const delta of [22,30,46,55,73]){
       if(!autoTransform(r,ST.Broadway-delta,24))continue;
       for(let m of roadDraws)m.count=0;
       carPlace(r,ST.Broadway-delta,24,null);
       movingAutos[r.id].getMatrixAt(0,body);
       const y=down.clone().transformDirection(body);
       for(let j=0;j<4;j++){
          fleetTyres.getMatrixAt(j,wheel);
          const radius=Math.cbrt(wheel.determinant());
          start.setFromMatrixPosition(wheel);ray.set(start,y);ray.far=radius+.18;
          const hit=ray.intersectObjects(lanes,false)[0];
          assert(hit,'tyre has no roadway beneath it');
          const gap=Math.abs(hit.distance-radius);
          if(delta===22&&carStyles[r.id][0]===3){eye=Math.max(eye,gap);vanHits++;}
          hits++;worst=Math.max(worst,gap);
       }
    }
 }
 console.log(hits,'Broadway tyre contacts. Van in fog at',front,'m, error',(eye*1000).toFixed(2),'mm, all arrivals',(worst*1000).toFixed(2),'mm');
 assert(vanHits>=4,'No close-up of a delivery van');
 assert(hits>=60&&eye<.005&&worst<.012);
}

// The sign is sloped and convex. A flat decal can pass every bounds
// test while the light housing hides its lettering. Sample the foremost
// triangle through the text field on both sides of the lit sign.
{
 const index=carStyles.findIndex(([body])=>body===1);
 const board=new THREE.Mesh(roadAutos[index].geometry,vehiclePaint);
 const [x0,y0,x1,y1]=ART.boxes.taxi;
 const cap=1.418+(carStyles[index][1]%3)*.018;
 const cast=new THREE.Raycaster();
 let count=0;
 for(const end of [-1,1])for(const x of [-.17,-.113,-.056,0,.056,.113,.17])for(const h of [.032,.08,.108]){
    cast.set(new THREE.Vector3(x,cap+.052+h,end*3),new THREE.Vector3(0,0,-end));
    const first=cast.intersectObject(board,false)[0];
    assert(first?.uv,'Missing roof light');
    const {x:u,y:v}=first.uv;
    assert(u>x0&&u<x1&&v>y0&&v<y1,'Taxi sign hidden at '+[end,x,h]);
    count++;
 }
 assert(vehiclePaint.isMeshPhysicalMaterial&&vehiclePaint.clearcoat>.5);
 console.log(count+' unobstructed samples across the taxi lights, including both panels.');
}
