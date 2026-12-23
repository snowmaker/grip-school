// East across North Beach. Coit is only about 130 px tall through the
// binoculars. Keep the sky visible through the upper windows and let light
// travel down the flutes instead of painting rectangles on a cylinder.
const pioneer=BAYDATA.pioneer;
const pioneerGrid=readHeights(pioneer.bed);
const easternSlopes=[];
drawCoastalTerrain('pioneer',pioneerGrid,'Telegraph Hill',easternSlopes);
function coitTower(){
 const b=new Batch(),[X,Y,Z]=pioneer.centre;
 const plaster='#e0d3bf',light='#e6dac8',edge='#c0ad98',lip='#877b71',dark='#373d4b';
 const angle=.104;
 function polar(t,h,r){return [X+Math.sin(t+angle)*r,Y+h,Z+Math.cos(t+angle)*r];}
 function ring(y0,r0,y1,r1,col,slices=104,s=.925,e=1){
    for(let j=0;j<slices;j++){
       const l=TAU*j/slices,r=TAU*(j+1)/slices;
       b.quad(polar(l,y0,r0),polar(r,y0,r0),polar(r,y1,r1),polar(l,y1,r1),col,'blank',[s,s,e,e]);
    }
 }
 const {baseplan}=pioneer;
 b.roof(baseplan,Y+6.51,edge);
 for(let j=0;j<baseplan.length;j++){
    const [x,z]=baseplan[j],[p,q]=baseplan[(j+1)%baseplan.length];
    const len=Math.hypot(p-x,q-z);
    const side=((q-z)*(x-X)-(p-x)*(z-Z)>0?1:-1);
    const f=new Frame(b,[(x+p)/2,Y,(z+q)/2],-side*(p-x)/len,-side*(q-z)/len);
    f.face(0,2.24,0,len,8.56,plaster,'blank',[.42,.42,1,1]);
    f.box(0,6.44,0,len+.19,.275,.426,light);
    f.face(0,6.017,.04,len,.241,lip);
    const count=len>1.9?Math.max(1,Math.round(len/1.49)):0;
    for(let i=0;i<count;i++){
       const w=len/count,mid=(i+.5)*w-len/2;
       f.face(mid,3.93,.051,w*.533,3.323,edge);
       f.face(mid,3.99,.071,w*.471,3.163,dark);
       f.face(mid,4.151,.091,.058,3.112,plaster);
       f.face(mid,3.65,.102,w*.465,.083,edge);
    }
 }
 ring(6.46,10.63,6.89,8.84,'#ad9b88');
 ring(6.89,8.84,7.59,8.84,plaster);
 ring(7.59,8.87,7.91,6.36,light);
 // Long recessed flutes end in a short vaulted return. The difference
 // between the diameters at the two ends of the shaft is 18 inches.
 const shaft=(a,y,d)=>{
    const r=6.22-.2286*clamp((y-7.44)/42.8)-d;
    return polar(a,y,r);
 };
 const cuts=[[-.5,0],[-.391,0],[-.35,.071],[-.316,.163],[-.231,.252],[-.116,.297],[0,.32],
              [.116,.297],[.231,.252],[.316,.163],[.35,.071],[.391,0],[.5,0]];
 for(let flute=0;flute<16;flute++){
    const station=(u,h,d,fade)=>shaft((flute+u)*TAU/16,h,d*fade);
    const profile=[[7.63,.05,.54],[8.02,.872,.72],[8.55,1,.873],[9.41,1,.984],[47.96,1,1],[48.64,.664,.96],[49.06,.261,.789],[49.33,0,.614]];
    for(let k=0;k<profile.length-1;k++){
       const [a,p,d]=profile[k],[c,q,f]=profile[k+1];
       for(let j=0;j<cuts.length-1;j++){
          const [l,z]=cuts[j],[r,w]=cuts[j+1],u=1-.536*z,v=1-.536*w;
          b.quad(station(l,a,z,p),station(r,a,w,p),station(r,c,w,q),station(l,c,z,q),light,'blank',[u*d,v*d,v*f,u*f]);
       }
    }
 }
 ring(49.26,5.991,49.44,6.491,lip);
 ring(49.44,6.491,49.87,6.535,plaster);
 ring(49.87,6.53,50.26,6.744,light);
 ring(50.26,6.74,51.03,6.727,plaster);
 ring(51.03,6.73,51.04,4.966,edge);
 const vaults=[];
 // Extruded masonry and deep reveals leave the openings genuinely open.
 function gallery(count,radius,lower,rise,width,top,offset){
    const inside=radius-.866;
    for(let i=0;i<count;i++){
       const centre=(i+offset)*TAU/count,span=PI/count,half=width*.5/radius;
       const r=rise-width*.5;
       const point=(u,y,rad)=>polar(centre+u,y,rad);
       const pillar=(l,h,a,c)=>{
          b.quad(point(l,a,radius),point(h,a,radius),point(h,c,radius),point(l,c,radius),light,'blank',[.682,.682,.982,.982]);
          b.quad(point(h,a,inside),point(l,a,inside),point(l,c,inside),point(h,c,inside),lip);
       };
       for(let k=0;k<5;k++){
          const a=mix(half,span,k/5),e=mix(half,span,(k+1)/5);
          pillar(-e,-a,lower,top);pillar(a,e,lower,top);
       }
       for(let s of [-1,1]){
          const a=s*half;
          const vertices=[point(a,lower,radius),point(a,lower,inside),point(a,r,inside),point(a,r,radius)];
          if(s<0)vertices.reverse();
          b.quad(...vertices,edge,'blank',[.66,.56,.52,.84]);
       }
       for(let j=0;j<12;j++){
          const a=PI*j/12,c=PI*(j+1)/12;
          const l=-half*Math.cos(a),h=-half*Math.cos(c);
          const y0=r+width*.5*Math.sin(a),y1=r+width*.5*Math.sin(c);
          const p=point(l,y0,radius),q=point(h,y1,radius);
          b.quad(p,q,point(h,top,radius),point(l,top,radius),light,'blank',[.872,.872,1,1]);
          b.quad(point(h,y1,inside),point(l,y0,inside),point(l,top,inside),point(h,top,inside),lip);
          b.quad(q,p,point(l,y0,inside),point(h,y1,inside),edge,'blank',[.93,.93,.41,.41]);
       }
       vaults.push([centre,lower,rise]);
    }
 }
 gallery(8,6.727,51.027,58.99,3.322,59.62,0);
 // Rear wall of the elevator core below the open observation platform.
 ring(50.91,3.388,59.82,3.388,'#383742',24);
 ring(59.39,6.733,59.56,6.872,lip);
 ring(59.56,6.872,59.83,6.758,light);
 ring(59.83,6.73,59.85,.025,'#958575');
 gallery(16,6.73,59.83,63.596,1.734,64.21,.5);
 ring(64.09,6.739,64.227,6.842,lip);
 ring(64.227,6.842,64.49,6.837,plaster);
 ring(64.49,6.837,64.6176,6.837,light);
 ring(64.6176,6.837,64.6176,5.753,edge);
 // Vary the vertex normals continuously across the circular rim, while
 // leaving flat jambs, arch soffits and recessed edges sharply defined.
 for(let j=0;j<b.n.length;j+=3){
    const x=b.p[j]-X,y=b.p[j+1]-Y,z=b.p[j+2]-Z,r=Math.hypot(x,z);
    if(y<49.28||r<5.8)continue;
    const d=(b.n[j]*x+b.n[j+2]*z)/r;
    if(Math.abs(d)<.93)continue;
    b.n[j]=x/r*d;b.n[j+2]=z/r*d;
 }
 const shaftMesh=b.mesh(bayGroup,harbourMat,false,false);
 shaftMesh.name='Coit Tower · Pioneer Park';
 return {shaftMesh,vaults};
}
const coitLandmark=coitTower();

