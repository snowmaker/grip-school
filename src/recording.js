// The run tape samples actual state at 12 Hz. It never plays input back into
// the live controls and never writes a score. Very long sessions compact to fit.
const tapeFields=['t','s','v','grip','wheel','heat','aS','boardT','sandM','pulseAt','exchanges','exchangeNow','boardDur','stopIdx','locked','slide','straining','recoveries','onRope','slip','score','gongTime','sandTime','sandHeld','sandLead','sandAt','sand','bumpAt','bump','lastVoice','subUntil','bellAt','bellsRung','bayAt','roadStep','roadGoAt'];
// Event times share this buffer with the motion tape. Cap by bytes, keep an
// even number of frames so compaction never drops the last complete sample.
const hop=tapeFields.length+1,maxFrames=2*Math.floor(2280000/(hop*8)),recoveryColumn=tapeFields.indexOf('recoveries');
let tape=new Float32Array(0),used=0,period=10,stampNext=0,studio=null;
// Stamp each approach once. Vehicles can finish a crossing while the cable
// car is stopped, and arbitrary replay seeks give the same position.
const streetEvents=NODES.flatMap((node,j)=>approachGates.map((gate,k)=>({s:node.s-gate,key:j*3+k}))).sort((a,b)=>a.s-b.s);
const streetTimes=new Float64Array(streetEvents.length);
let nextStreet=0;
function recordStreet(){
 while(nextStreet<streetEvents.length&&streetEvents[nextStreet].s<=S.s){
    const m=streetEvents[nextStreet++];
    streetTimes[m.key]=S.t-(S.s-m.s)/Math.max(VC,S.v);
 }
}
function resetTape(){
 nextStreet=0;streetTimes.fill(NaN);
 used=0;period=10;stampNext=0;
 if(!tape.length)tape=new Float32Array(1600*hop);
 takeFrame(true);
}
function takeFrame(force=false){
 const clock=Math.round(S.t*120);
 // An instructor note or sand tap can stamp a tick before the remainder
 // of that tick boards riders, clears a road event or advances the car.
 // Commit its final state in the same slot at the next physics boundary.
 const updating=used&&tape[(used-1)*hop]===Math.fround(S.t);
 if(!force&&!updating&&clock<stampNext)return;
 // A training reset is an instantaneous cut. Keep the final frame
 // of the incident for the clipboard and sample the restart next tick.
 if(updating&&S.recoveries!==tape[(used-1)*hop+recoveryColumn]){
    stampNext=clock+1;return;
 }
 if(updating)used--;
 recordStreet();
 if(used*hop>=tape.length){
   if(used>=maxFrames){
     for(let i=1;i<used/2;i++)tape.copyWithin(i*hop,2*i*hop,(2*i+1)*hop);
     used=Math.ceil(used/2);period*=2;
   }else{
     const bigger=new Float32Array(Math.min(maxFrames*hop,tape.length*2));bigger.set(tape);tape=bigger;
   }
 }
 const i=used++*hop;
 for(let j=0;j<hop-1;j++)tape[i+j]=S[tapeFields[j]]??0;
 tape[i+hop-1]=S.state==='boarding'?1:0;
 // A forced frame records the instant of each note without shifting the 12 Hz grid.
 stampNext=clock+period-clock%period;
}
function readFrame(t,target){
 if(!used)return;
 const at=clamp(t,0,tape[(used-1)*hop]);
 let a=0,b=used-1;
 while(b-a>1){
   const mid=(a+b)>>1;
   if(tape[mid*hop]>at)b=mid;else a=mid;
 }
 a*=hop;b*=hop;
 // Exact seeks use the matching Float32 sample. Even a tiny blend with
 // the neighbouring frame is visible on a discontinuity like boarding.
 const stamp=Math.fround(at);
 const f=a===b||stamp===tape[a]?0:stamp===tape[b]?1:clamp((at-tape[a])/Math.max(1e-6,tape[b]-tape[a]));
 const i=f>.5?b:a;
 // No glide across a return to a checkpoint.
 const cut=tape[a+recoveryColumn]!==tape[b+recoveryColumn];
 for(let j=0;j<hop-1;j++){
   target[tapeFields[j]]=j<9&&!cut?mix(tape[a+j],tape[b+j],f):tape[i+j];
 }
 target.events=S.events;target.seed=S.seed;
 const active=S.events.findIndex(e=>!(at>=e.doneAt));
 target.roadIndex=active<0?S.events.length:active;
 target.state=tape[i+hop-1]?'boarding':'running';
 for(const k of ['exchangeNow','locked','slide','straining','onRope'])target[k]=!!target[k];
}
