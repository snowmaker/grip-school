// Flat roofs in the bay-window districts. The seams run with the long
// property boundary. All occupiable roof area stays inside the survey ring.
ART.add('rolled',3,3,(g,w,h)=>{
 const r=rand(713025),strips=32;
 fillRect(g,'#dad9d7',0,0,w,h);
 for(let row=0;row<strips;row++){
    const y=row*h/strips,strip=h/strips;
    for(let a=-r()*114;a<w;){
       const b=a+rngRange(r,81,159);
       const base=choose(r,['#d6d6d5','#d3d0ce','#e4e2e0','#d1cecb','#c6c6c8','#c6c6c5']);
       fillRect(g,fade(g,0,y,0,y+strip,base,'#d5d0ca',base),a,y,b-a,strip);
       fillRect(g,'#35313980',a,y,1,strip);
       fillRect(g,'#fffefa53',a+1.2,y,1,strip);
       a=b;
    }
    fillRect(g,'#4d4b527e',0,y,w,.941);
    fillRect(g,'#f5f2e9aa',0,y+1,w,1.078);
    if(r()<.42)fillRect(g,'#3a363c52',r()*w,y-3,8+17*r(),5+5*r());
 }
 for(let i=0;i<78;i++){
    const x=r()*w,y=r()*h,size=rngRange(r,4,36);
    const wet=g.createRadialGradient(x,y,.01,x,y,size);
    wet.addColorStop(0,r()<.374?'#fffae945':'#37343731');wet.addColorStop(1,'#45434800');
    fillRect(g,wet,x-size,y-size,size*2,size*2);
 }
 noiseInk(g,w,h,r,.31,.099);
});
ART.add('machine',1,1,(g,w,h)=>{
 fillRect(g,'#8f928f',0,0,w,h);
 for(let i=0;i<21;i++){
    const y=i*6.076;
    fillRect(g,fade(g,0,y,0,y+6,'#191f29','#50575e','#bbbcb5'),0,y,w,6.1);
 }
 for(let i=0;i<5;i++)fillRect(g,'#bac1c0',i*w/4-1,0,3,h);
 outline(g,'#88898a',1,1,w-2,h-2,9);
});
ART.add('skylight',1,1,(g,w,h)=>{
 const r=rand(76149);
 for(let i=0;i<4;i++){
    const x=i*32;
    fillRect(g,fade(g,x,0,x+26,h,'#afbabc','#626c7a','#40546b'),x,0,32,h);
    fillRect(g,'#3f4044',x,0,3.4,h);fillRect(g,'#ddddda',x+3,0,2.7,h);
    for(let j=0;j<12;j++)fillRect(g,'#8f95952b',x+7+r()*20,r()*40,1.34,64);
 }
 outline(g,'#a4a5a2',1,1,w-2,h-2,8);
});
// A corner test alone admits short re-entrant edges in the middle of a court.
// All four edges must miss the expanded rectangle around the equipment.
function roofClear(ring,x,z,dx,dz){
 let inside=false;
 for(let j=0,k=ring.length-1;j<ring.length;k=j++){
    const a=ring[k],b=ring[j],x0=a[0]-x,x1=b[0]-x,z0=a[1]-z,z1=b[1]-z;
    if((z0>0)!==(z1>0)&&x0>z0*(x1-x0)/(z1-z0))inside=!inside;
    if(Math.max(x0,x1)<-dx||Math.min(x0,x1)>dx||Math.max(z0,z1)<-dz||Math.min(z0,z1)>dz)continue;
    const det=x0*z1-x1*z0;
    if(Math.abs(det)<=Math.abs(z1-z0)*dx+Math.abs(x1-x0)*dz+.000001)return false;
 }
 return inside;
}
function roofLayout(lot){
 const {points,d,h,tower,centroid,id,top}=lot;
 let rx=1,rz=0,long=0;
 for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    const x=b[0]-a[0],z=b[1]-a[1],length=Math.hypot(x,z);
    if(length>long){rx=x/length;rz=z/length;long=length;}
 }
 let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
 const ring=points.map(p=>{
    const u=p[0]-centroid[0],v=p[1]-centroid[1],x=u*rx+v*rz,z=v*rx-u*rz;
    x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);
    return [x,z];
 });
 const r=rand((id^0x5a92f)+(Math.round(centroid[1]*7)<<8));
 const width=x1-x0,depth=z1-z0;
 const services=[],res=h<17&&lot.s>905;
 const plan={top,rx,rz,x0,z0,width,depth,ring,services,r};
 if(h<4.2||width<3.2||depth<3||[288388246,-16217497,288391837,288391828,288388247].includes(id))return plan;
 if(!tower&&lot.s>=1345&&d>36&&h<17.2&&centroid[0]<-610&&fittedRidge(lot,null,'near',plan)){
    plan.pitched=true;
    return plan;
 }
 const place=(type,w,span,height)=>{
    const dx=w*.5+.38,dz=span*.5+.38;
    if(width<dx*2||depth<dz*2)return;
    for(let i=0;i<10;i++){
       const x=rngRange(r,x0+dx,x1-dx),z=rngRange(r,z0+dz,z1-dz);
       if(type==='stack'&&i<5&&Math.min(z-z0,z1-z)>2.1)continue;
       if(services.some(t=>Math.abs(x-t.x)<dx+t.w*.5+.33&&Math.abs(z-t.z)<dz+t.span*.5+.33))continue;
       if(!roofClear(ring,x,z,dx,dz))continue;
       services.push({x,z,type,w,span,height});break;
    }
 };
 const nearby=d<83,large=width*depth>258;
 if((tower||r()<(res?.18:.68))&&width>6)place('stair',3.31+r()*1.44,2.184+r()*.89,2.27+r()*.77);
 if(res){
    if(r()<.769)place('stack',.66+r()*.804,.58+r()*.32,1.03+r()*1.328);
    if(nearby||r()<.448)place('glass',1.451+r()*2.28,1.05+r()*.85,.45+r()*.303);
    if(nearby&&r()<.563)place('flue',.39,.391,.58+r());
 }else{
    if(r()<.69||tower)place('plant',2.29+r()*2.58,1.03+r()*1.27,.86+r()*.91);
    if(nearby&&large&&r()<.87)place('plant',1.9+r()*1.76,1.26+r()*.61,.84+r()*.88);
    if(nearby&&large&&r()<.518)place('glass',1.4+r()*4,1.32+r()*1.61,.412+r()*.58);
    if(nearby&&r()<.447)place('stack',.85+r()*.61,.56+r()*.35,1.6+r()*1.39);
 }
 return plan;
}
function dressRoof(lot,b){
 const p=roofLayout(lot),{rx,rz,top,x0,z0,width,depth,r}=p;
 const frame=new Frame(b,[lot.centroid[0],top,lot.centroid[1]],rx,rz);
 const seal=choose(r,['#aaabaa','#aea9a4','#b2afa9','#727175','#989797','#767372','#aba7a5','#888482','#858586','#939598','#b6aea2']);
 const index=b.count;
 b.roof(lot.points,top,seal);
 const uv=ART.boxes.rolled;
 const scale=1/Math.max(width,depth,34.2);
 const u=(1-width*scale)*r(),v=(1-depth*scale)*r();
 for(let i=index;i<b.count;i++){
    const x=b.xyz[i*3]-lot.centroid[0],z=b.xyz[i*3+2]-lot.centroid[1];
    b.tex[i*2]=mix(uv[0],uv[2],u+(x*rx+z*rz-x0)*scale);
    b.tex[i*2+1]=mix(uv[1],uv[3],v+(z*rx-x*rz-z0)*scale);
 }
 if(lot.h<4.2||lot.id===288388246)return;
 if(p.pitched){fittedRidge(lot,b,'near',p);return;}
 const close=lot.d<76;
 // A dark return below a narrow coping separates the stucco from the deck.
 if(close||lot.d<136&&r()<.58){
    const rise=close?.192+r()*.389:.36;
    const rim=blend(lot.tint,'#d4cbb7',.392);
    for(let i=0;i<p.ring.length;i++){
       const a=p.ring[i],c=p.ring[(i+1)%p.ring.length];
       const len=Math.hypot(c[0]-a[0],c[1]-a[1]);
       if(len<.407)continue;
       const g=frame.child((a[0]+c[0])*.5,0,(a[1]+c[1])*.5,Math.atan2(c[1]-a[1],a[0]-c[0]));
       g.face(0,rise*.5,-.053,len+.05,rise+.031,rim,'blank',[.49,.49,.908,.925]);
       g.top(0,rise,-.104,len+.153,.376,rim);
       if(close&&len>1.186)g.face(0,rise-.069,.084,len+.07,.14,rim,'blank',[.4,.45,1,1]);
    }
 }
 for(const q of p.services){
    const {type,w,span:d,height:h}=q;
    const f=frame.child(q.x,0,q.z);
    const tin=choose(r,['#abaeab','#838787','#979b9a','#898583']);
    // Flashing under each appliance remains visible even beyond the moving shadows.
    f.top(0,.024,0,w+.417,d+.426,shade(seal,.512));
    if(type==='glass'){
       const y=.237;
       f.box(0,y*.5,0,w,y,d,'#65636a');
       for(const side of [-1,1]){
          const g=f.child(0,0,0,side===1?0:PI);
          b.quad(g.at(-w*.5,y,d*.5),g.at(w*.5,y,d*.5),g.at(w*.5,h,0),g.at(-w*.5,h,0),WHITE,'skylight');
          b.tri(g.at(w*.5,y,d*.5),g.at(w*.5,y,-d*.5),g.at(w*.5,h,0),tin);
       }
       if(close)f.top(0,h+.013,0,w+.096,.107,tin);
    }else if(type==='stair'||type==='plant'){
       const plant=type==='plant',wall=plant?tin:shade(blend(lot.tint,'#aa9985',.41),.784);
       f.box(0,h*.5,0,w,h,d,wall,plant?'machine':'stucco');
       if(plant)f.child(0,h*.5,-d*.5-.008,PI).face(0,0,0,w*.913,h*.84,WHITE,'machine');
       else if(close){
          f.face(w*.167,1.042,d*.5+.014,.966,2.084,shade(wall,.42));
          f.face(w*.158,1.013,d*.5+.026,.85,2.009,shade(wall,.749));
          f.face(-w*.24,1.663,d*.5+.016,.488,.52,WHITE,'machine');
       }
       if(close&&!plant){
          f.child(0,h*.664,-d*.5-.011,PI).face(0,0,0,w*.458,h*.227,'#c3bcb1','machine');
          f.box(0,h-.069,0,w+.168,.17,d+.152,shade(seal,.864));
          for(const side of [-1,1])f.child(side*(w*.5+.011),h*.782,0,-side*PI*.5).face(0,0,0,d*.631,h*.198,'#c3bcb1','machine');
       }
       f.top(0,h+.051,0,w+.248,d+.256,plant?tin:shade(seal,.83));
       if(close&&plant){
          const n=Math.max(1,Math.floor(w/1.25));
          for(let j=0;j<n;j++){
             const a=(j+.5-n*.5)*w/n;
             f.top(a,h+.078,0,w/n*.733,d*.79,'#adb0ae','machine');
          }
       }
    }else if(type==='stack'){
       const brick=choose(r,['#835b4e','#956954','#6d4b41','#a69485','#7b5950','#926c52','#786a62','#695c56']);
       f.box(0,h*.5,0,w,h,d,brick);
       f.box(0,h,0,w+.157,.157,d+.147,'#a8a39a');
       if(close){
          const n=w>.963?2:1;
          for(let j=0;j<n;j++){
             const a=(j+.5-n*.5)*w/n,y=.129+r()*.291;
             f.rod([a,h+.057,0],[a,h+y,0],.183,shade(brick,1.34),6,.168,true);
             f.top(a,h+y+.006,0,.207,.207,'#29252b');
          }
       }
    }else{
       f.rod([0,.013,0],[0,h,0],.16,tin,6);
       f.rod([0,h,0],[0,h+.16,0],.227,shade(tin,.761),6,.218,true);
    }
 }
}
