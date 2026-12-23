import {rig} from './rig.mjs';
import {drive} from './pilot.mjs';
import {readPanel} from './read-panel.mjs';
import assert from 'node:assert/strict';
const g=rig(),k=g.keys;
const green=(grip=.38)=>s=>{k.arrowup=s.cleared&&s.grip<grip;};
for(const value of [.35,.38,.41]){
 g.start('L1');
 let low=Infinity,loose=0,recover=0,prior=false;
 const hold=green(value);
 g.sim(17,s=>{
   hold(s);
   if(s.bitten){
     low=Math.min(low,s.v);
     if(s.straining)loose++;
     if(prior&&s.locked)recover++;
     prior=s.straining;
   }
 });
 assert(low>3.88&&low<4.22&&loose>120&&recover>=2,'gentle sag and catch '+value);
 assert(g.S.dieStress>.1&&g.S.wear>.06);
 g.start('L2');
 let warning=false,min=0,hot=0,gripAtWarning=null;
 g.sim(13.6,s=>{
   hold(s);min=Math.min(min,s.v);hot=Math.max(hot,s.heat);
   if(s.subtitle.includes('take a bite')){
     warning=true;gripAtWarning=s.grip;assert(s.s<g.ST.Pine);
   }
 });
 assert(warning&&gripAtWarning>.34&&g.S.stalls===1&&min<-.25&&hot>30,'no consequences '+value);
 assert.equal(g.S.notes.filter(n=>n.code==='stall').length,1);
 assert.equal(g.S.notes.filter(n=>n.code==='upgrade').length,0,'one penalty per incident');
 // Restart the same climb, this time taking Lou's advice.
 g.start('L2');let pulled=false;
 g.sim(23,s=>{
   if(s.warned)pulled=true;
   if(pulled)k.arrowup=true;else hold(s);
 });
 assert(pulled&&g.S.stalls===0&&g.S.grip===1&&g.S.locked&&g.S.v===4.247&&g.S.s>g.ST.Bush+55);
 g.start('L4');const st=g.ST.Lombard;
 Object.assign(g.S,{s:st,lastMark:st,stopIdx:1});
 let max=0;
 g.sim(19,s=>{hold(s);k[' ']=s.bitten&&g.P(s.s).g<-.08;max=Math.max(max,s.v);});
 assert(max>4.44&&max<5.18&&g.S.looseTime>1,'insufficient brakes on a loose grip '+value);
 console.log('Pickup',value,'gentle minimum',low.toFixed(2),'m/s, Powell rollback',min.toFixed(2),'m/s, Hyde braked peak',max.toFixed(2),'m/s');
}
// A grade transition cannot bring back a start band once the car is locked.
let samples=0;
for(const id of ['L1','L2','L3','L4','L5','L6','EX','SHIFT','DAILY']){
 g.start(id);const pilot=drive(g);
 let n=0,coached=0,checks=0;
 g.sim(1600,s=>{
    pilot(s);if(++n%12)return;
    const {cue,action,msg}=g.signalCode(),band=g.gripBand();
    assert.doesNotMatch(action+' '+msg,/finger|thumb|swipe|tap\b(?! X once)|phone|touch|grip [−+]|slider/i);
    if(action.includes('all the way'))assert.match(action,/lever all the way/);
    if(action.includes('green band'))assert(band.visible&&!band.inside);
    if(s.bitten||cue==='open'||cue==='brake'||cue==='wait')assert(!band.visible);
    if(s.state==='boarding'&&g.L.tier<3&&s.grip===0)assert.equal(action,s.hillStart?'Hold Space · wait for two bells':'Wait for two bells');
    if(g.L.tier>=6&&action){
       const mark=g.L.stops[s.stopIdx];
       const traffic=id==='EX'&&s.events.some(e=>e.calledAt!=null&&s.t-e.calledAt<3.6&&e.doneAt==null);
       assert(traffic||mark?.kind==='dip'&&mark.s-s.s<42||mark?.label==='Jackson'&&mark.s-s.s<28,id+' unexpected cue '+action);
    }
    if(action)coached++;checks++;samples++;
 });
 const share=coached/checks;
 if(id==='L6'||g.L.tier<=2)assert.equal(share,1);
 if(g.L.tier>=3&&g.L.tier<6&&id!=='L6')assert(share>0&&share<.65,'cue taper '+id);
 console.log(id,Math.round(100*share)+'% coached');
}
console.log(samples,'route and gauge samples');
for(const id of ['L1','L2']){
 for(const dt of [.113,.183,.223,.245,.273,.31,.363,.41,.464,.527]){
   g.start(id);let t=0,last,phases=[];
   g.sim(180,s=>{
     if(s.t<t)return;t=s.t+dt;
     const {action,cue}=g.signalCode();
     if(cue!==last){phases.push(cue);last=cue;}
     for(const [key,val] of Object.entries(readPanel(action)))k[key.toLowerCase()]=val;
   });
   assert(g.S.done&&!g.S.fail&&g.S.stopsMade===3);
   const order=['wait','pull','waitGrip','tighten','hold','open','brake'];
   const finalStop=id==='L2'?['wait','pull','waitGrip','tighten','holdBrake','brake']:order;
   // On a sloping mark the pull includes holding the brake through the bite.
   if(phases.includes('hillGrip'))assert.equal(id,'L2');
   assert.deepEqual(phases.map(c=>c==='hillGrip'?'pull':c),[...order,...order,...finalStop],id+' reaction '+dt);
 }
}
console.log('The sign never flips from brake to coast or to a restart on either teaching route');

// Lou's warning continues through the first moment of rollback. A bite on
// the upgrade can still be recovered. Do not open it, claim a lock early,
// or let a penalty erase the next station.
for(const when of [9.15,11.74,12.34,13.24]){
   let next=0,low=0,reading=false;
   g.start('L2');
   g.sim(185,s=>{
      const {action,cue}=g.signalCode();
      if(action.includes('9.5 mph'))assert(s.locked&&s.v===4.247);
      low=Math.min(s.v,low);
      if(s.rolling&&s.bitten){
         reading=true;
         assert(cue==='tighten'||cue==='waitGrip');
         assert(!/↓|Space/.test(action));
      }
      if(s.t<next)return;
      next=s.t+.239;
      if(s.t<when){k.arrowup=s.cleared&&s.grip<.38;return;}
      for(const [key,v]of Object.entries(readPanel(action)))k[key.toLowerCase()]=v;
   });
   if(when>12)assert(reading&&low<-.35&&g.S.stalls===1);
   assert(g.passedRun()&&!g.S.recoveries&&g.S.stopsMade===3,'late tightening at '+when);
}
console.log('A late bite arrests the roll, no premature lock or conflicting open prompt');
