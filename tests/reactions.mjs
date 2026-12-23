import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
import {readPanel} from './read-panel.mjs';
const g=rig();
let tries=0,failures=[],low=100,fade=0,rnd=37143;
function send(action){
 const reply=readPanel(action);
 for(const k of Object.keys(reply))g.keys[k.toLowerCase()]=reply[k];
}
function run(id,weather,book,delay){
 g.start(id,{weather,book});
 let at=0,prior='',prevTime=-1,flips=0;
 g.sim(1350,s=>{
    if(s.t<at)return;
    rnd=Math.imul(rnd,1664525)+1013904223>>>0;
    at=s.t+(delay||.129+rnd/4294967296*.244);
    const {action}=g.signalCode();
    if(prior!==action){
      if(s.t-prevTime<.4)flips++;
      send(action);prior=action;prevTime=s.t;
    }
 });
 const s=g.S;
 tries++;low=Math.min(s.score,low);fade=Math.max(fade,flips);
 if(!s.done||s.fail||s.score<70||s.stopsMade!==g.L.stops.length){
   const why=s.fail||s.notes.filter(n=>n.delta<0).map(n=>n.text).join(' / ')||'stalled';
   const details=[id,weather,book,delay,s.score,Math.round(s.s),s.stopsMade,why];
   failures.push(details);
   console.log('Failed',JSON.stringify(details).slice(0,297));
 }
}
// Every prompt is visible only in L1 & L2. Run more reaction times
// for these routes. The internal test covers the hidden assessment states.
for(const id of ['L1','L2'])for(const weather of ['golden','fog']){
 for(const delay of [0,0,0,0,0,0,0,0,0,0,.118,.127,.137,.153,.165,.179,.202,.214,.222,.245,.26,.273,.295,.344,.393]){
    run(id,weather,false,delay);
 }
}
console.log(tries-failures.length+'/'+tries+' runs passed at fixed and variable intervals, minimum',low,'most fast changes',fade);
assert.equal(failures.length,0);
// Stop deliberately without the rope, then use only the centre sign to get home.
g.start('L4');
const end=g.L.stops.at(-1).s;
Object.assign(g.S,{s:end-8,state:'running',onRope:false,dwelling:false,stopIdx:3,stopsMade:3,cleared:true,wheel:1,t:100});
let at=0;
g.sim(25,s=>{if(s.t<at)return;at=s.t+.263;send(g.signalCode().action);});
assert(g.S.notes.some(n=>n.code==='push'));
assert(g.S.done&&g.S.score>=70&&g.S.stopsMade===4&&Math.abs(g.S.s-end)<1.5);
console.log('Pushed to the turntable, stopped',Number(g.S.s-end).toFixed(2),'m from the bar');
