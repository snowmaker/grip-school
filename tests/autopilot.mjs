import assert from 'node:assert/strict';
import {roadTrials} from './road-trials.mjs';
import {usingBrowser} from './browser.mjs';
import {drive,details} from './pilot.mjs';
import {delayedReader,readPanel} from './read-panel.mjs';
await usingBrowser(async page=>{
 await page.addScriptTag({content:'window.drive='+drive.toString()+';window.details='+details.toString()+';'});
 await page.addScriptTag({content:'window.readPanel='+readPanel.toString()+';window.delayedReader='+delayedReader.toString()+';'});
 await page.addScriptTag({content:'window.roadTrials='+roadTrials.toString()+';'});
 const road=await page.evaluate(()=>roadTrials(__grip,drive,delayedReader,()=>__state().coach,__grip.read));
 assert.equal(road.signals,4);assert(road.blocks>=30);
 console.log('Red Ahead · '+road.plans+' seeded plans, '+road.signals+' lights + '+road.blocks+' obstacle approaches at 640 ms, red penalties, restart and replay ✓');
 const ids=await page.evaluate(()=>__grip.LESSONS.map(l=>l.id));
 for(const id of ids){
   const result=await page.evaluate(id=>{
    __lesson(id);__sim(1650,drive(__grip));return {...details(__grip),passed:__state().passed,last:__state().stopLog.at(-1)};
   },id);
   console.log(`${id} · ${result.grade} (${result.gpa.toFixed(2)} GPA) · ${result.made}/${result.target} stops · ${result.time}s · errors ${result.offs.join(', ')} m`);
   if(id==='L3'){
      assert.equal(result.target,3);assert.match(result.last.label,/Taylor St/);
      assert(Math.abs(result.last.off)<=3.3&&result.last.off!=null);
   }
   assert.equal(result.trail.length,result.target);assert(result.gpa>=(['EX','SHIFT'].includes(id)?3:2));
   assert(result.passed&&result.done&&result.made===result.target&&!result.fail,JSON.stringify(result).slice(0,1600));
 }
 const expanded=await page.evaluate(()=>{
    __lesson('EX',{book:true});__sim(1750,drive(__grip));return {...details(__grip),passed:__state().passed,last:__state().stopLog.at(-1)};
 });
 assert(expanded.passed&&expanded.made===21&&expanded.target===21,JSON.stringify(expanded));
 console.log('Rulebook · '+expanded.grade+' · 21/21 compulsory and terminal stops');
 for(const delay of [.39,.61,.8,1]){
   const run=await page.evaluate(delay=>{
      __lesson('L3');
      const read=delayedReader(__grip.keys,delay);
      const messages=new Set();
      __sim(190,s=>{
         const {coach,headsUp}=__state();
         read(s.t,coach);
         if(headsUp)messages.add(headsUp.title);
         if(coach)messages.add(coach);
      });
      return {...details(__grip),messages:[...messages],stops:__state().stopLog};
   },delay);
   assert(run.done&&!run.fail&&run.made===3,JSON.stringify(run));
   const taylor=run.stops.at(-1);
   assert(taylor.off!==null&&Math.abs(taylor.off)<=3.3&&!taylor.corrected,'Taylor missed at '+delay+' s');
   for(const word of ['Powell rope ends','Let go now · ↓ open fully','Coasting · light brake with Space','Taylor Street · last stop']){
      assert(run.messages.some(s=>s.includes(word)),word);
   }
   console.log('Visible prompts only · '+Math.round(delay*1000)+' ms reaction · Taylor '+taylor.off.toFixed(2)+' m');
 }
 const gradeChecks=await page.evaluate(()=>{
    const positive=[],negative=[];
    const boundaries=[0,.5,.5001,1,1.0001,1.5,1.5001,2,2.0001,2.5,2.5001,3,3.0001,3.7,3.7001,5.7,5.7001,8.7,8.7001];
    for(const off of boundaries){
       positive.push(__grip.gradeStop(off,3.7)?.grade??null);
       negative.push(__grip.gradeStop(-off,3.7)?.grade??null);
    }
    __lesson(1);
    const state=__grip.S,k=__grip.keys;
    // Exact 4 m test fixture. From this instant only the normal keys can move the car.
    Object.assign(state,{s:__grip.L.stops[0].s-4,cleared:true,dwelling:false,state:'running',wheel:1});
    k[' ']=true;__sim(.32);
    const short=__state().feedback;
    let t=0;
    __sim(7,s=>{
       if(s.stopIdx!==0){k.arrowup=false;k.arrowdown=true;k[' ']=true;return;}
       if(s.t<t)return;t=s.t+.18;
       const {cue}=__state();
       k.arrowup=cue==='creep';k.arrowdown=['open','brake','wait'].includes(cue);k[' ']=cue==='brake';
    });
    const recovered=__state().stopLog[0];
    return {positive,negative,short,recovered};
 });
 const grades=['A+','A+','A','A','A−','A−','B+','B+','B','B','B−','B−','C','C'];
 assert.deepEqual(gradeChecks.positive,[...grades,'C','C','D','D','F']);
 assert.deepEqual(gradeChecks.negative,gradeChecks.positive);
 assert.equal(gradeChecks.short.off,-4);assert.match(gradeChecks.short.text,/4\.0 m short · ease ↑ to creep/);
 assert.equal(gradeChecks.short.grade,'C');assert.equal(gradeChecks.recovered.grade,'C');
 assert(gradeChecks.recovered.corrected&&gradeChecks.recovered.off===-4&&Math.abs(gradeChecks.recovered.berthOff)<.5);
 console.log('All signed stop thresholds and key-only recovery at 4 m short ✓');
 const naive=await page.evaluate(()=>{__lesson('L1');__sim(180,drive(__grip,{naive:true}));return __state()});
 assert(naive.passed&&naive.stopsMade===3,'hold-up, hold-down, brake attempt');
 console.log('First try · '+naive.lessonGrade+' · '+naive.gradeTrail.join(' '));
 const wet=await page.evaluate(()=>{
    __lesson('L5');__sim(400,drive(__grip,{sand:false}));const bare=__state();
    __lesson('L5');__sim(400,drive(__grip));const good=__state();
    return {bare:[bare.slides,bare.stopsMade,bare.score],good:[good.slides,good.stopsMade,good.score],weather:good.weather};
 });
 assert.equal(wet.weather,'fog');assert(wet.bare[0]>0&&wet.bare[1]<4&&wet.bare[2]<70);
 assert(wet.good[0]===0&&wet.good[1]===4&&wet.good[2]>=70);
 console.log('Wet steel with and without sand',wet);
 const probes=await page.evaluate(()=>{
    const play=(id,settings)=>{__lesson(id);__sim(500,drive(__grip,settings));return __state().fail};
    __lesson('EX');
    for(const key of ['e','t','Shift','x']){
      window.dispatchEvent(new KeyboardEvent('keydown',{key}));__sim(.2);
      window.dispatchEvent(new KeyboardEvent('keyup',{key}));
    }
    const untouched=__state();
    __lesson('L2');
    let warning=false,min=0;
    __sim(14,s=>{
       __grip.keys.arrowup=s.state==='running'&&s.grip<.38;
       if(s.subtitle.includes('take a bite'))warning=true;
       min=Math.min(min,s.v);
    });
    const green=__state();
    let wording='',seen=0;
    for(const {id} of __grip.LESSONS){
      __lesson(id);const driver=drive(__grip);let n=0;
      __sim(1620,s=>{
         driver(s);if(++n%15)return;
         const v=__state(),text=v.coach||'';
         const jackson=v.next?.kind==='dip'&&v.next.s-v.s<42||v.next?.label==='Jackson'&&v.next.s-v.s<28;
         const road=id==='EX'&&v.road?.called&&v.t-v.events[v.roadIndex].calledAt<3.6;
         if(/finger|touch|swipe|thumb|phone|tap\b(?! X once)|grip [−+]|staged|[↑↓]\/?[WS]/i.test(text)||v.tier>=6&&text&&!jackson&&!road)wording=text;
         if(text)seen++;
      });
    }
    __lesson('L3');
    const pilot=drive(__grip);let letGo=false;
    __sim(240,s=>{pilot(s);if(s.s>1420)letGo=true;if(letGo){__grip.keys.arrowdown=true;__grip.keys.arrowup=__grip.keys[' ']=false;}});
    const rollback=__state().fail;
    return {rollback,snag:play('L2',{skipDrop:true}),runaway:play('L4',{runaway:true}),untouched,warning,min,stalls:green.stalls,wording,seen};
 });
 assert.match(probes.rollback,/backwards/);assert.match(probes.snag,/California/);assert.match(probes.runaway,/runaway|20 mph/i);
 assert(!probes.untouched.fail&&!probes.untouched.applications);assert.deepEqual(probes.untouched.brakes,{wheel:0});
 assert(probes.warning&&probes.min<-.25&&probes.stalls===1,'green-only driver failed to stall on Powell');
 assert.equal(probes.wording,'');assert(probes.seen>200);
 console.log('California snag, runaway, rollback, green-only stall, inactive extra keys, desktop cues ✓');
 const tables=await page.evaluate(()=>['market','beach'].map(site=>{
   __grip.menu('guide');__grip.turn(site);
   const idle=__sim(48);
   __grip.keys[' ']=true;
   const finish=__sim(27,()=>{if(__state().turntable.inWindow)__grip.keys[' ']=false;});
   return [idle.degrees,idle.locked,finish.degrees,finish.grade,__state().view==='turntable'];
 }));
 for(const result of tables)assert.deepEqual(result,[0,false,180,'A+',false]);
 console.log('Both turntables stationary without input. Aligned on a timed release ✓');
 const recovered=await page.evaluate(()=>{
    __lesson('EX');
    const d=drive(__grip);
    __sim(880,s=>{
       if(s.stopIdx<6)d(s);
       else {
          __grip.keys.arrowup=s.state==='running';
          __grip.keys.arrowdown=__grip.keys[' ']=false;
       }
    });
    const failed=__state(),after=failed.stopLog.at(-1);
    const resume=document.querySelector('#choices [data-act=resume]');
    if(!resume)throw Error('No checkpoint after '+failed.fail);
    resume.click();
    const start=__state();
    const kept=start.resumed&&start.s===after.s&&start.t===after.t&&start.v===0&&start.grip===0&&
      start.stopIdx===6&&start.state==='boarding'&&start.gpa===failed.gpa&&
      start.gradeTrail.join()===failed.gradeTrail.join();
    __sim(1600,drive(__grip));
    return [failed.failCode,after.label,kept,__state().gradeTrail.length,__state().passed];
 });
 assert.deepEqual(recovered,['snag','Leavenworth',true,11,true]);
 console.log('Exam restarted after stop 6 and passed with 11 marks ✓');
},{freeze:true});
