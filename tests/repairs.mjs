import {packaged} from './packaged.mjs';
// The wheels cross tile boundaries, curves, level landings and street
// crests. Check that the surface does not reset at any main road seam.
import {stage} from './stage.mjs';
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const {sectors,railBatches,otherSlot,jacksonSlot,ST,offsetPoint,dampPaving,repairs,ART}=stage('otherSlot,jacksonSlot,railBatches,dampPaving,repairs');
const host=JSON.parse(readFileSync('data/fleet.json','utf8'));
const entry=host.surfaces.find(x=>x.id==='repairs');
assert(entry?.width===640&&entry?.height===4096);
assert(repairs.image.data.every(x=>x===128),'standby texture must be neutral');
const map=gunzipSync(readFileSync(packaged(entry.path)));
let filled=0,cuts=0,contrast=0;
for(let i=0;i<map.length;i+=4){
 if(map[i+2]<88)filled++;
 if(map[i+3]<90)cuts++;
 contrast=Math.max(contrast,Math.abs(map[i]-128),Math.abs(map[i+1]-128));
}
assert(filled>5000&&cuts>5000&&contrast>32,'Paving sheet lost height or binder');
const known=new Map(),keys=new Set(),angles=new Set();
let m=0,applied=0,duplicate=0,worst=0;
const panel=ART.boxes.road;
for(const {mesh}of sectors){
 if(mesh.material!==dampPaving)continue;
 const {position:p,uv,paveCourse:v}=mesh.geometry.attributes;
 assert.equal(v.itemSize,4);
 assert.equal(v.count,p.count);
 const cross=mesh.userData.crossCourse;
 m++;
 for(let j=0;j<p.count;j++){
    const x=v.getX(j),y=v.getY(j),u=v.getZ(j),t=v.getW(j);
    assert(Math.abs(u*u+t*t-1)<.0000002);
    assert(Number.isFinite(x)&&Number.isFinite(y));
    if(uv.getX(j)<panel[0]-.00002||uv.getX(j)>panel[2]+.00002||
       uv.getY(j)<panel[1]-.00002||uv.getY(j)>panel[3]+.00002)continue;
    applied++;
    if(cross){keys.add(cross);continue;}
    angles.add(Math.round(Math.atan2(t,u)*2/Math.PI));
    const k=p.getX(j)+','+p.getZ(j),ref=known.get(k);
    if(ref){
       if(ref[2]===m)continue;
       duplicate++;
       worst=Math.max(worst,20*Math.abs(x-ref[0]),128*Math.abs(y-ref[1]));
    }else known.set(k,[x,y,m]);
 }
}
console.log('Pavement',m,'meshes,',keys.size,'intersections,',applied,'asphalt vertices,',duplicate,'shared endpoints, seam error',worst,'m');
console.log('New binder',filled,'texels, sealant',cuts,'texels, peak slope channel',contrast);
assert(angles.has(0)&&angles.size>=2&&keys.size>=29&&duplicate>100&&worst<.00002);

// The polished strip and the paired slot edges share the axle clock.
// Compare the centre of every running head to its surveyed station.
let worstRail=0,seen=0,returns=0;
const joints=new Set();
for(const mesh of railBatches){
   if(!mesh.userData.lineRails)continue;
   const {position:p,uv}=mesh.geometry.attributes;
   assert(uv.array instanceof Float32Array);
   for(let i=0;i<p.count;i+=4){
      if(uv.getX(i)!==.25)continue;
      const start=9*uv.getY(i),end=9*uv.getY(i+2);
      assert(end>=start&&end-start<=2.4);
      for(let j=Math.ceil(start/9);j<=end/9;j++)joints.add(j);
      for(let [a,b,s]of [[i,i+1,start],[i+3,i+2,end]]){
         const x=(p.getX(a)+p.getX(b))/2,z=(p.getZ(a)+p.getZ(b))/2;
         const y=(p.getY(a)+p.getY(b))/2;
         // The southbound heads lower 1.6 mm where they pass beneath
         // the outbound steel. Test both physical surfaces at a merge.
         const heads=[[0,.027]];
         const other=otherSlot(s);
         if(other!=null)heads.push([other,.0254]);
         if(s>=ST.Jackson&&s<=ST.Mason)heads.push([jacksonSlot(s),.0254]);
         const errors=heads.map(([centre,height])=>Math.min(...[-.535,.535].map(side=>{
            const [u,v,w]=offsetPoint(s,centre+side,height);
            return Math.hypot(x-u,y-v,z-w);
         })));
         const err=Math.min(...errors);
         if(err>.00045)console.log('Discrepancy',s,x,y,z,err);
         if(err<errors[0])returns++;
         seen++;worstRail=Math.max(worstRail,err);
      }
   }
}
console.log(seen,'positions including',returns,'on the other line,',joints.size,'nine-metre joints, largest projected head error',(worstRail*1e3).toFixed(3),'mm');
assert(worstRail<.00045&&joints.size>350&&seen>13500&&returns>5000);