// Roof outlines use tenths of a metre relative to the observation tower.
// Cap the stepped roofs on three sides of the summit instead of carrying
// a box down through the streets below.
function telegraphHomes(){
 const r=rand(542912),foliage=new Batch(),batches=new Map();
 const [X,,Z]=pioneer.centre;
 const stucco=['#c9aaa0','#babdba','#cab899','#d8c7ac','#b8abab','#ece1d5','#afa995',
               '#b2b9b2','#ded3bb','#cca491','#cdc0a8','#9faaa4','#d7cbbf','#dbbba4'];
 const roofColours=['#85777a','#bbb4a8','#916757','#9d8984','#9c9792','#666870','#b3978e'];
 const mat=worldMaterial;
 let faces=0,spires=0;
 for(const [height,plan] of pioneer.homes){
    const points=[];
    let x=0,z=0,high=-99,low=120;
    for(let j=0;j<plan.length;j+=2){
       const a=X+plan[j]*.1,c=Z+plan[j+1]*.1;
       points.push([a,c]);x+=a;z+=c;
       const y=demAt(pioneerGrid,a,c);high=Math.max(high,y);low=Math.min(low,y);
    }
    x/=points.length;z/=points.length;
    const key=Math.floor(x/222)+' '+Math.floor(z/210);
    if(!batches.has(key))batches.set(key,new Batch());
    const b=batches.get(key);
    const h=height*.1,top=Math.max(high+3.24,demAt(pioneerGrid,x,z)+h);
    const storeys=Math.max(1,Math.round(h/3.14));
    const wall=choose(r,stucco),roof=choose(r,roofColours),trim=blend(wall,'#f7ead4',.612);
    b.roof(points,top,shade(roof,.838));
    for(let j=0;j<points.length;j++){
       const [x0,z0]=points[j],[x1,z1]=points[(j+1)%points.length];
       const w=Math.hypot(x1-x0,z1-z0);if(w<.105)continue;
       const nx=(x1-x0)/w,nz=(z1-z0)/w;
       const f=new Frame(b,[(x0+x1)*.5,top,(z0+z1)*.5],nx,nz);
       const base=top-low+3;
       const windows=w>2.7&&r()>.033;
       const tile=h>=34?'highrise':('far'+((Math.floor(r()*17)+j)%4));
       const cap=choose(r,[.134,.224,.311,.437]);
       f.face(0,-base*.5,0,w,base,shade(wall,.497));
       if(!windows)continue;
       faces++;
       const along=Math.max(1,Math.ceil(w/(h>=34?43:16.9)));
       const down=Math.max(1,Math.ceil(storeys/(h>=34?17:4)));
       const span=w/along,rise=Math.min(3.945*storeys,base-.18)/down;
       const uv=ART.boxes[tile],rows=h>=34?17:4;
       const right=mix(uv[0],uv[2],Math.min(1,Math.max(1,Math.round(span/3.12))/(h>=34?11:4)));
       for(let k=0;k<along;k++)for(let n=0;n<down;n++){
          const lo=mix(.43,.911,Math.pow(n/down,.625));
          const hi=mix(.43,1.013,Math.pow((n+1)/down,.656));
          const count=Math.min(rows,Math.ceil(storeys/down));
          const start=mix(uv[3],uv[1],count/rows);
          f.face((k+.5)*span-w*.5,-.16-(down-n-.5)*rise,.031,span,rise,
              wall,[uv[0],start,right,uv[3]],[lo,lo,hi,hi]);
       }
       // A pale coping catches low light; its underside is a thin dark line.
       f.face(0,-cap*.32-.222,.088,w,.134,'#786962');
       f.face(0,.034,.138,w+.08,cap,trim);
       f.top(0,cap*.48+.041,-.06,w+.08,.44,trim);
    }
    if(h>7&&r()<.436){
       const c=new Frame(b,[x,top,z]),height=Math.min(2.84,.76+r()*1.875);
       const width=1.136+r()*1.717;
       c.box(0,height*.5,0,width,height,width*1.28,shade(wall,.737));
       c.box(0,height,0,width+.21,.166,width*1.28+.233,shade(roof,1.1));
       if(r()>.572)c.box(.143,height+.58,.04,.33,1.11,.389,'#795b51');
       spires++;
    }
 }
 const plots=[];
 for(const [key,b] of batches){
    const m=b.mesh(bayGroup,mat,false,false);
    m.name='North Beach · '+key;plots.push(m);
 }
 for(const [x,z,h] of pioneer.trees){
    const y=demAt(pioneerGrid,x,z);
    const tile=Math.floor(r()*8),angle=r()*PI;
    const colour=blend('#d8ccac','#fcf2ed',r()).map(c=>c*1.17);
    const width=h*(.613+r()*.716);
    for(let j=0;j<2;j++)
       treeSilhouette(foliage,x,y-.968,z,width,h+.966,tile,angle+j*1.56,colour);
 }
 const gardens=foliage.mesh(bayGroup,cragCanopy,false,false);
 gardens.name='Telegraph Hill · Pioneer Park & gardens';
 return {plots,faces,spires,gardens};
}
const pioneerHomes=telegraphHomes();

surfaceBeyond();
