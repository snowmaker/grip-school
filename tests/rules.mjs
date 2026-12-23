import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
import {drive,details} from './pilot.mjs';
const g=rig();
const play=(id,sec,cb,options={})=>{g.start(id,options);g.sim(sec,cb);return g.S;};
for(const [id,flags,range] of [['L1',[],3.7],['L2',['snag'],3.5],['L3',['snag','rollback'],3.3],['L4',['snag','rollback','runaway'],3.1],['L5',['snag','rollback','runaway'],2.9],['EX',['snag','rollback','runaway'],2.5]]){
 g.start(id);assert.deepEqual(g.S.hazards,flags);assert.equal(g.S.tolerance,range);
 g.fail('Over 20 mph.', 'runaway');
 assert.equal(g.S.done,flags.includes('runaway'));
 if(!flags.includes('runaway'))assert.equal(g.S.recoveries,1);
}
let s=play('L1',11,s=>g.keys.arrowup=s.state==='running'&&(s.grip<.38||s.locked));
assert.equal(s.v,4.247);assert.equal(s.lurches,0);assert.ok(s.locked);
s=play('L1',11,s=>g.keys.arrowup=s.state==='running');assert.equal(s.lurches,1);
s=play('L1',16,s=>{g.keys.arrowup=s.state==='running'&&s.grip<.32;g.keys[' ']=true;});
assert.ok(s.notes.some(n=>n.code==='burn'));
s=play('L1',5,s=>g.keys.arrowup=true);
g.fail('Runaway.','runaway');
assert.ok(s.notes.some(n=>n.code==='early')&&s.recoveries>0&&!s.fail&&!s.done);
s=play('L2',210,drive(g,{skipDrop:true}));assert.equal(s.failCode,'snag');
s=play('L4',210,drive(g,{runaway:true}));assert.equal(s.failCode,'runaway');
assert.ok(s.notes.some(n=>n.code==='dropgrade'));
const d=drive(g);let open=false;
s=play('L3',250,s=>{d(s);if(s.s>1420)open=true;if(open){g.keys.arrowup=g.keys[' ']=false;g.keys.arrowdown=true;}});
assert.equal(s.failCode,'rollback');
s=play('L4',260,s=>{g.keys.arrowup=s.state==='running';});
assert(s.notes.some(n=>n.code==='downhill'));
assert(s.missed&&s.score<100);
s=play('L2',160,(()=>{const pilot=drive(g);return s=>{pilot(s);if(s.s>820&&s.s<825)g.keys.t=true;};})());
assert(!s.notes.some(n=>n.code==='crown'));
console.log('Progressive disqualifications, slow grip, lurch, burn, bell, missed stop, snag, runaway, rollback, descent ✓');
for(const l of g.LESSONS){
 s=play(l.id,1800,drive(g),{book:true});
 const result=details(g);
 console.log('Rulebook',l.id,result.made+'/'+result.target,result.score);
 assert.ok(s.done&&!s.fail&&s.score>=70&&s.stopsMade===g.L.stops.length,JSON.stringify(result));
 if(l.id==='EX')assert.equal(result.made,21);
}
// Even the last 5% wheel adjustment changes whether the jaws clear the paint.
for(const {s:paint} of g.LETGO)for(const raw of [.05,0]){
 g.start('EX');const S=g.S;
 Object.assign(S,{state:'running',dwelling:false,cleared:true,s:paint-.013,grip:raw,v:4.247,lastV:4.247,stopIdx:g.L.stops.findIndex(m=>m.s>paint)});
 g.sim(.025);
 assert.equal(S.failCode==='snag',raw>0,'release at '+paint);
}
g.start('L3');
Object.assign(g.S,{state:'running',dwelling:false,s:g.ST.Jackson,v:4.247,lastV:4.247,stopIdx:1});
g.sim(.05);
assert.equal(g.S.notes.filter(n=>n.code==='pullgrip').length,1);
console.log('All four releases checked at 5% and fully open. Pull-curve grip checked ✓');
