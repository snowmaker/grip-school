// For the short native GPU checks. Use scripts/one-browser.sh externally.
// Serve only the launch package, bind to a free loopback port, then close.
import {createServer} from 'node:http';
import {statSync,createReadStream} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
const run=process.argv.slice(2);
const allowed=new Set(['autopilot','file','desktop','layout','flow','audio','cab-web','download','webgl','optics','device','gl-photo','gpu-photo']);
if(!run.length||run.some(v=>!allowed.has(v)))throw Error('Expected a browser check name');
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost/').pathname;
 const file='web'+path;
 if(!/^\/(index\.html|assets\/[a-z0-9_.\/-]+)$/i.test(path)||path.includes('..')||!statSync(file,{throwIfNoEntry:false})?.isFile()){
   res.writeHead(404);res.end();return;
 }
 const mime={html:'text/html; charset=utf-8',js:'application/javascript',wasm:'application/wasm',glb:'model/gltf-binary'};
 res.writeHead(200,{'Content-Type':mime[path.split('.').pop()]||'application/octet-stream','Content-Length':statSync(file).size});
 createReadStream(file).pipe(res);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/index.html';
try {
 for(const check of run){
    const request=check==='file'?pathToFileURL('web/index.html').href:base+(
       ['webgl','optics','gl-photo'].includes(check)?'?renderer=webgl2':['device','gpu-photo'].includes(check)?'?renderer=webgpu&diagnostics=1':'');
    console.log('Starting',check,new Date().toISOString());
    const target=check==='file'?'autopilot':check.endsWith('-photo')?'download':check;
    const photo=check==='gpu-photo'?'WebGPU':check==='gl-photo'?'WebGL2':'';
    const child=spawn(process.execPath,['tests/'+target+'.mjs'],{
      env:{...process.env,GRIP_URL:request,SNAPSHOT_FILE:'',CHECK_PHOTOS:photo},stdio:'inherit'
    });
    const result=await new Promise((resolve,reject)=>child.on('exit',resolve).on('error',reject));
    if(result!==0)throw new Error('Check failed '+check);
    console.log('Passed',check,new Date().toISOString());
 }
} finally {
 server.close();
}
