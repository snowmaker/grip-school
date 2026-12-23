// A road is a set of surfaces sharing the same rail profile. Step through level crossings
// at exactly the same stationing used by the simulation and the painted bars.
const iron='#354146',deepIron='#293037',kelly='#24433b',curbBuff='#c7b7a7',creamPaint='#fff4d3';
// Wear runs the length of the head. Wheel contact polishes a narrow
// band, while the chamfer and slot lip hold oil and reddish iron oxide.
// Two small linear maps share the same 9 m pitch as the axle sounds.
function rolledSteel(){
 const w=96,h=1536,r=rand(78124);
 const albedo=new Uint8Array(w*h*4),finish=new Uint8Array(w*h*4);
 const scratches=Array.from({length:w},()=>r()-.5);
 for(let j=0;j<h;j++){
    const t=j*TAU/h;
    const cut=Math.min(j,h-1-j);
    for(let i=0;i<w;i++){
       const k=(j*w+i)*4;
       const under=i<7,side=i<21,slot=i>=67;
       const a=slot?(i-80.5)/11.5:side?(i-14)/5:(i-43.5)/19;
       const y=Math.sin(4*t+i*.11)*.57+Math.cos(11*t-i*.22)*.26;
       const fine=r()-.5,gouge=scratches[i];
       const band=side?0:1-smooth((Math.abs(a+.05*y+.011*fine)-.34)/.627);
       const oil=clamp((1-band)*(.782+.136*y+.209*fine));
       const seam=cut===0?.78:cut===1?.293:cut===2?-.163:0;
       const rust=under?0:clamp(oil*(side?.84:slot?.605:.492)+.043*gouge);
       const grit=.094*fine+.166*gouge;
       const worn=clamp(.811+.131*band+.055*y+grit-.237*rust-seam,.054,1);
       const sheen=.64-.267*band+.13*rust+.077*fine+.098*gouge;
       albedo[k]=255*(under?1:worn);
       albedo[k+1]=255*(under?1:worn*(1-.284*rust));
       albedo[k+2]=255*(under?1:worn*(1-.482*rust));
       albedo[k+3]=255;
       finish[k]=finish[k+3]=255;
       finish[k+1]=255*(under?.442:clamp(sheen+seam*.11,.223,.915));
       finish[k+2]=255*(under?.68:clamp(.779-.41*rust-.247*seam+.066*band));
    }
 }
 const texture=data=>{
    const tex=new THREE.DataTexture(data,w,h);
    tex.wrapT=THREE.RepeatWrapping;
    tex.generateMipmaps=true;tex.minFilter=THREE.LinearMipmapLinearFilter;
    tex.magFilter=THREE.LinearFilter;tex.anisotropy=8;tex.needsUpdate=true;
    return tex;
 };
 const map=texture(albedo),roughnessMap=texture(finish);
 return {map,roughnessMap,metalnessMap:roughnessMap};
}
function railCourse(batch,reach,main=false){
 const road=sector(batch,city,reach,steelMaterial,false);
 if(!road)return;
 road.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(batch.u,2));
 road.userData.lineRails=main;
 railBatches.push(road);
}
const steelMaterial=new THREE.MeshStandardMaterial({vertexColors:true,...rolledSteel(),metalness:1,roughness:1,emissive:'#222529',side:THREE.DoubleSide});
wetRail(steelMaterial);
const railBatches=[];
// Use the actual direction of each block for the outer repairs. The
// joint at a sector edge has exactly the same coordinates on both sides.
// Cross streets turn this frame through ninety degrees.
function roadSection(batch,distance,crossing=null){
 const road=sector(batch,city,distance,dampPaving,false);
 if(!road)return;
 road.userData.crossCourse=crossing?.name??null;
 const g=road.geometry,p=g.attributes.position,coords=new Float32Array(4*p.count);
 const axis=crossing&&P(crossing.s);
 const cos=axis?Math.cos(axis.th):0,sin=axis?Math.sin(axis.th):0;
 for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);
    let across,along,c,t;
    if(axis){
       c=sin;t=-cos;across=(x-axis.x)*sin+(z-axis.z)*cos;
       along=crossing.s*.762+(x-axis.x)*cos-(z-axis.z)*sin;
    }else{
       const s=nearestStation(x,z),a=P(s);
       c=Math.cos(a.th);t=Math.sin(a.th);
       across=(x-a.x)*c-(z-a.z)*t;
       along=s-(x-a.x)*t-(z-a.z)*c;
    }
    const k=i*4;
    coords[k]=(across+.263*Math.sin(along*.083)+.041*Math.sin(along*.246))/20+.5;
    coords[k+1]=(along+2.12*Math.sin(along*.0691)+1.546*Math.sin(along*.0337))/128;
    coords[k+2]=c;coords[k+3]=t;
 }
 g.setAttribute('paveCourse',new THREE.BufferAttribute(coords,4));
}

