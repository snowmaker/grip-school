import {localGame} from './local-game.mjs';
import {drive} from './pilot.mjs';
import assert from 'node:assert/strict';
const {G,document,window:W,tick,key,glue}=localGame();
tick();
const $=s=>document.querySelector(s);
assert.equal(W.__state().lesson,null);
$('[data-l="L1"]').click();tick();
assert.equal(W.__state().lesson,'L1');
W.__sim(1.8);key('ArrowUp');W.__sim(1.073);key('ArrowUp',false);tick();
assert(G.S.grip>=.34&&G.S.grip<.43,'key-to-grip curve');
W.__sim(3.13);tick();assert.equal(G.S.v,4.247);key('ArrowUp');W.__sim(1.4);key('ArrowUp',false);tick();assert.equal(G.S.grip,1);
key('Escape');tick();const start=G.S.s;W.__sim(4);tick();assert.equal(G.S.s,start);
key('Escape');tick();assert(!W.__state().paused);
for(const p of W.__cams){W.__setCam(p);tick();assert.ok(glue.camera.matrixWorld.elements.every(Number.isFinite));}
W.__setCam(null);
W.__lesson(1);W.__sim(200,drive(G));tick();assert.ok(W.__state().passed);
assert.equal(G.S.stopsMade,3);
console.log('DOM events, hold keys, cable lock, pause, '+W.__cams.length+' camera transforms and first pass ✓');
