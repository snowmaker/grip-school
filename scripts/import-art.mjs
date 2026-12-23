// Import only completed local deliveries. The active manifest changes in one rename.
// A copy of each handoff remains beside its immutable release files for QA.
import {existsSync,readFileSync,statSync,mkdirSync,copyFileSync,writeFileSync,renameSync,readdirSync,cpSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {basename,dirname,resolve} from 'node:path';
const [kind,from]=process.argv.slice(2);
if(!['cab','people'].includes(kind))throw Error('Use node scripts/import-art.mjs cab|people [out-directory]');
const out=resolve(from||'../grip-school-'+kind+'/out');
const entries=[];
function add(id,rel,lod=0){
 const file=out+'/'+rel,b=readFileSync(file);
 if(b.length<100||b.readUInt32LE(0)!==0x46546c67||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length)throw Error('Incomplete binary '+rel);
 const data=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
 const names=new Set(data.nodes.map(n=>n.name));
 for(const name of (kind==='cab'?['car27','eye_gripman','lever_grip','pedal_wheel','lever_sand','gong','spot_conductor','seat_01','board_R_01']:[])){
  if(!names.has(name))throw Error(rel+' missing '+name);
 }
 if(!data.meshes?.length)throw Error('Empty geometry '+rel);
 for(const entry of [...(data.images||[]),...(data.buffers||[])]){
   if(entry.uri&&!entry.uri.startsWith('data:'))throw Error('External URL in '+rel);
 }
 const sha=createHash('sha256').update(b).digest('hex');
 entries.push({id,lod,rel,size:b.length,sha});
}
if(kind==='cab'){
 add('car27','car27.glb');if(existsSync(out+'/car27_lod1.glb'))add('car27','car27_lod1.glb',1);
}else{
 for(let lod=0;lod<3;lod++){
  const dir='people/'+(lod?'lod'+lod+'/':'');if(!existsSync(out+'/'+dir))continue;
  for(const f of readdirSync(out+'/'+dir).sort().filter(n=>/^[a-z0-9_-]+\.glb$/.test(n)))add(basename(f,'.glb'),dir+f,lod);
 }
}
if(!entries.length)throw Error('The handoff has no GLB yet.');
const bytes=entries.reduce((n,g)=>n+g.size,0);
const tag=kind+'-'+createHash('sha256').update(JSON.stringify(entries)).digest('hex').slice(0,12);
const copy=(from,to)=>{
 mkdirSync(dirname(to),{recursive:true});
 if(existsSync(to)){
    if(!readFileSync(from).equals(readFileSync(to)))throw Error('Snapshot collision '+to);
 }else copyFileSync(from,to);
};
const archive='work/handoffs/'+tag;
if(!existsSync(archive))cpSync(out,archive,{recursive:true});
const fleet=existsSync('data/fleet.json')?JSON.parse(readFileSync('data/fleet.json')):{};
const records=[];
for(const {id,lod,rel,size,sha} of entries){
 const path=tag+'/'+rel;
 copy(out+'/'+rel,'versions/assets/'+path);
 if(createHash('sha256').update(readFileSync('versions/assets/'+path)).digest('hex')!==sha)throw Error('Changed while copying '+rel);
 records.push({id,lod,path,size,sha});
}
const basis='node_modules/three/examples/jsm/libs/basis/';
fleet.transcoder=[];
for(const name of ['basis_transcoder.js','basis_transcoder.wasm']){
 const b=readFileSync(basis+name),path='basis-r180/'+name;
 copy(basis+name,'versions/assets/'+path);
 fleet.transcoder.push({path,size:b.length,sha:createHash('sha256').update(b).digest('hex')});
}
fleet[kind]=records;
writeFileSync('data/fleet.next',JSON.stringify(fleet,null,2)+'\n');
renameSync('data/fleet.next','data/fleet.json');
console.log(tag,entries.length,'files',bytes.toLocaleString(),'bytes. Handoff archived at',archive);
