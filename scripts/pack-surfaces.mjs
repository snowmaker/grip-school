// Self-contained material data. The browser reads untouched RGBA bytes,
// never passing the four unrelated channels through an image colour profile.
import {readFileSync,writeFileSync,renameSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
const source=JSON.parse(readFileSync('data/fleet.json'));
const sheets=new Map((source.surfaces||[]).map(entry=>[entry.id,entry]));
for(const arg of process.argv.slice(2)){
 const [id,size]=arg.split('=');
 if(!/^[a-z0-9_]+$/.test(id))throw Error('Invalid sheet name');
 const [width,height=width]=size.split('x').map(Number);
 const raw=readFileSync('work/surfaces/'+id+'.raw');
 if(raw.byteLength!==width*height*4)throw Error('Invalid size for '+id);
 const bytes=gzipSync(raw,{level:3}),sha=createHash('sha256').update(bytes).digest('hex');
 const root='paint-'+sha.slice(0,12),path=root+'/'+id+'.bin';
 mkdirSync('versions/assets/'+root,{recursive:true});
 if(!existsSync('versions/assets/'+path))writeFileSync('versions/assets/'+path,bytes);
 sheets.set(id,{id,kind:'texels',width,height,size:bytes.byteLength,path,sha});
 console.log(id,width,height,'→',path,bytes.byteLength);
}
source.surfaces=[...sheets.values()];
writeFileSync('data/fleet.next',JSON.stringify(source,null,2)+'\n');
renameSync('data/fleet.next','data/fleet.json');
