import {localGame} from './local-game.mjs';
import {drive} from './pilot.mjs';
import assert from 'node:assert/strict';
const store=new Map();
const {window:w,G,key,tick,document,glue}=localGame({store,expose:'schoolOrder,unlocked,options,lessonList,nextClass'});
const $=selector=>document.querySelector(selector),click=selector=>{const e=$(selector);assert.ok(e,selector);e.click();};
const go=code=>click('[data-screen="'+code+'"]');
const act=code=>click('[data-act="'+code+'"]');
const menu=()=>!$('#intro').classList.contains('hide');
tick();assert.equal(glue.nextClass().id,'L1');assert.equal(menu(),true);
go('classes');assert.equal(glue.unlocked('EX'),false);click('[data-l="L2"]');assert.ok(menu());
go('settings');click('[data-option=book]');assert(glue.options.book);assert(JSON.parse(store.get('grip_options')).book);
click('[data-option=book]');click('[data-weather=fog]');click('[data-weather=golden]');go('classes');
go('guide');click('[data-tab="bells"]');assert($('.pages').textContent.includes('Three bells'));key('Escape');key('Escape',false);
const classes=glue.lessonList();
for(let i=0;i<classes.length;i++){
 const l=classes[i];
 assert(glue.unlocked(l.id));assert.equal(glue.nextClass().id,l.id);
 assert(classes.slice(i+1).every(l=>!glue.unlocked(l.id)));
 click('#lessons [data-l="'+l.id+'"]');
 if(w.__state().view==='turntable'){
   if(w.__state().turntable.canSkip)click('#skip');
   else{
      key(' ');w.__sim(27,()=>{if(w.__state().turntable.inWindow&&G.keys[' '])key(' ',false);});
      assert(!w.__state().turntable);
   }
 }
 assert.equal(G.L.id,l.id);assert(!menu());
 if(i===0){
    w.__sim(1.9);key('ArrowUp');w.__sim(1);key('ArrowUp',false);
    key('Escape');key('Escape',false);assert.equal(w.__state().paused,true);
    const mark=G.S.s;go('guide');click('[data-tab="rules"]');w.__sim(4);assert.equal(G.S.s,mark);
    key('Escape');key('Escape',false);go('restart');assert.equal(G.S.t,0);
 }
 w.__sim(1650,drive(G));
 assert.ok(w.__state().passed,l.id+' '+JSON.stringify(G.S.fail));
 assert.equal(JSON.parse(store.get('grip_best'))[l.id],G.S.score);
 if(i<classes.length-1)assert.ok($('[data-act="next"]'));
 console.log(l.id,'saved',G.S.score,'next',glue.nextClass().id);
 act('menu');assert(menu());
}
assert.equal(glue.options.book,false);
console.log('Locked selections, pause, field guide, settings persistence, sequential passes and best scores ✓');
