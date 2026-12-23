// All of the leaves are drawn from seed. Alpha cutouts have full depth writes, including
// in the light pass, so a crown can shade itself, the cab and the street below.
function paintCanopy(){
 const c=document.createElement('canvas');c.width=2688;c.height=2016;
 const g=c.getContext('2d',{willReadFrequently:true}),boxes={};
 const r=rand(10436);g.scale(1.3125,1.3125);
 function blade(x,y,a,m,w,c){
   const dx=Math.cos(a),dy=Math.sin(a),ex=x+dx*m,ey=y+dy*m;
   const mx=x+dx*m*.51,my=y+dy*m*.51;
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(mx-w*dy,my+w*dx,ex,ey);g.quadraticCurveTo(mx+w*dy,my-w*dx,x,y);
   g.fillStyle=c;g.fill();
 }
 for(let k=0;k<12;k++){
   const x=k%4*512,y=(k>>2)*512;
   g.save();g.translate(x,y);g.beginPath();g.rect(4,4,504,504);g.clip();
   boxes['spray'+k]=[(x+2)/2048,1-(y+510)/1536,(x+510)/2048,1-(y+2)/1536];
   if(k===4){
     // A hydrangea head made of separate florets. The lower cups are in shade.
     const dots=[];
     for(let h=0;h<142;h++){
        const t=h*2.39996,d=188*Math.sqrt((h+.12)/142);
        dots.push([256+d*Math.sin(t),241+d*.737*Math.cos(t),d,t]);
     }
     dots.sort((a,b)=>b[2]-a[2]);
     for(const [x,y,d,t]of dots){
       const tone=Math.round(233-84*(d/187)+r()*36+(264-y)*.16);
       for(let j=0;j<4;j++){
          const k=Math.min(255,tone+j*8);
          blade(x,y,t+j*PI*.5,22+r()*12,18+r()*12,'rgb('+k+','+k+','+(k-6)+')');
       }
       g.fillStyle='#fff6d0';g.beginPath();g.arc(x,y,5.25,0,TAU);g.fill();
     }
   }else if(k===5){
     // A palm frond has a broad centre rib and two drooping combs.
     for(let i=0;i<4;i++){
        traceLine(g,'#b4ad7b',256-i,474,255-i,29,6-i);
     }
     for(let j=0;j<70;j++){
        const t=j/70,y=474-428*t;
        for(let sign of [-1,1]){
           const size=(45+92*Math.sin(t*PI)+22*r())*(1-.3*t);
           blade(256,y,-PI*.5+sign*(.69+Math.sin(t*PI)*.52+r()*.2),size,7+r()*11,r()>.5?'#f5f8cd':'#c2cec8');
        }
     }
   }else{
     if(k>=8)bough(g,k-8);else if(k>=6)fringeLeaves(g,k===7);else leafFan(g,k);
   }
   g.restore();
 }
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=2;
 return {map,boxes};
}
const sprouts=paintCanopy();
const leafMaterial=softenDistant(new THREE.MeshLambertMaterial({
 vertexColors:true,side:THREE.DoubleSide,map:sprouts.map,alphaTest:.256
}));
leafMaterial.shadowSide=THREE.DoubleSide;
// Light through leaves. Give the surface a gentle upward-facing bias and
// reserve a little warm transmission for the silhouette on the sunny side.
const leafAir=leafMaterial.onBeforeCompile;
leafMaterial.customProgramCacheKey=()=> 'backlit leaves';
leafMaterial.onBeforeCompile=shader=>{
   leafAir(shader);
   shader.uniforms.directionOfSun=skyU.sun;
   shader.uniforms.greyDay=skyU.grey;
   shader.fragmentShader='uniform vec3 directionOfSun;uniform float greyDay;\n'+shader.fragmentShader
     .replace('#include <normal_fragment_begin>',`
     #include <normal_fragment_begin>
     // Crown normals represent the light response of a spray of leaves.
     // The reverse side of the paper strip sees the same light field.
     normal=normalize(normal*faceDirection+mat3(viewMatrix)*vec3(0.,.119,0.));`)
     .replace('#include <opaque_fragment>',`
     float through=pow(max(0.,dot(-normalize(vViewPosition),mat3(viewMatrix)*directionOfSun)),4.);
     float glitter=.5+.5*max(dot(normal,vec3(.26,-.815,-.445)),0.);
     outgoingLight+=diffuseColor.rgb*(.076+vec3(.754,.468,.201)*through*glitter*(1.-greyDay)*.726);
     #include <opaque_fragment>`);
};
const trunks=[],groves=new Map();
// Accumulate local skylight over the whole tree. A card tilted edge-on
// to the cab must not appear as a black strip through a brighter bough.
function shapeLeaves(b,base,pt,h,w,pine){
 const [x,y,z]=pt,cy=y+(pine?.635:.678)*h;
 for(let i=base;i<b.p.length;i+=3){
    const u=(b.p[i]-x)/w,v=(b.p[i+1]-cy)/(.334*h),d=(b.p[i+2]-z)/w;
    const nx=u+.247*b.n[i],ny=.495+.718*v+.167*Math.abs(b.n[i+1]),nz=d+.247*b.n[i+2];
    const kg=1/(Math.hypot(nx,ny,nz)||1);
    b.n[i]=nx*kg;b.n[i+1]=ny*kg;b.n[i+2]=nz*kg;
    const envelope=Math.sqrt(u*u+v*v+d*d);
    const exposure=.611+.457*smooth((envelope-.176)/1.04)+.163*v;
    const t=clamp(1.142*exposure,.633,1.238);
    b.c[i]*=t*1.119;b.c[i+1]*=t*.943;b.c[i+2]*=.245+t*1.183;
 }
}
const foliagePalette=['#6f883f','#688052','#557353','#888d4e','#6d8545','#53774b','#71834b','#667854','#868d44','#647f46'];
function groveAt(x,z){
 const key=(Math.floor(x/100)+50)*100+Math.floor(z/100);
 let grove=groves.get(key);
 if(!grove)groves.set(key,grove={branch:new Batch(),skin:new Batch(),spray:new Batch(sprouts)});
 return grove;
}
function cluster(f,r,x,y,z,w,h,col,th,tile,rad=.1){
 const g=f.child(x,y,z,th);
 const tilt=(r()-.5)*h*.612,twist=(r()-.5)*w*.24;
 const a=g.at(-w*.5+twist,-h*.5+rad,tilt),b=g.at(w*.5+twist,-h*.5-rad,tilt),
       c=g.at(w*.5-twist,h*.5-rad,-tilt),d=g.at(-w*.5-twist,h*.5+rad,-tilt);
 const key=tile||'spray'+Math.floor(r()*4);
 if(w>6.8||w<1.06&&key!=='spray4'){
    g.b.quad(a,b,c,d,col,key,[.49,.55,1.32,1.68]);return;
 }
 // A domed cluster never degenerates into a hairline as we pass it.
 // Five shared vertices keep this at four triangles per individual branch tip.
 const geo=g.b,start=geo.p.length/3,uv=sprouts.boxes[key];
 const n=faceNormal(a,b,c),k=color3(col);
 const v=(p,u,v,brightness)=>{
    const x0=n[0]+(p[0]-g.origin[0])/w*.832;
    const y0=n[1]+(p[1]-g.origin[1])/h*.774;
    const z0=n[2]+(p[2]-g.origin[2])/w*.832;
    const il=1/Math.hypot(x0,y0,z0);
    geo.vertex(p,[x0*il,y0*il,z0*il],k,mix(uv[0],uv[2],u),mix(uv[1],uv[3],v),brightness);
 };
 v(a,0,0,.6);v(b,1,0,.63);v(c,1,1,1.26);v(d,0,1,1.53);
 v(g.at(0,h*.03,w*.186),.5,.5,.977);
 for(let q=0;q<4;q++)geo.i.push(start+q,start+(q+1)%4,start+4);
}
// A low branch cannot hang into either car's running space. Train the low
// growth outwards on the street side, keeping the full crown above the wire.
// Use the root's side for every tip so a wide branch never changes sides.
function trimForRails(pt,b,start){
 const [x,,z]=pt;
 const station=nearestStation(x,z);
 if(station<2||station>MAP.turn-10)return;
 const crest=station>=ST.Lombard-15&&station<=ST.Chestnut+46;
 const p=P(station);
 if((p.x-x)**2+(p.z-z)**2>144)return;
 const sign=(x-p.x)*Math.cos(p.th)-(z-p.z)*Math.sin(p.th)<0?-1:1;
 const pos=b.p;
 for(let j=start;j<pos.length;j+=3){
    const s=nearestStation(pos[j],pos[j+2]),at=P(s);
    const h=pos[j+1]-at.y;
    if(h>8.45&&!crest)continue;
    const co=Math.cos(at.th),sn=-Math.sin(at.th);
    const o=(pos[j]-at.x)*co+(pos[j+2]-at.z)*sn;
    const far=sign===1?0:s<ST.Washington+7||s>=ST.Hyde+8?otherSlot(s)??-3.32:
       s>ST.Jackson+6&&s<ST.Mason-4?-1.07:0;
    const clear=3.34+Math.abs(far);
    const move=Math.max(0,clear-sign*o)*sign*(1-smooth((h-6.22)/2.23));
    let prune=0;
    if(crest&&sign>0){
       // The east row on this block has been trained along the curb.
       // Retain a crown on both sides, tapering it towards the kerb.
       const near=smooth((43-(station-ST.Lombard))/12);
       const shift=6.51-o;
       const reach=smooth((h-2.18)/2.64);
       const east=shift*(.302+.241*near)+.164;
       const top=Math.max(0,h-1.736-o*1.205);
       const tip=top*top/(top+1.21);
       prune=reach*(east+tip*(.389-.289*near));
       pos[j+1]-=reach*(tip*(.146-.064*near)+top*.013);
    }
    pos[j]+=co*(move+prune);pos[j+2]+=sn*(move+prune);
 }
}
function treeAt(pt,H,seed,style='fig',size=1){
 const [x,y,z]=pt;
 const {branch,skin,spray}=groveAt(x,z),r=rand(seed),plant=new Frame(branch,pt),leaves=new Frame(spray,pt);
 const limbStart=branch.p.length,crownStart=spray.p.length;
 const sapling=style==='small',palm=style==='palm',pine=style==='cypress';
 const bark=choose(r,['#776153','#665646','#736552','#58473f','#816951','#756852']),dark=shade(bark,.7);
 const color=choose(r,foliagePalette);
 const W=H*(palm?.23:sapling?.265:pine?.209:.324)*size;
 const trunk=palm?.173:sapling?.095:H*(.018+r()*.009),u=(r()-.5)*.44,v=(r()-.5)*.3;
 const base=[u,H*(palm?.775:pine?.268:.243+.109*r()),v];
 const bend=palm?0:trunk*(pine?.483:.817);
 const fork=[u*.353+Math.sin(seed)*bend,H*.176,v*.562+Math.cos(seed)*bend];
 trunks.push([x,y,z,trunk]);
 const barkStart=skin.p.length;
 stemSection(skin,pt,fork,base,trunk,seed,palm);
 if(palm){
   const end=[u*1.7,H-.54,v*1.7];
   forkLimb(skin,pt,base,[u*1.35,mix(base[1],end[1],.5),v*1.25],end,[trunk*.86,trunk*.94,trunk*1.26],.937,10);
   for(let i=0;i<29;i++){
     const angle=i*2.4,s=Math.cos(angle),c=Math.sin(angle),a=i/29;
     const radius=(1.88+a*.89)*(H/8);
     const dy=(1-a)*3.6-1.68;
     const mid=[end[0]+s*radius*.5,end[1]+.61+dy*.55,end[2]+c*radius*.5];
     const tip=[end[0]+s*radius,end[1]+dy-(a>.64?.86:0),end[2]+c*radius];
     plant.rod(end,mid,.053,'#71723e',4,.024);
     const edge=(p,k)=>leaves.at(p[0]+c*k,p[1],p[2]-s*k);
     const uv=sprouts.boxes.spray5,ch=choose(r,foliagePalette);
     const midV=mix(uv[1],uv[3],.55);
     spray.quad(edge(end,-.51),edge(end,.51),edge(mid,1.1),edge(mid,-1.1),ch,[uv[0],uv[1],uv[2],midV],[.4,.64,1.21,1.43]);
     spray.quad(edge(mid,-1.1),edge(mid,1.1),edge(tip,1.02),edge(tip,-1.02),ch,[uv[0],midV,uv[2],uv[3]],[1.43,1.21,.79,.99]);
   }
   trimForRails(pt,branch,limbStart);trimForRails(pt,skin,barkStart);trimForRails(pt,spray,crownStart);
   return;
 }
 canopyTree(pt,H,W,style,skin,plant,leaves,r,trunk,base,color,dark);
 shapeLeaves(spray,crownStart,pt,H,W,pine);
 trimForRails(pt,branch,limbStart);trimForRails(pt,skin,barkStart);trimForRails(pt,spray,crownStart);
}

