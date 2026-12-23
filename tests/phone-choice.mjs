// Check the branch boundaries in the shipped selector separately from the
// end-to-end tablet test. The first document uses a sticky flag for a tap
// during startup. Once the desktop runtime exists, a real finger replaces
// the document once and retains the caller's URL parameters and fragment.
import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const run=Function('document','window','location','addEventListener','matchMedia','touchedEarly',
 'phoneSchool','desktopSchool','stationProblem',readFileSync('src/mobile/select.js','utf8'));
let checks=0;
for(const force of [undefined,'0','1'])for(const coarse of [false,true])for(const early of [false,true]){
 const events={},mq={},screens=[],transfers=[];
 const target=new URL('https://example.invalid/index.html?ref=sf#ride');
 if(force!==undefined)target.searchParams.set('touch',force);
 const env={href:target.href,search:target.search,replace:u=>transfers.push(u)};
 let pocket=false;
 const root={classList:{add(c){assert.equal(c,'pocket');pocket=true;}}};
 run({documentElement:root},{},env,(k,fn)=>{events[k]=fn;},q=>{
    assert.equal(q,'(pointer: coarse)');return {matches:coarse,addEventListener:(k,h)=>{mq[k]=h;}};
 },early,async()=>{screens.push('phone');},()=>screens.push('desktop'),()=>assert.fail('launch'));
 const initial=force==='1'||force!=='0'&&(coarse||early);
 assert.equal(pocket,initial);
 assert.deepEqual(screens,[initial?'phone':'desktop']);
 for(const pointerType of ['mouse','pen'])events.pointerdown?.({type:'pointerdown',pointerType});
 assert.equal(transfers.length,0);
 events.pointerdown?.({type:'pointerdown',pointerType:'touch'});
 events.touchstart?.({type:'touchstart'});
 mq.change?.({matches:true});
 const switchNow=force===undefined&&!initial;
 assert.equal(transfers.length,switchNow?1:0);
 if(switchNow){
    const u=new URL(transfers[0]);
    assert.equal(u.searchParams.get('touch'),'1');assert.equal(u.searchParams.get('ref'),'sf');assert.equal(u.hash,'#ride');
 }
 checks++;
}
console.log(checks,'launch combinations · tap during startup, first finger, mouse and pen, both overrides, one navigation with URL state kept.');
