// On the first WebKit bell a slow frame can trigger an adjustment in
// resolution. Compare every corner of the final viewport to an ordinary
// 1x render, including the WebGL bottom-left to CSS top-left conversion.
import {roadRenderer} from './phone-graphics.mjs';
import {strict as assert} from 'node:assert';
const cssW=393,cssH=522;
async function look(dpr){
 const width=Math.round(cssW*Math.min(dpr,1.78)),height=Math.round(cssH*Math.min(dpr,1.78));
 const {gl,m}=await roadRenderer(width,height,{cssW,cssH,dpr});
 try{
   const buffers=[],style=gl.canvas.style;let resizes=0;
   const size=m.r.setSize.bind(m.r);
   m.r.setSize=(...args)=>{resizes++;return size(...args);};
   m.startPocket('L4',0);m.applyTier();await m.prepareRoute();
   m.update(m.ST.Lombard-56);
   function frame(){
      const [w,h]=m.phonePerf.sizes;
      const full=w===width&&h===height;
      assert.deepEqual(m.phonePerf.surface,[width,height]);
      assert(width*height<=842000&&w<=width&&h<=height);
      assert.equal(style.transformOrigin,'top left');
      assert.equal(style.transform,full?'none':'scale('+width/w+','+height/h+')');
      m.frame();
      const out=new Uint8Array(w*h*4);
      gl.readPixels(0,height-h,w,h,gl.RGBA,gl.UNSIGNED_BYTE,out);
      assert.equal(gl.getError(),0);
      // A cleared frame must fail even when the instrument panel is visible.
      for(let x of [.075,.5,.925])for(let y of [.075,.5,.925]){
         const i=4*(Math.floor(h*y)*w+Math.floor(w*x));
         assert(out[i]+out[i+1]+out[i+2]>15,'Dark street at '+[x,y,w,h]);
      }
      buffers.push([w,h]);return out;
   }
   let last=frame();
   if(dpr>1){
      let scale=m.phonePerf.scale;
      for(let i=0;i<11;i++){
         m.watchGrade(.185);
         if(m.phonePerf.scale===scale)continue;
         scale=m.phonePerf.scale;
         last=frame();
      }
      assert.equal(scale,1);assert.deepEqual(m.phonePerf.sizes,[cssW,cssH]);
      for(let i=0;i<1920;i++){
         m.watchGrade(.016);
         if(m.phonePerf.scale===scale)continue;
         scale=m.phonePerf.scale;frame();
      }
      assert.equal(scale,1.78);
   }
   assert.equal(resizes,0);
   console.log('DPR',dpr,buffers.map(a=>a.join('×')).join(' → '),'· no surface resets');
   return last;
 }finally{gl.close();}
}
const a=await look(1),b=await look(3);assert.equal(a.length,b.length);
let sum=0,diff=0;
for(let i=0;i<a.length;i++){sum+=Math.abs(a[i]-b[i]);if(a[i]!==b[i])diff++;}
assert(sum/a.length<.75,'Viewport drift');
console.log('Compared',cssW*cssH,'pixels with a full 1× street. Mean channel difference',+(sum/a.length).toFixed(5),'· changed channels',diff);
