// Release check for both Red Ahead drills. Exercise regular animation frames,
// the live coach label and the keyboard listener. No __sim, no driving state
// or instrument input. The CPU version builds the actual scene and HUD.
import assert from 'node:assert/strict';
import {localGame} from './local-game.mjs';
import {readPanel} from './read-panel.mjs';
import {mountLocal,mountCast} from './import-local.mjs';

const {window:w,key,document:d,tick,glue}=localGame({width:1100,height:640,
    expose:'prepareCoach,useCoach,registerActor,stageCompany'});
await mountLocal(glue);
await mountCast(glue,{levels:[1,2]});
const sign=d.getElementById('coach'),result=d.getElementById('result');
for(const seed of [7,8]){
    const held=new Set(),queue=[],instructions=[];
    const actions=text=>{
        for(const [name,on] of Object.entries(readPanel(text))){
            if(held.has(name)===on)continue;
            key(name,on);
            if(on)held.add(name);else held.delete(name);
        }
        if(seed===8&&text.includes('B to ring')){key('b');key('b',false);}
    };
    w.__lesson(6,{seed,book:false});
    for(let frame=0;frame<25*140;frame++){
        tick(1/25);
        if(!result.classList.contains('hide'))break;
        const text=sign.textContent;
        if(text!==instructions.at(-1)){
            instructions.push(text);
            queue.push({at:frame+16,text});
        }
        while(queue.length&&frame>=queue[0].at)actions(queue.shift().text);
    }
    actions('');
    const s=w.__state();
    assert(s.done&&s.passed,JSON.stringify([s.s,s.t,s.fail,instructions.slice(-5)]));
    assert(instructions.some(t=>t.includes('Red ahead')&&t.includes('↓')));
    assert(instructions.some(t=>t.includes('Track blocked')&&t.includes('↓')));
    assert(s.events.every(e=>e.holdAt&&e.doneAt));
    assert.equal(s.signalLog.filter(e=>e.count===2&&e.kind==='clear').length,2);
    assert.equal(s.gongs,Number(seed===8));
    assert.equal(s.stopsMade,1);
    const [signal,obstacle]=s.roadLog;
    assert(signal.grade==='A'&&!signal.penalty&&signal.off<0);
    assert(!obstacle.penalty&&obstacle.off<=-2.2);
    assert.equal(s.score,100);
    console.log(obstacle.kind,seed===7?'no gong':'B gong',instructions.length,'changes on the sign, 640 ms at 25 Hz,',
       (-signal.off).toFixed(2),'m short of line,',(-obstacle.off).toFixed(2),'m clear,',
       s.gradeTrail.join(' '),'at Sutter,',s.score,'points ✓');
}
