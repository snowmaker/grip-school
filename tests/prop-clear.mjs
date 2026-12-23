// Walk the *actual* primary and secondary railheads. Sample the prop vertices,
// long edges and triangle interiors. Exclude street paint, kerbs and overhead
// wires by using the same elevation sample as the local rail section.
import {localGame} from './local-game.mjs';
import assert from 'node:assert/strict';
const {G,glue}=localGame({expose:'sectors,MAP,offsetPoint,otherSlot,TERMINAL,zoneGroup,zones,nearestStation,hydeReturnFrame,washingtonFrame,jacksonSlot,southEnd,color3,dampPaving'});
const {ST}=G,{sectors,MAP,offsetPoint,otherSlot,zones}=glue;
const cells=new Map(),key=(ix,iz)=>ix*4096+iz,cell=x=>Math.floor(x/4);
let rails=0;
function track(from,to,offset,line,point=s=>offsetPoint(s,offset(s))){
 const n=Math.ceil((to-from)/.5);
 let a;
 for(let j=0;j<=n;j++){
    const s=from+(to-from)*j/n,b=point(s);
    if(j){
      const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
      const f=1/(dx*dx+dz*dz||1),rail={x,y,z,dx,dy,dz,f,s,line};
      ++rails;
      for(let i=cell(Math.min(x,b[0])-2.5);i<=cell(Math.max(x,b[0])+2.5);++i){
       for(let k=cell(Math.min(z,b[2])-2.5);k<=cell(Math.max(z,b[2])+2.5);++k){
         let id=key(i,k);
         if(!cells.has(id))cells.set(id,[]);
         cells.get(id).push(rail);
       }
      }
    }
    a=b;
 }
}
for(let side of [-.535,.535]){
 track(0,glue.TERMINAL,()=>side,'outbound');
 track(8.64,glue.southEnd,s=>otherSlot(s)+side,'Powell return');
 track(ST.Jackson+7,ST.Mason-7,s=>glue.jacksonSlot(s)+side,'Jackson');
 track(-11,0,null,'Washington bend',s=>glue.washingtonFrame(null,1+s/11).at(side,0));
 track(0,192,null,'Hyde south',s=>glue.hydeReturnFrame(null,s/192).at(side,0));
 track(ST.Hyde+12,ST.Beach+22,s=>otherSlot(s)+side,'Hyde return');
}
let worst=99,failures=new Map(),tests=0,vertices=0;
function probe(x,y,z,name){
 ++vertices;
 const list=cells.get(key(cell(x),cell(z)));
 if(!list)return;
 // Road decals use the same mesh as the signs. Test elevation at the
 // nearest station so an uphill stripe isn't mistaken for a prop by
 // another section of rail two metres downhill.
 if(name.startsWith('Sign ')&&y-G.P(glue.nearestStation(x,z)).y<.21)return;
 for(let i=0;i<list.length;i++){
    const r=list[i],a=x-r.x,c=z-r.z,t=Math.max(0,Math.min(1,(a*r.dx+c*r.dz)*r.f));
    const rise=y-r.y-r.dy*t;
    if(rise<.235||rise>4.16)continue;
    const d2=(a-r.dx*t)**2+(c-r.dz*t)**2;
    tests++;
    if(d2>6.25)continue;
    const gap=Math.sqrt(d2)-.033;
    worst=Math.min(worst,gap);
    if(gap<1.999){
       const id=name+' · '+r.line+' · '+Math.floor(r.s/10);
       if(!failures.has(id)||failures.get(id).gap>gap)failures.set(id,{name,line:r.line,s:r.s,gap,x,y,z,rise});
    }
 }
}
let chunks=0;
for(const {mesh} of sectors){
 const name=mesh.userData.prop;
 if(!name)continue;
 chunks++;
 const pos=mesh.geometry.attributes.position.array,ix=mesh.geometry.index.array;
 for(let i=0;i<pos.length;i+=3)probe(pos[i],pos[i+1],pos[i+2],name);
 for(let n=0;n<ix.length;n+=3){
   let sx=0,sy=0,sz=0,large=false;
   for(let i=0;i<3;i++){
      const p=ix[n+i]*3,q=ix[n+(i+1)%3]*3;
      const x=pos[p],y=pos[p+1],z=pos[p+2];
      sx+=x;sy+=y;sz+=z;
      const dx=pos[q]-x,dy=pos[q+1]-y,dz=pos[q+2]-z;
      let len=dx*dx+dy*dy+dz*dz;
      if(len<.55)continue;
      large=true;
      const count=Math.ceil(Math.sqrt(len)*2.1);
      for(let j=1;j<count;j++)probe(x+j/count*dx,y+j/count*dy,z+j/count*dz,name);
   }
   if(large)probe(sx/3,sy/3,sz/3,name);
 }
}
console.log('Static furniture, foliage, signs and public gardens',chunks,'sectors,',vertices,'sample points,',rails,'rail sections,',tests,'comparisons, minimum',worst.toFixed(3),'m');
if(failures.size){
 const sorted=[...failures.values()].sort((a,b)=>a.gap-b.gap);
 console.log('Clearance violations',failures.size);
 for(const d of sorted.slice(0,process.env.ALL?500:25))console.log(d.name,d.line,...[d.s,d.gap,d.x,d.y,d.z,d.rise].map(v=>v.toFixed(2)));
}
assert(chunks>100&&tests>10000);
assert.equal(failures.size,0);
for(const {id}of G.LESSONS){
 G.start(id,{book:true});
 const active=[...zones.values()].filter(z=>z.visible);
 assert.equal(active.length,G.L.stops.length);
 for(const {s}of G.L.stops){
    const mesh=zones.get(s);
    assert(mesh.visible);
    const a=mesh.geometry.attributes.position;
    for(const [j,d]of [[0,-G.L.tolerance],[40,0],[80,G.L.tolerance]]){
       const p=G.P(s+d);
       assert(Math.abs((a.getX(j)+a.getX(j+1))*.5-p.x)<.001);
       assert(Math.abs((a.getZ(j)+a.getZ(j+1))*.5-p.z)<.001);
    }
 }
}
console.log('Every active stripe and both edges match the grade windows to within 1 mm ✓');

