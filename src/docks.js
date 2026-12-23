// The two museum ships, finger piers and breakwaters are part of the
// static harbour. Vessels in the shipping lanes share the same hull sections.
const marina=BAYDATA.wharf;
const mooredDraws=[];
const polishedPanes=new Batch(),mooringLines=[];
function stayAt(g,a,b){
 mooringLines.push(...g.at(...a),...g.at(...b));
}
function quayFrame(b,[x,z,a]){
 return new Frame(b,[x,0,z],Math.cos(a),-Math.sin(a));
}
function wharfSpan(b,x,z,X,Z,y=0){
 const d=Math.max(.001,Math.hypot(X-x,Z-z));
 return new Frame(b,[(x+X)*.5,y,(z+Z)*.5],(X-x)/d,(Z-z)/d);
}
function drawMooring(batch,name){
 const dock=batch.mesh(bayGroup,harbourMat,false,false);
 dock.name=name;mooredDraws.push(dock);
 return dock;
}
function tideWall(b,ring,top,deck,paint,style){
 const r=rand(style.length*3049+2773);
 const municipal=style==='municipal',mole=style==='mole',timber=style==='hyde';
 const pts=ring.slice(0,-1);
 b.roof(pts,top,deck);
 let phase=0;
 for(let k=1;k<ring.length;k++){
   const [x,z]=ring[k-1],[X,Z]=ring[k],len=Math.hypot(x-X,z-Z);
   if(len<.03)continue;
   const g=wharfSpan(b,x,z,X,Z,top);
   const base=mole?-1.21:municipal?-1.34:-.873;
   g.face(0,base/2,0,len,-base,paint,'blank',[.38,.37,1,1]);
   g.box(0,-.175,0,len+.068,.31,.39,timber?'#62564a':'#aaa79c');
   if(mole){
      for(let t=0;t<len;t+=1.636+r()*1.54){
         const h=.29+r()*.98;
         g.rod([t-.5*len,-2.42,r()*1.8-.9],[t-.5*len+r()-.5,h-.72,.5*r()-.2],
           1.4+r(),choose(r,['#87847b','#76746b','#656761','#555957']),5,.497+r()*1.25,true);
      }
      continue;
   }
   // Through piles reach below the bay plane. Intermediate braces,
   // dark wet bands and the top beam stay continuous around the curve.
   const spacing=municipal?5.624:timber?4.96:6.31;
   const n=Math.max(1,Math.round(len/spacing)),pitch=len/n;
   const height=top+1.07,diam=timber?.568:municipal?.939:.86;
   const col=timber?'#655544':municipal?'#817c6f':'#5b534b';
   g.box(0,base,0,len+.03,.295,.568,'#443e36');
   if(municipal||timber){
      g.box(0,1.117,0,len+.04,.137,.159,municipal?'#b6ae9d':'#393d3c');
      g.box(0,.592,0,len+.04,.117,.135,municipal?'#887f6f':'#555247');
   }
   const count=Math.min(260,n);
   for(let j=0;j<count;j++){
      const t=(j+.035)*pitch-len*.5;
      g.box(t,-height/2,0,diam,height,diam,col);
      g.box(t,1.-top-.733,0,diam+.064,1.04,diam+.064,'#353833');
      if(pitch>2.38){
         const brace=municipal?'#706858':'#544740';
         g.rod([t,-top+.417,0],[t+pitch*.51,base,.019],.177,brace,4);
         g.rod([t+pitch,-top+.42,0],[t+pitch*.51,base,.019],.181,brace,4);
      }
      if(timber||municipal){
          g.box(t,.546,.014,.211,1.24,.228,municipal?'#aaa192':'#635648');
          g.box(t+.458*pitch,.512,0,.131,1.12,.134,municipal?'#a6977f':'#615443');
      }
      const span=phase+pitch*j;
      if(municipal&&pitch>2.48&&Math.floor(span/24)!==Math.floor((span+pitch)/24)){
         g.rod([t,.06,0],[t,4.68,0],.119,'#474b47',6,.093);
         g.rod([t,4.61,0],[t,5.37,0],.267,'#efe6ca',6,.39,true);
         g.rod([t,5.36,0],[t,5.559,0],.41,'#373d3b',6,.01,true);
      }
   }
   phase+=len;
 }
}
function wharfWork(){
 for(const [name,ring]of Object.entries(marina.decks)){
    const b=new Batch();
    const top=name==='mole'?1.87:name==='municipal'?3.26:name==='hyde'?3.39:3.259;
    tideWall(b,unpack(ring),top,name==='hyde'?'#b19f85':'#9b9180',name==='hyde'?'#706351':'#817668',name);
    drawMooring(b,'Wharf · '+name);
 }
 const piers=new Batch();
 const r=rand(7748);
 for(const [width,points]of marina.slips){
    const p=unpack(points);
    const wide=width>2;
    for(let j=1;j<p.length;j++){
       const [x,z]=p[j-1],[X,Z]=p[j],length=Math.hypot(X-x,Z-z);
       if(length<.1)continue;
       const f=wharfSpan(piers,x,z,X,Z);
       f.box(0,.477,0,length+.46,.713,width,'#6b665b');
       f.top(0,.855,0,length+.48,width,'#c8b491');
       for(let sign of [-1,1]){
          f.box(0,.789,sign*width*.45,length+.375,.162,.27,'#847763');
          if(wide)f.box(0,.156,sign*.66,length+.069,.417,.57,'#424b4c');
       }
       const n=Math.max(1,Math.floor(length/(wide?8:18)));
       for(let k=0;k<n;k++){
          const u=(k/n-.5)*length,h=2.1+r()*1.93;
          f.rod([u,-.361,0],[u,h,0],.186,'#564f41',5,.204,true);
          f.rod([u,h-.31,0],[u,h+.02,0],.219,'#e3e0c8',5,.21,true);
       }
    }
 }
 drawMooring(piers,'Mooring fingers');
}
// Stations of a carvel hull. Flare at the bow, a rising sheer line and
// a flat transom avoid the sharp white rectangular glint of a box hull.
function marineHull(g,w,len,h,color,trim='#dfded0',detail=false){
 const b=g.b;
 const half=detail?[[0,-1],[.27,-.938],[.52,-.864],[.72,-.773],[.86,-.678],
   [.966,-.531],[1,-.398],[1,.484],[.975,.719],[.916,.851],[.804,.963],[.696,1]]:
   [[0,-1],[.58,-.809],[.94,-.583],[1,.295],[.946,.74],[.722,1]];
 const ring=half.concat(half.slice(1).reverse().map(([x,z])=>[-x,z]));
 function point([x,z],level){
    const rise=(.116*Math.max(0,-z)**3+.048*Math.max(0,z)**3)*h;
    const y=[-.51,.19*h,h+rise,h+rise+.083][level];
    return g.at(w*x*[.63,.891,1,1][level],y,len*z*[.785,.862,1,1][level]);
 }
 for(let j=0;j<ring.length;j++){
    const p=ring[j],v=ring[(j+1)%ring.length];
    const a=point(p,2),d=point(v,2);
    b.quad(point(p,0),point(v,0),point(v,1),point(p,1),shade(color,.55),'blank',[.44,.47,.82,.79]);
    b.quad(point(p,1),point(v,1),d,a,color,'blank',[.46,.47,1.08,1.06]);
    b.tri(g.at(0,h+.008,0),d,a,'#9c805b',null,UP);
    if(detail){
       g.rod([p[0]*w,a[1]-g.origin[1],p[1]*len],[v[0]*w,d[1]-g.origin[1],v[1]*len],.128,trim,5);
       const u=a.slice(),q=d.slice();
       u[1]-=.37;q[1]-=.37;
       b.quad(a,d,q,u,trim);
    }else b.quad(a,d,point(v,3),point(p,3),trim);
 }
}
const harbourRoster=[];
function yachtRow(){
 const b=new Batch(),r=rand(73291);
 for(const [x,z,a,len,beam]of marina.craft){
    const g=quayFrame(b,[x,z,a]);
    const tar='#373939',cream=choose(r,['#c7c1aa','#ceccc4','#e5e0ce','#d4d0b7']),iron='#969385';
    const canvas=choose(r,['#263f58','#9c856a','#6f2c23','#274c4a','#244468','#805f32']);
    const hull=choose(r,[cream,'#c9c5b6','#b6beb8','#283744','#cec8b0','#37545a']);
    const form=r(),type=len>13.11?form<.52?0:form<.72?1:3:len<9.86?form>.43?4:2:
        form<.45?0:form<.66?2:form<.825?1:3;
    const yacht=type===0||type===1,work=type===2;
    const h=type===4?.86:yacht?1.12:work?1.22:1.39;
    const start=b.p.length;
    marineHull(g,beam*.445,len*.493,h,hull,canvas);
    // Raised hatches, flared coamings and a recessed stern well. Each
    // kind fits the same measured berth even when the bow is reversed.
    const top=g.child(0,h,0);
    const deck=work?'#886d54':yacht?'#a28b71':'#ccc3ac';
    top.box(0,.005,0,beam*.77,.157,len*.618,deck);
    const side=r()<.5?-1:1;
    const windscreen=(y,z,wide,long,head,rake)=>{
       const w=wide*.5,l=long*.5,base=head*.381;
       const shadeWindow=choose(r,['#24323b','#364750','#304554','#476064']);
       const f=top.child(0,y,z);
       f.box(0,base*.5,0,wide,base,long,cream);
       for(let dx of [-1,1]){
          const x=w*dx;
          const p=f.at(x,base,-l),q=f.at(x,base,l),
             m=f.at(x*.816,head,l-.096),n=f.at(x*.816,head,-l+rake);
          b.quad(p,q,m,n,shadeWindow,'blank',[.73,.69,1.216,1.373]);
          const glass=f.child(.014*dx,0,0);
          polishedPanes.quad(glass.at(x,base,-l),glass.at(x,base,l),
              glass.at(x*.816,head,l-.096),glass.at(x*.816,head,-l+rake),
              '#416071','blank',[.458,.66,.91,1.31]);
          for(let k of [0,.47,1])
             f.rod([x,base,mix(-l,l,k)],[x*.821,head+.04,mix(-l+rake,l-.096,k)],.043,cream,4);
          b.quad(f.at(w,base,l*dx),f.at(-w,base,l*dx),
             f.at(-.816*w,head,l*dx+(dx<0?rake:-.096)),
             f.at(.816*w,head,l*dx+(dx<0?rake:-.096)),shadeWindow,'blank',[.79,.76,1.11,1.22]);
       }
       f.box(0,head+.023,rake*.5-.05,wide*.911,.094,long-rake+.156,cream);
    };
    if(yacht){
       const height=len*(type===0?1.14:.974)+r()*1.33;
       const mast=-.15*len,reach=height*.657;
       stayAt(top,[0,.073,mast],[0,height,mast]);
       stayAt(top,[0,height,mast],[0,.23,-.452*len]);
       stayAt(top,[0,height,mast],[0,.238,.421*len]);
       top.rod([0,.073,mast],[0,height,mast],.084,iron,6,.06);
       top.rod([0,height,mast],[0,.23,-.452*len],.039,tar,3);
       top.rod([0,height,mast],[0,.238,.421*len],.034,tar,3);
       for(let dx of [-1,1])top.rod([0,reach,mast],[dx*.356*beam,.088,.109*len],.025,tar,3);
       top.box(0,reach,mast,beam*.796,.076,.119,'#bbb7ad');
       if(height>14)top.box(0,.811*height,mast,beam*.522,.052,.106,iron);
       // Furled sail under a cloth bag on one side of the boom.
       const tip=.061*side*beam;
       top.rod([0,1.376,mast],[tip,1.62,.26*len],.178,canvas,6,.108,true);
       top.rod([0,1.237,mast],[tip,1.48,.261*len],.062,iron,4);
       for(let i=0;i<6;i++){
          const t=(i+.5)/6;
          top.rod([t*tip,1.262+.256*t,mix(mast,.26*len,t)],[t*tip,1.594+.193*t,mix(mast,.26*len,t)],.027,'#857c69',3);
       }
       top.box(0,.229,-.071*len,beam*.531,.434,len*.391,cream);
       top.box(0,.288,-.093*len,beam*.547,.182,len*.216,'#2b3636');
       top.box(0,.42,.057*len,beam*.276,.168,len*.177,'#65513c');
       top.box(0,.111,.239*len,beam*.461,.129,len*.239,'#4b443c');
       if(type===1){
          const aft=.292*len;
          top.rod([0,.047,aft],[0,.624*height,aft],.062,iron,5,.044);
          top.rod([0,.616*height,aft],[.035,.194,.423*len],.036,tar,3);
          top.rod([0,1.025,aft],[-.071,1.194,.424*len],.12,canvas,5);
       }else if(r()>.426){
          for(let dx of [-1,1])for(let dz of [.147,.318])
             top.rod([dx*beam*.284,.03,len*dz],[dx*beam*.294,1.11,len*dz-.22],.031,iron,3);
          top.box(0,1.164,.236*len-.22,beam*.637,.11,len*.217,canvas);
       }
    }else if(work){
       windscreen(.016,-.115*len,.611*beam,len*.29,1.72,.219);
       top.box(0,1.776,-.089*len,.715*beam,.15,len*.331,canvas);
       top.rod([0,1.8,-.144*len],[.05,3.84,-.096*len],.046,iron,4);
       top.box(0,2.663,-.115*len,.874,.167,.188,cream);
       top.box(.144,.409,.243*len,beam*.42,.712,len*.174,'#7e5b3a');
       for(let i=0;i<4;i++){
          const tx=(i-1.45)*beam*.168;
          top.rod([tx,.096,.366*len],[tx,.743,.366*len],.147,i%2?'#bd4f24':cream,6,.101,true);
       }
       for(let dx of [-1,1])
          top.rod([beam*.352*dx,.061,.141*len],[dx*beam*.294,2.492,.206*len],.053,tar,4);
       top.box(0,2.49,len*.206,beam*.691,.123,.113,tar);
    }else if(type===3){
       windscreen(.02,-.049*len,.779*beam,.412*len,1.59,.594);
       windscreen(1.583,.011*len,.503*beam,.216*len,.926,.447);
       top.rod([.213,2.463,.075*len],[.213,3.827,.102*len],.058,iron,4);
       top.rod([-.366,2.53,.114*len],[-.366,2.87,.114*len],.224,cream,7,.219,true);
       top.box(0,.317,.204*len,.626*beam,.416,len*.131,deck);
       top.box(0,.22,-.334*len,.46*beam,.219,len*.1,cream);
    }else{
       top.box(0,.089,-.064*len,beam*.64,.224,len*.487,'#4c5047');
       windscreen(.184,-.047*len,beam*.656,.152*len,.72,.346);
       top.box(0,.312,.233*len,beam*.582,.463,len*.106,canvas);
       top.box(0,.063,.447*len,.597,.842,.79,tar);
    }
    for(let dx of [-1,1]){
       // Rope lifelines and rubber fenders with pale caps.
       const dz=.339*len,u=dx*beam*.374;
       for(let j of [-1,1])top.rod([u,.042,j*dz],[u,.49,j*dz],.028,iron,3);
       top.rod([u,.49,-dz],[u,.49,dz],.027,iron,3);
       const v=len*(r()-.53)*.328;
       top.rod([u,.433,v],[dx*.436*beam,-.22,v+.12],.021,tar,3);
       top.rod([dx*.44*beam,-.168,v+.12],[dx*.449*beam,-.717,v+.171],.106,dx===side?cream:canvas,6,.117,true);
    }
    harbourRoster.push({type,start,end:b.p.length});
 }
 drawMooring(b,'Boats in the basin');
}
// A double-ended museum ferry. The glazed saloons sit several feet in
// from the promenade. Recesses and iron posts alternate around each end.
function museumFerry(){
 const b=new Batch(),g=quayFrame(b,marina.ferry),r=rand(95812);
 const dark='#202f36',iron='#36434a',cream='#eee1c7',red='#9f3826',green='#19504c',ochre='#aa744c';
 const deck='#978670',light='#f3e8ce';
 marineHull(g,8.25,35.12,3.31,'#1d353a','#ccac6e',true);
 function cord(f,a,v,rad=.078,colour=iron,sides=5){f.rod(a,v,rad,colour,sides,rad,true);}
 const post=(f,x,y,z,h,w,paint)=>f.box(x,y+h*.5,z,w,h,w,paint);
 function perimeter(y,w,l,R,fn){
    const corners=[[1,-1],[1,1],[-1,1],[-1,-1]];
    const ring=[];
    for(let k=0;k<4;k++){
       const [a,c]=corners[k];
       for(let j=0;j<=5;j++){
          const t=Math.PI*.5*(k-1+j/5);
          ring.push([a*(w-R)+R*Math.cos(t),c*(l-R)+R*Math.sin(t)]);
       }
    }
    for(let k=0;k<ring.length;k++){
       const [x,z]=ring[k],[X,Z]=ring[(k+1)%ring.length];
       const theta=-Math.atan2(Z-z,X-x);
       fn(g.child((x+X)*.5,y,(z+Z)*.5,theta),Math.hypot(X-x,Z-z),k);
    }
 }
 function level(h,w,l,depth,tint,cap){
    perimeter(h,w,l,Math.min(5.46,w*.754),(f,len,k)=>{
       b.tri(g.at(0,h,0),f.at(-.5*len,0,0),f.at(.5*len,0,0),cap,null,UP);
       f.face(0,-depth*.5,0,len,depth,tint,'blank',[.61,.62,1,1]);
       f.box(0,-depth,.029,len,.13,.154,green);
    });
 }
 function cabin(h,w,l,H,tone){
    perimeter(h,w,l,Math.min(3.68,w*.704),(f,len,k)=>{
       // Window heads project over the glazing to leave a warm cut line.
       f.face(0,H*.5,0,len,H,tone,'blank',[.58,.58,.48,.48]);
       const glazing=new Frame(polishedPanes,f.origin,f.rx,f.rz);
       const n=Math.max(1,Math.round(len/1.401)),bay=len/n;
       for(let i=0;i<n;i++){
          const x=(i+.5)*bay-len/2;
          const c=choose(r,['#274149','#29444c','#364f56','#645441','#28363b','#294956']);
          const door=len>8&&(i===1||i===n-2);
          if(door)f.box(x,H*.4,-.065,bay*.92,H*.79,.127,'#945035');
          const high=H*.569;
          f.face(x,H*.548,-.138,bay*.796,high,c,'blank',[.937,.916,.561,.59]);
          glazing.face(x,H*.548,-.149,bay*.789,high*.991,shade(c,1.206),'blank',[.437,.628,1.86,1.55]);
          f.box(x,H*.657,-.153,bay*.858,.065,.062,cream);
          f.box(x,H*.253,-.131,bay*.97,.093,.236,door?ochre:light);
       }
       f.box(0,H*.128,-.072,len,H*.192,.087,tone);
       f.box(0,H*.845,-.09,len,H*.125,.19,cream);
    });
 }
 function walk(h,w,l,H){
    perimeter(h,w,l,Math.min(5.46,w*.754),(f,len,k)=>{
       const n=Math.max(1,Math.round(len/2.93)),d=len/n;
       for(let j=0;j<n;j++){
          const x=d*j-len/2,high=H||1.01;
          post(f,x,0,0,high,.102,H?cream:iron);
          if(H){
             f.box(x,H-.178,0,.267,.427,.288,cream);
             if(d>1.694)for(let s of [-1,1])cord(f,[x,H-.88,0],[x+.61*s,H-.069,0],.079,cream,4);
          }
       }
       for(let i=0;i<3;i++)f.box(0,.304+i*.37,0,len,.065,.059,i===2?ochre:iron);
    });
 }
 level(3.486,8.447,31.581,.468,red,deck);
 cabin(3.48,5.637,23.74,3.18,cream);
 walk(3.48,8.242,31.403,3.166);
 level(6.893,8.484,31.488,.416,cream,deck);
 cabin(6.88,6.02,22.055,3.005,light);
 walk(6.89,8.199,31.212,3.041);
 level(10.216,8.341,31.389,.497,cream,'#acaa93');
 walk(10.209,7.557,29.743,0);
 level(10.592,4.395,17.458,.44,green,green);
 cabin(10.55,3.664,16.388,1.395,'#e0d7bb');
 level(12.112,3.885,16.957,.316,cream,'#787d6a');
 for(let sign of [-1,1]){
    const end=g.child(0,0,0,sign>0?0:PI);
    const house=end.child(0,10.18,24.658);
    house.box(0,1.346,0,6.31,2.724,5.1,green);
    house.box(0,2.024,.108,6.721,1.187,5.684,'#233b45');
    for(let t of [-1,1]){
       const front=new Frame(polishedPanes,house.origin,house.rx,house.rz);
       for(let i=-3;i<3;i++)
          front.face((i+.5)*1.116,2.02,t*2.855+.108,1.035,1.166,i%2?'#40535d':'#3f5766','blank',[.445,.591,1.24,1.91]);
       for(let i=-2;i<2;i++)front.child(t*3.379,0,0,t*PI/2).face((i+.5)*1.135,2.02,.02,.989,1.171,'#35495a','blank',[.411,.582,1.247,1.831]);
       for(let i=-3;i<=3;i++)house.box(i*1.116,2.049,t*2.864+.076,.129,1.272,.189,cream);
       for(let i=-2;i<=2;i++)house.box(3.357*t,2.05,i*1.135,.146,1.31,.131,cream);
    }
    house.box(0,2.777,0,7.71,.297,6.326,cream);
    house.box(0,2.981,0,7.641,.158,6.415,green);
    cord(house,[0,3.,0],[0,9.93,0],.111,ochre,7);
    house.box(0,7.455,0,3.437,.151,.152,cream);
    for(let s of [-1,1])cord(house,[0,7.27,0],[s*3.54,0,-3.227],.029,dark,3);
    house.rod([0,3.177,1.688],[0,4.18,1.688],.236,'#e9bf69',7,.456,true);
    end.rod([0,3.8,31.095],[0,10.433,31.095],.107,cream,7,.079);
    // Stow the ramp. A dark timber rubbing strake and overlapping
    // ivory gates trace the ends above the line of heavy rubber fenders.
    end.box(0,3.115,34.713,10.986,.424,.633,iron);
    end.box(0,2.803,34.664,10.382,.263,.611,'#704d37');
    end.box(0,3.468,33.54,9.396,.134,2.708,green);
    for(let i=-4;i<=4;i++){
       const u=i*1.126;
       end.box(u,3.557,33.53,.067,.045,2.624,'#a59172');
       if(i%2===0)end.box(u,2.426,35.029,.342,1.735,.336,'#1a2725');
    }
    for(let dx of [-1,1]){
       const gate=end.child(dx*2.49,3.543,34.621,.036*dx);
       for(let k=0;k<3;k++)gate.box(0,.227+k*.421,0,4.918,.081,.1,k===2?ochre:light);
       for(let i=0;i<=5;i++)gate.box(4.91*(i/5-.5),.588,0,.068,1.103,.107,cream);
       gate.rod([-2.348,.18,.038],[2.353,1.,.038],.072,red,4);
       const q=dx*5.181;
       end.rod([q,3.49,34.332],[q,4.913,34.332],.137,green,6,.176,true);
       end.rod([q,4.9,34.332],[q,5.141,34.332],.187,cream,6,.186,true);
       cord(end,[q,4.68,34.332],[dx*7.586,4.59,30.677],.074,iron);
       cord(end,[q,4.21,34.332],[dx*7.586,4.13,30.677],.063,iron);
       end.box(dx*6.333,3.582,32.416,1.127,.185,.595,iron);
       for(let j of [-1,1])end.rod([dx*6.333+.234*j,3.61,32.416],[dx*6.333+.234*j,4.007,32.416],.147,iron,7,.21,true);
    }
    for(let side of [-1,1]){
       const stem=side*7.36;
       end.rod([stem,9.962,21.61],[stem,10.674,21.61],.184,side<0?red:green,6,.158,true);
       end.box(side*6.107,11.04,11.88,1.787,.922,6.56,'#d1c6ae');
       for(let s of [-1,1])end.rod([side*6.107,11.01,11.88+3.28*s],
           [side*6.107,11.18,11.88+4.716*s],.82,'#d4c7a8',7,.151);
       end.box(side*6.107,11.54,11.88,1.797,.21,6.71,'#5c7774');
       for(let j of [-2.48,2.48]){
          const a=11.88+j;
          cord(end,[side*4.97,10.197,a],[side*4.97,12.68,a],.108,iron);
          cord(end,[side*4.97,12.68,a],[side*6.215,13.26,a],.127,iron);
          cord(end,[side*6.215,13.26,a],[side*6.215,11.563,a],.046,dark);
       }
    }
    // Exposed wheel covers, fan-shaped ventilation louvres and trim.
    const f=g.child(sign*8.719,3.144,0,sign*PI/2);
    f.rod([0,0,-1.287],[0,0,.653],5.72,cream,32,5.72,true);
    f.rod([0,0,.657],[0,0,.758],4.987,green,32,4.987,true);
    for(let j=1;j<24;j++){
       const t=j*PI/24;
       cord(f,[Math.cos(t)*1.036,Math.sin(t)*1.036,.801],[Math.cos(t)*4.97,Math.sin(t)*4.97,.801],.119,cream,4);
    }
    f.rod([0,0,.752],[0,0,.92],1.76,red,16,1.69,true);
    f.box(0,-.807,.041,12.11,2.451,1.916,green);
    f.box(0,.201,.918,12.172,.232,.411,cream);
    f.box(0,.736,.993,6.76,1.17,.228,red);
 }
 for(const [lo,hi,w,W,col]of [[11.91,12.665,2.26,2.26,iron],[12.56,18.54,1.506,1.444,'#b8472b'],
    [15.11,15.618,1.509,1.49,cream],[18.49,19.31,1.523,1.564,iron],[19.31,19.623,1.67,1.67,dark]]){
    g.rod([0,lo,-.246],[0,hi,-.246],w,col,18,W,true);
 }
 for(let q of [-1,1])for(let side of [-1,1]){
    cord(g,[0,18.81,-.246],[side*5.31,10.33,8.274*q],.036,dark,3);
    g.rod([3.366*side,11.627,3.831*q],[3.366*side,13.709,3.831*q],.378,cream,9,.41);
    g.rod([3.366*side,13.497,3.831*q],[3.366*side,13.852,4.675*q],.411,cream,9,.633,true);
    g.rod([3.366*side,13.852,4.675*q],[3.366*side,13.87,4.697*q],.514,red,9,.525,true);
 }
 // Double spring lines down to the pier.
 for(const u of [-28,14]){
    cord(g,[-7.616,3.68,u],[-19.39,3.41,u+4.85],.088,'#8d7153');
    cord(g,[-7.684,3.74,u+3.22],[-19.39,3.46,u+5.13],.093,'#6a5743');
 }
 drawMooring(b,'Museum ferry');
}

