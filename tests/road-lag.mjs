// Additional full-service stress test. The regular pilot makes the scheduled
// stops. On each surprise stop, feed the training instruction for that state
// to a delayed key reader. The exam's actual sign remains brief or absent.
// "all-sites" checks the same delay at every location in isolation.
import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
import {delayedReader} from './read-panel.mjs';
import {drive} from './pilot.mjs';

const g=rig();
let runs=0,stops=0,minimumGap=Infinity,minimumLine=Infinity;
for(const id of ['SHIFT','EX'])for(const book of [true,false]){
   let events=0;
   for(let seed=0;seed<50;seed++){
      g.start(id,{seed,book});
      const pilot=drive(g),s=g.S;
      let seen=0,read,active,frame=0,last;
      g.sim(1600,s=>{
         if(!read&&s.roadStep){
            active=s.events[s.roadIndex];
            read=delayedReader(g.keys,.64);
            frame=s.t;
            last=s.notes.length;
         }
         if(read&&s.t>=active.doneAt+.31){
            stops++;
            seen++;
            events++;
            const mark=s.roadLog.at(-1);
            assert.equal(mark.kind,active.kind);
            assert(!mark.penalty&&active.doneAt-active.holdAt>=.1,JSON.stringify(mark));
            assert.deepEqual(s.notes.slice(last).filter(n=>n.delta<0),[]);
            assert(s.bellsRung===2&&s.cleared);
            if(mark.kind==='signal')minimumLine=Math.min(minimumLine,-mark.off);
            else minimumGap=Math.min(minimumGap,-mark.off);
            read=null;
         }
         if(read){
            if(s.t>=frame){
               frame=s.t+.033334;
               read(s.t,g.cueText(g.drivingCue()));
            }
         }else pilot(s);
      });
      runs++;
      assert(s.done&&!s.fail&&s.events.length===seen&&g.passedRun(),[id,book,seed,s.s,s.fail,seen].join(' '));
   }
   console.log(id,book?'Rulebook':'standard',50,'journeys,',events,'holds and clearances');
}
assert(minimumGap>=2.2&&minimumLine>=0);
console.log(runs,'journeys,',stops,'road events with 640 ms response. Minimum obstacle gap',minimumGap.toFixed(3)+' m, white line margin',minimumLine.toFixed(3)+' m ✓');
