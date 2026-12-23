// A browser can grant a document access without permitting local storage.
// Check the documented console examples and one whole lesson in that case.
import {localGame} from './local-game.mjs';
import {drive} from './pilot.mjs';
import assert from 'node:assert/strict';
let reads=0,writes=0;
const denied={
 get(){reads++;throw Error('Storage disabled');},
 set(){writes++;throw Error('Storage quota exceeded');}
};
const {window:w,G,document,tick,key,glue}=localGame({store:denied});
const $=query=>document.querySelector(query);
w.__lesson(4,{weather:'golden'});
G.pause(true);const distance=G.S.s;
w.__setCam('hyde-crest-hero');tick();
const hero=w.__cams.find(c=>c.name==='hyde-crest-hero');
assert.deepEqual(glue.camera.position.toArray(),hero.pos);
assert($('#game').classList.contains('clean'));assert.equal(w.__state().s,distance);
w.__setCam({pos:[-5,16,10],look:[0,13,-1],fov:45});tick();
assert.deepEqual(glue.camera.position.toArray(),[-5,16,10]);assert.equal(glue.camera.fov,45);
w.__setCam(null);key('Escape');key('Escape',false);tick();
assert(!w.__state().paused);assert(!$('#game').classList.contains('clean'));
w.__lesson(1);
w.__sim(2);
w.__sim(5,car=>{G.keys.arrowup=car.grip<.35||car.locked;});
G.keys.arrowup=false;
const first=w.__state();
assert.equal(first.v,4.247);assert(first.locked);assert.equal(first.lurches,0);
assert.equal(first.brakes.wheel,0);assert.deepEqual(Object.keys(first.brakes),['wheel']);
w.__sim(170,drive(G));assert(w.__state().passed);assert(reads>0&&writes>0);
$('[data-act=menu]').click();
assert($('[data-l="L1"] .best'));assert(!$('[data-l="L2"]').disabled);
assert($('[data-l="L3"]').disabled);
$('[data-l="L2"]').click();assert.equal(w.__state().lesson,'L2');
console.log('Documented grip and camera examples, denied storage, session scores and unlocks ✓');