// The base of this card is a real wood endpoint. Aim it along the last
// section of the branch, then fold it forward so the back side still reads
// when the car passes beneath. It shares UVs with the sun and shadow passes.
function leafShoot(f,x,y,z,angle,slope,length,width,color,key,curl){
 const right=[Math.sin(angle),0,-Math.cos(angle)];
 const si=Math.sin(slope),co=Math.cos(slope),ca=Math.cos(angle),sa=Math.sin(angle);
 const start=f.b.p.length/3;
 const box=sprouts.boxes[key];
 const k=color3(color);
 function corner(u,v,h,l){
    const a=(u-.5)*width,t=(v-.09)*length;
    const d=t*co-h*si;
    const at=f.at(x+ca*d+a*right[0],y+t*si+h*co,z+sa*d+a*right[2]);
    const ny=co+.18+v*.25;
    const cx=-si*ca+right[0]*(u-.5)*.77+ca*(v-.5)*.22;
    const cz=-si*sa+right[2]*(u-.5)*.77+sa*(v-.5)*.22;
    const il=1/Math.hypot(cx,ny,cz);
    f.b.vertex(at,[il*cx,il*ny,il*cz],k,mix(box[0],box[2],u),mix(box[1],box[3],v),l);
 }
 corner(0,0,.056*length,.68);corner(1,0,-.052*length,.69);
 corner(1,1,curl*length,1.12);corner(0,1,-curl*length,1.42);
 corner(.5,.494,.109*length,.937);
 for(let i=0;i<4;i++)f.b.i.push(start+i,start+((i+1)&3),start+4);
}

