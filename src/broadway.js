// Broadway runs beneath Hyde, with frontage streets at deck level.
// OSM 8921175 / 26938250 put the west portal 54 m east of the rail.
// The playable centre line is maintained on the northerly surface road.
ART.add('portal',2,1,(g,w,h)=>{
 fillRect(g,fade(g,0,0,0,h,'#bfb9a1','#f3e7d3','#d4cbb6'),0,0,w,h);
 ink(g,'#5e5751','B R O A D W A Y',w/2,h*.327,45,w*.961,'bold','serif');
 ink(g,'#5e5751','T U N N E L',w/2,h*.737,39,w*.827,'bold','serif');
});
// As the side streets dip west of the bridge, the lower road meets
// them at Larkin. Match the same sampled chords as the mesh so tyres
// keep contact all the way through the changing grade.
function boreFloor(x){
 const at=t=>-8.322+.036*t-1.757*smooth((-t-75)/53);
 if(x>=-74)return at(Math.min(x,54.31));
 const first=widths(ST.Broadway)[0]-4.6;
 const a=Math.max(-145.8,first-Math.floor((first-x)/4.8)*4.8);
 const c=Math.max(-145.8,a-4.8);
 return a===c?at(c):mix(at(a),at(c),clamp((x-a)/(c-a)));
}
function broadwayApproach(b,f,side,edge){
 const portal=54.31,kerb=3.79,A=5.34,B=19.76;
 const top=(x,z)=>{
    const p=f.at(x,0,z);
    return lotHeight(p[0],p[2])-f.origin[1];
 };
 const abutment=edge+side*(side>0?.336:.521);
 const bridge=z=>P(ST.Broadway-z).y-f.origin[1];
 const grade=(x,z)=>Math.abs(x)<13?bridge(z):top(x,z);
 const slab=(x,t,z,r,y,Y,c,tile,sh=null,mesh=b)=>{
    mesh.quad(f.at(x,y,r),f.at(t,Y,r),f.at(t,Y,z),f.at(x,y,z),c,tile,sh);
 };
 const strip=(x,t,z,r,dy,c,tile='blank',sh=null)=>{
    b.quad(f.at(x,grade(x,r)+dy,r),f.at(t,grade(t,r)+dy,r),
       f.at(t,grade(t,z)+dy,z),f.at(x,grade(x,z)+dy,z),c,tile,sh);
 };
 const stone='#bcb4a4',green='#465955',joint='#575655';
 const wall=(x,t,z,y,Y,l,L,c=stone)=>{
    b.quad(f.at(x,y,z),f.at(t,Y,z),f.at(t,L,z),f.at(x,l,z),c,'paving',[.45,.475,1,1]);
 };
 const rail=(a,c,axis=0)=>{
    const n=Math.ceil(Math.hypot(c[0]-a[0],c[2]-a[2])/2.15);
    const at=(u,dy)=>[mix(a[0],c[0],u),mix(a[1],c[1],u)+dy,mix(a[2],c[2],u)];
    for(let i=0;i<=n;i++){
       const [x,y,z]=at(i/n,0);
       f.box(x,y+.547,z,.125,.977,.125,green);
       f.box(x,y+.063,z,.175,.123,.175,'#263638');
       f.box(x,y+.145,z,.161,.043,.161,'#5d6857');
       f.box(x,y+.934,z,.172,.145,.172,'#38514f');
       f.box(x,y+1.049,z,.155,.052,.155,'#657b72');
       if(i===n)break;
       for(let k=1;k<6;k++){
          const p=at((i+k/6)/n,0);
          if(!axis)f.face(p[0],p[1]+.532,p[2],.043,.803,green);
          if(axis)f.child(p[0],p[1]+.532,p[2],PI*.5).face(0,0,0,.043,.803,green);
       }
    }
    for(const h of [.142,.918,1.01])f.rod(at(0,h),at(1,h),h===1.01?.061:.037,green,4);
 };
 const xFar=side<0?-145.8:54.31;
 // Hollow out the lower road. Widen the rim over the traffic lanes to
 // cover the abutments and the joint between the street and the Hyde deck.
 for(let j=0;j<39;j++){
    let x=edge+j*side*4.8,t=x+side*4.8;
    const lo=Math.min(x,t),hi=Math.max(x,t);
    const max=side>0?129:145.8;
    if(Math.abs(x)>=max){
       strip(lo,hi,kerb,kerb+4.55,.151,WHITE,'walk');
       wall(lo,hi,kerb,grade(lo,kerb)-.11,grade(hi,kerb)-.11,grade(lo,kerb)+.15,grade(hi,kerb)+.15);
       continue;
    }
    strip(lo,hi,kerb,A,.151,WHITE,'walk');
    wall(lo,hi,kerb,grade(lo,kerb)-.022,grade(hi,kerb)-.022,grade(lo,kerb)+.151,grade(hi,kerb)+.151);
    strip(lo,hi,B,20.79,.149,WHITE,'walk');
    strip(lo,hi,20.79,23.4,-.015,'#d7d3cd','road');
    strip(lo,hi,23.4,25.93,-.015,'#ccc9bf','road');
    strip(lo,hi,25.93,30.21,.151,'#c3c0b8','walk');
    for(const k of [20.79,25.93])wall(lo,hi,k,grade(lo,k)-.105,grade(hi,k)-.105,grade(lo,k)+.151,grade(hi,k)+.151);
    // A buried apron closes the property line in the steep rear courts.
    strip(lo,hi,30.21,34.07,.044,'#99908b','walk');
    wall(lo,hi,30.21,grade(lo,30.21)-.18,grade(hi,30.21)-.18,grade(lo,30.21)+.15,grade(hi,30.21)+.15);
    if(side>0&&t>portal||side<0&&t<xFar){
       const a=side>0?Math.max(x,portal):t,c=side>0?t:Math.min(x,xFar);
       const end=side<0||t>95;
       strip(a,c,A,B,.073,end?'#afaaa3':'#acb187',end?'walk':'meadow');
       if(!end)strip(a,c,11.48,13.09,.114,'#dad3c3','walk');
       if(side>0&&x<portal)strip(portal,portal+.74,A,B,.161,'#a5a69c','walk');
    }
    if(side*(x-xFar)>=0)continue;
    t=side>0?Math.min(t,xFar):Math.max(t,xFar);
    const floor=boreFloor(x),floor2=boreFloor(t);
    for(const z of [A,B]){
       const y=grade(x,z)+.327,Y=grade(t,z)+.327;
       pourWall(f,x,t,z,floor-.166,floor2-.166,y,Y,z===A?1:-1);
       slab(x,t,z-.217,z+.217,y+.007,Y+.007,'#dfd4bc','paving');
       rail([x,y,z],[t,Y,z]);
       wall(x,t,z+(z===A?.066:-.066),y-.563,Y-.563,y-.348,Y-.348,'#99968d');
       f.box(x,(floor+y)*.5,z,.164,y-floor,.237,shade(stone,.827));
       f.box(x,(floor+y)*.5,z+(z===A?.124:-.124),.06,y-floor,.035,'#887e70');
       const k=z===A?A+.48:B-.48;
       slab(x,t,k-.49,k+.49,floor+.148,floor2+.148,'#c7bdaf','walk');
       const lane=z===A?k+.479:k-.479;
       wall(x,t,lane,floor-.023,floor2-.023,floor+.151,floor2+.151,'#ddd9cd');
       slab(x,t,lane-.105,lane+.102,floor+.151,floor2+.151,'#d9d3be','blank');
    }
    for(let k=0;k<4;k++){
       const z=A+.936+3.137*k;
       slab(x,t,z,z+3.167,floor,floor2,'#e1dcda','road');
       if(k%2===1&&j%2===0)slab(x,t,z-.066,z+.066,floor+.021,floor2+.021,'#d2cdbb','blank');
    }
    slab(x,t,12.31,12.65,floor+.085,floor2+.085,'#bfad8a','blank');
 }
 // Hyde Street bridge. Follow the two edges of the continuous footway.
 for(let a=A;a<B;a+=1.612){
    const c=Math.min(B,a+1.612),q=abutment-side*.127;
    const y=bridge(a),Y=bridge(c);
    b.quad(f.at(abutment,y-1.39,a),f.at(abutment,Y-1.39,c),f.at(abutment,Y+.293,c),f.at(abutment,y+.293,a),stone,'paving',[.441,.441,1,1]);
    b.quad(f.at(abutment+side*.075,y+.31,a),f.at(abutment+side*.075,Y+.31,c),f.at(q-side*.244,Y+.31,c),f.at(q-side*.244,y+.31,a),'#d2c5ab');
    f.box(q,y-.522,a,.563,1.607,.196,stone);
    const z=(a+c)*.5;
    const tint=j=>shade(stone,j);
    f.box(q+side*.106,y-.88,z,.188,.922,c-a-.158,tint(.787));
    f.box(q+side*.168,y-1.347,z,.409,.115,c-a+.013,tint(.622));
    f.box(q+side*.146,y-.356,z,.36,.086,c-a+.008,tint(.971));
    f.box(q+side*.128,y-.256,z,.415,.129,c-a+.012,tint(.904));
    // Shallow reveals sit inside the fascia. Draw their casting lines
    // in the wall material to keep the stained concrete clear of the joints.
    const left=a+.093,right=c-.092,phase=Math.floor((a-A)/1.61);
    const wallNormal=[f.rx*side,0,f.rz*side];
    const outer=abutment+side*.083;
    const upright=(u,v,d,h,base,shade)=>{
       const pts=[f.at(outer,y+d,u),f.at(outer,y+d,v),f.at(outer,y+h,v),f.at(outer,y+h,u)];
       if(side>0)pts.reverse();
       retainingPanels.quad(...pts,base,[a/9,.526+d*.342,c/9,.526+h*.342],
          side>0?shade.slice().reverse():shade,wallNormal);
    };
    if(right-left>.16){
       upright(left,right,-1.273,-1.151,'#bfb8ac',[.441,.462,.88,.87]);
       upright(left,right,-1.151,-.551,'#e9e1d0',[.795,.843,.856,.883]);
       upright(left,right,-.551,-.407,'#d1cbbc',[.812,.806,.422,.389]);
       for(const z of [left+.046,right-.046]){
          f.box(outer+side*.006,y-.837,z,.037,.848,.038,'#968e79');
          f.box(outer+side*.027,y-1.028,z,.021,.337,.039,'#76634a');
       }
       if(phase===2||phase===6){
          // Bronze scupper and the short rust streak below it.
          const outlet=f.child(outer+side*.031,y-.686,(a+c)*.5,side*PI*.5);
          outlet.box(0,0,0,.416,.136,.093,'#867156');
          outlet.face(0,0,.049,.368,.108,'#252628');
          for(let l=-4;l<=4;l++)outlet.box(l*.041,0,.056,.017,.111,.019,'#7c6c52');
          outlet.box(0,-.075,.035,.437,.029,.138,'#b79565');
       }
    }
    // Overhang of the lower beam and the face of the bearing plate.
    f.box(abutment+side*.102,y-1.413,z,.356,.066,c-a+.002,'#57544b');
    f.box(abutment+side*.273,y-1.343,z,.044,.061,c-a+.002,'#9c8e78');
    f.box(abutment+side*.272,y-.305,z,.068,.034,c-a+.01,'#7e725e');
    const pier=f.child(abutment+side*.18,y-.821,a,side*PI*.5);
    pier.box(0,0,0,.156,.987,.027,'#bcb3a2');
    pier.box(0,-.398,.015,.197,.134,.059,'#8d8578');
    if(phase<9)for(const level of [-.406,.373]){
       const m=level>0?.016:.049;
       pier.box(0,level,m,.088,.084,.024,'#716650');
       pier.box(0,level,m+.022,.056,.05,.021,'#a79878');
    }

 }
 rail([abutment,.31,A],[abutment,bridge(B)+.31,B],1);
 for(let z of [A,B])f.box(abutment,bridge(z)+.634,z,.46,1.576,.464,stone);
 if(side<0){
    // Same asphalt under both aprons. No open ground under the tracks.
    const other=widths(ST.Broadway)[1]+4.946;
    for(let i=0;i<4;i++){
       const z=A+.938+3.137*i;
       slab(edge,other,z,z+3.151,boreFloor(edge),boreFloor(other),'#c9c1b7','road');
       if(i%2)for(let x=edge+.074;x<other-3.7;x+=6.35){
          const t=x+3.67;
          slab(x,t,z-.089,z+.089,boreFloor(x)+.021,boreFloor(t)+.021,'#c4c1b7','blank');
       }
    }
    for(let z of [A+.475,12.53,B-.475]){
       const u=z===12.53?.315:.481;
       slab(edge,other,z-u,z+u,boreFloor(edge)+.145,boreFloor(other)+.145,'#c2bdad','walk');
       for(let r of [z-u,z+u]){
          wall(edge,other,r,boreFloor(edge)-.08,boreFloor(other)-.08,boreFloor(edge)+.142,boreFloor(other)+.142,'#bdb7ab');
          slab(edge,other,r-.118,r+.118,boreFloor(edge)+.163,boreFloor(other)+.163,'#c6b9a3','blank');
       }
    }
    lowerRoadLighting(f,edge,other,A,B);
    slab(abutment,other,A,B,-1.31,-1.31,'#615f5d','paving');
    for(let z of [A,12.53,B]){
       const centre=z===12.53;
       for(let i=0;i<4;i++){
          const X=mix(abutment+.13,other-.189,i/3);
          const low=boreFloor(X)+.056,top=-1.21;
          f.box(X,(low+top)*.5,z,.678,top-low,.472,'#a9a49a');
          f.box(X,top-.361,z,1.196,.772,.613,'#bfb7ab');
          f.box(X,top-.797,z,.871,.156,.556,'#b2ab9e');
          f.box(X,low+.524,z,.817,1.156,.534,'#847e75');
          if(centre&&(i===3||i===0)){
             const sign=f.child(X+(i?.368:-.368),low+1.689,z,i?PI*.5:-PI*.5);
             sign.face(0,0,0,.391,1.196,'#222522');
             for(let j=0;j<4;j++)sign.face(0,j*.282-.447,.01,.369,.116,'#edcb75');
          }
       }
       f.box((abutment+other)*.5,-1.56,z,other-abutment,.479,.554,'#ada795');
       if(centre)continue;
       const side=z===A?1:-1;
       pourWall(f,edge,other,z,boreFloor(edge)-.166,boreFloor(other)-.166,-1.208,-1.208,side);
       for(let offset of [-2.36,-2.49]){
          f.rod([edge,offset,z+side*.23],[other,offset,z+side*.23],.06,'#514f4c',6);
       }
    }
    for(let z of [6.38,11.36,13.53,18.61]){
       for(let x=-10;x<10;x+=3.86){
          f.box(x,-1.481,z,1.569,.169,.317,'#66645f');
          f.box(x,-1.58,z,1.386,.122,.292,[2.93,1.86,.899]);
       }
    }
    return;
 }
 // Two vaults, a recessed lining and a stepped face on the west portal.
 const floor=boreFloor(portal),rim=grade(portal,A);
 const bore=f.child(portal,floor,12.55,-PI*.5);
 const fill='#978e7f',band='#d5c8ae',topY=rim-floor+.34;
 bore.box(0,topY-.45,-.44,14.47,.91,.889,fill,'paving');
 bore.box(0,topY,-.32,14.86,.197,1.143,band);
 bore.face(0,topY-.551,.077,3.65,.89,WHITE,'portal');
 for(const side of [-1,1]){
    const g=bore.child(side*3.478,0,0);
    const outline=(x,depth)=>g.at(x,3.698+1.786*Math.sqrt(Math.max(0,1-x*x/10.57)),depth);
    for(let j=0;j<18;j++){
       const a=3.25*Math.sin((j/18-.5)*PI),c=3.25*Math.sin(((j+1)/18-.5)*PI);
       const u=outline(a,0),v=outline(c,0);
       b.quad(u,v,g.at(c,topY-.89,0),g.at(a,topY-.89,0),fill);
       b.quad(u,v,outline(c,-13.81),outline(a,-13.81),'#544c46','blank',[1,1,.12,.12]);
       b.quad(outline(a,.035),outline(c,.035),outline(c,-.221),outline(a,-.221),band);
       const upper=k=>g.at(k*1.053,3.872+1.82*Math.sqrt(Math.max(0,1-k*k/10.57)),.035);
       b.quad(outline(a,.035),outline(c,.035),upper(c),upper(a),j%2?band:shade(band,.83));
       b.quad(outline(a,-13.8),outline(c,-13.8),outline(c,-51.04),outline(a,-51.04),'#645348','blank',[.231,.231,.021,.021]);
       b.tri(outline(a,-50.93),outline(c,-50.93),g.at(0,2.87,-50.93),'#110f13');
    }
    g.face(0,1.93,-50.93,6.864,3.97,'#111116');
    g.top(0,.001,-32.4,6.88,37.48,'#997a72','road',[.346,.346,.082,.082]);
    for(let i=0;i<6;i++){
       const D=-13.86-6.159*i;
       g.top(0,.026,D-1.37,.152,2.91,shade('#806e69',.45-.06*i));
       for(const s of [-1,1]){
          g.box(s*3.134,3.36,D-1.23,.124,.158,1.244,shade('#fec479',1.781-.265*i));
          const W=g.child(s*3.25,1.791,D-3.102,-s*PI*.5);
          W.face(0,0,0,6.34,3.89,shade('#705440',.535-.09*i),'paving',[.345,.345,.816,.816]);
          W.face(0,.392,.024,6.34,.19,shade('#e5a358',.722-.122*i));
       }
    }
    g.top(0,.001,-6.91,6.88,13.94,'#dad1bd','road',[.864,.854,.147,.132]);
    g.top(0,.023,-2.44,.128,2.85,'#b6ac99','blank',[.651,.651,.28,.28]);
    g.top(0,.023,-8.46,.128,2.85,'#807d72','blank',[.351,.351,.146,.146]);
    for(let sign of [-1,1]){
       const h=g.child(sign*3.25,1.78,-6.87,-sign*PI*.5);
       h.face(0,0,0,13.8,3.92,'#68615b','paving');
       for(let j=0;j<4;j++){
          const z=-j*3.2-1.33;
          g.box(sign*3.128,3.36,z,.139,.182,1.325,[3.18,1.875,.613]);
          h.face(z+6.87,.121,.029,3.12,.318,'#c2a56c');
          h.face(z+6.87,.121,.035,.741,.109,[2.181,1.27,.388]);
       }
    }
 }
 for(let z of [0,-7.01,7.01]){
    bore.box(z,1.89,-.466,.586,3.98,.991,fill,'paving');
    bore.box(z,(3.74+topY)*.5,-.41,.644,topY-3.74,.731,fill,'paving');
    bore.box(z,3.694,-.311,.593,.188,.827,band);
    bore.box(z,.481,-.415,.631,1.076,.922,'#756f69');
 }
 mountCut();
 // Follow the surveyed doorstep elevations through the recessed court.
 // The road apron alone stops nearly ten metres before the back stairs.
 for(let i=0;i<13;i++){
    const x=27.13+i*1.51,t=x+1.51;
    for(let k=0;k<14;k++){
       const z=30.21+k*1.43;
       strip(x,t,z,z+1.43,.146,(i+k)%4?'#afaba1':'#bcb7ae','walk');
    }
 }
 // Stained timber across the rear garden, with downhill posts set
 // independently so the lower plank always meets the paving.
 const z=43.14;
 for(let i=0;i<=8;i++){
    const x=29.91+i*1.84,t=x+1.84;
    const h=grade(x,z),r=grade(t,z);
    f.box(x,h+1.147,z,.133,2.1,.162,'#5b483f');
    f.box(x,h+2.215,z,.178,.069,.2,'#a1967e');
    if(i===8)break;
    for(let k=0;k<11;k++){
       const y=k*.179+.13;
       b.quad(f.at(x,h+y,z),f.at(t,r+y,z),f.at(t,r+y+.175,z),f.at(x,h+y+.175,z),
           ['#715341','#7e6252','#806250'][(i*2+k)%3]);
    }
    f.rod([x,h+2.122,z],[t,r+2.122,z],.067,'#93806b',4);
 }
 rail([portal,rim+.33,A],[portal,rim+.33,B],1);
 for(const z of [6.024,18.986]){
    for(let x=55.18;x<91;x+=1.68){
       const y=grade(x,z);
       f.box(x,y+.141,z,1.718,.264,.648,'#877461');
       f.box(x,y+.24,z,1.75,.131,.721,'#cbc0ac');
    }
 }
 for(let z of [9.395,15.64]){
    const y=grade(67,z);
    const seat=f.child(67,y+.064,z,z>13?PI:0);
    for(let k=0;k<5;k++){
       seat.box(0,.447,.112*k-.232,2.24,.057,.093,'#89624a');
       seat.box(0,.53+k*.092,-.241,2.24,.079,.049,'#875f42');
    }
    for(let x of [-.83,.83])seat.box(x,.231,0,.091,.466,.38,iron);
 }
 for(let x=57;x<89;x+=1.192){
    strip(x,x+1.23,10.822,13.912,.211,'#ccc1ab','walk');
 }
}
