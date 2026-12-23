// Build a branch from leaf pairs growing directly out of short twigs.
// The four species have distinct widths and a different pattern of gaps.
// The two halves of a blade catch different amounts of skylight.
function leafFan(g,kind){
 const random=rand(721199+kind*826);
 const mixRGB=(k,warm)=>{
    const U=f=>clamp(Math.round(f*k),13,255);
    return 'rgb('+U(202+warm*41)+','+U(221+warm*9)+','+U(205-warm*78)+')';
 };
 function blade(x,y,d,length,width,high){
    const a=Math.cos(d),b=Math.sin(d);
    const lean=width*(random()-.5)*.77;
    const left=random()*.52+.38;
    const right=(.68+random()*.35);
    const light=high*(.58+random()*.56)*clamp(1.17-(y-56)*.00082,.7,1.25);
    const warm=clamp(.24+(random()-.32)*.71+high*.19);
    const u=x+a*length,v=y+b*length;
    const ix=m=>x+a*length*.58-b*(m+lean);
    const iy=m=>y+b*length*.58+a*(m+lean);
    const angle=.88+.27*Math.cos(d-2.03);
    g.beginPath();g.moveTo(x,y);
    g.quadraticCurveTo(ix(width*.68*left),iy(width*.68*left),u,v);
    g.quadraticCurveTo(ix(-width*.66*right),iy(-width*.66*right),x,y);
    g.fillStyle=mixRGB(light*angle,warm);g.fill();
    g.beginPath();g.moveTo(x,y);
    g.quadraticCurveTo(ix(width*.68*left),iy(width*.68*left),u,v);
    g.quadraticCurveTo(ix(0),iy(0),x,y);
    g.fillStyle=mixRGB(light*(.851+.475*random()),warm+.071);g.fill();
    if(length>15){
       g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(ix(0),iy(0),u,v);
       g.lineWidth=.38;g.strokeStyle='rgba(255,240,163,.44)';g.stroke();
    }
 }
 const stems=[],groups=[];
 function grow(x,y,a,L,n,weight){
    const dx=Math.cos(a)*L,dy=Math.sin(a)*L;
    const ex=x+dx,ey=y+dy;
    stems.push([x,y,ex,ey,n]);
    if(n>0){
       const k=n===2?3:2+(random()>.33);
       for(let j=0;j<k;j++){
          const off=(j/(k-1)-.5)*1.64+(random()-.5)*.67;
          const t=(j===1?1:.57+random()*.31);
          grow(x+dx*t,y+dy*t,a+off,L*(.58+random()*.33),n-1,weight*(1.024+random()*.157));
       }
    }else groups.push([x,y,dx,dy,a,weight,random()]);
 }
 const fork=kind===3?8:kind===1?7:9;
 for(let tag=0;tag<fork;tag++){
    const th=TAU*(tag+random()*.45)/fork;
    const d=1+random()*5;
    const stretch=(kind===1?.881+.111*Math.sin(th*3):1);
    grow(248+d*Math.cos(th),252+d*Math.sin(th),th,(53+random()*32)*stretch,3,.55+random()*.33);
 }
 for(const [x,y,u,v,n]of stems){
    traceLine(g,'#847157',x,y,u,v,.61+n*.84);
    if(n>0)traceLine(g,'#52483c',x,y+.47,u,v+.47,.47+n*.27);
 }
 // Short shoots fill the branch fork, with a few holes left between them.
 for(let j=0;j<8;j++){
    const a=TAU*j/8+random()*.84;
    grow(251+random()*26-13,254+random()*18-9,a,(26+random()*34),2,.442+random()*.26);
 }
 for(let j=0;j<21;j++)groups.push([214+random()*86,217+random()*75,random()*25-10,random()*35-15,random()*TAU,.55+random()*.13,random()]);
 // Paint leaves farthest from the light first.
 groups.sort((a,b)=>a[5]-b[5]||a[6]-b[6]);
 const slender=kind===1||kind===3;
 for(const [x,y,dx,dy,a,light]of groups){
    const count=slender?7:5;
    for(let j=0;j<count;j++){
       const t=(j+random()*.76)/count,mu=j&1?1:-1;
       const l=(slender?17:13.3)*(1.4-.67*t)*(.82+.65*random());
       const w=l*(slender?.356:.67)*(.56+.89*random());
       blade(x+dx*t,y+dy*t,a+mu*(1.23-t*.74+random()*.61),l,w,light);
    }
    blade(x+dx,y+dy,a,slender?16:11,6,light);
 }
}

