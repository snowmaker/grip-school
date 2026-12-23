import {rig} from './rig.mjs';
import {drive} from './pilot.mjs';
import {delayedReader} from './read-panel.mjs';
import assert from 'node:assert/strict';
// The bot sees only the current sign and simulation time. It must make all
// three marks without a special start, speed checks, creep or off-rope push.
const g=rig();
let runs=0,errors=[],minLead=Infinity;
for(const book of [false,true])for(const ms of [80,120,190,275,320,390,450,550,610,680,750,820,930,1000]){
   g.start('L3',{book});
   const edges=delayedReader(g.keys,ms/1000);
   const seen=new Map();
   let opened=0,alert=0;
   g.sim(160,s=>{
      const {action}=g.signalCode();
      edges(s.t,action);
      const tip=g.routeBriefing();
      if(tip&&!seen.has(tip.title))seen.set(tip.title,{s:s.s,t:s.t,text:tip.text});
      if(action&&!seen.has(action))seen.set(action,{s:s.s,t:s.t});
      if(action.startsWith('Let go now')&&s.stopIdx===1&&!alert)alert=s.t;
      if(s.stopIdx===1&&alert&&!s.grip&&!opened)opened=s.s;
   });
   const s=g.S,report=JSON.stringify([ms,s.fail,s.stopLog,s.notes]);
   assert(s.done&&g.passedRun()&&s.stopsMade===3&&!s.recoveries,report);
   assert(s.stopLog.every(e=>e.off!=null&&!e.corrected&&Math.abs(e.off)<=3.3),report);
   assert(!s.notes.some(n=>['push','pullgrip','stall','burn','short'].includes(n.code)),report);
   const find=text=>[...seen].find(([name])=>name.includes(text))?.[1];
   assert.match(find('Powell rope ends').text,/Let go of the rope early.*coast and brake gently.*red LET GO/);
   assert.match(find('Taylor Street').text,/last stop.*fast after the dip.*braking early/);
   assert(find('Powell rope ends').t+8<alert&&alert<find('Coasting · light brake').t);
   assert(find('Taylor Street').t+15<find('Taylor ahead').t);
   assert(alert>0&&opened>0&&g.LETGO[1].s>opened);
   minLead=Math.min(minLead,g.LETGO[1].s-opened);
   errors.push(s.stopLog.at(-1).off);runs++;
}
console.log(runs,'full lessons, 80–1000 ms delay. Taylor',Math.min(...errors).toFixed(2),'to',Math.max(...errors).toFixed(2),'m. Jaws open at least',minLead.toFixed(2),'m before LET GO.');
for(const id of ['EX','SHIFT'])for(const book of [true,false]){
   g.start(id,{book});
   const pilot=drive(g),seen=new Set();
   g.sim(1700,s=>{
      pilot(s);
      const {action}=g.signalCode(),brief=g.routeBriefing();
      if(brief)seen.add(brief.title);
      if(action)seen.add(action);
      if(s.s>g.BERTH.Mason+4){
         assert(!brief?.title.includes('Taylor'));
         // The only post-dip exam text in v2.3 is the brief road warning.
         // Passenger marks still have no coaching and Shift stays silent.
         const e=s.events[s.roadIndex];
         if(action){
            assert.equal(id,'EX');
            assert(e?.calledAt!=null&&s.t>=e.calledAt&&s.t-e.calledAt<3.6);
            assert.equal(action,({signal:'Red ahead · white line',truck:'Truck on the tracks',tourist:'Person on the tracks',robotaxi:'Robotaxi ahead',scooter:'Scooter on the tracks',santa:'SantaCon crossing',crowd:'Pedestrians crossing',crossing:'Yield before LET GO',flag:'One bell · flag stop'})[e.kind]);
         }
      }
   });
   const text=[...seen].join(' / ');
   for(const re of [/Powell & Jackson/,/Powell rope ends/,/Let go now/,/Coast into the dip/,/light brake with Space/])assert.match(text,re);
   assert(g.passedRun());assert(!text.includes('Taylor'));
}
console.log('Standard and Rulebook service get both Jackson notices, no Taylor instruction.');
// First descent uses the player's history, including starting directly on
// Hyde, where the instruction must appear before the crest.
for(const id of ['L2','L3','L4','EX','SHIFT','DAILY']){
   const h=rig();h.start(id);
   const pilot=drive(h);let first=Infinity,duration=0;
   h.sim(1700,s=>{
      pilot(s);
      if(h.routeBriefing()?.title.startsWith('Downhill')){
         if(!Number.isFinite(first))first=s.s;
         duration+=1/120;
      }
   });
   const at=id==='L3'?h.ST.Washington:id==='L4'||id==='DAILY'?h.ST.Lombard+3:h.BERTH.California+3.5;
   assert(first<at&&duration>4,id+' '+JSON.stringify({first,at,duration}));
   h.start('L3');assert.equal(h.routeBriefing(),null,'learned instruction should stay quiet');
   h.start('L4');
   Object.assign(h.S,{s:h.ST.Lombard+24,state:'running',stopIdx:1,cleared:true,dwelling:false,
     v:4.247,lastV:4.247,grip:1,locked:true,bitten:true});
   h.sim(2.1);
   assert(h.S.notes.some(n=>n.code==='downhill'));
   h.start('L3');assert.match(h.routeBriefing().title,/Downhill/);
   h.options.coach=false;
   assert.equal(h.routeBriefing(),null);
   assert.equal(h.signalCode().action,'');
}
console.log('Descent tip before the hill, remembered across classes, restored after a loose brake, respects Driving cues.');

// Different reactions to the open and brake cues, read from a display
// whose frames can run a little long. Inputs still see only the sign.
{
 const driver=rig();
 let seed=3227,lo=Infinity,hi=-Infinity,count=0;
 const random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 for(const [fast,slow]of [[.555,.9],[.28,.84],[.78,1],[.09,.95]]){
   for(let i=0;i<24;i++){
     driver.start('L3',{book:i%2===0});
     const react=delayedReader(driver.keys,()=>fast+random()*(slow-fast));
     let next=0;
     driver.sim(186,s=>{
       if(next>s.t)return;
       next=s.t+(1+random()*.4)/[24,45,60][i%3];
       react(s.t,driver.signalCode().action);
     });
     const mark=driver.S.stopLog[2];
     assert(driver.S.done&&driver.passedRun());
     assert(mark&&mark.off!=null&&!mark.corrected&&!mark.beyond&&Math.abs(mark.off)<=3.3,
       JSON.stringify({fast,slow,i,mark}));
     lo=Math.min(lo,mark.off);hi=Math.max(hi,mark.off);count++;
   }
 }
 console.log(count,'variable-delay drives at 24, 45 and 60 Hz. Taylor',lo.toFixed(3),'to',hi.toFixed(3),'m, no corrections ✓');
}
