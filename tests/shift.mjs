import {rig} from './rig.mjs';
import {drive} from './pilot.mjs';
import {localGame} from './local-game.mjs';
import assert from 'node:assert/strict';
const g=rig();
for(let book of [false,true]){
 g.start('SHIFT',{book,weather:'golden'});
 const n=book?23:16,l=g.L;
 assert.equal(l.stops.length,n);assert(l.stops.every((p,i)=>p.due>0&&(!i||p.due>l.stops[i-1].due)));
 assert(g.S.wet);assert.equal(l.tier,7);
 const control=drive(g);g.sim(1800,control);
 const S=g.S;
 assert(S.done&&!S.fail&&S.score>=70);
 assert.equal(S.shift.onTime,n);
 assert.equal(S.shift.served,5);assert.equal(S.shift.points,0);
 const calls=S.signalLog.filter(entry=>entry.kind==='rider');
 assert.equal(calls.length,5);
 for(let [i,c]of calls.entries()){
    const stop=l.stops.filter(p=>p.call)[i];
    assert(c.count===1&&stop.s-c.s>=62&&stop.s-c.s<=64);
 }

 console.log(l.id,book?'Rulebook':'Standard',n+' arrivals,' ,calls.length+' calls,',S.shift.onTime+' on time',Math.round(S.t)+'s');
 g.start('SHIFT',{book});g.sim(30);g.sim(1800,drive(g));
 const {worst,points,onTime}=g.S.shift;
 assert.equal(points,Math.ceil((worst-5)/5));
 const debits=g.S.notes.filter(n=>n.code==='schedule');
 assert.equal(debits.length,1,'one delay charged repeatedly');
 assert.equal(-debits[0].delta,points);
 assert.equal(g.S.score,100+g.S.notes.reduce((n,event)=>n+event.delta,0));
 assert.equal(onTime,0);
 console.log('30 s platform delay, longest delay',worst.toFixed(1),'charge',points);
}
const {window:w,G,key,document,tick}=localGame();
w.__lesson('SHIFT');tick();assert.equal(w.__state().population.riders,20);
w.__sim(36,drive(G));key('Escape');
const before=w.__state().schedule.left;
document.querySelector('[data-screen=schedule]').click();w.__sim(33);
assert.equal(document.querySelectorAll('.schedule tbody tr').length,16);
assert.equal(w.__state().schedule.left,before);
key('Escape');key('Escape');
w.__sim(1200,drive(G));assert(w.__state().passed);
document.querySelector('[data-act=log]').click();
assert.equal(document.querySelectorAll('#log-body .schedule tbody tr').length,16);
assert.match(document.querySelector('#log-body').textContent,/Requests 5\/5/);
console.log('Shift crew, pause, timetable clock and trip log ✓');
