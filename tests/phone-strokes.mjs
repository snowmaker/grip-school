// Boundary cases for the actual pointer handlers. The test supplies just
// the geometry of the slot and pedal. Browser hit-testing, touch provenance
// and real-time rides are separate checks in phone-play and phone-lifecycle.
import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {phoneRig} from './phone-core.mjs';
const g=phoneRig();
const handler=Function('ui','actuator','pocketAction','pointLever','hand','math',`
 "use strict";
 const {clamp,mix}=math;
 const paused=false,mode='play',busy=false,turning=null,phonePrefs={};
 ${readFileSync('src/mobile/input.js','utf8')}
 return {down:handleDown,move:followStroke,end:stopStroke,release:releaseTouches,
   get pointer(){return stroke?.id;}};
`);
function setup(h){
 g.start('L4',7);
 const trace=[],points=[];
 const ui=id=>({classList:{remove(){},add(){}},setPointerCapture(){},
    getBoundingClientRect(){return {top:90,bottom:90+h};}});
 const actuator=()=>({getBoundingClientRect(){return {top:100+h};}});
 const dispatch=name=>{trace.push(name);g.act(name);};
 const drag=handler(ui,actuator,dispatch,v=>points.push(v),g.h,g);
 const y={top:125,bottom:90+h-35,mid:90+h/2,foot:100+h+30};
 function contact(which,y,dx=0,id=7){
    return {
      pointerId:id,button:0,clientY:y,clientX:95+dx,preventDefault(){},
      target:{closest(s){
        if(s==='#p-lever')return which!=='gong';
        if(s==='[data-do]'&&which)return {dataset:{do:which}};
      }}
    };
 }
 return {drag,trace,points,y,contact};
}
function advance(seconds){
 for(let j=0;j<Math.round(seconds*120);j++)g.step();
}
let approaches=0;
for(const h of [139,151,158,193]){
 for(const err of [-18,0,18]){
    for(const moves of [0,1,3,5,12]){
       const {y,drag,contact:c,trace,points}=setup(h);
       advance(1.1);
       function flick(close){
          const start=(close?y.bottom:y.top)+err;
          const stroke=(h-66)*.68*(close?-1:1);
          drag.down(c(close?'coast':'go',start));
          for(let i=0;i<moves;i++){
             const k=(1+i)/(moves+1);
             // Pointer capture must survive a diagonal sweep off the plate.
             drag.move(c(null,start+stroke*k,150*k));
             advance(.27/(moves+1));
          }
          drag.end(c(null,start+stroke,151));
          assert.equal(drag.pointer,undefined);
       }
       flick(true);advance(5);
       assert(g.s.locked);
       assert.equal(g.h.picked,1);
       flick(false);advance(2.25);
       assert.equal(g.s.grip,0);
       assert.equal(g.h.mode,'coast');
       assert(!trace.includes('brake'));
       assert(points.every(v=>v>=0&&v<=1));
       approaches++;
    }
 }
}
for(const h of [139,193]){
 const {y,drag,contact:c,trace}=setup(h);
 drag.down(c('coast',y.bottom));
 drag.move(c('go',y.top));
 assert(g.h.armed);
 drag.end(c(null,y.top),true); // native pointercancel
 advance(3);assert(!g.h.armed&&!g.s.grip&&!g.s.v);
 drag.down(c('go',y.top));
 drag.move(c(null,y.top+2));drag.end(c(null,y.top+4));
 advance(5);assert(g.s.locked&&g.h.picked===1);
 drag.down(c('go',y.top));
 drag.down(c('coast',y.bottom,0,8));
 drag.move(c('coast',y.bottom,0,8));
 drag.end(c('coast',y.bottom,0,8));
 assert.equal(drag.pointer,7);
 assert.equal(g.h.mode,'grip');
 drag.down(c('gong',y.bottom,180,9));
 drag.end(c('gong',y.bottom,180,9));
 assert.equal(drag.pointer,7);
 assert.equal(g.s.gongs,1);
 drag.move(c(null,y.bottom));
 drag.move(c(null,y.foot));drag.move(c(null,y.foot+11));
 drag.end(c(null,y.foot+10));
 assert.equal(trace.filter(k=>k==='brake').length,1);
 assert.equal(g.h.mode,'brake');
 advance(5);
 assert(g.h.hold&&!g.s.v);
 drag.down(c('coast',y.bottom));drag.release();
 drag.end(c(null,y.top));assert.equal(g.h.mode,'coast');
 drag.down(c('go',y.top));drag.end(c(null,y.top));
 advance(5);assert(g.s.locked);
}
console.log(approaches,'pairs of diagonal and short grip strokes. Both slot extremes handled cancellation, a second finger, the gong and a direct slide onto the brake. ✓');
