// Compare the *built* rail sections across the bearing after each half turn.
// Centre points on their own miss a rotated track and an inverted top face.
import * as THREE from 'three';
import assert from 'node:assert/strict';
import {stage} from './stage.mjs';
const {turntables,tableGeometry,tableRise,offsetPoint,MAP}=stage('turntables,tableGeometry,tableRise,MAP');
const v=(attr,i)=>new THREE.Vector3().fromBufferAttribute(attr,i);
const dist=(x,y)=>Math.abs(x-y);
function checkTimber(){
  const {position:p,uv:t}=tableGeometry.boards.attributes;
  const boards=new Set();
  let shortest=1;
  for(let i=0;i<p.count;i+=4){
    const a=v(p,i),b=v(p,i+1),u=t.getX(i),w=t.getX(i+1);
    const band=Math.floor((a.x+4.361)*25/4.361);
    boards.add([Math.sign(a.z),band].join('/'));
    assert(u>0&&u<w&&w<1,'UV clamped on timber '+band);
    assert(t.getY(i)>0&&t.getY(i+2)<1,'UV at split');
    shortest=Math.min(shortest,(w-u)/(b.x-a.x));
    assert(a.y>tableRise&&a.y<tableRise+.003);
  }
  assert.equal(boards.size,100);
  assert(shortest>.45,'stretched or missing wood grain');
  return boards.size;
}
const count=checkTimber();
function points(mesh){
  mesh.updateWorldMatrix(true,false);
  const p=mesh.geometry.attributes.position;
  return Array.from({length:p.count},(_,i)=>v(p,i).applyMatrix4(mesh.matrixWorld));
}
let samples=0,largest=0,smallest=1,cross=0;
for(const [name,table] of Object.entries(turntables)){
  const dir=name==='market'?1:-1;
  const f=table.frame,lead=points(table.lead);
  const near=(pts,p)=>pts.reduce((a,b)=>a.distanceToSquared(p)<b.distanceToSquared(p)?a:b);
  const q=(x,y,z)=>new THREE.Vector3(...f.at(x,y,z));
  for(const angle of [0,Math.PI]){
    table.deck.rotation.y=table.th+angle;
    const steel=points(table.cap);
    for(const sign of [-1,1])for(const k of [-1,1]){
       for(const [center,half,top]of [[.535,.027,.027],[.054,.022,.026]]){
          const x=sign*(center+k*half),c=tableRise+top;
          const end=q(x,c,-dir*Math.sqrt(4.51**2-x*x));
          const a=near(lead,end),b=near(steel,end);
          assert(a.distanceTo(end)<.0004,'table lead ends early '+name);
          const lateral=(a.x-b.x)*f.rx+(a.z-b.z)*f.rz;
          const delta=a.distanceTo(b);
          cross=Math.max(cross,Math.abs(lateral));
          assert(dist(a.y,b.y)<.0002,'level at rim');
          assert(Math.abs(lateral)<.0004,'lateral step');
          assert(delta>.018&&delta<.029,'rail end gap '+delta);
          largest=Math.max(largest,delta);
          smallest=Math.min(smallest,delta);
          const outer=new THREE.Vector3(...offsetPoint(table.s+dir*8.64,x,top));
          assert(near(lead,outer).distanceTo(outer)<.0004,'rail end at turnout');
          samples++;
       }
    }
  }
  // The raised parts of the lock must clear the full swept circle.
  const centre=q(0,0,0),radius=p=>Math.hypot(p.x-centre.x,p.z-centre.z);
  const inner=Math.min(...lead.filter(p=>p.y>centre.y+.085).map(radius));
  const outer=Math.max(...points(table.cap).map(radius));
  assert(inner-outer>.026,'lock enters turning circle '+(inner-outer));
  table.deck.rotation.y=table.th;
}
console.log(count,'sawn lengths.',samples,'bearing joins.',(1000*smallest).toFixed(2),'–',(1000*largest).toFixed(2),'mm turning gaps.', (1000*cross).toFixed(3),'mm maximum lateral step. Both fixed locks clear ✓');
