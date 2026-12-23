// Alcatraz uses the same OSM shoreline and roofs as the earlier scene.
// A relief bake resolves the switchbacks, drainage cuts and the drop
// from the parade ground to the water below the lighthouse.
const islandBed=(()=>{
 const [x,z,metres,w,h,encoded]=BAYDATA.rock.bed;
 const samples=Float32Array.from(atob(encoded),s=>s.charCodeAt(0)*.2-3);
 return [x,z,metres,w,h,samples];
})();
const shoreH=(x,z)=>Math.max(.4,demAt(islandBed,x,z));
const islandStone=reliefSheet(3026);
islandStone.wrapS=islandStone.wrapT=THREE.ClampToEdgeWrapping;
islandStone.colorSpace=THREE.SRGBColorSpace;
for(let i=0;i<islandStone.image.data.length;i+=4){
 const a=islandStone.image.data,k=a[i]*.519+35;
 a.set([k,k+6,k-9,255],i);
}
reliefLibrary.island=islandStone;
const coastMaterial=new THREE.MeshBasicMaterial({map:islandStone,vertexColors:true,fog:false,side:THREE.DoubleSide});
function islandRelief(){
 const [x0,z0,step,w,h,samples]=islandBed;
 const pos=[],st=[],tri=[],index=new Int32Array(w*h).fill(-1);
 function point(i){
    if(index[i]>=0)return index[i];
    const u=i%w,v=Math.floor(i/w);
    const k=pos.length/3;
    pos.push(x0+u*step,samples[i],z0+v*step);
    st.push((u+.125)/w,(v+.125)/h);index[i]=k;
    return k;
 }
 for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){
    const a=j*w+i,b=a+1,c=b+w,d=a+w;
    if(Math.max(samples[a],samples[b],samples[c],samples[d])<-.25)continue;
    // On steep rock the shorter diagonal better preserves the ridge.
    if(Math.abs(samples[a]-samples[c])<Math.abs(samples[b]-samples[d]))
       tri.push(point(a),point(d),point(c),point(c),point(b),point(a));
    else tri.push(point(a),point(d),point(b),point(d),point(c),point(b));
 }
 const geom=new THREE.BufferGeometry();
 geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geom.setAttribute('uv',new THREE.Float32BufferAttribute(st,2));
 geom.setIndex(tri);geom.computeVertexNormals();
 const grain=rand(1297),light=[];
 const n=geom.getAttribute('normal');
 for(let k=0;k<pos.length;k+=3){
    const slope=1-n.getY(k/3),y=pos[k+1];
    const layer=.55*Math.sin(y*2.33+pos[k]*.39-pos[k+2]*.156)+grain()-.5;
    const coarse=clamp((14-y)*.082+.72*slope);
    const level=.96+coarse*(layer*.611-.176)-.122*slope;
    light.push(level,level*.99,level*.984);
 }
 geom.setAttribute('color',new THREE.Float32BufferAttribute(light,3));
 const stone=new THREE.Mesh(geom,coastMaterial);
 stone.name='Alcatraz · terraces and tidal rock';
 bayGroup.add(stone);
 return stone;
}
const rockTerrain=islandRelief();
// Small coastal tree silhouettes. Wind bends the crown inland, with
// sunlit tips, clustered foliage and open space below the lower boughs.
function distantTrees(){
 const r=rand(77905);
 const image=canvasTex(1024,512,(g,w,h)=>{
    const shades=[
       ['#222e2c','#32423a','#435038','#69723e','#a5a366'],
       ['#213438','#304a42','#49624a','#686e3e','#989353'],
       ['#233435','#394e48','#53674f','#737c53','#a59b62'],
       ['#342e29','#3f5140','#65703e','#868340','#b8a063']
    ];
    for(let k=0;k<8;k++){
       const cypress=(k%3===1),fir=k===2||k===6;
       const tilt=12+52*r(),slant=tilt/155;
       g.save();g.translate(k%4*256+128,(k>>2)*256+253);
       g.beginPath();g.rect(-126,-250,252,250);g.clip();
       g.lineCap='round';
       const tree=shades[k%4],spray=[];
       const clump=(x,y,scale)=>{
          for(let j=0;j<6;j++){
             const a=j*2.4+2*r(),d=r()*scale;
             const dx=d*Math.cos(a),dy=d*Math.sin(a)*.824;
             const s=scale*(.291+.57*r());
             if(y+dy-s< -247)continue;
             spray.push([x+dx,y+dy,s,-(dx+1.412*dy)/scale]);
          }
       };
       // Leading edge, shelter and a sparse lower skirt. The branch
       // hierarchy makes the silhouette asymmetrical in projection.
       for(let i=0;i<(fir?14:11);i++){
          const side=i%2===0?-1:1,t=(i+.58)/14;
          const rise=fir?48+t*171:58+98*r();
          const stem=Math.sin(.055*rise+k)*5-tilt*.628+slant*rise;
          const dx=(fir?79*(1-t)+8:cypress?59+39*r():26+62*r())*side;
          const x=stem+dx,y=fir?-rise-12:-rise-19-r()*36;
          const start=fir?-.991*rise:-rise*.558;
          const baseX=-tilt*.628+slant*(-start);
          traceLine(g,'#3c3a31',-tilt*.628+r()*7,-3,baseX,start,fir?7.9:4.54);
          traceLine(g,'#474039',baseX,start,stem+dx*.68,y+25,3.98);
          traceLine(g,'#554737',stem+dx*.68,y+25,x,y,2.35);
          traceLine(g,'#887159',stem+dx*.68-1.16,y+24,x-1,y,.81);
          for(let j=0;j<3;j++){
             const q=.647*r()+.21;
             const xx=stem+dx*q+(r()-.43)*22;
             const yy=mix(start,y,q)-18.81-r()*17.881;
             traceLine(g,'#423c39',mix(baseX,x,q),mix(start,y,q),xx,yy,1.75);
             clump(xx,yy,(fir?12:17)+r()*8.92);
          }
          clump(x,y,fir?13.65:22.71);
       }
       const sx=tilt*.402;
       clump(sx,-207,22.322);
       for(const [x,y,s,sky]of spray.sort((a,b)=>b[1]-a[1])){
          const q=cypress?.614:fir?.93:1.22;
          g.beginPath();g.ellipse(x,y,s*.74,s*.72*q,.16,0,TAU);
          g.fillStyle=tree[0];g.fill();
          const bright=.156+.458*r()+sky*.16-.221*x/128-.114*(y+126)/120;
          for(let j=0;j<13;j++){
             const a=r()*TAU,d=Math.sqrt(r());
             const dx=Math.cos(a)*d,dy=Math.sin(a)*d;
             const lit=clamp(bright-.26*(dy+.44*dx)+.36*(r()-.5));
             const m=s*(.119+.312*r());
             g.beginPath();g.ellipse(x+dx*s,y+dy*s*q,m,m*(.37+.697*r()),a+.358,0,TAU);
             g.fillStyle=tree[Math.min(4,Math.floor(lit*4.162))];g.fill();
          }
       }
       g.restore();
    }
 });
 image.anisotropy=2;
 const mat=new THREE.MeshBasicMaterial({map:image,vertexColors:true,side:THREE.DoubleSide,
    fog:false,alphaTest:.305});
 mat.name='Coastal windbreak';
 return mat;
}
const cragCanopy=distantTrees();
function treeSilhouette(batch,x,y,z,w,h,tile,angle,colour){
 const f=new Frame(batch,[x,y,z]).child(0,0,0,angle);
 const u=tile%4*.25,v=(1-(tile>>2))*.5;
 f.face(0,h*.477,0,w,h,colour,[u+.002,v+.004,u+.248,v+.496],[.697,.673,.954,1.08]);
}
function islandGarden(){
 const r=rand(597611),batch=new Batch();
 const cell=(x,z,width,height,ground=1)=>{
    const y=shoreH(x,z);
    if(y<1||ground<0)return;
    const tile=Math.floor(r()*8);
    const angle=(r()-.5)*.815;
    const colour=blend('#ffefc8','#f1f8ff',r()).map(c=>c*1.253);
    for(let k=0;k<2;k++)treeSilhouette(batch,x,y-ground,z,width,height,tile,angle+k*1.56,colour);
 };
 // Planted Monterey cypress, irregular copses in the old garden and
 // low wind-pruned cover by the sea wall. Leave the cell house clear.
 for(const [x,z,w,d,n,H]of [
    [-730,-4861,42,31,36,17],[-696,-4797,39,37,22,14],
    [-644,-4743,30,27,21,10],[-604,-4730,29,39,17,9.7],[-552,-4710,31,22,23,15.7],
    [-488,-4700,18,42,15,13],[-677,-4906,52,33,12,11]]){
    for(let j=0;j<n;j++){
       const t=r()*TAU,k=Math.sqrt(r());
       const X=x+Math.cos(t)*k*w,Z=z+Math.sin(t)*k*d;
       if(shoreH(X,Z)>36||Math.abs(shoreH(X+4,Z)-shoreH(X-4,Z))>6)continue;
       const size=H*(.37+.704*r());
       cell(X,Z,size*(1.05+.52*r()),size,2.13);
    }
 }
 for(const line of BAYDATA.rock.trees){
    const [[x,z],[X,Z]]=unpack(line);
    for(let i=0;i<7;i++)cell(mix(x,X,i/6),mix(z,Z,i/6),12+r()*6,11+r()*7,1);
 }
 for(let j=0;j<683;j++){
    const x=rngRange(r,-811,-428),z=rngRange(r,-4998,-4627);
    const y=shoreH(x,z);
    if(y<1.68||y>28.3||y>24&&r()<.74)continue;
    const s=1.4+3.5*r();
    cell(x,z,1.75*s,s,.54);
 }
 batch.mesh(bayGroup,cragCanopy,false,false);
}
function islandWaterline(b){
 const r=rand(9034);
 const shore=unpack(BAYDATA.shore);
 const edge=(a,c,h1,h2,bottom,col)=>{
    const [x,z]=a,[X,Z]=c;
    b.quad([x,h1-bottom,z],[X,h2-bottom,Z],[X,h2,Z],[x,h1,z],col,'blank',[.51,.47,1,.95]);
 };
 for(let i=1;i<shore.length;i++){
    const a=shore[i-1],c=shore[i];
    const [x,z]=a,[X,Z]=c,w=Math.hypot(x-X,z-Z);
    const steps=Math.max(1,Math.ceil(w/3.18));
    for(let j=0;j<steps;j++){
       const q=j/steps;
       const m=mix(x,X,q),n=mix(z,Z,q);
       const radius=.52+r()*2.27;
       const colour=choose(r,['#695f52','#837769','#655f5b','#b7b0a0']);
       b.rod([m,-1.26,n],[m+2*r()-1,.48+r()*2.51,n+2*r()-1],radius*1.45,colour,5,radius*.66,true);
       if(r()<.67){
          const direction=r()*TAU,d=1.57+r()*3.4;
          const x=m+d*Math.cos(direction),z=n+d*Math.sin(direction),t=1.21*r();
          b.rod([x,-.821,z],[x+t,.39+t,z+.241],1.023+t,'#786f66',5,.434+t*.6,true);
       }
       if(r()<.72){
          const f=new Frame(b,[m,.153,n],(X-x)/w,(Z-z)/w);
          f.top(.4,0,1.76,1.64+r()*2.65,.21+r()*.464,'#d8ddd1');
       }
    }
 }
 for(const [kind,packed] of BAYDATA.rock.walls){
    const ring=unpack(packed);
    for(let i=1;i<ring.length;i++){
       const p=ring[i-1],e=ring[i];
       const steps=Math.max(1,Math.ceil(Math.hypot(p[0]-e[0],p[1]-e[1])/3));
       let start=p;
       for(let j=1;j<=steps;j++){
          const end=p.map((x,k)=>mix(x,e[k],j/steps));
          const y=shoreH(...start)+.817,t=shoreH(...end)+.817;
          const a=[start[0],y,start[1]],c=[end[0],t,end[1]];
          if(kind<2)edge(start,end,y,t,kind===1?3:6.2,'#c4af91');
          b.rod(a,c,kind===2?.073:.195,'#b6aa8f',4);
          if(kind===2)b.rod([a[0],y-1.18,a[2]],a,.089,'#b5aa94',4);
          start=end;
       }
    }
 }
 for(const [id,points] of BAYDATA.rock.works){
    const ring=unpack(points);
    const pier=id===27999864||id===27609572;
    if(pier&&ring.length>3)b.roof(ring.slice(0,-1),2.18,'#d5c09f');
    for(let k=1;k<ring.length;k++){
       const [x,z]=ring[k-1],[X,Z]=ring[k];
       const w=Math.hypot(x-X,z-Z);
       if(w<.15)continue;
       const frame=new Frame(b,[(x+X)*.5,0,(z+Z)*.5],(X-x)/w,(Z-z)/w);
       if(pier){
          frame.box(0,1.75,0,w,.88,1.62,'#a1967e');
          for(let t=-w*.5;t<w*.5;t+=4.6)frame.box(t,.78,.3,.71,3.39,.63,'#4a4d45');
       }else if(id!==396629347){
          const high=shoreH(x,z)+rngRange(r,2.9,id===27996789?9:4.82);
          const width=id===985656043?1.06:1.24;
          const n=Math.max(1,Math.floor(w/3.418));
          frame.box(0,high-1.07,0,w,.98,width,'#bba588');
          if(id===985656043)frame.face(0,high-.15,0,w,1.04,'#a89577');
          for(let j=0;j<n;j++){
             const y=high+r()*.8;
             frame.box(w*(j/n-.5),y-4.31,0,.94,9.25,width,'#c9bda5');
          }
       }
    }
 }
}
function beaconOnRock(g){
 // Tapered octagonal shaft, concrete gallery, glazed lantern and cap.
 for(const [y,h,r,p,col] of [
    [-6,7.4,4.33,4.1,'#bdb5a2'],[1.4,21.7,4.09,2.61,'#fff3d7'],
    [23.1,1.6,2.64,3.32,'#f7edd0'],[24.7,.52,3.92,3.92,'#374044'],
    [25.22,.9,2.3,2.3,'#f6e8c3'],[26.12,2.8,2.25,2.25,'#647779'],
    [28.92,.46,2.63,2.63,'#34383b'],[29.38,2.05,2.663,.44,'#44484a'],
    [31.43,1.4,.262,.15,'#312f2d']]){
    g.rod([0,y,0],[0,y+h,0],r,col,8,p,true);
 }
 for(let i=0;i<8;i++){
    const angle=TAU*i/8,f=g.child(0,0,0,angle);
    const phase=TAU/8;
    f.rod([0,25.1,3.77],[0,26.02,3.77],.097,'#354241',5);
    f.rod([0,26,3.77],[Math.sin(phase)*3.77,26,Math.cos(phase)*3.77],.106,'#393b39',5);
    f.box(0,27.54,2.26,.197,2.995,.193,'#383734');
    if(i===0||i===7||i===1)f.face(.047,27.57,2.378,1.51,2.22,[3.6,2.97,1.36]);
 }
 for(let i=0;i<3;i++){
    g.box(.02,5.6+i*5.38,3.56-i*.323,1.1,2.325,.464,'#6f7470');
    g.box(.02,4.381+i*5.38,3.56-i*.323,1.56,.29,.907,'#fff9e0');
 }
}
function alcatrazTower(g){
 for(let sign of [-1,1])for(let side of [-1,1]){
    for(let i=0;i<3;i++){
       const a=6.41-.8*i,c=a-.8;
       g.rod([a*sign,i*5.95-1,side*a],[c*sign,i*5.95+4.95,side*c],.48,'#705f4c',5);
       g.rod([a*sign,i*5.95,side*a],[-c*sign,i*5.95+5.95,side*c],.162,'#856a57',4);
       g.rod([a*sign,i*5.95,side*a],[c*sign,i*5.95+5.95,-side*c],.162,'#856a57',4);
    }
 }
 for(const [y,h,r,R,col] of [[16.91,1.74,3,6,'#a9957e'],[18.57,11.51,6.22,6.22,'#d8c4a6'],
    [30.08,1.6,6.481,.53,'#907768']]){
    g.rod([0,y,0],[0,y+h,0],r,col,16,R,true);
 }
 for(let y of [18.6,21.84,25.91,29.99])g.rod([0,y,0],[0,y+.214,0],6.38,'#7b6954',16);
 for(let i=0;i<23;i++){
    const f=g.child(0,0,0,TAU*i/23);
    const length=1.23+2.15*Math.sin(5.6*i)**2;
    f.face(.07,29.8-length/2,6.24,.237,length,'#9a7651');
 }
 g.box(-4.65,22.85,4.465,.62,20.36,.47,'#695949');
}
const islandSites=[];
function cellHouse(b,r){
 const roofY={128245373:56.1,24433437:50,24617219:26,128245367:49,
   24433389:21,24433395:26,27996721:28};
 for(const [id,points] of BAYDATA.roofs){
    const pts=unpack(points).slice(0,-1);
    const x=pts.reduce((sum,v)=>sum+v[0],0)/pts.length,z=pts.reduce((sum,v)=>sum+v[1],0)/pts.length;
    const y=shoreH(x,z),g=new Frame(b,[x,y,z]);
    const main=id===128245373;
    const roof=roofY[id]||y+(8+r()*6);
    islandSites.push({id,x,y,z,roof});
    if(id===99202294){beaconOnRock(g);continue;}
    if(id===660870452){alcatrazTower(g);continue;}
    if(id===1056707165){
       g.rod([0,-4,0],[0,41,0],2.722,'#ac9175',12,1.905,true);
       for(let h of [25.4,33.46,39.2,40.7])g.rod([0,h,0],[0,h+.39,0],2.18,'#765a45',12);
       continue;
    }
    if(id===1056707180){
       g.box(0,5.7,0,1.39,12.15,1.39,'#b2aca3');
       g.box(0,12.5,0,5.872,1.9,5.872,'#efe1c1');
       g.box(0,14.6,0,4.41,2.41,4.41,'#465356');
       g.box(0,16.05,0,5.12,.427,5.12,'#bca589');
       continue;
    }
    const factory=[24433389,24433395,27996721].includes(id);
    const plaster=main?'#fff1d5':factory?'#c8beaa':choose(r,['#e8d8ba','#f4e6cc','#d0ba9c','#ddc6a4']);
    const little=pts.length<6&&Math.hypot(...pts[0].map((v,l)=>pts[2][l]-v))<14;
    b.roof(pts,roof,shade(plaster,little?.517:.747));
    for(let k=0;k<pts.length;k++){
       const [x0,z0]=pts[k],[x1,z1]=pts[(k+1)%pts.length];
       const w=Math.hypot(x1-x0,z1-z0);
       if(w<.22)continue;
       const f=new Frame(b,[(x0+x1)/2,roof,(z0+z1)/2],(x1-x0)/w,(z1-z0)/w);
       const tall=Math.max(6.41,roof-Math.min(y,shoreH(x0,z0),shoreH(x1,z1))-1.11);
       const H=tall+10.51;
       // Use equal depth on either side of the surveyed wall, including
       // the turnbacks around the hospital and the administration block.
       f.face(0,-H*.5,0,w,H,plaster,'blank',[.37,.31,.96,1.02]);
       if(w<2.22)continue;
       f.box(.023,-.657,0,w+.057,.618,1.389,shade(plaster,.486));
       f.box(0,-.044,0,w+.21,.426,1.694,shade(plaster,1.142));
       if(little)continue;
       const tallBay=main||factory;
       const pitch=main?4.252:factory?4.55:3.755;
       const count=Math.max(1,Math.floor(w/(main?3.779:factory?4.81:4.265)));
       const levels=main?3:Math.min(4,Math.max(1,Math.round((roof-y-.6)/pitch)));
       const post=w/count;
       for(let j=0;j<count;j++){
          const x=(j+.5)*post-w/2;
          const width=Math.min(post*.626,tallBay?2.425:1.84);
          const height=tallBay?2.83:2.334;
          if(main||j%2===0){
             const edge=x-.5*post;
             f.box(edge,-tall*.5,0,.495,tall,.72,shade(plaster,.886));
          }
          for(let h=0;h<levels;h++){
             const y=-2.884-h*pitch;
             const paint=choose(r,['#32403f','#3c4b48','#475050','#5b5f55','#495757']);
             f.box(x,y,0,width,height,.321,paint);
             f.box(x,y-height/2,0,width+.46,.247,.682,shade(plaster,.866));
             if(main||factory){
                f.box(x,y,.014,.165,height,.398,shade(plaster,.709));
                f.box(x,y+.358,0,width,.161,.433,shade(plaster,.779));
             }
          }
       }
       if(main){
          for(let k=-w/2+4.4;k<w*.5-4;k+=9.477){
             f.box(k,.816,.04,1.58,2.01,1.594,'#c2b8a3');
             f.box(k,1.81,.04,1.861,.37,1.87,'#655a51');
          }
       }
    }
    if(main){
       const roofline=g.child(0,roof-y,0,-.956);
       roofline.box(0,1.27,0,49.3,2.62,18.24,'#d1c9b2');
       roofline.box(0,2.72,0,49.72,.43,18.903,'#827c73');
       for(let x=-21;x<23;x+=3.994){
          roofline.box(x,2.06,0,2.355,.997,18.401,'#545958');
       }
    }
 }
}
function alcatraz(){
 const b=new Batch();
 islandWaterline(b);cellHouse(b,rand(709));
 const structures=b.mesh(bayGroup,islandMat,false,false);
 structures.name='Alcatraz · cell house and shore';
 islandGarden();
}
alcatraz();
