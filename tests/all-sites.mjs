// Test every metre variant of each obstacle and both traffic directions at
// Vallejo. Read the sign on a simulated display, including slow frame rates.
import {rig} from './rig.mjs';
import {delayedReader} from './read-panel.mjs';
import assert from 'node:assert/strict';
const g=rig(),pool=new Map();
let total=0;
for(const id of ['L6','EX','SHIFT'])for(const book of [true,false]){
   const plan=g.classPlan(id,book);
   for(let seed=0;seed<600;seed++){
      const events=g.roadPlan(plan,seed);
      for(const e of events){
         const k=[e.kind,e.side,e.s].join();
         pool.set(k,e);
         if(e.kind==='crossing'){
            assert(e.s<g.LETGO[0].s-4&&e.target>g.ST.California-22&&Math.abs(g.P(e.target).g)<1e-7);
         }else{
         assert(g.CROWNS.every(c=>Math.abs(c.s-e.s)>32));
         assert(g.NOROPE.every(([a,b])=>e.s<a-32||e.s>b+32));
         assert(g.LETGO.every(marker=>Math.abs(marker.s-e.s)>32));
         }
         assert(Math.abs(e.s-g.ST.Jackson)>32&&Math.abs(e.s-g.ST.Mason)>32);
         assert(Math.abs(g.P(e.s).g)<=.08&&Math.abs(g.P(e.target).g)<=.08);
         if(e.kind==='signal')assert(Math.abs(g.P(e.s).g)<1e-6);
         assert(e.s<g.ST.Lombard-80);
         const next=plan.stops.find(m=>m.s>e.s);
         assert(next&&next.s-e.s>(e.kind==='crossing'?35:55),JSON.stringify([id,e,next]));
      }
      total++;
   }
}
assert(pool.size>=134,pool.size);
let minLight=Infinity,gap=Infinity,samples=0;
for(const hz of [24,45,60])for(const template of pool.values()){
   const e={...template},start=e.s-44;
   g.start('L6',{seed:44,book:false});
   const s=g.S;
   s.events=[e];g.L.stops=[{s:e.s+150,label:'After this block'}];
   Object.assign(s,{s:start,lastMark:start,v:4.247,lastV:4.247,locked:true,grip:1,bitten:true,
      settle:4,state:'running',boardT:0,cleared:true,dwelling:false});
   const read=delayedReader(g.keys,.64);
   let next=0,frames=0;
   const display=s=>{
      if(s.t<next)return;
      next=s.t+(1+.25*Math.sin(++frames*1.76))/hz;
      read(s.t,g.signalCode().action);
   };
   for(let i=0;i<310&&!s.done;i++){
      g.sim(.1,display);
      if(e.doneAt&&s.locked&&s.grip===1)break;
   }
   const mark=s.roadLog[0];
   assert(mark&&!mark.penalty&&e.holdTime>.42&&s.grip===1&&s.locked&&!s.fail&&s.score===100,JSON.stringify([hz,e,s.notes]));
   if(mark.kind==='signal'){
      assert(mark.off<=0&&mark.grade==='A',JSON.stringify([hz,mark]));
      minLight=Math.min(minLight,-mark.off);
   }else if(mark.kind==='flag'){
      assert(mark.counts&&mark.grade==='A'&&mark.off>=-20);
   }else{
      assert(mark.off<=-2.2&&mark.reason.includes('Good eyes'));
      gap=Math.min(gap,-mark.off);
   }
   samples++;
}
console.log(total,'plans,',pool.size,'placements and directions,',samples,'approaches with 640 ms key edges at 24, 45 and 60 Hz');
console.log('Minimum line margin',minLight.toFixed(3)+' m. Minimum obstacle gap',gap.toFixed(3)+' m. No penalties ✓');
