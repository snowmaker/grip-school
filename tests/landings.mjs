// A trainee has learned to read the line during the uncoached sections.
// After the last let-go all decisions come from what appears on screen.
// Test an irregular response of 120–640 ms, with no speed polling by the bot.
import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
import {readPanel} from './read-panel.mjs';
const g=rig(),N=128;
function operate(id,seed){
 const beach=id==='L4';
 let r=seed*18780153,at=0,latched='',steps=[],peak=0,pass=0,start=0,firstSand=0;
 const random=()=>{r^=r<<13;r^=r>>>17;r^=r<<5;return (r>>>0)/4294967296;};
 g.start(id);
 const end=g.L.stops.at(-1).s;
 g.sim(360,s=>{
   if(beach&&!s.onRope){
      peak=Math.max(peak,s.v*2.23694);
      if(end-s.s<=28&&!pass)pass=s.v*2.23694;
   }
   if(s.t<at-1e-6)return;
   at=s.t+.12+.52*random();
   const {cue,action}=g.signalCode(),keys=g.keys;
   if(beach&&!s.onRope){
      if(latched!==action){
         if(action)steps.push(action);
         if(action==='Space to brake')start=end-s.s;
         latched=action;
      }
      for(const [key,value]of Object.entries(readPanel(action)))keys[key.toLowerCase()]=value;
   }else{
      keys.arrowup=['pull','tighten','creep','hillGrip'].includes(cue);
      keys.arrowdown=['open','brake','wait'].includes(cue);
      keys[' ']=['holdBrake','brake','wait','sandBrake','hillGrip'].includes(cue);
      keys.x=readPanel(action).x;
      if(!beach&&keys.x&&!firstSand)firstSand=g.L.stops[0].s-s.s;
   }
 });
 const s=g.S;
 assert(s.done&&g.passedRun()&&s.stopsMade===4,id+' '+seed+' '+s.fail+' '+s.gradeTrail+' at '+s.s);
 if(beach){
    assert.deepEqual(steps,['Hold Space to slow the car','Space held · slowing for Beach','Release Space to coast','Space to brake','Space held · braking']);
    assert(s.offs.length===4&&pass>0&&start>0);
    assert.equal(s.notes.filter(n=>n.code==='push').length,0);
 }else{
    assert.equal(s.slides,0);
    assert.equal(s.applications,4);
 }
 return {peak,pass,start,firstSand,err:Math.abs(s.offs.at(-1)),jolts:s.lurches};
}
for(const id of ['L4','L5']){
 const values=Array.from({length:N},(_,k)=>operate(id,k+1));
 const max=k=>Math.max(...values.map(a=>a[k]));
 const min=k=>Math.min(...values.map(a=>a[k]));
 const j=values.reduce((r,k)=>r+k.jolts,0);
 assert.equal(j,0);
 assert(max('err')<2);
 console.log(id,values.length,'passed, final error ≤',max('err').toFixed(2),'m,',j,'jolts');
 if(id==='L4'){
    console.log('Off-rope peak',max('peak').toFixed(2),'mph, at 28 m ≤',max('pass').toFixed(2),'mph, last brake',min('start').toFixed(2),'–',max('start').toFixed(2),'m');
    assert(max('peak')<11.7&&max('pass')<9.7);
 }else console.log('First X',min('firstSand').toFixed(2),'–',max('firstSand').toFixed(2),'m, no slides');
}
// Probe the frame that *crosses* the pavement mark. A stale contact
// flag on that frame once told trainees to take the rope back.
for(const [index,mark] of g.LETGO.entries()){
 for(let i=1;i<=32;i++){
   g.start('EX');
   const s=g.S;
   const next=g.L.stops.findIndex(stop=>stop.s>mark.s);
   Object.assign(s,{s:mark.s-4.247/120*i/33,v:4.247,lastV:4.247,cleared:true,
     state:'running',dwelling:false,stopIdx:next,lastMark:mark.s-48,grip:0});
   g.sim(1/120);
   assert(s.s>mark.s);
   assert.equal(s.onRope,false,mark.label);
   assert.equal(g.gripBand().visible,false,mark.label);
   assert(['open','brake'].includes(g.drivingCue()),mark.label);
 }
 console.log('32 first frames with open jaws at',mark.label);
}