// Near the two classroom cameras, put folded leaves on the last 40 cm
// of the branch. A single green surface would flatten at a shallow view.
function branchlet(f,base,angle,spread,tint,wood,r){
 const lean=(r()-.58)*.97,length=spread*(.76+.41*r());
 const ax=Math.cos(angle),az=Math.sin(angle);
 const point=t=>[base[0]+ax*t*length,base[1]+length*(lean*t-.35*t*t),base[2]+az*t*length];
 const tip=point(1);
 f.rod(base,point(.52),.009,wood,3,.006);
 f.rod(point(.52),tip,.006,wood,3,.002);
 const count=5+Math.floor(r()*4);
 for(let i=0;i<=count;i++){
    const t=.227+.773*i/count,root=point(t),s=i%2===0?-1:1;
    const turn=angle+s*(1.23-t*.72+.292*r())-(i===count?s*.676:0);
    const d=.089+r()*.072;
    const fall=.842*(r()-.58)+lean-.214*t;
    const a=d*Math.cos(turn),b=d*Math.sin(turn),c=.219+.166*r();
    const curl=(r()-.5)*.286;
    const node=(u,v)=>f.at(root[0]+u*a+b*v*c,root[1]+d*(fall*u+.254*Math.sin(PI*u)+.11*Math.abs(v)+v*curl),root[2]+u*b-a*v*c);
    const tip=node(1,0),p=node(0,0),k=node(.496,0);
    const colour=shade(blend(tint,r()>.5?'#d8bf51':'#abc37a',.107*r()),.78+r()*.604);
    const bend=2*r()-1;
    const n=new THREE.Vector3(Math.cos(turn)*bend,.45+.55*r(),Math.sin(turn)*bend).normalize().toArray();
    for(const s of [-1,1]){
       const l=node(.421,s);
       const h=s===1?1:.759;
       f.b.tri(p,l,k,colour,[.493*h,h,.839*h],n);
       f.b.tri(k,l,tip,colour,[.839*h,h,h*1.121],n);
    }
 }
}

