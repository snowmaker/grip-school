// Verify bridge elevations after every bake. In particular line vertices
// must be in world metres, even when they represent a deck-relative trim.
import assert from 'node:assert/strict';
import {stage} from './stage.mjs';
const {mainSpan,sideSpan,suspenders,atGoldenGate,roadwayY,suspensionY,gate,strait,bayGroup}=
 stage('mainSpan,sideSpan,suspenders,atGoldenGate,roadwayY,suspensionY,gate,strait,bayGroup');
const bridge=atGoldenGate({});
function near(a,b,e=.0001){assert(Math.abs(a-b)<e,`${a} vs ${b}`);}
near(mainSpan,1280,.15);
for(const [z,p]of [[0,strait.south],[-mainSpan,strait.north]]){
 const [x,y,v]=bridge.at(0,0,z);
 near(x,p[0]);near(v,p[1]);near(y,0);
 near(suspensionY(z),227);
}
for(const tower of strait.towers)assert(tower.length>=18);
near(suspensionY(-mainSpan*.5),82.18);
assert.equal(suspenders.length,250);
const hubs=new Map();
for(const [x,d,z,h]of suspenders){
 near(d,roadwayY(z));near(h,suspensionY(z));
 assert(z<=sideSpan&&z>=-mainSpan-sideSpan&&h>d);
 near(Math.abs(x),13.716);
 const item=hubs.get(z)||[];
 item.push(x);hubs.set(z,item);
}
assert.equal(hubs.size,125);
for(const item of hubs.values()){assert.equal(item.length,2);near(item[0],-item[1]);}
const p=gate.strands.geometry.getAttribute('position');
assert(gate.strands.isLineSegments&&p.count>2200&&p.count%2===0);
assert.equal(gate.strands.parent,bayGroup);assert.equal(gate.frame.parent,bayGroup);
let deck=0,hang=0;
function local(i){
 const x=p.getX(i)-strait.south[0],z=p.getZ(i)-strait.south[1];
 return [bridge.rx*x+bridge.rz*z,p.getY(i),-bridge.rz*x+bridge.rx*z];
}
for(let i=0;i<p.count;i+=2){
 const [x,y,z]=local(i),[X,Y,Z]=local(i+1);
 for(const [h,s]of [[y,z],[Y,Z]]){
    assert(h>=roadwayY(s)-7.486&&h<=228&&h>44);
 }
 if(Math.abs(z-Z)<.01){
    near(x,X,.0002);near(y,roadwayY(z)-.67,.001);near(Y,suspensionY(z),.001);hang++;
 }else if(y<roadwayY(z)+1.63){
    const lift=y<roadwayY(z)?-7.485:1.622;
    near(y,roadwayY(z)+lift,.001);near(Y,roadwayY(Z)+lift,.001);deck++;
 }else{
    near(y-suspensionY(z),Y-suspensionY(Z),.001);
 }
}
assert.equal(hang,250);assert(deck>680);
const wires=[];
bayGroup.traverse(o=>{if(o.isLineSegments)wires.push(o);});
assert(wires.length>=2);
for(const segment of wires){
 const {position:p,normal:n}=segment.geometry.attributes;
 assert.equal(n.count,p.count);
 for(let i=0;i<n.count;i+=2){
    const a=n.getX(i),b=n.getY(i),c=n.getZ(i);
    near(Math.hypot(a,b,c),1.);
    near(a*(p.getX(i)-p.getX(i+1))+b*(p.getY(i)-p.getY(i+1))+c*(p.getZ(i)-p.getZ(i+1)),0,.0011);
 }
}
console.log('Gate ·',mainSpan.toFixed(2),'m span,',hang,'suspenders,',deck,'rail edges,',p.count,'line endpoints above the water.');
