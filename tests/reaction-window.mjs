// A reader samples the words at irregular intervals. Change keys only on
// instruction changes. The simulated driver never queries speed or distance.
import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
import {readPanel} from './read-panel.mjs';
const g=rig();
const trials=128;
for(const id of ['L1','L2']){
 let jolts=0,marks=0,coasts=0;
 for(const short of [false,true])for(let run=1;run<=trials;run++){
    let r=run*189071203,when=0,last='';
    const random=()=>{r^=r<<13;r^=r>>>17;r^=r<<5;return (r>>>0)/4294967296;};
    g.start(id);
    if(short){
       Object.assign(g.S,{state:'running',s:g.L.stops[0].s-4,cleared:true,dwelling:false,wheel:1});
       g.keys[' ']=true;
       g.sim(.2);
       assert.equal(g.S.feedback.off,-4);
    }
    g.sim(short?10:188,s=>{
       if(s.t<when-1e-6)return;
       const {action}=g.signalCode();
       if(action!==last){
          const keys=readPanel(action);
          if(action.startsWith('Release ↑')){
             assert.equal(keys.ArrowUp,false);
             coasts++;
          }
          for(const [key,value]of Object.entries(keys))g.keys[key.toLowerCase()]=value;
          last=action;
       }
       when=s.t+.12+.52*random();
    });
    const s=g.S;
    if(short){
       assert(s.stopLog[0]?.corrected,id+' missed recovery '+run);
       assert.equal(s.gradeTrail[0],'C',id+' correction '+run);
    }else{
       assert(s.done&&g.passedRun()&&s.stopsMade===3,id+' run '+run);
       marks+=s.stopsMade;
    }
    jolts+=s.lurches;
 }
 assert.equal(jolts,0,id+' lurches on prompt-following runs');
 assert(coasts>=trials);
 console.log(id,trials,'complete lessons,',marks,'marks,',trials,'four-metre recoveries,',jolts,'lurches (120–640 ms)');
}