function canopyTree(pt,H,W,style,skin,wood,leaves,r,trunk,base,colour,twig){
 const small=style==='small',pine=style==='cypress';
 const lean=r()*TAU;
 const turn=r()*TAU;
 const s=nearestStation(pt[0],pt[2]);
 const closeCamera=(s>=ST.Lombard+6&&s<ST.Chestnut+58||s>9&&s<109)&&Math.hypot(P(s).x-pt[0],P(s).z-pt[2])<11.6;
 const blade=closeCamera?rand((pt[0]*65467+pt[2]*8763)|0):null;
 const leader=pine?.038:.064+r()*.195;
 const cast=small?.933:pine?.617:.782+r()*.339;
 const count=pine?9:small?5:6+(r()<.5?1:0);
 const [u,foot,v]=base;
 const trunkEnd=[u+Math.cos(lean)*W*leader,H*(pine?.882:.628+r()*.119),v+Math.sin(lean)*W*leader];
 const bend=[u+Math.cos(lean+1.33)*W*.082,mix(foot,trunkEnd[1],.503),v+Math.sin(lean+1.33)*W*.091];
 const from=[u,foot-.069,v];
 forkLimb(skin,pt,from,bend,trunkEnd,[trunk*.858,trunk*.5,trunk*.124],.89,8);
 const pick=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
 function extend(p,d,L,t){
    return [p[0]+d*Math.cos(t),p[1]+L,p[2]+d*Math.sin(t)];
 }
 // Interior branches sit behind the open spray tips. Keeping the support
 // twigs in a separate random stream preserves the shape of each mature tree.
 const fine=r()>.62||pine;
 const bridge=Math.abs(s-ST.Broadway)<122;
 const nursery=rand((pt[0]*91171-pt[2]*71429)|0);
 const sprout=(start,point,axis,height,width,tint)=>{
    const tilt=axis+(.9*nursery()-.45);
    const weight=.628+.372*nursery();
    const key=pine?'spray11':fine?'spray9':'spray8';
    const inner=shade(tint,.859);
    const base=pick(start,point,.334);
    const thick=trunk*(.126+nursery()*.044);
    wood.rod(start,point,thick,twig,4,thick*.252);
    const heading=tilt-.513+nursery()*.601;
    leafShoot(leaves,...base,heading,pine?1.17:.642,1.1*height,width,inner,key,.163);
    leafShoot(leaves,...point,heading+1.036,pine?1.293:.307,height*weight,
       width*(.746+.413*nursery()),shade(tint,1.13),pine?'spray6':'spray9',-.173);
    leafShoot(leaves,...point,heading-1.153,pine?.742:-.412,height*.788,width*.861,tint,key,.178);
    if(pine||bridge){
       const slant=pick(start,point,.783);
       cluster(leaves,nursery,slant[0],slant[1]+height*.302,slant[2],
               width*.971,height*.918,tint,heading+1.31,pine?'spray7':'spray0',.048);
    }
 };
 if(pine){
    // Trained evergreen. Fork a secondary plume into the spaces between
    // the thinning lower boughs and the denser upper spire.
    for(let j=0;j<13;j++){
       const k=(j+.167)/13,az=turn+2.397*j+1.693;
       const t=.028+.894*k;
       const root=t<.5?pick(from,bend,t*2):pick(bend,trunkEnd,t*2-1);
       const reach=W*(.44-.272*k)*(.733+nursery()*.561);
       const len=H*(.086+.09*nursery())*(1-.446*k);
       const tip=extend(root,reach,len*.625,az);
       const c=blend(colour,'#aec955',.116*nursery());
       sprout(root,tip,az,len,W*(.372+.199*nursery()),shade(c,.84+.301*k));
    }
 }
 
 const fan=fine?'spray7':'spray6';
 const diameter=(small?.732:.771)*(.92+r()*.21);
 // Stagger the major unions up the leader, split each arm, then leave
 // gaps between the outer tips. A few branches reach across the footway.
 for(let i=0;i<count;i++){
    const k=i/(count-1),axis=turn+2.39996*i+(r()-.5)*.624;
    const rootPoint=.036+.821*k;
    const start=rootPoint<.5?pick(from,bend,2*rootPoint):pick(bend,trunkEnd,2*rootPoint-1);
    const tall=pine?H*(.407+.493*k):H*(.421+.328*k+(r()-.4)*.186);
    const radius=W*(pine?(.7-k*.48)*(.71+r()*.44):(.69+.368*r())*(1-.367*k)*cast);
    const fore=extend(start,radius*.487,(tall-start[1])*(.24+r()*.34),axis+(r()-.5)*1.453);
    const end=extend(start,radius,Math.max(.164,tall-start[1]),axis);
    const branchWidth=trunk*(.593-.275*k)*(.865+r()*.183);
    forkLimb(skin,pt,start,fore,end,[branchWidth,branchWidth*.677,branchWidth*.187],.843+k*.118,5);
    // A light inner shoot at the second fork leaves open sky below the bend.
    if(!pine&&i%2===1){
       const bud=pick(fore,end,.413);
       leafShoot(leaves,...bud,axis-.96,.375,W*.46,W*.53,shade(colour,.817),'spray9',.096);
    }
    const budCount=small||pine?3:4;
    const sun=clamp(.012+.076*k-.119*Math.cos(axis-1.11)+.115*(r()-.5),0,.229);
    const mid=blend(colour,pine?'#71a092':'#ccb963',sun);
    if((small||pine||bridge||i%2===0)&&!closeCamera){
       const pieces=pine?2:bridge?3:small?2:1;
       for(let j=0;j<pieces;j++){
          const sign=j&1?-1:1,turn=axis+sign*(.412+nursery()*1.661);
          const twigBase=pick(fore,end,.124+nursery()*.778);
          const diameter=W*(pine?.311:small?.409:.358)*(1+.232*nursery());
          const span=diameter*(.514+.322*nursery());
          const tip=extend(twigBase,span*(pine?.733:1),span*(pine?.772:nursery()*.764+.115),turn);
          if(tip[1]-diameter*.26<2.051)continue;
          const warm=blend(mid,'#bcbd5b',nursery()*.118);
          sprout(twigBase,tip,turn,diameter*(pine?1.327:1.211),diameter*(pine?1:1.274),shade(warm,.863+.287*k));
       }
    }
    const tile='spray'+(fine?(r()>.6?1:3):(r()>.49?0:2));
    const thick=diameter*(pine?1.04-.469*k:1+.136*k);
    for(let q=0;q<budCount;q++){
       const side=q%2===0?1:-1;
       const az=axis+(q>1?.346:1.321)*side+(r()-.5)*.686;
       const from=q>=2?end:pick(fore,end,.028+.394*r());
       const stretch=W*(.25+.327*r())*(pine?.588:1);
       const rise=H*(pine?.031+r()*.113:(q>1?.034:-.016)+.131*r()+.037*k);
       const elbow=extend(from,stretch*.53,rise*.352,az+.241*side);
       const tip=extend(from,stretch,rise,az);
       const span=W*thick*(.72+r()*.416);
       const tint=shade(mid,(.824+.222*k+r()*.257)*(q===0?.844:1));
       const r0=branchWidth*(q>=2?.334:.514);
       wood.rod(from,elbow,r0,twig,4,r0*.714);
       wood.rod(elbow,tip,r0*.731,twig,3,r0*.264);
       const angle=az+(r()-.5)*.863;
       const phi=pine?1.083+r()*.542:Math.atan2(rise,stretch)*.847+(r()-.54)*.817;
       const narrow=pine?'spray11':fine?'spray9':'spray10';
       const bud=fine||r()<.214?narrow:'spray8';
       // Instead of a rosette at every tip, make a three-dimensional fork.
       // The tertiary shoot occupies a different plane from the parent.
       const thrust=span*(pine?.884+r()*.34:.669+r()*.39);
       const width=span*(pine?.531+r()*.112:.784+r()*.412);
       const head=pick(elbow,tip,.586);
       // Short stems attach downward facing leaf shoots to the lower
       // crotches. Offset them so they stay visible between the upturned tips.
       if(!pine&&q!==2){
          const reach=span*(.256+.108*Math.sin(az*7.12));
          const theta=angle-side*1.12;
          const twigEnd=extend(head,reach,reach*(.183+.29*Math.sin(axis*2.73+az)),theta);
          wood.rod(head,twigEnd,Math.max(.011,r0*.346),twig,3,.0053);
          const key=fine?'spray10':'spray8';
          leafShoot(leaves,...twigEnd,theta+.246,-.663-.573*Math.sin(axis+angle),
              thrust*.526,width*.74,shade(tint,.958),key,-.205);
          leafShoot(leaves,...twigEnd,theta+side*1.166,-.136+.753*Math.cos(angle*1.535),
              thrust*.673,width*.741,tint,narrow,.265);
       }
       const fresh=shade(tint,1.1+r()*.312);
       leafShoot(leaves,...head,angle,phi,thrust*.89,width,fresh,bud,.081-r()*.171);
       if(!pine&&q===1){
          leafShoot(leaves,...head,angle-side*1.793,phi*.541,thrust*.785,width*.964,fresh,'spray8',-.088);
       }
       leafShoot(leaves,...elbow,angle+side*(.669+.736*r()),phi*.65+(r()-.46)*.581,
          thrust*.819,width*.901,shade(tint,.981),narrow,.04+r()*.216);
       if(!small||q!==1){
          leafShoot(leaves,...tip,angle-side*(.936+.338*r()),pine?phi:phi*.5+.32+r()*.55,
             thrust*.716,width*.779,shade(fresh,.881),r()>.61?fan:bud,.183-r()*.257);
       }
       if(blade){
          const origin=pick(elbow,tip,.974);
          branchlet(wood,origin,az-side*.296,.436+r0,tint,twig,blade);
          branchlet(wood,elbow,az+side*1.422,.379+r0,tint,twig,blade);
          if(q!==2)branchlet(wood,head,az+side*1.276,.493+r0,tint,twig,blade);
       }
       // Muted leaves in the saddle of the branch give distant trees
       // a readable core, without closing every negative space.
       if(pine||q%2===0){
          const point=pick(elbow,tip,.31+r()*.45);
          cluster(leaves,r,...point,span*.712,span*(pine?1.125:.684),shade(tint,.816),axis+q*.949,tile,.045*span);
       }
    }
 }
 // Crown of the leader. Vary the direction of the last three twigs
 // instead of floating a cap above the central branch.
 for(let j=0;j<4;j++){
    const theta=turn+j*2.41;
    const len=H*(pine?.181:.168+.091*r());
    const end=extend(trunkEnd,W*(.11+r()*.209),len*.63,theta);
    wood.rod(trunkEnd,end,trunk*.188,twig,4,trunk*.065);
    const c=shade(blend(colour,'#beb052',.046+r()*.091),1.214);
    const key=pine?'spray11':fine?'spray9':'spray8';
    const origin=pick(trunkEnd,end,.579);
    if(!pine){
       leafShoot(leaves,...end,theta+1.362,.314,len*.628,len*.769,c,key,-.217);
       leafShoot(leaves,...end,theta-1.819,.168,len*.551,len*.622,c,'spray10',-.04);
    }
    leafShoot(leaves,...origin,theta,.96+r()*.55,len*.946,len*.791,c,key,.113);
    leafShoot(leaves,...end,theta+1.733,1.362,len*.449,len*.633,c,fan,.051);
    if(j%2===0)cluster(leaves,r,...origin,W*.562,H*.132,colour,theta,'spray2');
 }
}

