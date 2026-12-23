// Shared texture decoder and GLB parser. Only locally packaged resources may
// load. One bad delivery never takes the controls or the route down with it.
import {LoadingManager} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

export async function openDepot(renderer,manifest,delivery){
 const base=new URL('./assets/',document.baseURI),url=name=>new URL(name,base).href;
 const manager=new LoadingManager();
 manager.setURLModifier(value=>{
   if(/^(?:blob:|data:)/.test(value))return value;
   const dest=url(value);
   if(!dest.startsWith(base.href))throw Error('Unpackaged asset');
   return dest;
 });
 const basis=new URL('.',url(manifest.transcoder[0].path)).href;
 const decoder=new KTX2Loader(manager).setTranscoderPath(basis).setWorkerLimit(2);
 if(renderer.isWebGPURenderer)await decoder.detectSupportAsync(renderer);
 else decoder.detectSupport(renderer);
 const loader=new GLTFLoader(manager).setKTX2Loader(decoder).setMeshoptDecoder(MeshoptDecoder);
 async function load(entry,progress=()=>{}){
   const href=url(entry.path);
   if(!href.startsWith(base.href))throw Error('Bad asset path');
   const buffer=await delivery.take(entry,v=>progress(.77*v));
   progress(.8);
   if(entry.kind==='texels'){
      // Keep data textures out of browser colour management. Decode to a
      // fixed-size array so even a damaged map has a bounded allocation.
      const stream=new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
      const pixels=new Uint8Array(entry.width*entry.height*4);
      let i=0;
      try{
         for(;;){
            const {done,value}=await stream.read();
            if(done)break;
            pixels.set(value,i);i+=value.length;
         }
      }finally{await stream.cancel().catch(()=>{});}
      if(i!==pixels.length)throw Error('Incomplete texture '+entry.id);
      progress(1);
      return pixels;
   }
   const asset=await loader.parseAsync(buffer,new URL('.',href).href);
   progress(1);
   return asset;
 }
 return {load,dispose:()=>decoder.dispose()};
}
