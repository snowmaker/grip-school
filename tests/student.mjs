// Only react to the visible words. No private grip target, distance, route,
// state-machine command or speed is available to this driver. Send real DOM
// keyboard edges. Use the normal frame loop for the whole first lesson.
import {localGame} from './local-game.mjs';
import assert from 'node:assert/strict';
import {readPanel} from './read-panel.mjs';
import {mountLocal,mountCast} from './import-local.mjs';
const {window:w,G,tick,glue,key,document:d}=localGame({width:1016,height:632,expose:'signalCode,prepareCoach,useCoach,registerActor,stageCompany'});
const held=new Set();
function hands(words){
 for(const [command,on]of Object.entries(readPanel(words))){
    if(on===held.has(command))continue;
    key(command,on);
    if(on)held.add(command);else held.delete(command);
 }
}
function attempt(id,book=false,live=false,wait=.24){
 hands('');w.__lesson(id,{book});
 let prior='',frames=0,at=0;
 const changes=[];
 while(!G.S.done&&at<1300&&!w.__state().turntable){
   if(live)tick(1/20);
   else w.__sim(wait);
   at+=live?1/20:wait;
   if(live&&++frames%5)continue;
   const text=live?d.getElementById('coach').textContent.split('. ').at(-1):glue.signalCode().action;
   if(text!==prior){
     if(process.env.LOG_STUDENT)console.log(id,at.toFixed(2),text);
     prior=text;changes.push(text);hands(text);
   }
   if(at>(G.L.id==='L1'?145:1220))break;
 }
 hands('');
 const s=w.__state();
 console.log(id+(book?' (book)':''),live?'20 Hz live':'delay '+Math.round(wait*1000)+' ms',changes.length,'instructions,',s.score,'points,',s.stopsMade,'stops',s.fail||'');
 if(!s.passed)console.log('Last actions',changes.slice(-6),'last notes',s.notes.slice(-2));
 return s.passed;
}
let success=attempt('L1',false,true);
// Full prompts are only available for the two teaching runs in v2.
success=attempt('L2')&&success;
success=attempt('L2',true,false,.295)&&success;
for(const id of ['EX','SHIFT','DAILY']){
 w.__lesson(id);w.__sim(2.35);tick();
 assert.equal(glue.signalCode().action,'',id+' coaching leaked into assessment');
}
assert(success);

// With the integrated vehicle, recover using just the live accessible label.
// Never inspect the simulation or grip aim to decide when to change the keys.
await mountLocal(glue);
await mountCast(glue,{levels:[0,1]});
for(const id of ['L1','L2']){
 w.__lesson(id);
 Object.assign(G.S,{state:'running',s:G.L.stops[0].s-4,cleared:true,dwelling:false,wheel:1});
 hands('Space');
 const actions=[];
 for(let frame=0;frame<230;frame++){
   tick(.04);
   if(frame%6)continue;
   const words=d.getElementById('coach').textContent;
   if(actions.at(-1)!==words)actions.push(words);
   if(words.startsWith('C · ')&&G.S.stopIdx)break;
   hands(words);
 }
 hands('');
 assert.match(actions[0],/^C · Stopped 4\.0 m short · (Release Space|Hold Space and ↑)/);
 for(const text of [id==='L1'?'Ease ↑':'Hold Space and ↑',id==='L1'?'Release ↑':'Release Space','↓','Space to brake','corrected'])
   assert(actions.some(line=>line.includes(text)),id+' missing '+text+' in '+JSON.stringify(actions));
 assert.equal(G.S.stopLog[0]?.corrected,true);
 assert.equal(G.S.lurches,0);
 console.log(id,'integrated cab, live correction in',actions.length,'instructions, final grade',G.S.gradeTrail[0]);
}
