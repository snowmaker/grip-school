// Build entirely from the local manifest. Art teams can export another revision
// while this one builds without changing a single byte of this release.
import {existsSync,readFileSync,statSync,mkdirSync,linkSync,copyFileSync,readdirSync,renameSync} from 'node:fs';
import {dirname,relative} from 'node:path';
import {createHash} from 'node:crypto';
export function assemble(){
 const catalog=JSON.parse(readFileSync('data/fleet.json','utf8'));
 const active=new Set();
 let bytes=0;
 for(const item of Object.values(catalog).flat()){
   const {path,sha,size}=item;
   if(!/^[a-zA-Z0-9_/-]+[.][a-z0-9]+$/.test(path)||path.startsWith('/'))throw Error('Invalid asset '+path);
   const live='web/assets/'+path,locked='versions/assets/'+path;
   const src=existsSync(locked)?locked:live;
   if(!existsSync(src)||statSync(src).size!==size||createHash('sha256').update(readFileSync(src)).digest('hex')!==sha)
      throw Error('Missing or incomplete asset '+path);
   if(!existsSync(live)){
      mkdirSync(dirname(live),{recursive:true});
      try{linkSync(locked,live);}catch{copyFileSync(locked,live);}
   }
   if(statSync(live).size!==size)throw Error('Truncated live file '+path);
   bytes+=size;active.add(path.split('/')[0]);
 }
 // Retire prior copies only after the replacement index is live. Old shots
 // and published snapshots resolve against the immutable versions/ tree.
 function retire(){
    if(!existsSync('web/assets'))return;
    for(const dir of readdirSync('web/assets')){
      if(active.has(dir)||!existsSync('versions/assets/'+dir))continue;
      mkdirSync('work/retired',{recursive:true});
      renameSync('web/assets/'+dir,'work/retired/'+dir+'-'+Date.now());
    }
 }
 return {catalog,bytes,retire};
}
