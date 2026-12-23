// Drive a second set of checks over the *vertices* at every switch.
// A change in the 3D route should not leave an apparently continuous
// analytical path hovering across a gap in the actual steel.
import assert from 'node:assert/strict';
import {stage} from './stage.mjs';
const {ST,railBatches,offsetPoint,otherSlot,jacksonSlot,southEnd,MAP,washingtonFrame,hydeReturnFrame}=stage('railBatches,otherSlot,jacksonSlot,southEnd,MAP,washingtonFrame,hydeReturnFrame');
const mm=n=>Math.round(n*1000);
const loc=([x,y,z])=>[mm(x),mm(y),mm(z)].join(',');
const edges=new Map();
let total=0;
for(const o of railBatches){
  const {position:p}=o.geometry.attributes;
  const vertex=i=>[p.getX(i),p.getY(i),p.getZ(i)];
  for(let j=0;j<p.count;j+=4){
    let a=vertex(j),b=vertex(j+1),c=vertex(j+2),d=vertex(j+3);
    function add(l,r){
      const w=Math.hypot(l[0]-r[0],l[1]-r[1],l[2]-r[2]);
      if(Math.abs(w-.054)>.001)return;
      const pos=l.map((v,i)=>(v+r[i])*.5),key=loc(pos);
      total++;edges.set(key,(edges.get(key)||0)+1);
    }
    add(a,b);add(d,c);
  }
}
const near=(p,rad=.003)=>{
  const key=loc(p);
  if(edges.has(key))return edges.get(key);
  let best=0;
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++){
    const x=p.map((v,m)=>v+[i,j,k][m]/1000);
    if(Math.hypot(i,j,k)*.001<=rad)best=Math.max(best,edges.get(loc(x))||0);
  }
  return best;
};
for(const side of [-.535,.535]){
  const stations=[8.64,11.5,34.5,southEnd,ST.Jackson+7,ST.Jackson+18,ST.Mason-7,ST.Hyde+12,ST.Beach,ST.Beach+22,MAP.turn-8.64];
  for(const s of stations){
    const count=near(offsetPoint(s,side,.027));
    assert(count>=(s===stations.at(-1)||s===stations[0]?1:2),'missing running surface at '+s);
  }
  for(const s of [34.5,southEnd,ST.Hyde+12,ST.Beach]){
    const p=offsetPoint(s,otherSlot(s)+side,.0254);
    assert(near(p),'return path at '+s);
  }
  const p=washingtonFrame(null,0).at(side,.027);
  const q=offsetPoint(southEnd,side-3.28,.027);
  const r=hydeReturnFrame(null,1).at(side,.027);
  const t=offsetPoint(ST.Hyde+12,side-3.32,.027);
  for(const [a,b]of [[p,q],[r,t]])assert(a.every((x,i)=>Math.abs(x-b[i])<.0001),'return link misses main rail');
  for(const frame of [washingtonFrame,hydeReturnFrame]){
    const count=frame===washingtonFrame?22:90;
    for(let j=0;j<=count;j++){
       const edge=frame(null,j/count).at(side,.027);
       assert(near(edge),frame.name+' dropped a rail at '+j);
    }
  }
}
for(const [s,fn]of [[11.5,otherSlot],[ST.Beach+22,otherSlot],[ST.Jackson+7,jacksonSlot],[ST.Mason-7,jacksonSlot]]){
  assert(Math.abs(fn(s))<.0001);
  assert(Math.abs(fn(s-.1)-fn(s+.1))<.0004,'side step at merge');
}
console.log(total,'railhead end sections. Both running tops continuous at the table points, Powell and Hyde links, Jackson and Mason ✓');
