// CPU-side sampling on the shared machine. This measures game scripting and
// canvas paint, excluding rasterization, WebGL draw submission and GPU time.
import {localGame} from './local-game.mjs';
const boot=performance.now();
const {window:w,glue,G,tick}=localGame({width:1280,height:720});
console.log('Constructed',Math.round(performance.now()-boot),'ms');
let count=0,visible=0;
glue.scene.traverse(o=>{count++;if(o.visible)visible++;});
console.log('Scene nodes',count,visible);
const quantile=(times,p)=>times.sort((a,b)=>a-b)[Math.floor((times.length-1)*p)].toFixed(3);
function time(name,n=80){
 for(let i=0;i<6;i++)tick(1/60);
 const history=[];
 for(let i=0;i<n;i++){
   const before=performance.now();tick(1/60);
   history.push(performance.now()-before);
 }
 console.log(name,'CPU frame ms median',quantile(history,.5),'p95',quantile(history,.95));
}
time('home');
w.__lesson('L1');time('L1');
w.__lesson('SHIFT');w.__sim(2);
for(const mark of [G.ST.Ellis+36,G.ST.California-46,G.ST.Lombard+36]){
 Object.assign(G.S,{s:mark,v:4.247,grip:1,lastV:4.247,locked:true,state:'running',stopIdx:G.L.stops.findIndex(m=>m.s>mark)});
 G.keys[' ']=true;time('SHIFT at '+Math.round(mark));
}
G.pause(true);time('paused');
