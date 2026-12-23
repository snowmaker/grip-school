// The western view from Russian Hill. The DEM replaces the remaining
// solid-colour city triangles between Polk Street and the Presidio.
// Road pixels and roof shadows share the survey coordinates.
const pacificGroup=new THREE.Group();
pacificGroup.name='Western neighbourhoods';
distantCity.add(pacificGroup);
const pacificGrid=readHeights(BAYDATA.pacific.bed),pacificGround=[],pacificBlocks=[];
const pacificMap=reliefLibrary.pacific=reliefSheet(4115743);
pacificMap.wrapS=pacificMap.wrapT=THREE.ClampToEdgeWrapping;
pacificMap.colorSpace=THREE.SRGBColorSpace;
for(let i=0;i<pacificMap.image.data.length;i+=4){
 const d=pacificMap.image.data,v=d[i]*.315+41;
 d.set([v+4,v,v+2,255],i);
}
const pacificMaterial=new THREE.MeshBasicMaterial({map:pacificMap,vertexColors:true,side:THREE.DoubleSide,fog:false});
contourHills(pacificGrid,pacificMaterial,pacificGround,'Pacific Heights',61,52);
for(const mesh of pacificGround)pacificGroup.add(mesh);
function readPacific(each){
 const rows=atob(BAYDATA.pacific.rows);
 const word=i=>rows.charCodeAt(i)+256*rows.charCodeAt(i+1);
 const fixed=i=>((word(i)<<16)>>16)*.5;
 for(let i=0;i<rows.length;i+=13)
    each(fixed(i),fixed(i+2),word(i+4)*.25,word(i+6)*.25,rows.charCodeAt(i+8)*PI/255,
       rows.charCodeAt(i+9)/1.5,word(i+10)*.2,rows.charCodeAt(i+12)/255);
}
function westRows(){
 const packets=new Map(),r=rand(123194);
 const roof=['#846d5f','#837e75','#746e69','#b7afa6','#aeaba5','#979595','#aaa59e','#8e7e70'];
 const colours=['#dcd0af','#919192','#a9978a','#ab9c8b','#c2bdb0','#b16f5c','#9b9490','#c08e73','#ddc7b4','#a2acae'];
 readPacific((x,z,w,d,t,h,y,solar)=>{
    const cell=Math.floor(x/638)*100+Math.floor(z/559);
    let b=packets.get(cell);
    if(!b)packets.set(cell,b=new Batch());
    const co=Math.cos(t),si=Math.sin(t);
    const f=new Frame(b,[x,y+h,z],co,si);
    const south=choose(r,colours),skin=shade(south,.51+solar*.565);
    const shadeRoof=shade(choose(r,roof),.18+.72*solar);
    f.top(0,0,0,w,d,shadeRoof);
    if(x>-4180&&z< -740&&z>-2750)
       hillsideHouse(f,w,d,h,skin,'far',Math.round(48*x+413*z),Math.abs(x+716),frontOnGrid(f,w));
    const ground=Math.max(4,Math.min(w+d,96)*.221),depth=h+ground;
    const rows=Math.max(1,Math.round(h/3.315));
    const tall=rows>5||w>=25;
    const uv=ART.boxes[tall?'highrise':'far'+Math.floor(r()*6)];
    const nx=tall?11:4,ny=tall?17:4;
    const v=mix(uv[3],uv[1],Math.min(ny,rows)/ny);
    const close=x>-2286||h>22;
    for(let q=0;q<4;q++){
       const a=q%2?d:w,m=q%2?w:d;
       const g=f.child(0,0,0,q*PI*.5);
       // Cull the westernmost face only when it cannot face any part
       // of the track or either panoramic camera.
       if(!close&&g.rz>.86)continue;
       const runs=close?Math.max(1,Math.ceil(a/(tall?44:16))):1;
       const width=a/runs;
       const u=mix(uv[0],uv[2],clamp(Math.round(width/(tall?3.01:3.211)),1,nx)/nx);
       const bottom=Math.min(depth,h+2.46);
       if(close)g.face(0,-(bottom+depth)*.5,m*.5,a,depth-bottom+.052,shade(skin,.488));
       for(let k=0;k<runs;k++){
          const H=close?bottom:depth;
          g.face((k+.5)*width-a*.5,-H*.5,m*.5,width,H,skin,[uv[0],v,u,uv[3]],[.427,.438,.929,.966]);
       }
       if(close&&q<3&&h>21)g.face(0,-.317,m*.5+.08,a,.743,shade(blend(skin,'#c6b69d',.36),.777));
    }
    if(h>18&&d>6&&r()>.352){
       const W=Math.min(6.9,d*.338),H=1.729+r()*1.28;
       f.box(w*.191,H*.5,0,W*1.47,H,W,shade(skin,.61));
       f.top(w*.191,H+.068,0,W*1.47+.24,W+.24,shadeRoof);
    }
 });
 for(const [code,b]of packets){
    const mesh=sector(b,pacificGroup,6240,worldMaterial,false,false);
    mesh.name='Western roofs · '+code;pacificBlocks.push(mesh);
 }
}
westRows();

