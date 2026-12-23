// Find walls facing a street, as opposed to party walls. An 83 m wall can
// have its centre two buildings away and its end right beside the car.
// Cast short sightlines from the street to samples along the actual OSM edge.
// This runs at build time. The distribution needs only the visible ranges.
import {stage} from '../tests/stage.mjs';
import {writeFileSync} from 'node:fs';
const {blockLots,lotEdge,ST,MAP,NODES,routeFrame,P,nearestStation}=stage('lotEdge,MAP,nearestStation');
const index=new Map(),roads=new Map(),walls=[];
const cell=t=>Math.floor(t/16);
const key=(u,v)=>u*10000+v;
function add(grid,x,z,o){
 const code=key(x,z);
 if(!grid.has(code))grid.set(code,[]);
 grid.get(code).push(o);
}
function street(s,x,z,from){
 const f=routeFrame(null,s),p=f.at(x,0,z);
 add(roads,cell(p[0]),cell(p[2]),{x:p[0],z:p[2],from});
}
for(let s=-10;s<=MAP.turn+5;s+=3)street(s,0,0,-1);
for(let i=0;i<NODES.length;i++)for(let k=-40;k<=40;k++){
 if(Math.abs(k)<2)continue;
 if(NODES[i].s===ST.Lombard&&k>1)continue;
 street(NODES[i].s,k*3,0,i);
}
// South of the tunnel the storefronts face the second Broadway frontage
// road. Looking from the centre of the northern street misses a whole
// block at the west portal and most of the corner of Cyrus Place.
const crossing=NODES.findIndex(n=>n.name==='Broadway');
for(let x=-141;x<=110;x+=2.8)if(Math.abs(x)>11)street(ST.Broadway,x,23.28,crossing);
for(let z=.1;z<=42;z+=2.8)street(ST.Broadway,111.27,z,crossing);
for(const lot of blockLots){
 if(lot.tower)continue;
 for(let i=0;i<lot.points.length;i++){
   const e=lotEdge(lot,i,null);if(!e)continue;
   const {a,v}=e;
   const wall={e,i,lot,dx:v[0]-a[0],dz:v[1]-a[1]};
   walls.push(wall);
   const left=cell(Math.min(a[0],v[0])),right=cell(Math.max(a[0],v[0]));
   const low=cell(Math.min(a[1],v[1])),high=cell(Math.max(a[1],v[1]));
   for(let u=left;u<=right;u++)for(let j=low;j<=high;j++)add(index,u,j,wall);
 }
}
function visible(wall,x,z,dx,dz){
 const left=cell(Math.min(x,x+dx)),right=cell(Math.max(x,x+dx));
 const low=cell(Math.min(z,z+dz)),high=cell(Math.max(z,z+dz));
 for(let i=left;i<=right;i++)for(let j=low;j<=high;j++){
    const bucket=index.get(key(i,j));if(!bucket)continue;
    for(const o of bucket){
      if(o===wall)continue;
      const det=dx*o.dz-dz*o.dx;if(Math.abs(det)<1e-6)continue;
      const u=o.e.a[0]-x,v=o.e.a[1]-z;
      const t=(u*o.dz-v*o.dx)/det;
      if(t<.002||t>1)continue;
      const f=(u*dz-v*dx)/det;
      if(f>=0&&f<=1)return false;
    }
 }
 return true;
}
let samples=0,tested=0,total=0,nearby=0;
const found={};
for(const wall of walls){
 const {e,lot,i}=wall;
 if(e.w<1.2||lot.h<2.75||lot.d>135)continue;
 const n=Math.ceil(e.w/2.3),f=e.f;
 let seen=0,first=n,last=-1,closest=300,main=0;
 for(let j=0;j<n;j++){
    const t=(j+.5)/n,x=e.v[0]-wall.dx*t,z=e.v[1]-wall.dz*t;
    const hits=[];
    ++samples;
    for(let u=cell(x-24);u<=cell(x+24);u++)for(let v=cell(z-24);v<=cell(z+24);v++){
       const bucket=roads.get(key(u,v));if(!bucket)continue;
       for(const p of bucket){
          const dx=p.x-x,dz=p.z-z,d2=dx*dx+dz*dz;
          if(d2<9||d2>24*24)continue;
          const head=-dx*f.rz+dz*f.rx;
          if(head<1.92||head*head<d2*.34)continue;
          hits.push({p,dx,dz,d2});
       }
    }
    // End walls can be visible across an open plaza without facing a
    // named street, particularly on the approach to the Beach turntable.
    if(lot.d<96){
       const s=nearestStation(x,z);
       for(const along of [-87,-54,-31,31,54,87]){
          const p=P(Math.min(MAP.turn,Math.max(0,s+along)));
          const dx=p.x-x,dz=p.z-z,d2=dx*dx+dz*dz;
          const head=-dx*f.rz+dz*f.rx;
          if(head>1.92&&head*head>d2*.16&&d2<10404)hits.push({p:{from:-2},dx,dz,d2});
       }
    }
    hits.sort((a,b)=>a.d2-b.d2);
    for(const {p,dx,dz} of hits){
       ++tested;
       if(visible(wall,x,z,dx,dz)){
          seen++;first=Math.min(first,j);last=j;
          if(p.from===-1)main++;
          closest=Math.min(closest,Math.hypot(dx,dz));
          break;
       }
    }
 }
 if(!seen||seen/n<.17&&seen===1)continue;
 const id=lot.footprint;
 (found[id]??={})[i]=[Math.round(first*e.w/n*10),Math.round((last+1)*e.w/n*10),Math.round(closest*10),Number(main>=seen*.5)];
 if(main>=seen*.5)nearby++;
 total++;
}
console.log(samples,'edge samples,',tested,'lines,',total,'exposed frontages on',Object.keys(found).length,'footprints,',nearby,'facing the line');
for(const [id,i]of [[332378158,2],[260181075,6],[256990861,0],[260175864,9]])console.log(id,i,found[id]?.[i]);
writeFileSync('data/fronts.json',JSON.stringify(found)+'\n');
