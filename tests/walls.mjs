import {stage} from './stage.mjs';
import {strict as assert} from 'node:assert';
const {FRONTS,lowerBays,blockLots,lotEdge,lotHeight}=stage('FRONTS,lowerBays,lotEdge,lotHeight');
const byId=new Map(blockLots.filter(l=>!l.tower).map(l=>[l.footprint,l]));
assert.equal(byId.size,blockLots.filter(l=>!l.tower).length,'multipolygon key collision');
const panels=new Map();
let low=0,high=0,worst=0;
for(const [id,i,j,u,y,top,glass] of lowerBays){
 const lot=byId.get(id),edge=lotEdge(lot,i,null);
 const key=id+'/'+i;
 assert(FRONTS[id][i]);
 assert(top<=lot.h&&top>y&&glass>0,'upside-down shopfront '+key);
 assert(Math.abs(u)<edge.w/2+.01,'spills past the footprint '+key);
 const [x,,z]=edge.f.at(u,0,.119);
 const actual=lotHeight(x,z)-lot.y+.149;
 worst=Math.max(worst,Math.abs(actual-y));
 low=Math.min(low,y);high=Math.max(high,y);
 if(!panels.has(key))panels.set(key,[]);
 panels.get(key).push({u,j,y,top,glass});
}
console.log(panels.size,'additional walls,',lowerBays.length,'bays.',low.toFixed(2),'to',high.toFixed(2),'m relative to the centre. Maximum pavement mismatch',worst.toFixed(5),'m');
assert(worst<.0001);
for(const [id,i,expected] of [[332378158,2,83.5],[-6480430,9,54.1],[262749434,1,7.7],[256990861,0,5.2]]){
 const lot=byId.get(id),w=lotEdge(lot,i,null).w;
 assert(Math.abs(w-expected)<.06);
 const key=id+'/'+i,range=FRONTS[id]?.[i];
 const bays=panels.get(key);
 assert(range&&bays?.length,'missing crossing '+key);
 assert(range[0]<.1&&range[1]*.1>w-.07,'missing corner');
 assert(Math.min(...bays.map(o=>o.u))<-w*.5+4.6,'western edge');
 assert(Math.max(...bays.map(o=>o.u))>w*.5-4.6,'eastern edge');
 console.log(key,bays.length,'panels on',w.toFixed(1),'m of exposed wall');
}
