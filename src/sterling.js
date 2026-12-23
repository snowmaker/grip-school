// Alice Marble courts. Build a level playing surface on the crown with a
// retaining wall on three sides. The Hyde and Lombard kerbs stay at grade.
function sterlingGrounds(){
 const b=new Batch(),r=rand(9272),survey=sterlingSurvey;
 const points=list=>Array.from({length:list.length/2},(_,i)=>[list[i*2]*.1,list[i*2+1]*.1]);
 const height=97.46,stone='#968677',coping='#cbbda7',wire='#30443f',line='#dee3d4';
 const H=(x,z)=>{
    const edge=Math.min(-747-x,z+2045,x+872,-1964.55-z);
    const court=Math.min(-758.19-x,z+2035.6,x+815.7,-1977.71-z);
    const level=lotHeight(x,z);
    const mound=3.81*smooth(edge/8.1)*smooth((x+834)/15);
    const bank=Math.min(height-.28,Math.max(level,level+mound));
    const taper=clamp((court+11)/11);
    return mix(level-.081,mix(bank,Math.max(bank,92.12+taper*2.4),smooth((x+835)/17)),smooth(edge/7.5));
 };
 // A steep grass face is almost tangent to the afternoon sun. Calculate
 // its soft planted shadows at the roots. Using a half-float shadow receiver
 // this close to tangency caused dark parallel bands along the entire bank.
 const grass=new Batch(),plants=[];
 // Follow the surveyed footpaths, resampling the slope on their outer edges.
 for(const path of survey.footways.slice(0,8)){
    const vertices=points(path);
    for(let j=1;j<vertices.length;j++){
       const [x,z]=vertices[j-1],[endX,endZ]=vertices[j],lx=endX-x,lz=endZ-z;
       const dist=Math.hypot(lx,lz),n=Math.ceil(dist/1.29);
       const pt=(i,side)=>{
          const X=x+lx*i/n+side*lz/dist*.86,Z=z+lz*i/n-side*lx/dist*.86;
          return [X,H(X,Z)+.116,Z];
       };
       for(let i=0;i<n;i++)b.quad(pt(i,1),pt(i+1,1),pt(i+1,-1),pt(i,-1),'#b19d81','walk');
    }
 }
 // Diamond links fade to a fine haze down the block. Mipmapped alpha
 // avoids one-pixel black edges while the car moves past the railing.
 const net=new Batch(),canvas=document.createElement('canvas');
 canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d');
 for(let i=-256;i<=512;i+=9){
    traceLine(ctx,'#f7fff4',i,0,i+243,256,.94);
    traceLine(ctx,'#e6ebde',i,0,i-243,256,.95);
 }
 const weave=new THREE.CanvasTexture(canvas);
 weave.colorSpace=THREE.SRGBColorSpace;
 const mesh=softenDistant(new THREE.MeshLambertMaterial({
    map:weave,transparent:true,depthWrite:false,vertexColors:true,side:THREE.DoubleSide
 }));
 mesh.forceSinglePass=true;
 const fence=points(survey.fence),at=(x,z)=>[x,height,z];
 const panel=(a,d,h,base,gate=false)=>{
    const [x,z]=a,[X,Z]=d,len=Math.hypot(X-x,Z-z);
    const f=new Frame(b,at((X+x)*.5,(Z+z)*.5),(X-x)/len,(Z-z)/len);
    if(base){
       // A narrow coping above earth-stained retaining courses.
       const n=Math.ceil(len/5);
       for(let j=0;j<n;j++){
          const u=len*((j+.5)/n-.5);
          f.face(u,-5.021,0,len/n+.012,10,stone,'limestone',[.38,.38,1,1]);
          f.box(u-len/n/2,-4.4,0,.23,8.8,.36,'#a89781');
       }
       f.box(0,.022,0,len+.062,.17,.382,coping,'limestone');
    }
    const n=Math.ceil(len/3.51);
    const soft=new Frame(net,f.origin,f.rx,f.rz);
    for(let i=0;i<n;i++){
       const u=(i/n-.5)*len;
       f.box(u,h*.502,0,.084,h*1.038,.084,wire);
       if(gate&&i===n-1)continue;
       soft.face(u+len/n*.5,h*.5,0,len/n,h-.084,'#2b3a33',[0,0,1,1]);
       if(i%4===0)f.rod([u,.42,0],[u+len/n,h,0],.04,wire,4);
    }
    for(const y of [.173,h*.47,h])f.box(0,y,0,len,.066,.07,wire);
 };
 for(let i=1;i<fence.length;i++)panel(fence[i-1],fence[i],3.74,true,i===2);
 panel(...points(survey.line),3.27,false,true);
 const climb=new Frame(b,[-773.67,height,-1977.70]);
 const rise=clamp((height-H(-773.67,-1976.03))/5,.062,.19);
 for(let i=0;i<6;i++){
    climb.box(0,-rise*i-.103,.163+i*.308,2.16,.302,.344,'#ac9d8b','limestone');
 }
 for(const q of [-1,1]){
    for(let i of [0,5])climb.rod([q,-rise*i,.154+i*.31],[q,.953-rise*i,.154+i*.31],.044,wire);
    climb.rod([q,.953,.154],[q,.953-rise*5,1.704],.042,wire);
 }
 sector(net,city,342,mesh,false,false,'Court fence');
 const surface=(packed,c,y)=>{
    const p=points(packed);
    b.quad(...p.slice(0,4).map(([x,z])=>[x,height+y,z]),c);
 };
 const center=packed=>{
    const [[x,z],[u,v],[X,Z]]=points(packed);
    return new Frame(b,at((x+X)/2,(z+Z)/2),(u-x)/Math.hypot(u-x,v-z),(v-z)/Math.hypot(u-x,v-z));
 };
 // Two adjoining aprons are separate colours.
 surface(survey.club,'#59775d',0);
 const pad=[fence[9],fence[0],fence[3],fence[6]];
 b.quad(...pad.map(([x,z])=>at(x,z)),'#99715b');
 for(const packed of survey.tennis){
    const f=center(packed);
    f.top(0,.026,0,10.97,23.73,'#476983');
    for(let q of [-1,1]){
       for(let w of [4.112,5.478])f.top(q*w,.078,0,.142,23.84,line);
       f.top(0,.078,q*11.893,11.04,.161,line);
       f.top(0,.078,q*6.396,8.31,.142,line);
       f.box(q*6.12,.561,0,.116,1.122,.116,wire);
       f.rod([q*6.12,1.049,0],[0,.923,0],.047,line,5);
       f.rod([q*6.12,.877,0],[0,.751,0],.088,wire,4);
       for(let k=1;k<=4;k++)f.rod([q*6.12,.18*k,0],[0,.177*k-.04,0],.027,wire,3);
    }
    f.top(0,.078,0,.146,12.8,line);
 }
 const f=center(survey.basketball).child(0,0,0,PI*.5);
 f.top(0,.032,0,28.73,16.56,'#446d70');
 f.top(0,.071,0,.126,16.63,line);
 for(const q of [-1,1]){
    f.top(0,.071,q*8.29,28.91,.124,line);
    f.top(q*14.39,.071,0,.128,16.64,line);
    f.top(q*11.56,.055,0,5.46,5.36,'#99604b');
    f.top(q*8.78,.071,0,.114,5.62,line);
    for(const side of [-1,1])f.top(q*11.56,.071,side*2.73,5.693,.114,line);
    f.box(14.55*q,1.703,0,.139,3.47,.154,wire);
    f.box(13.84*q,3.35,0,1.53,.135,.12,wire);
    f.box(13.05*q,3.56,0,.156,1.18,1.884,line);
    f.box(12.68*q,3.09,0,.611,.099,.491,'#ce5737');
    let last;
    for(let i=0;i<=28;i++){
       const a=i*PI/28,point=[q*(8.78-1.81*Math.sin(a)),.096,1.81*Math.cos(a)];
       if(last)f.rod(last,point,.062,line,4);
       last=point;
    }
 }
 const wall=center(survey.practice);
 wall.top(0,.043,0,11.908,8.28,'#556d5a');
 wall.box(0,1.887,-4.01,11.84,3.77,.24,'#345648');
 wall.box(0,.957,-3.87,11.81,.077,.06,line);
 const shrub=(x,z,size)=>{
    plants.push([x,z,size*.96]);
    const y=H(x,z)+size*.35,rim=new Frame(groveAt(x,z).spray,[x,y,z]);
    const tone=choose(r,['#637938','#708a4c','#556736','#72805a','#88964a','#4e693d']);
    for(let i=0;i<3;i++)cluster(rim,r,(r()-.5)*size*.3,0,0,size*1.834,size*1.246,tone,r()*.9+i*1.04,'spray'+i);
    if(r()<.34)cluster(rim,r,.2,size*.26,.16,size*.73,size*.69,choose(r,['#ce833d','#c87ca3','#c7c1ae']),r()*PI,'spray4');
 };
 for(const border of survey.hedges)for(const [x,z]of points(border))shrub(x,z,1.03);
 for(let j=0;j<170;j++){
   const east=j<94,x=east?-749.21-r()*7.43:-756-r()*68.11,z=east?-1970-r()*71:-2037.43-r()*6.53;
   shrub(x,z,.991+r()*1.49);
 }
 // Low runners bridge the space between the high banks and the paving.
 for(let i=0;i<104;i++){
    const x=i<52?-747.9-r()*1.92:-750-r()*79,z=i<52?-1969-r()*72:-2043.2+r()*1.17;
    shrub(x,z,.375+r()*.612);
 }
 const specimens=[[-751,-1972,8],[-754,-1983,11],[-750,-1991,7],[-754,-2004,13],[-752,-2011,9],
    [-754,-2027,9],[-750,-2036,10],[-761,-2041,8],[-779,-2041,11],[-788,-2039,9],[-808,-2042,8],
    [-822,-2016,14],[-819,-2023,10],[-822,-1997,12],[-828,-1991,8],[-864,-2010,11],[-838,-1977,13],
    [-851,-1989,9],[-852,-1969,14],[-862,-2040,8],[-866,-2029,11],[-865,-1997,10],[-854,-2033,8],[-848,-2040,13],[-837,-2039,12],
    [-824,-2040,11],[-834,-2028,9],[-864,-1973,9],[-821,-1972,10]];
 specimens.forEach(([x,z,h],i)=>treeAt([x,H(x,z)-.36,z],h,985197+i,i%4===0?'cypress':i%3===0?'small':'fig',.951));
 // A finer patch faces the car at the corner. The crown and individual
 // plants darken the turf, with a softer falloff underneath the taller trees.
 const nx=106,nz=74,rows=[];
 const diversity=rand(1217);
 for(let j=0;j<=nz;j++){
    const row=[];
    const z=mix(-2045.5,-1964.62,j/nz);
    for(let i=0;i<=nx;i++){
       const x=mix(-871,-747.16,i/nx);
       const variation=.067*Math.sin(z*.598+x*.93)+.021*Math.cos(x*2.35+z*1.95);
       let light=.985+variation+.114*(diversity()-.5);
       for(const [u,v,h]of specimens){
          const a=x-u,b=z-v;
          const across=a*.896-b*.444,toward=a*.444+b*.896;
          const d=across*across*8.5+(toward-h*.51)**2*2.84;
          if(d<h*h)light*=.52+.48*smooth(d/(h*h));
       }
       for(let k=0;k<plants.length;k++){
          const plant=plants[k],dx=x-plant[0],dz=z-plant[1],r=plant[2];
          const q=dx*dx+dz*dz;
          if(q<r*r)light*=.37+.63*smooth(q/(r*r));
       }
       row.push({pt:[x,H(x,z),z],light:Math.max(.261,light),joins:[]});
       if(!i||!j)continue;
       const a=row[i-1],b=row[i],c=rows[j-1][i],d=rows[j-1][i-1];
       if(a.pt[0]>-815&&x<-759&&c.pt[2]>-2034.9&&z<-1978.6)continue;
       [a,b,c,d].forEach((point,i)=>point.joins.push(3*(grass.count+i)));
       grass.quad(a.pt,b.pt,c.pt,d.pt,'#bfdbbe','meadow',[a.light,b.light,c.light,d.light]);
    }
    rows.push(row);
 }
 // Average the grade on both sides of every vertex, including the seams
 // between UV tiles. A slope changes the light continuously along the path.
 const Y=(i,j)=>rows[clamp(j,0,nz)][clamp(i,0,nx)].pt[1];
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const nxSlope=(Y(i-1,j)-Y(i+1,j))*nx/247.68;
    const nzSlope=(Y(i,j-1)-Y(i,j+1))*nz/161.76;
    const y=1/Math.hypot(nxSlope,1,nzSlope);
    for(const offset of rows[j][i].joins){
       grass.norm[offset]=nxSlope*y;
       grass.norm[offset+1]=y;
       grass.norm[offset+2]=nzSlope*y;
    }
 }
 sector(grass,city,686,worldMaterial,false,false,'Sterling bank');
 sector(b,city,686,worldMaterial,true,true,'George Sterling Park');
}
sterlingGrounds();
