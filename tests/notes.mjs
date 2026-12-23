// Follow a timestamp back from the instructor's log. Verify that the tape
// ends at the note, even if the car was immediately reset or disqualified.
import {Vector3,PerspectiveCamera} from 'three';
import assert from 'node:assert/strict';
import {localGame} from './local-game.mjs';
import {drive} from './pilot.mjs';
const {window:w,G,glue,key,document,store}=localGame({expose:'locateCamera,routeFrame,readFrame,updateStudio,get studio(){return studio}'});
const $=s=>document.querySelector(s);
let clips=0,largest=0;
function log(){
 assert(G.S.done);
 $('[data-act=log]').click();
 const rows=Array.from(document.querySelectorAll('[data-note]'));
 assert.equal(rows.length,G.S.notes.length+Number(!!G.S.fail));
 const final=G.S,record=JSON.stringify(final),scores=store.get('grip_best');
 const events=$('#ledger .events');events.scrollTop=128;
 let cameras=new Set();
 for(const [index,row] of rows.entries()){
    const note=final.notes[index]||{t:final.t,s:final.s};
    row.click();const view=glue.studio;
    assert.equal(w.__state().view,'replay');assert.equal(view.length,note.t);
    assert.equal(view.time,Math.max(0,note.t-6));
    assert($('.clip-card header strong').textContent);
    assert($('#clip-grip').textContent.endsWith('%'));
    assert($('#clip-speed').textContent.endsWith('mph'));
    cameras.add(view.track);
    if(!note.t){assert($('#play').disabled);assert.equal($('#play').textContent,'Still');}
    else{
       glue.updateStudio(8);
       assert(!view.playing);assert.equal($('#play').textContent,'Again');
       const distance=Math.abs(G.S.s-note.s);
       largest=Math.max(distance,largest);
       assert(distance<.0005,JSON.stringify([note.t,note.text,note.s,G.S.s]));
       assert(Math.abs(G.S.t-note.t)<.0001);
       $('#play').click();assert(view.playing);assert.equal(view.time,view.start);
       const slider=$('#position');
       slider.oninput({target:{value:String(view.start+.13)}});
       assert(!view.playing);assert(view.time>=view.start&&view.time<=note.t);
    }
    if(index%2)key('Escape');else $('#exitStudio').click();
    assert(!$('#ledger').classList.contains('hide'));assert.equal(events.scrollTop,128);
    assert.equal(G.S,final);assert.equal(JSON.stringify(G.S),record);
    assert.equal(store.get('grip_best'),scores);
    ++clips;
 }
 $('[data-close]').click();
 assert($('#ledger').classList.contains('hide'));
 $('[data-act=replay]').click();
 assert.equal(glue.studio.start,0);assert.equal(glue.studio.length,final.t);
 assert(!$('.clip-card'));key('Escape');
 return cameras;
}
for(const [id,settings] of [['L1',{naive:true}],['L2',{skipDrop:true}],['L4',{runaway:true}],['L5',{sand:false}],['EX',{}],['SHIFT',{}]]){
 w.__lesson(id,{book:id==='SHIFT'});w.__sim(1610,drive(G,settings));
 const views=log();
 if(id==='L1')assert(views.has('curb'));
 if(id==='L2')assert(views.has('stop-line'));
 if(id==='L5')assert(views.has('wheel-pedal'));
}
// The first rollback in L2 is still a training reset.
w.__lesson('L2');const pilot=drive(G),origin=G.S.s;
w.__sim(220,S=>{
 G.keys.arrowup=S.recoveries===0&&S.state==='running'&&S.grip<.38;
 if(S.recoveries)pilot(S);
});
assert(G.S.stalls>0&&G.S.recoveries===1&&G.S.stopsMade===3);
const reset=G.S.notes.find(note=>note.text.startsWith('Rolled away backwards'));
for(let i=-60;i<=60;i++){
 const f={};
 glue.readFrame(reset.t+i/360,f);
 assert(f.s<origin+.1||f.s>reset.s-1,'recovery caught between checkpoint and rollback');
}
assert(log().has('driver-hands'));
$('[data-act=log]').click();
assert($('#choices').inert);
key('Escape');assert(!$('#choices').inert);assert($('#ledger').classList.contains('hide'));
$('[data-act=log]').click();key('r');key('r',false);key('Escape');
assert(w.__state().paused&&$('#ledger').classList.contains('hide'));
assert(!$('#choices').inert);
console.log(clips,'trip log clips · furthest from event',Math.ceil(largest*10000)/10,'mm · report, scroll, saved bests and full replay retained');
// Keep the edge of the front platform and the painted stripe visible
// between the caption and timeline in compact landscape and tablet views.
w.__lesson('SHIFT',{book:true});
let projections=0,lowest=1,highest=-1,widest=0;
const camera=new PerspectiveCamera();
for(const {s} of [...G.L.stops,...G.LETGO]){
 for(const aspect of [4/3,568/320,844/390]){
  for(const error of [-2.5,-1.4,0,1.4,2.5]){
   const {pos,look,fov}=glue.locateCamera('stop-line',s+error);
   camera.aspect=aspect;camera.fov=fov;
   camera.position.fromArray(pos);camera.lookAt(...look);
   camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
   const at=glue.routeFrame(null,s);
   for(const [x,y,z] of [[-1.8,.064,0],[-1.07,.45,-error],[0,.3,-error]]){
      const p=new Vector3(...at.at(x,y,z)).project(camera);
      lowest=Math.min(lowest,p.y);highest=Math.max(highest,p.y);widest=Math.max(widest,Math.abs(p.x));projections++;
   }
  }
 }
}
console.log(projections,'framing checks',lowest,highest,widest);
assert(lowest>-.52&&highest<.54&&widest<.94);
