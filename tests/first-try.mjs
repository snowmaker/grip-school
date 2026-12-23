import {rig} from './rig.mjs';
import {drive,details} from './pilot.mjs';
import assert from 'node:assert/strict';
const G=rig(),scores=[];let failures=[],miss=0;
for(const delay of [.11,.25,.4,.56])for(const brakeAt of [5,6,7,8])for(const openAt of [10,11,12,13]){
 G.start('L1');G.sim(200,drive(G,{naive:true,delay,brakeAt,openAt}));
 const d=details(G); scores.push(d.score);
 if(!d.done||!G.passedRun()||d.score<70||d.fail)failures.push({delay,brakeAt,openAt,...d});
 if(d.made<3)miss++;
}
console.log({total:scores.length,fails:failures.length,miss,low:Math.min(...scores)});
assert.deepEqual(failures,[]);assert.equal(miss,0);
