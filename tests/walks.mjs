// The shoes, doorway sills and kerb are driven by the same stationing.
// Test actual quantized vertices as well as the intended centre lines.
import {strict as assert} from 'node:assert';
import {stage} from './stage.mjs';
const {wallFinishes,walkwayRuns,streetDrains,serviceLids,foundry,cornerReturns,sectors,redKerbs,P,ST,offsetPoint,widths}=stage('wallFinishes,walkwayRuns,streetDrains,serviceLids,foundry,cornerReturns,redKerbs');
const {material}=wallFinishes.get('concrete');
assert(material.isMeshStandardMaterial&&material.normalMap);
let runs=0,panels=0,maxError=0,maxGrade=0;
for(const {mesh} of sectors){
   if(mesh.material!==material||mesh.userData.prop==='Garage aprons')continue;
   const {position:p,uv,normal}=mesh.geometry.attributes;
   for(let j=0;j<p.count;j+=16){
      const [a,c,side,b0,b1,extent]=walkwayRuns[runs++];
      const x=[.238,.476,1.534,2.67,extent];
      const expected=(t,o)=>offsetPoint(t,(t===a?b0:b1)+side*o,.166);
      assert(c>a&&c-a<=1.92001);
      assert(Math.abs(widths(a)[side<0?0:1]-b0)<.001);
      maxGrade=Math.max(maxGrade,Math.abs(P(c).y-P(a).y)/(c-a));
      for(let k=0;k<4;k++){
         const i=j+k*4;
         const lo=side>0?x[k]:x[k+1],hi=side>0?x[k+1]:x[k];
         const vertices=[expected(a,lo),expected(a,hi),expected(c,hi),expected(c,lo)];
         for(let q=0;q<4;q++){
            const [X,Y,Z]=vertices[q];
            maxError=Math.max(maxError,Math.hypot(p.getX(i+q)-X,p.getY(i+q)-Y,p.getZ(i+q)-Z));
            assert(normal.getY(i+q)>.89,'Footway folded near '+a);
         }
         assert(Math.abs(3.84*(uv.getY(i+2)-uv.getY(i))-(c-a))<.00002);
         assert(Math.abs((extent-.238)*(uv.getX(i+1)-uv.getX(i))-(hi-lo))<.00002);
         panels++;
      }
   }
}
assert(runs===walkwayRuns.length&&panels===runs*4&&maxGrade>.205&&maxError<.00022);
console.log(panels,'footway strips, max endpoint error',(maxError*1000).toFixed(3),'mm at up to',(maxGrade*100).toFixed(1)+'% grade');
let uphill=0,downhill=0,fit=0;
for(const {s,corners,gradient:g} of streetDrains){
   for(const [a,c] of [[0,1],[3,2]])fit=Math.max(fit,Math.abs(corners[c][1]-corners[a][1]-g*.792));
   if(g>.16)uphill++;
   if(g<-.18)downhill++;
}
console.log(streetDrains.length,'grates,',uphill,'steep uphill,',downhill,'steep downhill. Max deviation from gutter',(fit*1000).toFixed(5),'mm');
assert(streetDrains.length>=121&&fit<.000001&&uphill&&downhill);
assert(redKerbs.length>40);
const example=streetDrains.find(x=>x.side>0&&x.s>ST.Lombard&&x.gradient<-.2);
console.log('Use',example?.s,'for a downhill grate view');

// An end cap takes the place of the former duplicate slab at all
// ordinary corners. The two bends and the tables use their own aprons.
assert.equal(cornerReturns.length,110);
let widest=0;
for(const {s,side,k,origin,end} of cornerReturns){
 const width=widths(s)[side>0?1:0];
 const test=offsetPoint(s,width,.069);
 assert(Math.hypot(...test.map((n,i)=>n-origin[i]))<.0001);
 assert(walkwayRuns.some(r=>r[2]===side&&Math.abs(r[k===1?1:0]-s)<.0005));
 widest=Math.max(widest,Math.hypot(end[0]-origin[0],end[2]-origin[2]));
}
assert(widest<5.05);
console.log(cornerReturns.length,'corners close at the same point as the main kerb.');
// Test actual iron vertices. Every casting must be round in the plane of
// the uphill run and entirely outside the reserved space for the rails.
const lids=sectors.filter(x=>x.mesh.material===foundry);
const order=Array.from(new Set(serviceLids.map(l=>l.sector)));
let visited=0,lidFit=0,edgeGap=Infinity;
for(let k=0;k<lids.length;k++){
   const {mesh}=lids[k];
   const batch=serviceLids.filter(l=>l.sector===order[k]);
   const {position:p,normal:n,uv}=mesh.geometry.attributes;
   assert.equal(p.count,batch.length*361);
   assert.equal(mesh.geometry.index.count,batch.length*2040);
   for(const [j,lid] of batch.entries()){
      const {gradient:g,s,offset,radius,skirt,center}=lid;
      const th=P(s).th,dx=Math.sin(th),dz=Math.cos(th);
      edgeGap=Math.min(edgeGap,offset-skirt-.535);
      assert(offset+radius<widths(s)[1]);
      for(let m=0;m<361;m++){
         const i=j*361+m,X=p.getX(i)-center[0],Y=p.getY(i)-center[1],Z=p.getZ(i)-center[2];
         const lift=Y+(X*dx+Z*dz)*g;
         assert(lift>.00145&&lift<.0153,'Casting out of plane at '+s);
         if(m>280&&m<=320)lidFit=Math.max(lidFit,Math.abs(radius-Math.hypot(X,Z,Y-lift)));
         assert(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<=Math.sqrt(3)/(2*127));
         assert(uv.getX(i)>0&&uv.getX(i)<1&&uv.getY(i)>0&&uv.getY(i)<1);
      }
      visited++;
   }
}
console.log(visited,'castings, smallest rail clearance',edgeGap.toFixed(2),'m, edge error',(lidFit*1e3).toFixed(3),'mm');
assert.equal(visited,serviceLids.length);
assert(visited>72&&edgeGap>=2&&lidFit<.00024&&serviceLids.some(l=>l.gradient<-.2));