// An outward growing twig for the rim of a street tree. The long axis
// follows its wood in the model, leaving clear space between sprays at
// different angles. Each central vein carries two staggered rows of leaves.
function fringeLeaves(g,slender){
 const r=rand(slender?89403:15247),leaves=[];
 function twig(x,y,th,span,n,depth,w){
    let d=th;
    for(let j=0;j<n;j++){
       const t=(j+1)/n;
       const dx=x,dy=y;
       d+=(r()-.5)*.24+(d+1.56)*.03;
       x+=Math.cos(d)*span/n;y+=Math.sin(d)*span/n;
       traceLine(g,depth>1?'#756251':'#8e815a',dx,dy,x,y,w*(1-.49*t));
       if(depth){
          const s=(j%2===0?1:-1);
          const turn=s*(.71+r()*.45)*(1.15-.574*t);
          const long=span*(.327+.225*r())*(1-.21*t);
          twig(x,y,d+turn,long,depth===1?4:5,depth-1,w*.536);
          if(depth>1&&j%4===1)twig(x,y,d-turn*.571,long*.66,5,depth-1,w*.475);
       }else{
          const direction=d+(r()-.5)*.82;
          const len=(slender?19:15)*(1.44-.43*t)*(.73+.57*r());
          for(let s of [-1,1]){
             leaves.push([x+(dx-x)*(.45+s*.2),y+(dy-y)*(.45+s*.2),direction+s*(.87+r()*.54-.69*t),len*(.74+r()*.41),r()*.47+.47+.19*t]);
          }
          if(j===n-1)leaves.push([x,y,d,len,.78+r()*.33]);
       }
    }
 }
 for(const [turn,span]of [[-2.21,237],[-1.36,363],[-1.79,304],[-.76,215]]){
    twig(249,467,turn+(r()-.5)*.16,span,6,2,3.77);
 }
 leaves.sort((a,b)=>a[4]-b[4]);
 g.lineWidth=.89;
 for(let [x,y,d,h,k]of leaves){
    const dx=Math.cos(d)*h,dy=Math.sin(d)*h,w=slender?.303:.519;
    k=clamp(k*(1.14-y*.0006),.356,1.01);
    const yellow=r()>.73;
    for(let s of [-1,1]){
       const shade=k*(s===1?.79:1);
       const U=a=>Math.min(255,Math.round(a*shade));
       g.fillStyle='rgb('+U(yellow?228:192)+','+U(221)+','+U(yellow?121:179)+')';
       g.beginPath();g.moveTo(x,y);
       g.quadraticCurveTo(x+dx*.54-dy*w*s,y+dy*.54+dx*w*s,x+dx,y+dy);
       g.quadraticCurveTo(x+dx*.38-dy*.087,y+dy*.38+dx*.087,x,y);
       g.fill();
    }
 }
}

