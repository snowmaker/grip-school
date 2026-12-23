import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
const map=JSON.parse(readFileSync('data/city.json'));
const {P,LETGO,NOROPE,LESSONS}=rig();
assert(Math.abs(map.turn/1609.344-2.1)<.01);
assert.equal(map.stops.length,31);
assert.equal(LETGO.length,4);
for(let i=0;i<LETGO.length;i++)assert.equal(LETGO[i].s,NOROPE[i][0]);
for(const l of LESSONS){
 assert(l.stops.every((s,i)=>s.s>(i?l.stops[i-1].s:l.start)),'out of order '+l.id);
 assert(l.stops.at(-1).s<=map.turn+4.2);
}
for(let d of map.stops){
 assert(Math.abs(P(d).g)<1e-6);
}
let min=1,max=-1,wind=0,previous=P(0),path=0;
for(let s=.5;s<map.turn;s+=.5){
 const p=P(s);min=Math.min(min,p.g);max=Math.max(max,p.g);
 const ds=Math.hypot(p.x-previous.x,p.z-previous.z);
 assert(ds>.425&&ds<.515,'discontinuous position at '+s);
 path+=ds;wind=Math.max(wind,Math.abs(previous.th-p.th));previous=p;
}
assert(wind<.10,'abrupt corner');
assert(Math.abs(P(map.stops[6]+42).g-.17)<.0001);
assert(Math.abs(P(map.stops[25]+42).g+.21)<.0001);
assert(min>-.211&&max<.171);
assert(map.buildings.length>=2350&&Object.values(map.counts).reduce((a,b)=>a+b)===map.buildings.length);
console.log('OSM geometry ·',map.buildings.length,'buildings ·',map.turn,'m mapped ·',path.toFixed(1),'m smoothed · max grades',Math.round(max*100),Math.round(min*100));
