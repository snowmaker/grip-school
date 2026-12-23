import {makeDawn} from './dawn.mjs';
import {localGame} from './local-game.mjs';
import {attachGPU} from '../src/modern.mjs';
import {setupPose,standard} from './poses.mjs';
import {mountLocal,mountCast} from './import-local.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
const width=+process.env.W||640,height=Math.round(width*9/16);
const d=await makeDawn(width,height);
try{
 const engine={renderer:d.renderer,attach:attachGPU,Three:d.Three};
 const {window:w,G,tick,glue,canvas}=localGame({engine,width,height,expose:'prepareCoach,useCoach,registerActor'});
 if(!process.env.STANDBY){
   await mountLocal(glue,{lod:+(process.env.LOD||0),decode:true});
   if(!process.env.EMPTY)await mountCast(glue,{decode:true,levels:process.env.FAST?[1]:[0,1,2]});
 }
 const dir=process.env.OUTPUT||'work/wgpu';
 mkdirSync(dir,{recursive:true});
 if(process.env.QUALITY)w.__quality(process.env.QUALITY);
 let frame=0;
 for(const name of process.argv.length>2?process.argv.slice(2):standard){
    setupPose(name,w);glue.camera.aspect=width/height;glue.camera.updateProjectionMatrix();
    for(let i=0;i<(+process.env.FRAMES||1);i++){
       d.tick(++frame*16);tick(.016);
       if(w.__perf().backend!=='WebGPU')throw Error('Backend switched '+w.__perf().deviceFallback);
       if(w.__perf().postFailure)throw Error(w.__perf().postFailure);
       await d.device.queue.onSubmittedWorkDone();
    }
    const photo=await d.read(),p=photo.getContext('2d');
    if(canvas('instruments')&&!glue.camera.parent?.isScene&&!G.S?.done)p.drawImage(canvas('instruments'),0,0,width,height);
    if(G.S?.done&&canvas('worksheet')){
       p.fillStyle='#10161572';p.fillRect(0,0,width,height);
       const dw=.81*height;p.translate(width/2,height/2);p.rotate(-.021);
       p.drawImage(canvas('worksheet'),-dw/2,-dw*.553,dw,dw*774/700);
    }
    writeFileSync(dir+'/'+name+'.jpg',photo.toBuffer('image/jpeg',92));
    console.log('WebGPU',name,w.__tris,w.__perf().post,w.__perf().mainCalls);
 }
 await d.close();
 process.exit(0);
}catch(e){console.error(e);process.exit(1);}