// City tree census outside the playable neighbourhood. The two silhouettes
// share the street height. Only the nearest half need the second silhouette.
const avenueMeshes=[],plantedAvenue=[];
function sidewalkTree(x,z){
 if(x>=-916||x< -2653)return z;
 const axis=avenueAxis(-x),d=z-axis;
 if(Math.abs(d)>11.52)return z;
 if(x> -1011&&x< -927&&Math.abs(d)<2.71)return axis+clamp(d*.17,-.31,.31);
 return axis+(d<0?-11.68:11.68);
}
function readAvenues(each){
 const data=atob(BAYDATA.pacific.trees);
 const metre=i=>(data.charCodeAt(i)|data.charCodeAt(i+1)<<8)<<16>>16;
 for(let i=0;i<data.length;i+=5){
    const code=data.charCodeAt(i+4);
    each(metre(i),metre(i+2),code>>3,code&7);
 }
}
function fillAvenues(){
 const trees=new Map(),rng=rand(129779);
 const shade=softenDistant(cragCanopy.clone());
 shade.fog=true;
 shade.name='Tree rows along the cross streets';
 readAvenues((x,z,h,tile)=>{
    z=sidewalkTree(x,z);
    const cell=Math.floor(x/547)*100+Math.floor(z/473);
    let b=trees.get(cell);
    if(!b)trees.set(cell,b=new Batch());
    const local=x>=-1020&&x<380;
    const y=local?lotHeight(x,z)-1.27:demAt(x<-1190?pacificGrid:townGrid,x,z);
    if(y<=0)return;
    const near=x>-1890&&x<900;
    const angle=x<-1100?PI*.5+(rng()-.5)*.752:rng()*PI;
    const w=h*(.645+.469*rng());
    const tone=blend('#cfdbcf','#f7e3bf',rng()).map(c=>c*(1.41+rng()*.279));
    if(x<=-923&&x>=-1018&&Math.abs(z-avenueAxis(-x))<12.71){
       plantedAvenue.push([x,z,h,tile,Math.round(rng()*8907)]);
       return;
    }
    treeSilhouette(b,x,y-1.64,z,w,h+2,tile,angle,tone);
    if(near)treeSilhouette(b,x,y-1.44,z,w*1.003,h+1.78,tile,angle+1.539,tone);
 });
 for(const [tile,b] of trees){
    const mesh=sector(b,pacificGroup,4260,shade,false,false);
    if(!mesh)continue;
    mesh.name='Street tree survey · '+tile;
    avenueMeshes.push(mesh);
 }
}
fillAvenues();

