import {readPanel} from './read-panel.mjs';
// The explicit desktop override keeps the school on a touch-capable laptop.
// The phone matrix separately checks auto-selection and the first touch.
import {usingBrowser,URL} from './browser.mjs';
import assert from 'node:assert/strict';
await usingBrowser(async page=>{
 const lesson=id=>page.evaluate(async id=>{__lesson(id);__sim(1.8);await tick();},id);
 const state=()=>page.evaluate(()=>__state());
 const sim=t=>page.evaluate(time=>__sim(time).s,t);
 const hold=async(k,dt)=>{await page.keyboard.down(k);await sim(dt);await page.keyboard.up(k);};
 // Capture the exact words painted on the in-cab canvas, including the
 // shortcut strip which has no DOM layout box.
 await page.evaluate(()=>{
    const draw=CanvasRenderingContext2D.prototype.fillText;
    window.glyphs=[];
    CanvasRenderingContext2D.prototype.fillText=function(t,...args){
      if(this.canvas.id==='instruments')glyphs.push(String(t));
      return draw.call(this,t,...args);
    };
 });
 const labels=()=>page.evaluate(()=>glyphs.splice(0));
 await lesson('L1');
 const first=await labels();
 for(const word of ['↑','Close grip','↓','Open grip','Space','Wheel brake','B','Gong','V','Look ahead','R','Restart','Esc','Pause'])assert(first.includes(word),'Missing '+word);
 for(const text of first)assert.doesNotMatch(text,/\b(tap|finger|touch|grip −|grip \+|slot|track|sand|T|X|E)\b/i);
 assert.equal(await page.locator('#touch').count(),0);
 for(const key of ['w','W'])await hold(key,.65);
 assert.equal((await state()).grip,0,'W must not move the grip');
 await hold('ArrowUp',1);let s=await state();
 assert(s.band.inside&&s.grip>.33&&s.grip<.41);
 await sim(3.36);s=await state();assert(s.locked&&!s.band.visible);
 await hold('ArrowUp',1.4);assert.equal((await state()).grip,1);
 await page.mouse.move(536,311);await page.mouse.down();await page.mouse.move(693,282,{steps:6});await page.mouse.up();
 assert((await state()).look.yaw<-.4);
 await page.keyboard.press('v');assert.equal((await state()).look.yaw,0);
 for(const key of ['s','S'])await hold(key,.6);
 assert.equal((await state()).grip,1,'S must not move the grip');
 await hold('ArrowDown',1);assert.equal((await state()).grip,0);
 await hold('Space',.55);assert.equal((await state()).wheel,1);
 await page.keyboard.press('Escape');assert((await state()).paused);
 await page.keyboard.press('Escape');assert(!(await state()).paused);
 await page.keyboard.press('r');assert.equal((await state()).t,0);
 await lesson('L4');
 for(const key of ['e','t','Shift','x'])await hold(key,.45);
 s=await state();assert(!s.fail&&!s.recoveries&&!s.applications);assert.equal(s.wheel,0);
 assert.deepEqual(s.brakes,{wheel:0});assert.equal(s.s,s.lastMark);
 await page.keyboard.press('b');await sim(.67);
 const after=await state();assert.equal(after.gongs,1);assert.equal(after.score,s.score);assert.equal(after.s,s.s);
 assert.equal(after.signalLog.length,s.signalLog.length);await labels();
 await lesson('L5');const wet=await labels();assert(wet.includes('SAND ×8')&&wet.includes('Sand ×8')&&wet.filter(k=>k==='X').length>=2);
 await page.keyboard.press('x');assert.equal((await state()).applications,1);
 await page.evaluate(()=>tick(.03));const dose=await labels();assert(dose.includes('Sand ×7')&&dose.includes('GRIT AHEAD'));
 await lesson('EX');const exam=await labels();assert.equal((await state()).coach,'');assert(!exam.some(t=>/^sand(?: ×|$)/i.test(t))&&!exam.includes('X'));
 console.log('Desktop arrows, grip gauge, Space, drag and centre, pause, restart, retired keys, gong and lesson-only X ✓');
 // A human can follow the Red Ahead instructions, including the optional
 // gong. Exercise the actual keydown/up listeners and inspect the paint.
 await labels();
 for(const seed of [7,8]){
    await page.evaluate(seed=>__lesson(6,{seed,book:false}),seed);
    const held=new Set();
    let gong=false,stopped=false,road=false,previous='';
    for(let n=0;n<85;n++){
       const step=await page.evaluate(before=>{
          for(let j=0;j<1400&&!__grip.S.done&&__state().coach===before;j++)__sim(.025);
          const s=__state();
          return {cue:s.coach,done:s.done,kind:s.road?.kind,held:s.roadStep===3};
       },previous);
       previous=step.cue;
       if(step.done)break;
       if(step.held&&(!stopped&&step.kind==='signal'||!road&&step.kind!=='signal')){
          await page.evaluate(()=>tick(.05));
          const words=await labels();
          for(const text of ['↑','↓','Close grip','Open grip','Space','Wheel brake','B','Gong'])assert(words.includes(text),'Lost '+text+' at '+step.kind);
          assert(!words.includes('Sand')&&!words.includes('X'));
          if(step.kind==='signal'){
             assert(words.some(t=>t.includes('WHITE LINE')));stopped=true;
          }else{
             assert(words.some(t=>t.includes(seed===7?'TOURIST':'TRUCK')));road=true;
          }
       }
       await sim(.37);
       for(const [k,down] of Object.entries(readPanel(step.cue))){
          if(!down&&held.delete(k))await page.keyboard.up(k);
          if(down&&!held.has(k)){await page.keyboard.down(k);held.add(k);}
       }
       if(!gong&&step.cue.includes('B to ring')){
          await page.keyboard.press('b');gong=true;
       }
    }
    for(const k of held)await page.keyboard.up(k);
    const end=await state();
    const clears=end.signalLog.filter(m=>m.kind==='clear'&&m.count===2).length;
    assert(stopped&&road&&gong&&end.done&&end.passed,JSON.stringify([stopped,road,gong,end.s,end.fail,end.coach]));
    assert.equal(clears,2);assert.equal(end.gongs,1);
    assert(end.events[1].gongAt!=null&&end.events[1].moveAt-end.events[1].gongAt<.24);
    assert(!end.roadLog.some(e=>e.penalty));assert.equal(end.stopIdx,1);
    assert.equal(end.roadLog[0].grade,'A');
 }
 console.log('Both Red Ahead drills passed using browser key events, two clearances, visible legend and B gong ✓');
},{width:1280,height:720,touch:true,freeze:true,entry:URL+(URL.includes('?')?'&':'?')+'touch=0'});
