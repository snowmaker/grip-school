import {rig} from './rig.mjs';
import {drive,details} from './pilot.mjs';
const G=rig();
for(const l of [...G.LESSONS,{id:'L1',naive:true}]){
 if(process.argv.length>2&&!process.argv.includes(l.id))continue;
 G.start(l.id);G.sim(1600,drive(G,{naive:l.naive}));
 let res=details(G);res.notes=[...new Set(res.notes)].slice(0,8);console.log(JSON.stringify(res));
}