// A barque moored on the park side of the finger pier. All three masts
// have stays. The fore and main carry furled yards over their ratlines.
function rigTallShip(g){
 const b=g.b,r=rand(58),cream='#e1d2ac',pine='#996642',rust='#91442e',
    dark='#273436',leather='#534133',tar='#373430',copper='#a37443',paint='#eff0df';
 const rope=(a,c,d=.044,col=tar,n=3)=>{
    if(d<.065&&Math.hypot(c[0]-a[0],c[1]-a[1],c[2]-a[2])>7)stayAt(g,a,c);
    g.rod(a,c,d,col,n);
 };
 const pillar=(x,y,z,h,d,tint)=>g.rod([x,y,z],[x,y+h,z],d,tint,6,d,true);
 // Coaming, portholes and the raised quarterdeck.
 g.box(0,6.342,21.541,12.494,.738,18.87,cream);
 g.box(0,6.806,21.541,12.767,.186,19.13,pine);
 for(let side of [-1,1]){
    const f=g.child(side*7.749,3.081,0,side*PI/2);
    f.box(0,2.427,-.184,37.91,.574,.188,'#c4b695');
    for(let t=-15;t<=18;t+=3.68){
       f.rod([t,1.531,-.257],[t,1.531,.056],.304,cream,8,.32,true);
       f.rod([t,1.531,.045],[t,1.531,.075],.228,dark,8,.247,true);
    }
    for(let z=-28;z<=31;z+=1.96){
       const w=side*(7.293-.0067*Math.max(0,-z-16)**2-.0113*Math.max(0,z-19)**2);
       const t=z>12?6.931:6.078;
       pillar(w,t,z,1.06,.056,cream);
       for(let k=1;k<4;k++)rope([w,t+k*.354,z],[w,t+k*.354,z+1.967],.056,k===3?pine:cream,4);
    }
    // Davits and two suspended life boats. The sweeping top edges
    // give the deck a finer silhouette in the view from Lombard.
    for(let z of [7.01,14.68]){
       const t=z<12?6:6.899;
       rope([4.01*side,t,z],[3.94*side,10.813,z],.127,cream,5);
       rope([3.94*side,10.813,z],[5.71*side,11.467,z],.136,cream,5);
       rope([5.71*side,11.467,z],[5.71*side,8.4,z],.057,tar);
    }
    const craft=g.child(side*5.73,7.486,10.84);
    marineHull(craft,1.137,5.524,1.271,cream);
    craft.box(0,1.3,.122,1.71,.129,7.473,'#7e886e');
    g.rod([side*4.237,6.69,24.113],[side*4.237,9.846,24.113],.342,cream,7,.34);
    g.rod([side*4.237,9.766,24.222],[side*4.237,9.99,24.982],.389,cream,9,.582,true);
    g.rod([side*4.237,9.99,24.981],[side*4.237,10.,25.07],.478,rust,9,.492,true);
 }
 const cab=g.child(0,6.855,19.499);
 cab.box(0,1.383,0,7.441,2.656,12.979,'#885937');
 cab.box(0,2.83,0,8.423,.279,13.769,cream);
 cab.box(0,3.04,0,7.998,.151,13.46,'#717763');
 cab.box(0,3.52,-1.077,4.64,.787,7.675,'#4f625d');
 for(let side of [-1,1]){
    const a=cab.child(3.727*side,0,0,side*PI/2);
    a.box(0,.29,0,13.222,.394,.253,cream);
    for(let j=-5.413;j<6;j+=1.531){
       a.box(j,1.673,.027,1.309,1.234,.12,cream);
       a.box(j,1.708,.115,.981,.899,.135,dark);
       a.box(j,1.764,.181,.156,.999,.061,pine);
    }
    const v=cab.child(0,0,side*6.508,side===1?0:PI);
    v.box(-.18,1.246,.027,1.604,2.438,.119,cream);
    v.box(-.18,1.182,.092,1.271,2.147,.129,'#6d3923');
    for(let dx of [-2.381,-.185,2.281])v.box(dx,1.671,.161,1.061,1.039,.145,dark);
 }
 const forecastle=g.child(0,6.032,-25.58);
 forecastle.box(0,1.121,0,7.684,2.17,9.273,cream);
 forecastle.box(0,2.195,0,8.32,.296,10.55,pine);
 for(let side of [-1,1])for(let z=-3;z<=3;z+=2)
    forecastle.box(side*3.84,1.419,z,.22,.771,1.27,'#395157');
 for(let z of [-15,-8,1.2]){
    g.box(0,6.36,z,6.571,.612,4.897,leather);
    g.box(0,6.695,z,6.721,.248,4.994,cream);
 }
 for(let k=-1;k<=1;k++){
    const z=k*21.92,peak=[43.11,47.36,33.89][k+1];
    g.rod([0,6,z],[0,peak*.61,z],.564,pine,9,.428);
    g.rod([0,peak*.606,z],[0,peak*.939,z],.403,k===0?'#b88147':'#b38051',8,.268);
    g.rod([0,peak*.92,z],[0,peak,z],.249,cream,8,.138);
    for(let y of [9.75,14.194,peak*.45,peak*.61,peak*.872]){
       const d=y<15?.59:y<20?.529:y<peak*.8?.471:.32;
       g.rod([0,y,z],[0,y+.38,z],d,dark,6,d,true);
    }
    g.rod([0,peak*.547,z],[0,peak*.547+.53,z],1.307,dark,8,1.886,true);
    for(let side of [-1,1]){
       const base=k>0?7.123:6.278;
       const point=(u,t)=>[side*6.66*(1-t)+.38*side*t,base+(peak*.55-base)*t,z+u*(1.-t)];
       for(let i=0;i<=4;i++){
          const u=1.447*i-2.06;
          rope(point(u,0),point(u,1),i===0||i===4?.092:.063);
          pillar(side*6.66,base,z+u,.852,.134,leather);
       }
       for(let step=1;step<=16;step++){
          const t=step/17;
          rope(point(-2.058,t),point(3.708,t),.025);
       }
       rope(point(3.773,0),[0,peak-.955,z],.075);
    }
    rope([0,peak-1,z],[0,k<0?10:8,z-(k<0?32:22)],.077);
    if(k===1){
       for(let [a,c]of [[11.08,10.13],[22.13,27.572]]){
          rope([0,a,z],[0,c,z+20.639],.273,pine,6);
          rope([0,peak,z],[0,c,z+20.639],.068);
          for(let t=0;t<8;t++){
             const h=(t+.5)/8;
             rope([0,mix(a,c,t/8)+.286,z+t*2.527],[0,mix(a,c,(t+1)/8)+.269,z+(t+1)*2.527],
                .285+.151*Math.sin(PI*h),cream,5);
          }
       }
       continue;
    }
    for(let j=0;j<5;j++){
       const y=peak*(.89-j*.112),w=5.939+j*1.754;
       const yard=g.child(0,y,z-.47,.073*k-.137);
       for(let side of [-1,1]){
          yard.rod([0,0,0],[side*w,.39,.08],.291,pine,6,.148,true);
          yard.rod([0,peak*.099,.529],[side*w,.478,.072],.052,tar,3);
          yard.rod([side*w,.471,.06],[side*w*.45,peak*.102,.28],.037,tar,3);
          if(j>0)yard.rod([side*w,.381,.064],[side*(w-1.79),peak*.112+.388,.075],.062,tar,3);
          for(let i=0;i<5;i++){
             const t=i/5;
             yard.rod([w*side*t,.386+t*.417,0],[w*side*(t+.199),.386+(t+.2)*.417,0],
                .394-.223*t,choose(r,['#d3c7a9','#c6bba3','#e2d8c2']),5,.375-.239*t);
             yard.rod([w*side*t,.36+t*.417,0],[w*side*(t+.028),.359+(t+.028)*.417,0],
                .417-.205*t,leather,5,.409-.203*t);
          }
       }
    }
 }
 g.rod([0,5.71,-32],[0,11.937,-59],.451,copper,7,.209,true);
 for(let s of [-1,1]){
    rope([s*4.611,6.351,-30],[0,11.782,-58],.066,tar);
    rope([s*7.009,1.388,-16],[0,10.09,-52],.066,dark);
 }
 // Rail across the stern follows the rise of the deck.
 const stern=[[-7.14,6.29,28.84],[-6.854,6.31,35.91],[-5.953,6.377,41.812],[-5.018,6.385,43.696],
    [5.018,6.385,43.696],[5.953,6.377,41.812],[6.854,6.31,35.91],[7.14,6.29,28.84]];
 for(let i=1;i<stern.length;i++){
    const a=stern[i-1],v=stern[i];
    const n=Math.ceil(Math.hypot(v[0]-a[0],v[2]-a[2])/1.487);
    for(let j=0;j<n;j++)pillar(mix(a[0],v[0],j/n),a[1]-.118,mix(a[2],v[2],j/n),1.294,.071,cream);
    for(let j=0;j<4;j++)rope([a[0],a[1]+j*.376,a[2]],[v[0],v[1]+j*.376,v[2]],j===0?.106:.061,j===3?pine:cream,4);
 }
 g.box(0,6.492,36.42,3.83,.956,4.609,'#764332');
 g.box(0,7.097,36.42,4.023,.295,4.795,cream);
 for(let t of [-1,1]){
    pillar(t*4.876,6.34,38.13,1.151,.194,tar);
    pillar(t*4.876,7.449,38.13,.158,.261,cream);
 }
 g.rod([0,6.317,43.18],[0,12.58,44.51],.116,pine,6,.074);
 const pennant=[[0,12.524,44.426],[.72,12.434,45.732],[.59,12.087,46.824],[1.006,11.941,47.872]];
 for(let k=1;k<pennant.length;k++)for(let j=0;j<3;j++){
    const point=(i,t)=>{
       const [x,y,z]=pennant[i];
       return g.at(x+.048*t,y-.482*t,z-.106*t);
    };
    b.quad(point(k-1,j),point(k,j),point(k,j+1),point(k-1,j+1),j===1?cream:k===1?'#23496c':rust);
 }
 for(let side of [-1,1])for(let z of [-23.8,-12.3,8.174,28.51]){
    const t=side*(z>24?7.185:7.548);
    const d=g.child(t,5.71,z,side*PI/2);
    d.rod([0,0,.12],[0,0,.347],.619,'#171e1f',9,.641,true);
    d.rod([0,0,.367],[0,0,.393],.351,'#504e46',9,.351,true);
    d.rod([-.437,.413,.21],[-.524,1.72,-.244],.064,leather,4);
    d.rod([.424,.416,.216],[.65,1.664,-.31],.059,leather,4);
 }
}
