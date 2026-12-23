// Use the immutable copy for old, pinned local runs. A portable release
// includes only the matching files in web/assets, and needs no history.
import {existsSync} from 'node:fs';
export function packaged(path) {
   if(!/^[A-Za-z0-9_/-]+[.][a-z0-9]+$/.test(path) || path.startsWith('/'))
     throw new Error('Unexpected packaged asset path '+path);
   const archived='versions/assets/'+path;
   return existsSync(archived)?archived:'web/assets/'+path;
}
