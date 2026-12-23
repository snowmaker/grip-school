import {packaged} from './packaged.mjs';
// Compare raw data, the streaming decoder used in the game and the offline
// fallback in the real material. Exercise a truncated reply and a bad archive.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {localGame} from './local-game.mjs';
import {openDepot} from '../src/asset-service.mjs';
import {deliveryQueue} from '../src/departure.mjs';
const manifest=JSON.parse(readFileSync('data/fleet.json'));
const {glue,window:w}=localGame({expose:'THREE,groundSheet,reliefLibrary,dampPaving'});
assert.equal(glue.groundSheet.image.width,64);
assert(glue.dampPaving.isMeshStandardMaterial);
globalThis.document={baseURI:'http://127.0.0.1:8789/index.html'};
const depot=await openDepot({extensions:{has:()=>false}},manifest,deliveryQueue(manifest,new URL(document.baseURI+'?standby')));
let count=0;
assert(manifest.surfaces.some(x=>x.id==='asphalt'));
for(const entry of manifest.surfaces){
   let progress=0;
   const archive=readFileSync(packaged(entry.path));
   const image=gunzipSync(archive);
   assert.equal(image.length,4*entry.width*entry.height);
   const read=bytes=>async href=>{
      assert.equal(href,document.baseURI.replace('index.html','assets/')+entry.path);
      return new Response(bytes);
   };
   globalThis.fetch=read(archive.subarray(0,archive.length-30));
   await assert.rejects(()=>depot.load(entry),/Truncated/);
   globalThis.fetch=read(Buffer.alloc(archive.length));
   await assert.rejects(()=>depot.load(entry));
   const tex=glue.reliefLibrary[entry.id];
   assert.throws(()=>glue.installSurface(entry,image.subarray(0,image.length-4)),/Invalid/);
   assert.equal(tex.image.width,64);
   globalThis.fetch=read(archive);
   const stream=await depot.load(entry,v=>{assert(v>progress&&v<=1);progress=v;});
   assert.equal(progress,1);
   assert.equal(Buffer.compare(image,stream),0);
   glue.installSurface(entry,stream);
   assert.equal(tex.image.width,entry.width);
   // The four depth taps of the city sun map are packed side by
   // side in RGBA. Test filtering explicitly to keep heights independent.
   if(entry.id==='sunmap'){
      assert.equal(tex.generateMipmaps,false);
      assert.equal(tex.minFilter,glue.THREE.NearestFilter);
      assert.equal(tex.magFilter,glue.THREE.NearestFilter);
   }else assert(tex.generateMipmaps,entry.id);
   assert(w.__fleet().surfaces.includes(entry.id));
   count+=entry.width*entry.height;
}
depot.dispose();
console.log('Relief maps · '+count.toLocaleString()+' texels match, corrupt and truncated replies recover locally');
