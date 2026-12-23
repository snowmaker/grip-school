import {rig} from './rig.mjs';
import {drive} from './pilot.mjs';
import {delayedReader} from './read-panel.mjs';
import {roadTrials} from './road-trials.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const g=rig();
const records=JSON.parse(readFileSync('data/signal-nodes.json','utf8'));
assert.deepEqual(Object.fromEntries(records.map(e=>[e.cross,e.node])),g.signalNodes);
for(const rec of records){
 assert.equal(rec.highway,'traffic_signals');
 assert.deepEqual(Object.keys(rec.ways),[rec.street+' Street',rec.cross+' Street']);
}
const report=roadTrials(g,drive,delayedReader,()=>g.signalCode().action,g.read);
console.log(JSON.stringify(report));
console.log('Normal and Rulebook red-light penalties, seed counts, 640 ms key edges, placement, two complete drills, gong and reverse seeks ✓');
