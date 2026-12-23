// CPU loader for geometry tests and the offscreen ANGLE review. The shipping
// browser uses KTX2Loader and worker threads with native texture compression.
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import * as THREE from 'three';
const fleet=JSON.parse(readFileSync('data/fleet.json'));
const basisBase=resolve('web/assets/'+dirname(fleet.transcoder[0].path));
let transcoder;
function basis(){
 if(!transcoder){
   const basisScript=readFileSync(basisBase+'/basis_transcoder.js','utf8');
   const req=createRequire(import.meta.url);
   const start=Function('require','__filename','__dirname',basisScript+';return BASIS;')(req,basisBase+'/basis_transcoder.js',basisBase);
   transcoder=start({wasmBinary:readFileSync(basisBase+'/basis_transcoder.wasm')}).then(w=>{w.initializeBasis();return w;});
 }
 return transcoder;
}
export async function fromDisk(entry,decode=true){
 const bin=readFileSync('web/assets/'+entry.path);
 const ktx={
  load(url,done,progress,error){
    if(!decode){
       const tx=new THREE.DataTexture(new Uint8Array([235,235,235,255]),1,1);
       tx.needsUpdate=true;done(tx);return tx;
    }
    if(!url.startsWith('blob:'))throw Error('GLB contains external images');
    Promise.all([basis(),fetch(url).then(r=>r.arrayBuffer())]).then(([lib,data])=>{
       const file=new lib.KTX2File(new Uint8Array(data));
       try{
          if(!file.isValid()||!file.startTranscoding())throw Error('Invalid KTX2');
          const w=file.getWidth(),h=file.getHeight();
          const raw=new Uint8Array(w*h*4);
          if(!file.transcodeImage(raw,0,0,0,13,0,-1,-1))throw Error('Texture read failed');
          const tx=new THREE.DataTexture(raw,w,h);
          tx.generateMipmaps=true;
          tx.magFilter=THREE.LinearFilter;tx.minFilter=THREE.LinearMipmapLinearFilter;tx.needsUpdate=true;
          done(tx);
       }finally{file.close();file.delete();}
    }).catch(error);
  }
 };
 if(!globalThis.self)globalThis.self=globalThis;
 const loader=new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
 return await loader.parseAsync(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength),'');
}
export async function mountLocal(glue,{lod=0,decode=false}={}){
 const entry=fleet.cab.find(a=>a.lod===lod);
 const model=await fromDisk(entry,decode);
 const vehicle=await glue.prepareCoach(model,lod);
 glue.useCoach(vehicle);
 return vehicle;
}
export async function mountCast(g,{decode=false,levels=[0,1,2]}={}){
 for(const file of fleet.people||[]){
    if(!levels.includes(file.lod))continue;
    const model=await fromDisk(file,decode);
    g.registerActor(file,model);
 }
}
