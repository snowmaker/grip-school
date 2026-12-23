// Fixed footprints. Avoid flattening the city to boxes. Each side receives its own frame.
const BLOCK_PALETTE={
  shop:['#9e6656','#a49c93','#a28978','#a6aaa2','#d6ad89','#cfc3ad','#dfd5bb','#e4ccb4','#d39c7c','#e3dcc6','#b5bab2','#bb8073','#e8d9c4','#b8bfbe','#bf9b81'],
  hill:['#a49088','#97a69a','#c08668','#959ba5','#b28378','#d1c1ac','#b2c1bd','#f0d8b4','#ce8e79','#ebe2d1','#b9bebd','#b4b4aa','#dba993','#e0d5ba','#c3ae9a','#daba9c'],
  home:['#9c8082','#789799','#c19c76','#8d919d','#aba080','#dbcca4','#edae84','#abc1bc','#cfc8b3','#99b6bc','#b2b390','#e9c6ac','#e0d1a5','#cbb2aa','#acbdc4','#d2af83','#dfa38d','#dbcab6','#c9d0b6','#edd298','#a4b4b5','#dbb9a7','#d0a69d','#efe0c3']
};
const blockLots=[];
function lotStyle(row){
 const [id,s,d,h10,floors,kind]=row;
 const points=unpack(row.slice(6)),h=h10*.1;
 const r=rand(id|0);
 const group=s<595?'shop':s<1240||h>20?'hill':'home';
 const tint=choose(r,BLOCK_PALETTE[group]);
 const centroid=points.reduce((acc,[x,z])=>[acc[0]+x/points.length,acc[1]+z/points.length],[0,0]);
 const base=lotHeight(...centroid);
 const floorN=clamp(floors||Math.round((h-(group==='shop'?1:0))/3.23),1,45);
 const type=districtStyle(group,h,id);
 return {id,s,d,h,kind,points,r,group,tint,centroid,y:base,base,top:base+h,floorN,type};
}
function lotEdge(lot,i,b){
 const pts=lot.points,a=pts[i],v=pts[(i+1)%pts.length];
 const w=Math.hypot(v[0]-a[0],v[1]-a[1]);
 if(w<.08)return null;
 const x=(a[0]+v[0])/2,z=(a[1]+v[1])/2;
 const f=new Frame(b,[x,lot.y,z],(a[0]-v[0])/w,(a[1]-v[1])/w);
 const p=P(lot.s);
 const dot=-(p.x-x)*f.rz+(p.z-z)*f.rx;
 return {a,v,w,x,z,f,dot};
}
function massLot(lot,b){
 if(lot.id===262741028)return chestnutTower(lot);
 if(lot.id===262741037)return chestnutWest(lot,b);
 const {points,group,h,top,floorN,d,tint,r}=lot;
 let ly=Infinity;
 for(let [x,z]of points)ly=Math.min(ly,lotHeight(x,z));
 const below=Math.max(3.2,lot.y-ly+2.1);
 dressRoof(lot,b);
 for(let i=0;i<points.length;i++){
    const E=lotEdge(lot,i,b);if(!E)continue;
    const {f,w,dot}=E;
    if(lot.id===288388246){
       // The small twelve-sided structure beside the park's western walk.
       const eaves=[E.a[0],top+.076,E.a[1]],edge=[E.v[0],top+.076,E.v[1]];
       b.tri(eaves,edge,[lot.centroid[0],top+1.069,lot.centroid[1]],i%2?'#35635c':'#456a64');
       f.face(0,(h-below)/2,0,w,h+below,'#dcd0b6','limestone');
       f.box(0,h-.07,.11,w+.217,.22,.367,'#214439');
       f.box(0,-.082,.049,w+.054,.129,.18,'#83715a');
       f.face(0,1.338,.04,w-.466,2.217,WHITE,i%3?'win8':'win6');
       f.box(0,.192,.121,w-.297,.173,.251,'#b1a18b');
       f.box(-w*.476,1.241,.074,.177,3.185,.193,'#eee4cc');
       continue;
    }
    if(lot.id===-16217497&&E.w>73&&(E.z> -846||E.x> -16))hotelFront(lot,E);
    else if(!lot.tower&&lot.id!==-16217497){
       E.i=i;
       E.cross=FRONTS[lot.footprint]?.[i];
       const built=E.finished=dressEdge(lot,E);
       if(E.cross&&(!built||E.podium!=null)&&![288391828,288391837,288388247].includes(lot.id))
           crossStreetFront(lot,E,E.cross);
    }
    if(w<1.895||h<4){
      f.face(0,(h-below)/2,0,w,h+below,tint,'blank',[.54,.5,.94,.94]);
      continue;
    }
    const groundH=Math.min(4.25,h*.46,h-2.45);
    if((lot.id===288391828||lot.id===288391837||lot.id===288388247)&&w>3.7){
      const len=Math.max(1,Math.round(w/3.49));
      for(let j=0;j<len;j++){
        const u=(j+.5-len/2)*w/len;
        f.face(u,-1.14,.05,w/len,groundH+6,j%2?'#c4916f':'#bb8362','clapboard');
        f.face(u,1.56,.081,w/len*.67,2.05,WHITE,'win3');
        f.box(u,2.81,.331,w/len+.1,.24,.733,'#dcd1b0','blank',false);
      }
    }
    f.face(0,(groundH-below)/2,0,w,groundH+below,shade(tint,.82),'blank',[.38,.4,.99,1]);
    districtPanel(lot,E,groundH,below);
 }
}
function makeBlocks(){
 const tiles=new Map(),members=new Map();
 for(const row of [...MAP.buildings,...MAP.upperParts]){
   const lot=lotStyle(row);
   // One OSM multipolygon may include several detached buildings.
   // Edges are local to the footprint. Never reuse another member's range.
   const member=members.get(lot.id)||0;
   lot.footprint=member===0?lot.id:lot.id+'/'+member;
   members.set(lot.id,member+1);
   if(MAP.upperParts.includes(row)){
     lot.tower=true;
     for(let p of lot.points)for(let k=0;k<2;k++)p[k]=mix(p[k],lot.centroid[k],.014);
     lot.tint=lot.id===436477702?'#efe3c9':'#d5cbbc';
     lot.type=lot.h>72?1:0;
   }
   blockLots.push(lot);
   const key=lot.centroid.map(v=>Math.floor(v/114)).join('|');
   if(!tiles.has(key))tiles.set(key,[]);
   tiles.get(key).push(lot);
 }
 for(const group of tiles.values()){
   const b=new Batch();
   for(const lot of group)massLot(lot,b);
   const mesh=sector(b,city,500,worldMaterial,true);
   if(mesh)mesh.userData.photoRadius=2770;
 }
}
makeBlocks();frontMeshes();