function stripe(b,a,c,l1,r1,l2,r2,h,color,tile='blank',sh=null){
 b.quad(offsetPoint(a,l1,h),offsetPoint(a,r1,h),offsetPoint(c,r2,h),offsetPoint(c,l2,h),color,tile,sh);
}
// Keep courses aligned to the survey even where a point or a drop curve
// needs a dozen short segments. A full tile is 1.92 m long, a brick is
// 23–24 cm wide at Market and a concrete panel is 96 cm.
const course=1.92;
function streetUV(key,a,c){
 const [left,low,right,high]=ART.boxes[key];
 const origin=Math.floor((a+c)/(2*course))*course;
 return [left,mix(low,high,clamp((a-origin)/course)),right,mix(low,high,clamp((c-origin)/course))];
}
// A single length of grooved rail in the local street plane. The lip of the
// cable slot has its own web and a shadow below it. The 54 mm running tops
// meet the profiled car wheels at 27 mm above the paving datum.
function railsBetween(b,steel,A,C,o1=0,o2=0,uv=ART.boxes.track,a=-A.origin[0]-A.origin[2],c=-C.origin[0]-C.origin[2]){
 const branch=o1<0||o2<0;
 if(branch&&Math.min(o1,o2)>-.004)return;
 const below=branch?.0016:0;
 const f=A.child(o1,0,0),g=C.child(o2,0,0);
 const strip=(batch,l,r,h,color,k=h)=>{
    let texture='blank';
    if(batch===steel){
       const [u,v]=k>h?[9,19]:k<h?[19,9]:Math.abs(l+r)<.22?[69,92]:[24,63];
       texture=[u/96,a/9,v/96,c/9];
    }
    batch.quad(f.at(l,h-below),f.at(r,k-below),g.at(r,k-below),g.at(l,h-below),color,texture);
 };
 // The secondary roadway only extends as far as the main foundation.
 const limit=offset=>branch?Math.min(.839,-.839-offset):.839;
 const end1=limit(o1),end2=limit(o2);
 const bounds=ART.boxes.track;
 const edge=x=>mix(bounds[0],bounds[2],(x+.839)/1.678);
 const i=b.p.length/3;
 b.quad(f.at(-.839,.009),f.at(end1,.009),g.at(end2,.009),g.at(-.839,.009),
    WHITE,uv,[.8,.93,.93,.8]);
 // Trim the UV in the same place as the mesh to avoid crushed bolts.
 if(end1!==.839||end2!==.839){
    b.u[(i+1)*2]=edge(end1); b.u[(i+2)*2]=edge(end2);
 }
 for(const side of [-1,1]){
    // The long common running surface through the Mason gauntlet
    // is shared with the outbound track.
    if(side===1&&o1===-1.07&&o2===-1.07)continue;
    const x=side*.535;
    const inner=side===-1;
    strip(b,x-.094,x+.094,.012,'#715548');
    strip(b,x-.069,x+.069,.015,'#41393a');
    strip(b,x+(inner?.021:-.071),x+(inner?.071:-.021),.016,'#241f24');
    strip(steel,x-.046,x-.027,.017,'#797779',.027);
    strip(steel,x-.027,x+.027,.027,'#bbbcb8');
    strip(steel,x+.027,x+.046,.027,'#62605c',.017);
 }
 strip(b,-.12,.12,.014,'#564b45');
 strip(b,-.081,.081,.016,'#16151a');
 for(const k of [-1,1]){
    const x=k*.054;
    strip(steel,x-.022,x+.022,.026,'#92918b');
    strip(b,x-.023*k,x-.028*k,.025,'#323037',.016);
 }
}
// The northbound and southbound rails use one table. A point merges
// alongside the straight route, with zero lateral speed at either end.
const washingtonRadius=6.72;
const southEnd=ST.Washington-washingtonRadius;
function washingtonFrame(b,t){
 if(t===0)return routeFrame(b,southEnd,-3.28);
 const main=routeFrame(b,ST.Washington),a=PI*.5*t;
 const start=routeFrame(b,southEnd,-3.28);
 const x=washingtonRadius*Math.cos(a)-10,z=washingtonRadius*(1-Math.sin(a));
 const ideal=main.child(-3.28,0,washingtonRadius);
 const f=main.child(x,0,z,a);
 // Use the surveyed Powell tangent where the curve enters the flat.
 for(let i=0;i<3;i++)f.origin[i]+=(start.origin[i]-ideal.origin[i])*(1-smooth(t));
 return f;
}
function hydeReturnFrame(b,t){
 const a=P(ST.Hyde-17),q=P(ST.Hyde+17),p=P(ST.Hyde);
 const at=routeFrame(b,ST.Hyde+12,-3.32);
 const z=a.z+174;
 const s=mix(z,at.origin[2],t);
 const blend=smooth(1-(s-at.origin[2])/10);
 const th=blend*P(ST.Hyde+12).th;
 const e=legGrade(p.y,q.x-3.32,s,s-a.z);
 return new Frame(b,[mix(q.x-3.32,at.origin[0],blend),mix(e,at.origin[1],blend),s],Math.cos(th),-Math.sin(th));
}
function returnLinks(){
 for(const [sample,n] of [[washingtonFrame,22],[hydeReturnFrame,90]]){
    const b=new Batch(),steel=new Batch();
    let a=sample(b,0);
    for(let j=1;j<=n;j++){
       const c=sample(b,j/n);
       railsBetween(b,steel,a,c);a=c;
    }
    roadSection(b,360);
    railCourse(steel,360);
 }
}
function sidewalks(b,a,c,l,r,l2,r2){
 for(let side of [-1,1]){
    // Keep the far corner and the southbound Hyde rail open. The inside
    // footway continues around the curve without any break.
    if(Math.abs((a+c)*.5-(side<0?ST.Hyde:ST.Jackson))<11.6)continue;
    const a0=side<0?l:r,a1=side<0?l2:r2;
    const we=side<0?5:4.85;
    if(a>MAP.turn-40){
       // The raised sidewalks return to the stone apron. Steer their outside
       // edges into its circumference, keeping the grade continuous at the cut.
       const pt=(s,v,k=0)=>offsetPoint(s,(side<0?widths(s)[0]:widths(s)[1])+side*v,k);
       const h=s=>mix(.166,.032,smooth((s-MAP.turn+17)/8.36));
       const w=s=>mix(we,side<0?2.63:5.45,smooth((s-MAP.turn+34)/22));
       const surface=(A,B,C,D,col,tile,shade)=>side>0?b.quad(A,B,C,D,col,tile,shade,UP):b.quad(B,A,D,C,col,tile,shade,UP);
       const paving=(l,r,L,R,t,col,k=0)=>surface(pt(a,l,h(a)+k),pt(a,r,h(a)+k),pt(c,R,h(c)+k),pt(c,L,h(c)+k),col,t,[1,.87,.87,1]);
       const u=w(a),v=w(c);
       paving(0,.19,0,.19,'blank',curbBuff,.002);
       const uv=streetUV('paving',a,c);
       for(let i=0;i<2;i++)paving(mix(.19,u,i/2),mix(.19,u,(i+1)/2),mix(.19,v,i/2),mix(.19,v,(i+1)/2),uv,'#eae4db');
       paving(u,u+.14,v,v+.14,'blank',curbBuff);
       for(let k of [0,1]){
          const l=k?u+.14:0,r=k?v+.14:0;
          b.quad(pt(a,l,-.62),pt(c,r,-.62),pt(c,r,h(c)),pt(a,l,h(a)),'#978675','paving');
       }
       const low=s=>-.08-smooth((s-MAP.turn+22)/14)*.22;
       surface(pt(a,u,low(a)),pt(a,12,low(a)-.085),pt(c,12,low(c)-.085),pt(c,v,low(c)),'#d6e5d5','meadow',side>0?[.72,1,1,.71]:[1,.72,.71,1]);
       continue;
    }
    gradedWalk(b,a,c,side,a0,a1,we);
 }
}
function mainRoad(){
 for(let base=8.64;base<MAP.turn-8.64;base+=78){
   const b=new Batch(),rail=new Batch();
   let start=base;const end=Math.min(base+78,MAP.turn-8.64);
   const joints=[start,end];
   for(let n of NODES){
     const half=crossHalf(n);
     if(n.name==='Market')continue;
     for(let u of [n.s-half,n.s+half])if(u>start&&u<end)joints.push(u);
   }
   for(const s of [11.5,34.5,southEnd,ST.Jackson-11.6,ST.Jackson+11.6,ST.Hyde-11.6,ST.Hyde+11.6,ST.Jackson+7,ST.Jackson+18,ST.Mason-21,ST.Mason-7,ST.Hyde+12,ST.Beach,ST.Beach+22]){
     if(s>start&&s<end&&!joints.includes(s))joints.push(s);
   }
   for(let i=1+Math.floor(start/course);i*course<end-.00001;i++){
     const split=i*course;
     if(!joints.some(j=>Math.abs(j-split)<.00001))joints.push(split);
   }
   for(const interval of redKerbs)for(const u of interval){
      if(u>start&&u<end&&!joints.some(j=>Math.abs(j-u)<.00001))joints.push(u);
   }
   joints.sort((a,b)=>a-b);
   for(let i=1;i<joints.length;i++){
     const start=joints[i-1],finish=joints[i];
     const middle=(start+finish)/2;
     const near=NODES.find(n=>Math.abs(n.s-middle)<(n.name==='Broadway'?10:n.name==='California'?7.9:6));
     const detail=middle<35||middle>ST.Beach-12||
       Math.abs(middle-ST.Jackson)<23||Math.abs(middle-ST.Hyde)<27||Math.abs(middle-ST.Mason)<24;
     const parts=Math.ceil((finish-start)/(detail?.68:2.35));
     for(let j=0;j<parts;j++){
       const a=mix(start,finish,j/parts),c=mix(start,finish,(j+1)/parts);
       const mid=(a+c)/2, [l,r]=widths(a),[l2,r2]=widths(c);
       const at=near&&near.name!=='Market',ped=mid<ST.Geary-6&&!at;
       const term=mid>ST.Beach+6;
       const tile=streetUV(ped||term?'brickpath':'road',a,c);
       const spans=ped?6:term?4:3;
       for(let k=0;k<spans;k++){
          const u=k/spans,v=(k+1)/spans;
          stripe(b,a,c,mix(l,r,u),mix(l,r,v),mix(l2,r2,u),mix(l2,r2,v),0,WHITE,tile);
       }
       if(!at||near.name==='Jackson'||near.name==='Hyde')sidewalks(b,a,c,l,r,l2,r2);
       const A=routeFrame(b,a),C=routeFrame(b,c);
       const trackUV=streetUV('track',a,c);
       railsBetween(b,rail,A,C,0,0,trackUV,a,c);
       if(mid<southEnd||mid>ST.Hyde+12&&mid<ST.Beach+22)
         railsBetween(b,rail,A,C,otherSlot(a),otherSlot(c),trackUV,a,c);
       if(mid>ST.Jackson+7&&mid<ST.Mason-7)
         railsBetween(b,rail,A,C,jacksonSlot(a),jacksonSlot(c),trackUV,a,c);
     }
   }
   roadSection(b,510);
   if(b.facades?.has('concrete'))sector(b.facades.get('concrete'),city,486,wallFinishes.get('concrete').material,false);
   railCourse(rail,540,true);
 }
}
function blade(f,n,x,z){
 const g=f.child(x,.16,z);
 g.rod([0,0,0],[0,3.84,0],.056,iron,8,.04,true);
 g.rod([0,0,0],[0,.38,0],.113,deepIron,8,.081,true);
 for(const [i,name]of [n.name,n.st].entries()){
    const a=g.child(0,3.46-i*.34,0,i*PI/2);
    const w=clamp(name.length*.175+.65,1.38,2.25);
    a.box(.07,0,0,w+.025,.344,.045,kelly);
    a.face(.07,0,.025,w,.32,WHITE,'bl'+name);
    a.child(0,0,0,PI).face(-.07,0,.025,w,.32,WHITE,'bl'+name);
 }
}
// Every crosswalk has paintable pavement between steel, never across it.
// Use two end samples so a point can move under a stripe without exposing a
// bright line through the slot. Also clip the return curve at Washington.
function whiteGaps(lo,hi,slots){
 const rest=[];
 let x=lo;
 const blocks=slots.flatMap(([a,c])=>{
    if(a==null||c==null)return [];
    return [-.535,0,.535].map(k=>[Math.min(a,c)+k-(k?.111:.129),Math.max(a,c)+k+(k?.111:.129)]);
 }).sort(([l],[r])=>l-r);
 for(const [l,r]of blocks){
    if(x>=hi)break;
    if(x<l-.031)rest.push([x,Math.min(hi,l)]);
    x=Math.max(x,r);
 }
 if(x<hi-.031)rest.push([x,hi]);
 return rest;
}
function zebraWindow(s,t){
 const a=[[0,0]];
 if(t<ST.Washington||s>=ST.Hyde+12&&t<ST.Beach+22){
    if(t>southEnd-.5&&s<ST.Washington){
       // The flangeways swing through a stripe on the Washington bend.
       a.push([otherSlot(s)-.19,otherSlot(t)+.19]);
    }else a.push([otherSlot(s),otherSlot(t)]);
 }
 if(s<ST.Mason-7&&t>ST.Jackson+7)a.push([jacksonSlot(s),jacksonSlot(t)]);
 return a;
}
function crossingSection(road,steel,frame,lo,hi,left,right,axes){
 for(const z of axes){
    const count=Math.max(1,Math.ceil((hi-lo)/2.26));
    const point=u=>frame.child(mix(lo,hi,u),mix(left,right,u)-frame.origin[1]+.0029,z,-PI/2);
    let a=point(0);
    for(let i=1;i<=count;i++){
       const c=point(i/count);
       railsBetween(road,steel,a,c);
       a=c;
    }
 }
}
// Pave the two unused legs of a pull curve. The road on the far side of
// Hyde shares the elevation samples with its returning cable track.
function legGrade(e,x,z,d){
 return mix(e,lotHeight(x,z),smooth((d-14)/23));
}
function corner(b,n){
 const powell=n.name==='Jackson',t=n.s;
 const a=P(t-17),q=P(t+17);
 const cx=powell?a.x:q.x,cz=powell?q.z:a.z;
 const o=new Frame(b,[cx,n.e,cz]);
 // The quarter turn is drawn over this continuous surface.
 for(let j=-5;j<5;j++)for(let k=-5;k<5;k++){
    o.top(3.36*j+1.68,-.024,3.36*k+1.68,3.36,3.36,WHITE,'road');
 }
 for(const northSouth of [true,false]){
    const dir=powell?1:-1;
    const left=northSouth?(powell?-5.5:-7.45):-5.63;
    const right=northSouth?5.5:5.63;
    const along=(d,v=0)=>northSouth?[cx+v,cz-dir*d]:[cx+dir*d,cz+v];
    const slope=d=>legGrade(n.e,...along(d,northSouth&&!powell?-3.32:0),d);
    function pt(d,x,y=0){
       const [X,Z]=along(d,x);
       return [X,slope(d)+y,Z];
    }
    for(let j=0;j<84;j++){
       const d=6+j*2,r=d+2;
       const pane=(x,y,z,col,tile,shade)=>{
          const A=pt(d,x,z),B=pt(d,y,z),C=pt(r,y,z),D=pt(r,x,z);
          if(dir>0)b.quad(A,B,C,D,col,tile,shade);
          else b.quad(B,A,D,C,col,tile,shade);
       };
       for(let k=0;k<3;k++){
          // Bury the seam below the main intersection and the return steel.
          pane(mix(left,right,k/3),mix(left,right,(k+1)/3),-.015,WHITE,'road');
       }
       for(let side of [-1,1]){
          const x=side>0?right:left;
          const kerb=x+side*.2,back=x+side*5.2;
          if(d<(northSouth?6:8))continue;
          pane(Math.min(x,kerb),Math.max(x,kerb),.152,curbBuff,'blank');
          const hi=side===1?1:.67,lo=side===1?.67:1;
          pane(Math.min(kerb,back),Math.max(kerb,back),.148,WHITE,'walk',[hi,lo,lo,hi]);
          b.quad(pt(d,x,-.13),pt(r,x,-.13),pt(r,x,.152),pt(d,x,.152),curbBuff);
       }
    }
    for(let x=Math.ceil(left+.42);x<right-.14;x+=1.01){
       if(northSouth){
          const spans=whiteGaps(x-.245,x+.245,powell?[]:[[-3.32,-3.32]]);
          for(const [l,r]of spans)o.top((l+r)/2,.010,-dir*8.75,r-l,2.08,'#e2ddd0');
       }
       else o.top(dir*9.14,.010,x,2.08,.49,'#e2ddd0');
    }
 }
 // Join the approach walk to its side street with a rolled radius.
 // Use the actual curb endpoint, including the small rotation of the
 // surveyed centre line as it enters the intersection.
 for(const sign of [-1,1]){
    const end=t+11.6*sign;
    const v=powell?1:0,offset=widths(end)[v],side=powell?1:-1;
    const main=routeFrame(b,end,offset);
    const northSouth=powell?sign>0:sign<0;
    const back=main.at(0,.177,0);
    const long=main.at(side*5,.166,0);
    const link=northSouth?o.at((powell?-5.5:5.5),.152,powell?-6:6):
       o.at(powell?8:-8,.152,powell?5.63:-5.63);
    const face=northSouth?o.at((powell?-10.7:10.7),.148,powell?-6:6):
       o.at(powell?8:-8,.148,powell?10.83:-10.83);
    // The outside extends past the corners of adjacent building lots.
    const row=(u,w)=>{
       const point=[];
       for(let i=0;i<3;i++){
          const a=mix(back[i],long[i],w),c=mix(link[i],face[i],w);
          const k=i===1?(a+c)*.5:((i===0)===northSouth?c:a);
          point.push((1-u)**2*a+2*(1-u)*u*k+u*u*c);
       }
       return point;
    };
    const cap=(a,c,d,e,col,tile='blank',shade=null)=>{
       const n=b.i.length;
       b.quad(a,c,d,e,col,tile,shade,UP);
       // Each triangle can change winding when the outside edge of the
       // fillet folds back under the boundary of the building lot.
       if(faceNormal(a,c,d)[1]<0)[b.i[n+1],b.i[n+2]]=[b.i[n+2],b.i[n+1]];
       if(faceNormal(a,d,e)[1]<0)[b.i[n+4],b.i[n+5]]=[b.i[n+5],b.i[n+4]];
    };
    for(let j=0;j<8;j++){
       const u=j/8,w=(j+1)/8;
       const curb=row(u,0),curb2=row(w,0);
       cap(curb,curb2,row(w,.04),row(u,.04),curbBuff);
       b.quad([curb[0],curb[1]-.21,curb[2]],[curb2[0],curb2[1]-.21,curb2[2]],curb2,curb,curbBuff);
       const [left,low,right,high]=ART.boxes.walk;
       const band=(j%4)*.25;
       cap(row(u,.04),row(u,1),row(w,1),row(w,.04),WHITE,[left,mix(low,high,band),right,mix(low,high,band+.25)],[1,.71,.71,1]);
       cap(row(u,1),row(u,1.8),row(w,1.8),row(w,1), '#b5a693','walk',[.8,.62,.62,.8]);
    }
 }
 blade(o,n,6.2,6.45);
}
// The height field covers roofs, sidewalks and the roadway. Sample along
// the centre of each cross street and carry that grade across the lanes.
// Otherwise a tilted terrain triangle lifts one wheel of a waiting car.
const crossingSpan=3.39,crossingStep=4.8;
const roadElevations=new Map();
function crossLevel(s,f,t){
 let path=roadElevations.get(s);
 if(!path){path=new Map();roadElevations.set(s,path);}
 const cm=Math.round(t*1000);
 if(!path.has(cm)){
    const p=f.at(t,0,0);
    path.set(cm,lotHeight(p[0],p[2]));
 }
 return path.get(cm);
}
function intersection(n){
 const b=new Batch(),f=routeFrame(b,n.s,0);
 const isBend=n.name==='Hyde'||n.name==='Jackson';
 const [l,r]=widths(n.s),half=crossHalf(n);
 const ends=[-1,1];
 const crossingRails=['California','Mason','Washington'].includes(n.name);
 const steel=crossingRails?new Batch():null;
 const axes=n.name==='California'?[-1.65,1.65]:[0];
 if(!isBend){
   if(n.name!=='Market'){
     f.top((l+r)*.5,-.017,0,r-l+6,half*2.06,'#9b938d');
     if(n.name==='Beach')f.top(0,-.055,0,26,23,WHITE,'road');
     for(const sign of [-1,1]){
       const {z,length}=walkSpec(n,sign);
       function transverse(dx,w,d,len,col){
          const s=n.s-sign*d,lo=s-len/2,hi=s+len/2;
          const cut=[lo];
          for(let v=Math.floor(lo/course)+1;v*course<hi;v++)cut.push(v*course);
          cut.push(hi);
          for(let i=0;i<cut.length-1;i++){
             const p=cut[i],q=cut[i+1],steps=otherSlot(p)!==otherSlot(q)?Math.ceil((q-p)/.26):1;
             for(let k=0;k<steps;k++){
                const a=mix(p,q,k/steps),c=mix(p,q,(k+1)/steps);
                const spans=whiteGaps(dx-w/2,dx+w/2,zebraWindow(a,c));
                for(const [l,r]of spans)stripe(b,a,c,l,r,l,r,.012,col);
             }
          }
       }
       for(let x=Math.ceil(l+.45);x<r-.24;x+=1.02){
         transverse(x,.52,z,length,'#ebe2cd');
       }
       const edge=half+3.4;
       const clear=[...allStops,...LETGO].every(mark=>{
         const front=n.s-mark.s;
         return sign*edge<front-1||sign*edge>front+(mark.why?4.77:3.82);
       });
       if(clear)transverse((l+r)/2,r-l-.45,edge,.155,'#e2d7c2');
     }
     blade(f,n,r+.81,half+1.1);
   }
   for(const side of ends){
     if(n.name==='Lombard'&&side===1)continue;
     const edge=side===1?r:l;
     const crossAt=t=>crossLevel(n.s,f,t);
     function pt(t,x,dy=0){
       const a=f.at(t,0,x);
       a[1]=(Math.abs(x)<=crossingSpan+.001?crossAt(t):lotHeight(a[0],a[2]))+dy;
       return a;
     }
     for(let j=0;j<39;j++){
       let t=edge+side*(j*crossingStep-.20),u=t+side*crossingStep;
       const profile=[-half,-crossingSpan,crossingSpan,n.name==='Broadway'&&j?3.791:half];
       for(let k=0;k<3;k++){
         const z=profile[k],z2=profile[k+1];
         const topY=j===0?-.012:-.008;
         const v0=side>0?t:u,v1=side>0?u:t;
         b.quad(pt(v0,z2,topY),pt(v1,z2,topY),pt(v1,z,topY),pt(v0,z,topY),WHITE,'road');
       }
       if(j>0&&n.name!=='Market'&&!crossingRails)
          b.quad(pt(t,.069,.011),pt(u,.069,.011),pt(u,-.069,.011),pt(t,-.069,.011),'#dfb466');
       if(crossingRails&&Math.abs(u)>10){
          // Match the end points of the actual cross street so the rails
          // continue over the slope when the driver turns to look sideways.
          const a=side*Math.max(10,Math.abs(t));
          const lo=side===1?a:u,hi=side===1?u:a;
          const left=crossAt(lo),right=crossAt(hi);
          if(j<13){
             crossingSection(b,steel,f,lo,hi,left,right,axes);
          }else{
          const mark=(v,w,y,color)=>{
             const j=v-w*.5,k=v+w*.5;
             const l=left-f.origin[1]+y,r=right-f.origin[1]+y;
             b.quad(f.at(lo,l,k),f.at(hi,r,k),f.at(hi,r,j),f.at(lo,l,j),color);
          };
          for(const v of axes){
             mark(v,1.55,.017,'#918b82');
             for(const k of [-.535,0,.535]){
                mark(v+k,.132,.028,'#3d3535');
                if(k)mark(v+k,.069,.032,'#d2d0c4');
                else for(let edge of [-.045,.045])mark(v+edge,.02,.032,'#d9d5bf');
             }
          }
          }
       }
       for(let k of [-1,1]){
          if(!j&&streetReturn(b,n,side,k,half))continue;
          if(n.name==='Broadway'&&k===1&&j)continue;
          const curb=k*half;
          const a=k<0?curb-4.55:curb,z=k<0?curb:curb+4.55;
          const lo=side===1?t:u,hi=side===1?u:t;
          b.quad(pt(lo,z,.151),pt(hi,z,.151),pt(hi,a,.151),pt(lo,a,.151),WHITE,'walk');
          b.quad(pt(t,curb,-.03),pt(u,curb,-.03),pt(u,curb,.151),pt(t,curb,.151),curbBuff);
       }
     }
     if(n.name==='Broadway')broadwayApproach(b,f,side,edge+side*4.6);
     if(n.name!=='Market'){
        const ribbons=crossingRails?axes.map(z=>[z,z]):[];
        if(n.name==='Washington'&&side===-1){
           const bend=x=>6.72-Math.sqrt(Math.max(0,6.72**2-Math.max(0,x+10)**2));
           ribbons.push([bend(edge-3.14),bend(edge-.66)]);
        }
        for(let k=-half+.7;k<half;k+=1.02){
           for(const [l,r]of whiteGaps(k-.275,k+.275,ribbons)){
              f.top(edge+side*1.9,.0129,(l+r)/2,2.48,r-l,'#ece5d2');
           }
        }
     }
   }
   if(crossingRails){
      crossingSection(b,steel,f,-10,10,f.origin[1],f.origin[1],axes);
      railCourse(steel,325);
   }
 }else{
   corner(b,n);
 }
 roadSection(b,315,n);
}
// The far-side stop must be legible between the two signal heads. Mount the
// octagonal enamel plate to a kerbside mast with a rigid, tapered crossarm.
// Its lower edge is 4.78 m above rail. No support stands in the road.
function masonDipSign(b,f){
 const steel='#a0a79b',iron='#304043',cap='#706655',alloy='#e2d3aa',rim='#f5ead0';
 const x=4.87,z=.129,h=6.29;
 f.rod([x,-.166,z],[x,.918,z],.241,steel,12,.185,true);
 f.rod([x,.81,z],[x,7.78,z],.161,steel,12,.104,true);
 for(const [y,r]of [[.13,.271],[.79,.23],[1.021,.172],[6.07,.185],[6.48,.18],[7.43,.153],[7.724,.148]])
    f.rod([x,y,z],[x,y+.115,z],r,cap,10,r*.953,true);
 f.box(x-.011,h,z,.426,.501,.422,iron);
 f.box(x-.233,h,z,.079,.561,.418,alloy);
 for(const y of [h-.196,h+.197])for(const side of [-1,1]){
    f.rod([x-.34,y,z+side*.151],[x-.196,y,z+side*.151],.042,iron,6,.042,true);
 }
 // A top brace and a triangular knee run behind the stop, carrying the
 // sign by its two folded steel channels rather than wires at the top.
 f.rod([x-.12,h,z],[-1.41,h,z],.179,steel,10,.106,true);
 f.rod([x-.24,h+.076,z+.142],[1.683,h+.056,z+.121],.034,alloy,6,.027,true);
 f.rod([x-.08,7.47,z],[.281,h,z],.078,steel,8,.061,true);
 f.rod([x-.04,5.14,z],[3.069,h,z],.089,steel,8,.062,true);
 f.rod([3.06,h,z],[3.06,7.011,z],.058,steel,7,.052,true);
 for(const a of [3.06,3.73,-1.43,1.26])
    f.rod([a-.043,h,z],[a+.043,h,z],a>2?.15:.119,cap,10,undefined,true);
 f.rod([x-.15,5.317,z],[x-.27,5.317,z],.127,cap,8,.12,true);
 for(const a of [-.92,.92]){
    f.box(a,5.893,z+.134,.137,1.699,.144,steel);
    f.box(a,h,z+.053,.22,.314,.277,iron);
 }
 const radius=1.755,cy=5.9,cz=.438;
 const oct=(w,t,d)=>[[-w+d,-t],[w-d,-t],[w,-t+d],[w,t-d],[w-d,t],[-w+d,t],[-w,t-d],[-w,-t+d]];
 const panel=oct(radius,1.135,.626);
 const at=([u,v],plane)=>f.at(u,cy+v,plane);
 // Outer folded return, narrow dark key, porcelain border and an inset
 // reflective red centre. Split the print from the rim for distance clarity.
 let prev=panel,depth=.321;
 for(const [shape,plane,color]of [
    [panel,.408,steel],[oct(1.72,1.10,.601),.419,iron],
    [oct(1.637,1.018,.555),.423,rim]
 ]){
   for(let i=0;i<8;i++){
      const j=(i+1)%8;
      b.quad(at(prev[i],depth),at(prev[j],depth),at(shape[j],plane),at(shape[i],plane),color);
   }
   prev=shape;depth=plane;
 }
 for(let i=0;i<8;i++){
    const j=(i+1)%8;
    b.tri(f.at(0,cy,depth),at(prev[i],depth),at(prev[j],depth),[.701,.023,.016]);
    b.tri(f.at(0,cy,.321),at(panel[j],.321),at(panel[i],.321),alloy);
 }
 f.face(0,cy,cz,3.204,1.01,[1.65,1.65,1.65],'dip-stop');
 for(const y of [-.829,.829]){
    f.rod([0,cy+y,.422],[0,cy+y,.449],.053,iron,9,.053,true);
    f.rod([0,cy+y,.448],[0,cy+y,.478],.036,alloy,6,.035,true);
 }
}
function paint(s,text){
 const b=new Batch(),f=routeFrame(b,s,0,.048),stop=text!=='LET GO';
 const col=stop?'#ffbd25':'#fff0c6';
 const [l,r]=widths(s);
 const size=stop?2.54:3.46;
 const line=(x,z,w,h,colour,tile='blank',extra=0)=>{
   const a=s-z-h*.5,c=a+h;
   // The bar is level across the whole street. The crowns of the
   // running rails break through it, as they do on the zebra stripes.
   const y=w>5.56?.018+extra*.71:.041+extra;
   stripe(b,a,c,x-w/2,x+w/2,x-w/2,x+w/2,y,colour,tile);
 };
 // A fresh stripe with the dark keyline still showing through the old paint.
 const span=Math.min(r*2,7.5);
 if(stop){
    line(0,0,span+.1,.608,'#3a302c','blank',-.007);
    line(0,-.508,span+.1,.26,'#3a302c','blank',-.007);
 }
 line(0,0,span,stop?.393:.28,col);
 line(0,stop?-.504:-.37,span,stop?.118:.077,col);
 const uv=ART.boxes[text];
 for(let j=0;j<4;j++){
   line(0,.81+size*(j+.5)/4,3.14,size/4+.001,WHITE,[uv[0],mix(uv[3],uv[1],(j+1)/4),uv[2],mix(uv[3],uv[1],j/4)],.008);
 }
 if(text==='DIP'){
    masonDipSign(b,f);
 }else if(stop){
    const taylor=Math.abs(s-BERTH.Taylor)<.05;
    const x=taylor?l-1.51:r+.34;
    f.rod([x,.04,0],[x,taylor?4.1:2.96,0],.052,'#594739',8,.037,true);
    // Carry the stripe up to the signpost. As we close on the bar it
    // disappears behind the front sill before reaching the mark.
    f.rod([x,.916,0],[x,1.66,0],.087,'#31261f',10,.087,true);
    for(let j=0;j<3;j++)f.rod([x,.978+j*.226,0],[x,1.146+j*.226,0],.089,col,10,.089,true);
    const y=taylor?3.39:2.57,w=taylor?1:.48;
    f.box(x,y,0,w+.02,1.51*w+.02,.06,'#68412b');f.face(x,y,.035,w,1.51*w,WHITE,'cs');
 }else{
    const x=r+(Math.abs(s-LETGO[1].s)<.1?1.9:.44);
    f.rod([x,.03,0],[x,2.65,0],.053,deepIron,8,.043,true);
    f.box(x,2.36,0,1.19,.51,.073,'#74231d');
    f.face(x,2.36,.046,1.17,.486,WHITE,'LET GO');
    for(let k=0;k<3;k++){
      line(0,5.1+k*.93,1.73,.205,'#f2eddc');
      line(2.32,1.7+k*.45,.52,.19,'#f7e0ad');
    }
 }
 return sector(b,city,215,worldMaterial,false,true,'Sign '+text);
}
const allStops=[...new Map([...ruleStops,...LESSONS.flatMap(l=>l.stops)].map(x=>[x.s,x])).values()];
terrain();mainRoad();returnLinks();NODES.forEach(intersection);
LETGO.forEach(l=>paint(l.s,'LET GO'));
const stopPaint=allStops.filter(x=>x.kind!=='end').map(x=>({s:x.s,mesh:paint(x.s,x.kind==='dip'?'DIP':'CAR STOP')}));
// A translucent film follows the track every 20 cm. One texture per lesson
// keeps the metre ticks in survey units, including the fractional end ticks.
let stopFilm=null,filmTolerance=0;
function zonePaint(tolerance){
 return canvasTex(768,1024,(c,w,h)=>{
   const unit=h/(tolerance*2);
   const g=c.createLinearGradient(0,0,w,0);
   for(const [u,col] of [[0,'#73ffd000'],[.11,'#42edbb80'],[.35,'#27edb339'],[.5,'#42edbb16'],[.65,'#27edb339'],[.89,'#42edbb80'],[1,'#73ffd000']])g.addColorStop(u,col);
   c.fillStyle=g;c.fillRect(0,0,w,h);
   c.save();c.shadowColor='#9dffe3';c.shadowBlur=24;c.strokeStyle='#a3ffdc';c.lineWidth=9;
   c.strokeRect(56,5,w-112,h-10);c.restore();
   for(let side of [-1,1]){
     c.save();
     if(side===1){c.translate(w,0);c.scale(-1,1);}
     for(let m=-Math.floor(tolerance);m<=Math.floor(tolerance);m++){
       const y=h*.5+m*unit;
       if(m){
          c.fillStyle='#ddfff6';c.fillRect(56,y-4,56,8);
          c.fillStyle='#d8fff6ac';c.fillRect(56,y-3+unit/2,23,6);
       }
     }
     c.shadowColor='#fff3ac';c.shadowBlur=21;
     polygon2(c,'#fffde1',73,h*.5-53,73,h*.5+53,143,h*.5);
     c.restore();
   }
   c.fillStyle='#04372e89';c.fillRect(36,h*.5-.145*unit,w-72,.29*unit);
   c.shadowColor='#ffe773';c.shadowBlur=38;
   c.fillStyle='#fffdd8';c.fillRect(22,h*.5-.134*unit,w-44,.268*unit);
 });
}
function makeZone(s){
 const geometry=new THREE.BufferGeometry();
 const pos=new THREE.BufferAttribute(new Float32Array(41*6),3);
 const uv=[],indices=[];
 for(let j=0;j<=40;j++){
    uv.push(0,j/40,1,j/40);
    const k=j*2;
    if(j)indices.push(k-2,k-1,k,k,k-1,k+1);
 }
 geometry.setIndex(indices);geometry.setAttribute('position',pos);
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 const mesh=new THREE.Mesh(geometry,stopFilm);
 mesh.name='Stop zone '+s;mesh.renderOrder=5;mesh.matrixAutoUpdate=false;
 zoneGroup.add(mesh);return mesh;
}
const zones=new Map(),zoneGroup=new THREE.Group();city.add(zoneGroup);
function setStopPaint(plan){
 const tol=plan.tolerance||tolerances[tierOf[plan.id]];
 if(!stopFilm)stopFilm=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,forceSinglePass:true});
 const redraw=tol!==filmTolerance;
 if(redraw){
    stopFilm.map?.dispose();
    stopFilm.map=zonePaint(tol);filmTolerance=tol;
 }
 const enabled=new Set(plan.stops.map(st=>st.s));
 for(let {s,mesh}of stopPaint)mesh.userData.inactive=!enabled.has(s);
 for(const {s}of allStops){
    if(!zones.has(s))zones.set(s,makeZone(s));
    const mesh=zones.get(s);mesh.visible=enabled.has(s);
    if(!redraw)continue;
    const pos=mesh.geometry.attributes.position;
    for(let j=0;j<=40;j++){
       const at=s+tol*(j/20-1);
       pos.setXYZ(j*2,...offsetPoint(at,-2.71,.079));
       pos.setXYZ(j*2+1,...offsetPoint(at,2.71,.079));
    }
    pos.needsUpdate=true;mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingSphere();
 }
}
setStopPaint(LESSONS.find(l=>l.id==='EX'));