// Branch study for street canopies. One end of each strip is bare so
// neighboring fans separate in silhouette and the fork is visible from below.
function bough(g,kind){
 const r=rand(712657+kind*4501),stems=[],tips=[];
 const conifer=kind===3,narrow=kind===1||conifer;
 const scatter=kind===2?1.264:conifer?.668:.952;
 const leaf=(x,y,th,length,width,hue,tilt)=>{
    if(x<12||y<13||x>500||y>493)return;
    tips.push([x,y,th,length,width,hue,tilt,r()]);
 };
 function grow(x,y,th,d,n,level,curve,radius,sky){
    const start=[x,y];
    let angle=th;
    for(let i=0;i<n;i++){
       const t=i/n;
       const reach=d/n*(.79+r()*.42);
       angle+=curve/n+(r()-.5)*.231;
       const dy=Math.sin(angle),dx=Math.cos(angle);
       const ox=x,oy=y;
       x+=dx*reach;y+=dy*reach;
       stems.push([ox,oy,x,y,Math.max(.354,radius*(1-.619*t)),sky]);
       const s=i%2===0?-1:1;
       if(level){
          if(i===0&&level===2&&r()>.38)continue;
          const stretch=(level>1?.323:.436)+(.213+r()*.124)*(1-t);
          const len=d*stretch*(.77+r()*.411);
          const az=angle+(.512+r()*.493+t*.026)*scatter*s;
          const shape=(level===2?-.27:.124)*s+(r()-.5)*.853;
          const value=clamp(sky+(.5-r())*.284+.071,.515,1.056);
          if(level<=1&&r()>.103||x<45||x>478||y<65){
             grow(x,y,az,len*.683,5,0,shape,radius*.402,value);
          }else grow(x,y,az,len,level>=2?6:4,level-1,shape,radius*.461,value);
          if(level>1&&i>1&&i<n-1&&r()>.481){
             grow(x-dx*reach*.258,y-dy*reach*.261,angle-s*.774,len*.624,5,1,-shape,radius*.315,value*.87);
          }
       }else{
          const a=(conifer?18.8:narrow?21.3:15.7)*(1.13-.56*t)*(.621+r()*.667);
          const k=narrow?(conifer?.216:.347):.567;
          const heading=angle+(r()-.5)*.41;
          for(const side of [1,-1]){
             const b=heading+side*(.733+r()*.764-.541*t);
             const breadth=a*k*(.616+.647*r());
             const c=r()*.626;
             leaf(x-dx*reach*c,y-dy*reach*c,b,a*(.856+r()*.34),breadth,
                sky*(.64+.48*r())*(.89+.18*t),r()-.5);
             if(conifer||r()<.191)
                leaf(x-dx*reach*.37,y-dy*reach*.37,b*.77+angle*.23,a*.82,breadth*.939,sky*(.58+r()*.625),r()-.5);
          }
          if(i===n-1)leaf(x,y,angle,a*1.04,a*k,sky*1.21,r()-.5);
       }
    }
    return start;
 }
 const arms=kind===0?[[0,355],[.767,213],[-.588,261]]:kind===1?[[.279,338],[-.675,307],[.873,207]]:
    kind===2?[[-.318,316],[.669,268]]:[[0,359],[.351,285],[-.579,248],[-.153,305]];
 for(const [turn,d]of arms)grow(254+(r()-.5)*6,474,-PI*.5+turn,d,8,2,(r()-.45)*.411,4.764,.74+r()*.142);
 for(const [x,y,u,v,w,k] of stems){
    traceLine(g,w>2?'#73563f':'#857251',x,y,u,v,w);
    if(w>1.06)traceLine(g,'#baa782',x-.3,y,u-.3,v,w*.311);
 }
 tips.sort((a,b)=>a[5]-b[5]+(a[7]-b[7])*.266);
 let i=0;
 for(const [x,y,a,L,w,sky,c,roll]of tips){
    const dx=L*Math.cos(a),dy=L*Math.sin(a);
    const k=(.794+.416*(1-y/512))*sky;
    const hue=.14+.52*roll+.44*c;
    const colour=v=>'rgb('+[210+41*hue,234+18*hue,214-86*hue].map(l=>Math.round(clamp(l*k*v,18,255))).join(',')+')';
    const lx=dy/L*w,ly=-dx/L*w;
    for(let p of [-1,1]){
       g.beginPath();g.moveTo(x,y);
       g.quadraticCurveTo(x+dx*.49+lx*(p+.41*c),y+dy*.49+ly*(p+.41*c),x+dx,y+dy);
       g.quadraticCurveTo(x+dx*.62+lx*c*.23,y+dy*.62+ly*c*.23,x,y);
       g.fillStyle=colour(p>0?.781+c*.41:1.128);g.fill();
    }
    if(i++%3===0)traceLine(g,colour(1.267),x,y,x+dx*.694,y+dy*.694,.594);
 }
}
