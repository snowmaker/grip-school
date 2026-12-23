// Software Vulkan preflight for Three's WebGPU path. This is an offscreen
// WGPU device, without a browser, CSS layout, runtime requests or user data.
// For the final check also use the paired Playwright test through one-browser.
import {dirname} from 'node:path';
import {chromium} from 'playwright';
import {parseHTML} from 'linkedom';
import {create,globals} from 'webgpu';
import {createCanvas,ImageData} from '@napi-rs/canvas';
import * as W from 'three/webgpu';
import * as Three from 'three';

export async function makeDawn(width,height){
 process.env.VK_ICD_FILENAMES=dirname(chromium.executablePath())+'/vk_swiftshader_icd.json';
 Object.assign(globalThis,globals);
 let frames=[];
 globalThis.self=globalThis;
 globalThis.VideoFrame??=class VideoFrame{};
 globalThis.requestAnimationFrame=f=>{frames.push(f);return f;};
 globalThis.cancelAnimationFrame=id=>{frames=frames.filter(f=>f!==id);};
 const gpu=create(['backend=vulkan','enable-dawn-features=allow_unsafe_apis']);
 Object.defineProperty(navigator,'gpu',{configurable:true,value:gpu});
 const adapter=await gpu.requestAdapter();
 if(!adapter)throw Error('Missing local Vulkan ICD');
 console.log('WebGPU',adapter.info.description,'via Dawn');
 const device=await adapter.requestDevice({requiredFeatures:['float32-filterable','shader-f16'].filter(k=>adapter.features.has(k))});
 const errors=[];
 device.addEventListener('uncapturederror',event=>{
    if(errors.length<4)console.error('WebGPU',event.error.message);
    errors.push(event.error.message);
 });
 // Dawn has no HTML image decoder. Supply the original unpremultiplied
 // RGBA8 from the same canvas painter used by native ANGLE.
 device.queue.copyExternalImageToTexture=({source,flipY},dest,size)=>{
    const {width:w,height:h}=size;
    const raw=source.getContext('2d').getImageData(0,0,w,h).data;
    const bytes=new Uint8Array(raw.length);
    for(let y=0;y<h;y++){
       const z=flipY?h-1-y:y;
       bytes.set(raw.subarray(z*w*4,(z+1)*w*4),y*w*4);
    }
    if(dest.premultipliedAlpha){
       for(let i=0;i<bytes.length;i+=4){
          const a=bytes[i+3]/255;
          bytes[i]*=a;bytes[i+1]*=a;bytes[i+2]*=a;
       }
    }
    device.queue.writeTexture(dest,bytes,{bytesPerRow:w*4,rowsPerImage:h},size);
 };
 const {document}=parseHTML('<html><body><canvas></canvas></body></html>');
 const canvas=document.querySelector('canvas');
 canvas.width=width;canvas.height=height;
 let surface,format,usage;
 const context={
    canvas,
    configure(params){format=params.format;usage=params.usage;},
    getCurrentTexture(){
       if(surface&&(surface.width!==canvas.width||surface.height!==canvas.height))this.unconfigure();
       if(!surface){
          surface=device.createTexture({size:[canvas.width,canvas.height],format,usage});
       }
       return surface;
    },
    unconfigure(){surface?.destroy();surface=null;}
 };
 const renderer=new W.WebGPURenderer({canvas,context,device,antialias:false,alpha:false});
 await renderer.init();
 renderer.setSize(width,height,false);
 if(!renderer.backend.isWebGPUBackend)throw Error('WebGPU initialization failed');
 const read=async()=>{
    const source=context.getCurrentTexture(),w=source.width,h=source.height;
    const pitch=Math.ceil(w/64)*256;
    const target=device.createBuffer({size:pitch*h,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
    const encoder=device.createCommandEncoder();
    encoder.copyTextureToBuffer({texture:source},{buffer:target,bytesPerRow:pitch},[w,h,1]);
    device.queue.submit([encoder.finish()]);
    await target.mapAsync(GPUMapMode.READ);
    const data=new Uint8ClampedArray(w*h*4);
    const raw=new Uint8Array(target.getMappedRange());
    for(let y=0;y<h;y++)data.set(raw.subarray(y*pitch,y*pitch+w*4),y*w*4);
    if(format.startsWith('bgra'))for(let i=0;i<data.length;i+=4){
       const blue=data[i];data[i]=data[i+2];data[i+2]=blue;
    }
    const photo=createCanvas(w,h);photo.getContext('2d').putImageData(new ImageData(data,w,h),0,0);
    target.unmap();target.destroy();
    if(errors.length)throw Error(errors.length+' WebGPU validation errors');
    return photo;
 };
 function tick(time){const jobs=frames;frames=[];jobs.forEach(f=>f(time));}
 async function close(){
    await device.queue.onSubmittedWorkDone();renderer.onDeviceLost=()=>{};renderer.dispose();context.unconfigure();
    device.destroy();delete navigator.gpu;
 }
 return {gpu,renderer,device,read,close,tick,errors,Three};
}
