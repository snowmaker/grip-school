import assert from 'node:assert/strict';
import {localGame} from './local-game.mjs';
import {setupPose} from './poses.mjs';
const {window:w,G,key,glue:g,tick,canvas}=localGame({expose:'cabInstruments,locationPlate'});
const labels=()=>{
 const c=canvas('instruments').getContext('2d'),draw=c.fillText.bind(c);
 const words=[];
 c.fillText=(s,...etc)=>{words.push(s);draw(s,...etc);};
 try{g.cabInstruments(c,0,0,1);g.locationPlate(c,0,0,1);}
 finally{c.fillText=draw;}
 return words.join(' | ');
};
setupPose('crest-release',w);tick();
let s=w.__state();
assert.equal(s.cue,'holdBrake');
assert.equal(s.coach,'Hold Space for the whole descent');
assert.match(labels(),/RELEASED/);
assert.match(labels(),/↑\s+↓/);
assert.match(labels(),/%  SLOPE/);
assert(!/SCROLL|%\s+GRADE/.test(labels()));
key(' ');tick();
assert.match(labels(),/ENGAGING/);assert.match(w.__state().coach,/brake engaging/);
w.__sim(.6);tick();
s=w.__state();assert.equal(s.wheel,.62);
assert.equal(s.v,4.247);assert.equal(s.locked,true);
assert.match(labels(),/62%.*READY/);assert.match(s.coach,/Brake ready · keep holding Space/);
assert(!/APPLIED/.test(labels()));
key(' ',false);tick();
assert.match(labels(),/RELEASING/);assert.match(w.__state().coach,/Hold Space/);
w.__sim(.4);tick();assert.match(labels(),/RELEASED/);
console.log('Hyde · key press, engagement, ready pedal, release and labels agree.');
setupPose('crest',w);
let samples=0,firstOpen=null;
w.__sim(27,state=>{
   const current=w.__state();
   G.keys[' ']=true;
   if(current.cue==='open'||current.cue==='brake')G.keys.arrowdown=true;
   if(state.locked){
     assert(state.wheel<=.62001);
     if(state.grip>=.98){samples++;assert.equal(state.v,4.247);}
   }else if(state.grip===0)firstOpen??=state.s;
});
const stripe=G.L.stops[1].s;
assert(samples>1800&&firstOpen>stripe-11&&firstOpen<stripe+3);
assert(G.P(firstOpen).g>-.102,'Released on steep track');
assert.equal(G.S.grip,0);assert.equal(G.S.wheel,1);assert.equal(G.S.locked,false);
assert.match(labels(),/100%.*APPLIED/);assert.doesNotMatch(labels(),/READY/);
console.log('Brake-ready downhill samples',samples,'open at',+(firstOpen-stripe).toFixed(2),'m from the Chestnut stripe. Final brake 100%.');
setupPose('powell',w);tick();
assert.match(labels(),/\+17%  SLOPE/);
console.log('Powell · +17% SLOPE and ↑ / ↓ on the instrument.');
setupPose('taylor-arrival',w);tick();
assert.equal(G.S.stopsMade,3);assert.equal(G.S.state,'arrived');
assert(G.S.finishAt>G.S.t+2.3);assert.equal(G.S.v,0);
assert.match(labels(),/100%.*HELD AT STOP/);
assert.doesNotMatch(labels(),/RELEASING/);
for(let i=0;i<135;i++)tick();
assert.match(labels(),/100%.*HELD AT STOP/);
assert.equal(G.S.feedback.grade,'A');assert.equal(G.S.wheel,1);assert.equal(G.S.done,false);
for(let i=0;i<17;i++)tick();
assert.equal(G.S.done,true);
console.log('Taylor · full stop and pressure held throughout the last grade, then clipboard.');