// The Presidio is three kilometres from the camera. Varying the height
// of the visible tree line matters more than separate leaves at that range.
const westGroveSites=[];
function crestPlanting(){
 const bytes=atob(BAYDATA.pacific.groves||'');
 const groups=new Map(),r=rand(289473);
 const canopy=softenDistant(cragCanopy.clone());
 canopy.fog=true;
 canopy.name='Windbreaks on the western slopes';
 const [x0,z0]=pacificGrid;
 for(let j=0;j<bytes.length;j+=4){
    const code=bytes.charCodeAt(j)|bytes.charCodeAt(j+1)<<8|bytes.charCodeAt(j+2)<<16|bytes.charCodeAt(j+3)<<24;
    const x=x0+(code&2047)*5,z=z0+(code>>11&1023)*5,h=code>>21;
    const y=demAt(pacificGrid,x,z);
    if(y<6.73)continue;
    const cell=Math.floor(x/873)*100+Math.floor(z/765);
    let b=groups.get(cell);
    if(!b)groups.set(cell,b=new Batch());
    westGroveSites.push([x,z,h,y]);
    const tile=Math.floor(8*r());
    const angle=PI*.5+(r()-.5)*1.04;
    const ink=blend('#c0caba','#ece0c9',r()).map(c=>c*(1.062+r()*.661));
    const mass=h*(.908+r()*.586);
    treeSilhouette(b,x,y-h*.29,z,mass,h*1.262,tile,angle,ink);
    const density=x< -3326?2:1;
    for(let k=0;k<density;k++){
       const a=k?1:-1,t=(.26+r()*.546)*a*h;
       const X=x+r()*h*.665,Z=z+t;
       const Y=demAt(pacificGrid,X,Z);
       if(Y<6.29)continue;
       const ht=h*(.678+.431*r());
       treeSilhouette(b,X,Y-ht*.293,Z,mass*(.723+r()*.333),ht*1.172,(tile+k+3)%8,angle-.739+r()*1.76,ink);
    }
 }
 for(const [tile,b]of groups){
    const m=sector(b,pacificGroup,6570,canopy,false,false);
    m.name='Hillside groves · '+tile;
 }
}
crestPlanting();

// The line of the western Lombard arterial is recognisable from Chestnut.
// Repeat a street-level plan over the exact DEM faces. Keep far cars to a
// few painted pixels, below the moving traffic detail distance on Broadway.
function marinaAvenue(){
 const a=1322,z=2939,D=z-a;
 const map=canvasTex(96,3072,(c,w,h)=>{
    const r=rand(6488);
    c.save();c.scale(w/29.2,h/D);c.translate(14.6,-a);
    const paint=(ink,x,y,b,d)=>fillRect(c,ink,x,y,b,d);
    paint('#58565a',-11.8,a+2,23.6,D-4);
    const junctions=[a,1469,1615,1762,1909,2055,2202,2349,2495,2641,2790,z];
    for(let i=1;i<junctions.length;i++){
       const start=junctions[i-1]+9.08,end=junctions[i]-9.08;
       const base=choose(r,['#555356','#696564','#656466','#56565a']);
       paint(base,-10.24,start,20.48,end-start);
       paint('#ba996c',-.26,start,.52,end-start);
       for(let q of [-1,1]){
          for(let x of [3.11,6.321])for(let y=start+3;y<end-5;y+=11)
             paint('#c5c1bb',x*q,y,.38,4.95);
          paint('#ad9f93',q<0?-13.66:10.086,start,3.58,end-start);
          paint('#d8c3a8',10.1*q-.147,start,.321,end-start);
          for(let j=0;j<11;j++)for(let y of [start,end-2.77])
             paint('#c9c2b7',q*(j+.73)*.852,y,.401,2.66);
          for(let t=start+7;t<end-7;t+=6.7){
             const stop=r()<.59;
             if(!stop&&r()<.472)continue;
             const off=q*(stop?8.913:r()>.51?4.68:1.496);
             paint('#393a46',off-1.577,t-.56,3.31,6.14);
             paint(choose(r,['#d9ccbd','#473637','#709097','#b04631','#eee1d5','#8d7f7e']),off-1.047,t,2.29,4.88);
             paint('#3a3d46',off-.946,t+.91,2.08,.921);
          }
       }
    }
    c.restore();
 });
 const m=softenDistant(new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide,alphaTest:.4,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 const b=new Batch();
 for(const mesh of pacificGround){
    const p=mesh.geometry.attributes.position,I=mesh.geometry.index.array;
    for(let i=0;i<I.length;i+=3){
       const k=I[i];
       if(-p.getX(k)<a-23||-p.getX(k)>z+23||Math.abs(p.getZ(k)+2050)>38)continue;
       for(let q=0;q<3;q++){
          const v=I[i+q],x=p.getX(v),t=p.getZ(v);
          const centre=-2051+2*(-x-a)/D;
          b.i.push(b.count);
          b.vertex([x,p.getY(v)+.143,t],UP,[1,1,1],.5+(t-centre)/29.2,1-(-x-a)/D);
       }
    }
 }
 const street=sector(b,pacificGroup,3421,m,false,false);
 street.name='Western Lombard · 11 blocks';
 street.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));
 return street;
}
const marinaStrip=marinaAvenue();
