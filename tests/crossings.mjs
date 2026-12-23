import {readFileSync} from 'node:fs';
import {rig} from './rig.mjs';
import {stage} from './stage.mjs';
import {delayedReader} from './read-panel.mjs';
import assert from 'node:assert/strict';

const g=rig(),scene=stage('autoTransform,trafficRoutes,crossingTravel,crossSide');
const inventory=JSON.parse(readFileSync('data/signal-nodes.json','utf8'));
assert.deepEqual(scene.crossSide,Object.fromEntries(inventory.map(n=>[n.cross,({west:1,east:-1,both:0})[n.flow]])));
const lights=new Map();
for(const id of ['EX','L6'])for(let seed=0;seed<50;seed++){
 const events=g.roadPlan(g.classPlan(id),seed);
 for(const e of events)if(e.kind==='signal')lights.set(e.name+e.side,e);
}
assert.equal(lights.size,5);
let samples=0,travelled=0,yields=0;
for(const site of lights.values()){
 for(const delay of [.08,.365,.64,.85,1,Infinity]){
    const o={...site},seed=365;
    g.start('L6',{seed,book:false});
    const s=g.S,start=site.s-56;
    g.L.stops=[{s:o.s+120,label:'Later'}];
    Object.assign(s,{events:[o],s:start,lastMark:start,v:4.247,lastV:4.247,locked:true,grip:1,bitten:true,
        settle:4,state:'running',boardT:0,cleared:true,dwelling:false});
    const read=delayedReader(g.keys,delay),car=scene.trafficRoutes(seed).autos.find(a=>
        a.kind==='wait'&&a.s===scene.ST[o.name]&&a.sign===o.side);
    assert(car);let last,crossed=0,min=Infinity,clear=0;
    const sample=at=>{
       const r=g.read(at),tr=scene.autoTransform(car,r.s,r.t,g.streetTimes,o);
       return tr&&[tr.x,tr.pitch,...tr.pos];
    };
    const replay=[];
    for(let i=0;i<780;i++){
       g.sim(1/30,s=>read(s.t,g.signalCode().action));
       if(!o.yellowAt)continue;
       const tr=scene.autoTransform(car,s.s,s.t,g.streetTimes,o),d=o.s-s.s;
       if(!tr){
          // Far beyond the camera's cross-street block, the car is culled.
          assert(scene.crossingTravel(o,s.t)>55);
          if(s.t>=o.greenAt&&s.t<o.greenAt+.14)clear++;
          continue;
       }
       assert(tr.pos.every(Number.isFinite));
       if(last!=null)assert(Math.abs(tr.x-last)<.465,'jump '+[o.name,delay,d,tr.x,last]);
       last=tr.x;
       if(car.sign*tr.x<0)crossed++;
       min=Math.min(min,Math.abs(tr.x));
       if(Math.abs(tr.x)<4.41){
          assert(s.s<car.s+o.side*1.898-1.35||s.s>car.s+10.4,'overlap '+[o.name,s.t,d,s.v,tr.x]);
          if(!o.yieldAt)assert(g.roadView(o,s.t).color==='red','wrong phase');
       }
       if(s.t>=o.greenAt&&s.t<o.greenAt+.14){assert(Math.abs(tr.x)>4.41,'green too early '+[o.name,delay,s.t,d,tr.x,o.yieldAt]);clear++;}
       if(i%4===0)replay.push(s.t);
       ++samples;
    }
    assert(o.doneAt&&o.checkAt);
    if(!Number.isFinite(delay)){
       assert(o.yieldAt&&s.roadLog[0].penalty);
       assert(g.roadView(o,o.markAt).color==='red');
       const end=scene.crossingTravel(o,o.yieldAt+2);
       assert(end>1&&end<4.36&&scene.crossingTravel(o,o.yieldAt+1.5)===end);
    }else assert(!s.roadLog[0].penalty);
    if(o.yieldAt)yields++;
    else{assert(crossed>0&&min<.2&&clear>0,[o.name,delay,crossed,min,clear].join());travelled++;}
    if(delay===.64)assert(!o.yieldAt,'driver followed signs at '+o.name);
    const fwd=replay.map(sample);assert.deepEqual(replay.reverse().map(sample).reverse(),fwd);
 }
}
console.log(samples,'positions,',travelled,'normal crossings,',yields,'yielding. Both directions, no overlaps or replay drift ✓');
