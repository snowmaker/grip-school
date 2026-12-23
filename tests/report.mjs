import assert from 'node:assert/strict';
import {localGame} from './local-game.mjs';
import {drive} from './pilot.mjs';
const store=new Map();
const {window:w,document,G,tick,canvas,glue}=localGame({store,expose:'reportRemarks,passedRun'});
const $=s=>document.querySelector(s);
for(let [id,settings,pass]of [['L2',{skipDrop:true},false],['L1',{naive:true},true],['L4',{runaway:true},false],['EX',{},true]]){
 w.__lesson(id);w.__sim(1499,drive(G,settings));tick();
 assert.equal(glue.passedRun(),pass,id);assert.equal(G.S.done,true,id);
 const alt=$('#worksheet').getAttribute('aria-label');
 const sheet=canvas('worksheet');
 assert.equal(sheet.width,1400);
 assert.equal(sheet.height,1548);
 assert.ok(alt.includes(pass?'Passed':'Failed'),id+alt);
 assert.equal(!!$('[data-act="next"]'),pass&&id==='L1'||pass&&!!G.LESSONS.find(x=>x.id==='SHIFT'),id);
 const scores=JSON.parse(store.get('grip_best')||'{}');
 assert.equal(!!scores[id],pass,id);
 $('[data-act="log"]').click();assert(!$('#ledger').classList.contains('hide'));
 assert.equal(document.querySelectorAll('#log-body .entry').length,G.S.notes.length);
 $('[data-close]').click();assert($('#ledger').classList.contains('hide'));
 console.log(id,alt.slice(0,185));
}

const {setupPose}=await import('./poses.mjs');
setupPose('overrun-card',w);tick();
assert.equal(G.S.gradeTrail[0],'D');
assert.equal(G.S.stopsMade,3);
assert.equal(G.S.missed,0);
assert.match($('#worksheet').getAttribute('aria-label'),/Ellis · Blocking the crosswalk/);
assert.equal($('#choices .trail b').textContent,'D');
assert.doesNotMatch($('#worksheet').getAttribute('aria-label'),/missed|automatic fail/i);
assert.equal(G.S.gpa,G.S.stopLog.reduce((t,e)=>t+e.points*10,0)/30);
console.log('A D remains on the clipboard and in the GPA without registering a miss ✓');
