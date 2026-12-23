import {delayedReader} from './read-panel.mjs';
import {drive} from './pilot.mjs';
import {setupPose,standard} from './poses.mjs';
import {localGame} from './local-game.mjs';
import {mountLocal,mountCast} from './import-local.mjs';
import {localContext} from './native-gl.mjs';
import {createCanvas,ImageData} from '@napi-rs/canvas';
import {writeFileSync,mkdirSync} from 'node:fs';
const width=+process.env.W||816,height=Math.round(width*9/16);
const {window:w,G,tick,glue,canvas,setSize}=localGame({width,height,context:localContext,expose:'prepareCoach,useCoach,registerActor'});
w.drive=drive;w.delayedReader=delayedReader;
if(!process.env.STANDBY){
 await mountLocal(glue,{lod:+(process.env.LOD||0),decode:true});
 if(!process.env.EMPTY)await mountCast(glue,{decode:true,levels:process.env.FAST?[1]:[0,1,2]});
 console.log(w.__fleet());
}
const gl=glue.renderer.getContext();
if(process.env.QUALITY)w.__quality(process.env.QUALITY);
const dir=process.env.OUTPUT||'work/native';
mkdirSync(dir,{recursive:true});
for(const name of process.argv.length>2?process.argv.slice(2):standard){
 setupPose(name,w);
 const h=name==='mobile'?Math.floor(width*390/844):height;
 setSize(width,h);glue.camera.aspect=width/h;glue.camera.updateProjectionMatrix();
 glue.renderer.setSize(width,h,false);
 tick(.016);
 if(w.__perf().postFailure)throw Error(w.__perf().postFailure);
 if(process.env.FRAMES)for(let i=1;i<+process.env.FRAMES;i++)tick(.016);
 const out=new Uint8ClampedArray(width*h*4);
 gl.readPixels(0,0,width,h,gl.RGBA,gl.UNSIGNED_BYTE,out);
 const buf=createCanvas(width,h),ctx=buf.getContext('2d');
 ctx.putImageData(new ImageData(out,width,h),0,0);
 const photo=createCanvas(width,h),p=photo.getContext('2d');
 p.translate(0,h);p.scale(1,-1);p.drawImage(buf,0,0);
 if(canvas('instruments')&&!glue.camera.parent?.isScene&&!G.S?.done){p.resetTransform();p.drawImage(canvas('instruments'),0,0,width,h);}
 if(G.S?.done&&canvas('worksheet')){
     p.resetTransform();p.fillStyle='#10161572';p.fillRect(0,0,width,h);
     const dw=.81*h;p.translate(width/2,h/2);p.rotate(-.021);
     p.drawImage(canvas('worksheet'),-dw/2,-dw*.553,dw,dw*774/700);
 }
 writeFileSync(dir+'/'+name+'.jpg',photo.toBuffer('image/jpeg',92));
 const error=gl.getError();
 console.log('GPU check',name,w.__tris,error,w.__perf().post,w.__crew?.().map(a=>a.id+'-'+a.lod+' '+a.clip).join(', '));
 if(error)throw Error('OpenGL ES error '+error+' in '+name);
}
gl.close();