// Ordinary side streets still have a yellow centre line. Check the actual
// triangles in that paint, including where streets pass a parallel route.
// The transverse stopping targets use their own gold, green and white ink.
const [red,green,blue]=glue.color3('#dfb466');
let paint=0,probes=0;
for(const {mesh}of sectors){
   if(mesh.material!==glue.dampPaving)continue;
   const {position:p,color:c}=mesh.geometry.attributes,ix=mesh.geometry.index.array;
   const yellow=i=>Math.abs(c.getX(i)-red)<.0006&&Math.abs(c.getY(i)-green)<.0006&&Math.abs(c.getZ(i)-blue)<.0006;
   for(let i=0;i<ix.length;i+=3){
      if(!yellow(ix[i])||!yellow(ix[i+1])||!yellow(ix[i+2]))continue;
      paint++;
      for(let j=0;j<3;j++){
         const a=ix[i+j],b=ix[i+(j+1)%3];
         const length=Math.hypot(p.getX(a)-p.getX(b),p.getZ(a)-p.getZ(b));
         for(let n=0;n<=length*5;n++){
            const t=n/Math.max(.001,5*length);
            const x=p.getX(a)*(1-t)+p.getX(b)*t,z=p.getZ(a)*(1-t)+p.getZ(b)*t;
            const y=p.getY(a)*(1-t)+p.getY(b)*t;
            probes++;
            for(const s of cells.get(key(cell(x),cell(z)))||[]){
               const u=Math.max(0,Math.min(1,((x-s.x)*s.dx+(z-s.z)*s.dz)*s.f));
               if(Math.abs(y-s.y-s.dy*u)>.29)continue;
               const gap=Math.hypot(x-s.x-s.dx*u,z-s.z-s.dz*u)-.033;
               assert(gap>=2,'yellow centre line near '+s.line+' at '+[s.s,x,z,gap]);
            }
         }
      }
   }
}
assert(paint>150&&probes>5000);
console.log(paint,'side-street paint triangles,',probes,'samples. No yellow centre lines near either track.');
