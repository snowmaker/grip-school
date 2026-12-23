// Miss a cue, or land an extra press while the rope is moving. The ride can
// lose points. It must always be possible to drive it out using the prompts.
import {phoneRig,runTrip} from './phone-core.mjs';
import assert from 'node:assert/strict';
const driver=phoneRig();
let tried=0;
for(const {id} of driver.rides.filter(r=>r.id!=='TURN')){
 const before=tried;
 for(const mistake of ['go','coast','brake','double']){
  for(const time of [2,2.4,3.2,5.5,7,16,22,29.3,31,38,46.5,51,57.5,62,64,67.1,70]){
    let touched=false;
    const run=runTrip(driver,id,.58,{seed:1,tweak:(g,seconds)=>{
       if(touched||time>seconds||g.s.state!=='running')return;
       touched=true;
       if(mistake==='double'){g.act('brake');g.act('brake');}
       else g.act(mistake);
    }});
    if(!touched)continue; // The course ended before this sample.
    ++tried;
    assert(run.complete&&run.resets===0&&driver.s.done&&!driver.s.fail,
       JSON.stringify({id,time,mistake,cue:driver.cue(),s:driver.s.s,speed:driver.s.v,run}));
  }
 }
 console.log(id,tried-before,'off-cue inputs recovered');
}
assert(tried>=390);
console.log(tried,'rides finished without a reset.');
