// Offscreen version of the hybrid device switch. Use WebGPU, then
// transfer the very same scene, meshes and cast to a fresh WebGL2 context.
import assert from 'node:assert/strict';
import {makeDawn} from './dawn.mjs';
import {localGame} from './local-game.mjs';
import {attachGPU} from '../src/modern.mjs';
import {setupPose} from './poses.mjs';
import {mountLocal,mountCast} from './import-local.mjs';
import {localContext} from './native-gl.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createCanvas,ImageData} from '@napi-rs/canvas';
const width=+process.env.W||746,height=Math.floor(width*9/16);
const d=await makeDawn(width,height);
const out=process.env.OUTPUT||'shots/jump';
mkdirSync(out,{recursive:true});
try{
 const engine={renderer:d.renderer,attach:attachGPU,Three:d.Three};
 const {window:w,G,tick,glue:g,canvas}=localGame({engine,context:localContext,width,height,expose:'prepareCoach,useCoach,registerActor,actingSlots,restoreWebGL,get current(){return renderer}'});
 await mountLocal(g,{lod:0,decode:true});await mountCast(g,{decode:true});
 const dump=()=>{const a={};g.scene.traverseVisible(o=>{
    if(o.isSkinnedMesh){const k=o.geometry.getAttribute('skinIndex').array.constructor.name;a[k]=(a[k]||0)+1;}
 });console.log('Actors',g.actingSlots.length,'skin streams',a)};
 // Force a distant pedestrian upload as well as the near cast. Their
 // compact weight attribute used to break the recovered shadow pass.
 for(const pose of ['market','puddles','crest']){
    setupPose(pose,w);d.tick(125);tick(.016);
    await d.device.queue.onSubmittedWorkDone();
 }
 await d.device.queue.onSubmittedWorkDone();dump();
 const photo=await d.read();
 writeFileSync(out+'/crest.jpg',photo.toBuffer('image/jpeg',95));
 g.restoreWebGL('diagnostic switch');dump();
 for(const name of ['recovered','market']){
    if(name==='market')setupPose('market',w);
    const gl=g.current.getContext();
    console.log('Before draw',gl.getError());
    tick(.016);
    const data=new Uint8ClampedArray(width*height*4);
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,data);
    const buf=createCanvas(width,height),ctx=buf.getContext('2d');
    ctx.putImageData(new ImageData(data,width,height),0,0);
    const img=createCanvas(width,height),p=img.getContext('2d');
    p.translate(0,height);p.scale(1,-1);p.drawImage(buf,0,0);
    writeFileSync(out+'/'+name+'.jpg',img.toBuffer('image/jpeg',95));
    if(name==='recovered'){
       const box=p.getImageData(Math.floor(width*.39),Math.floor(height*.70),Math.floor(width*.08),Math.floor(height*.21)).data;
       let n=0;
       for(let i=0;i<box.length;i+=4)if(box[i+2]>box[i]*1.46&&box[i+2]>box[i+1]*1.07)n++;
       assert(4*n/box.length>.18,'missing sleeve on the grip');
    }
    const error=gl.getError();assert.equal(error,0);console.log('Graphics status',name,w.__perf().backend,w.__tris,error);dump();
 }
 g.current.getContext().close();
 process.exit(0);
}catch(e){console.error(e);process.exit(1)}
