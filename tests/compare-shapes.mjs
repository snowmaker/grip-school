// Runtime performance experiment. Pass a path to preserve the individual
// geometry digests for triage when two deterministic builds differ.
import {stage} from './stage.mjs';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
const cpu=process.cpuUsage(),start=performance.now();
const {scene}=stage();
console.log('city',Math.round(performance.now()-start),'ms wall', Math.round(Object.values(process.cpuUsage(cpu)).reduce((a,b)=>a+b)/1e3),'ms cpu',Math.round(process.resourceUsage().maxRSS/1024),'MiB peak');
const entries=[],seen=new Set(),aggregate=createHash('sha256');
let total=0;
scene.traverse(obj=>{
 if(!obj.isMesh||seen.has(obj.geometry))return;
 const g=obj.geometry;seen.add(g);
 const digest=createHash('sha256');
 if(g.index){digest.update(g.index.array);total+=g.index.array.byteLength;}
 for(const [k,a]of Object.entries(g.attributes)){
    digest.update(k);digest.update(a.array);total+=a.array.byteLength;
 }
 digest.update(JSON.stringify([g.boundingBox,g.boundingSphere]));
 const hash=digest.digest('hex');
 entries.push(hash+' '+g.attributes.position.count+' '+(obj.userData.prop||obj.name));
 aggregate.update(hash);
});
console.log(seen.size,'geometries',total,'bytes, all attributes/index/bounds',aggregate.digest('hex'));
if(process.argv[2])writeFileSync(process.argv[2],entries.join('\n')+'\n');