function streetPlant(s,side,h,style='fig',extra=.88,size=1){
 const off=widths(s)[side===1?1:0]+side*extra;
 const p=offsetPoint(s,off,.178),seed=Math.round(11*s*side+73);
 if(side>0&&s>=ST.Chestnut+10&&s<ST.Chestnut+39){
    h=Math.min(h,6.17+.155*Math.max(0,s-ST.Chestnut-22));
 }
 treeAt(p,h,seed,style,size);
 const {branch:b}=groveAt(p[0],p[2]);
 treeSurround(b,s,off,style==='small'?.59:.727,h,seed);
}
function avenues(){
 const r=rand(63507);
 for(let i=0;i<NODES.length-1;i++){
   const a=NODES[i].s,c=NODES[i+1].s,block=NODES[i].name;
   const hyde=a>=ST.Hyde,shops=a<ST.Bush;
   if(block==='Lombard')continue;
   for(let side of [-1,1]){
     const jungle=hyde&&(i>=24||block==='Green');
     const spacing=shops?16:jungle?10.9:hyde?17.8:21;
     for(let s=a+(i===0?11.7:15)+r()*7;s<c-14;s+=spacing*(.73+r()*.54)){
       if(!jungle&&r()<(shops?.153:.27)&&s>40)continue;
       if(block==='Geary'&&side>0)continue;
       if(Math.min(...allStops.map(x=>Math.abs(x.s-s)))<3.05&&side>0)continue;
       const kind=shops&&s<ST.Geary?'small':hyde&&r()<.14?'cypress':r()<.36?'small':'fig';
       const h=kind==='small'?4.85+r()*1.91:(jungle?7.9:6.61)+r()*3.37;
       streetPlant(s,side,h,kind,shops?.92:1.09);
     }
   }
 }
 for(const [d,k,h,m]of [[17,-1,7,.76],[27,1,9.32,.89],[40,-1,13.15,1.05],[53,1,7.81,1.11],[56,-1,10.57,1.14],[68,1,8.68,1.075],[76,-1,8.8,1.2],[83,1,8.47,1.08]]){
    streetPlant(ST.Lombard+d,k,h,'fig',k>0?1.46:1.12,m);
 }
 for(let i=1;i<NODES.length;i++){
   const n=NODES[i],p=P(n.s);
   if(['Hyde','Jackson','Lombard'].includes(n.name))continue;
   const rim=n.name==='Broadway'?11.32:n.name==='California'?9.13:7.24;
   for(let k of [-1,1])for(let j of [-1,1]){
     if(r()<.37)continue;
     const [x,_,z]=routeFrame(null,n.s).at((18+r()*25)*j,0,n.name==='Broadway'&&k>0?26.67:rim*k);
     treeAt([x,lotHeight(x,z)+.17,z],5+r()*3,i*6427+j*69+k,'small');
   }
 }
 // Set the three surveyed trees back from the top of the vault.
 const bridge=routeFrame(null,ST.Broadway);
 for(const [t,z,h]of [[80.8,6.72,6.64],[91.6,15.43,5.89],[101.08,6.81,6.21]]){
    const [x,,u]=bridge.at(t,0,z);
    treeAt([x,lotHeight(x,u)+.064,u],h,Math.round(t*631),'small',1.31);
 }
 // Young trees stand along the upper roadway, outside both traffic
 // lanes and well clear of the edge of the bridge.
 for(const [u,w,H]of [[-66,26.97,6.1],[-32.5,26.97,5.39],[37.57,40.72,7.37],[42.76,26.93,5.74],[69.1,26.93,6.47],[95.1,27.01,7.17],[16.82,4.49,6.087]]){
    const [x,,z]=bridge.at(u,0,w);
    if(trunks.some(([X,,Z])=>(X-x)**2+(Z-z)**2<22))continue;
    treeAt([x,lotHeight(x,z)+.153,z],H,29118+Math.floor(401*u),'small',1.018);
 }
 // Poplars and date palms edging Victorian Park.
 for(let i=0;i<32;i++){
   const x=-875+r()*124,z=-2638-r()*44;
   if(Math.hypot(x+787,z+2633)<21||Math.abs(x+810)<10&&z> -2665)continue;
   treeAt([x,Math.min(4.2,lotHeight(x,z)-2.75),z],8+r()*7,21375+i,i%5===0?'palm':i%3===2?'cypress':'fig');
 }
}
function finishGroves(){
 for(let {branch,skin,spray}of groves.values()){
    sector(skin,city,272,treeSkin,true,true,'Street bark');
    sector(branch,city,291,worldMaterial,true,true,'Trunks');
    sector(spray,city,322,leafMaterial,true,true,'Foliage');
 }
 groves.clear();
}
avenues();



