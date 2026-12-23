// Plazas and smaller pieces of public landscaping. Static surrounds are separate
// from the revolving deck so that the approach tracks can stay completely still.
const parkFeet=[];
const statuary='#427467',parkStone='#c7b398',basalt='#726960';
function bench(f,width=2){
 for(const x of [-width*.39,width*.39]){
    f.rod([x,.055,.26],[x,.465,.17],.047,iron,6);
    f.rod([x,.032,-.16],[x,.479,-.064],.048,iron,6);
    f.rod([x,.454,-.14],[x,.942,-.27],.041,iron);
    f.rod([x,.49,-.27],[x,.49,.31],.054,iron,4);
 }
 for(let j=0;j<4;j++)f.box(0,.528,j*.129-.122,width,.052,.112,j%2?'#94623f':'#aa7748');
 for(let j=0;j<3;j++)f.box(0,.682+j*.117,-.176-j*.034,width,.097,.064,j===2?'#b27b47':'#8a5734');
}
function plantedBox(g,w,rng,flowers=true){
 g.box(0,.25,0,w,.66,1.43,'#ae9682','limestone');
 g.box(0,.58,0,w+.07,.14,1.51,parkStone,'limestone');
 g.top(0,.659,0,w-.24,1.14,'#514538');
 const [x,y,z]=g.origin;const spray=groveAt(x,z).spray,f=new Frame(spray,g.origin,g.rx,g.rz);
 const flower=choose(rng,['#d081aa','#cd5f52','#edaa32','#ddaacc','#af597b','#be75a7']);
 for(let j=0;j<w/.48;j++){
   const u=-w/2+.16+j*.48;
   const color=choose(rng,foliagePalette);
   for(let k=0;k<3;k++)cluster(f,rng,u,.84+rng()*.21,(rng()-.5)*.64,1.21,1.08,color,k*1.054,null,0);
   if(flowers)for(let k=0;k<4;k++){
     const a=k*TAU/4;
     const y=1.054+rng()*.267,x=u+.18*Math.cos(a),z=.312*Math.sin(a);
     g.rod([x,.729,z],[x,y,z],.009,'#49662e',3);
     cluster(f,rng,x,y,z,.449,.483,flower,a+.225,'spray4',0);
     cluster(f,rng,x,y,z,.37,.37,flower,a+1.644,'spray4',0);
   }
 }
}
function terminalGround(s){
 const beach=s>1000,b=new Batch(),f=routeFrame(b,s),rng=rand(73879+s);
 const N=84,brass='#ddb047',iron2='#454040';
 function point(j,r,y){
    const x=Math.sin(j*TAU/N)*r,z=Math.cos(j*TAU/N)*r;
    if(r>5.11&&z*(beach?1:-1)>0&&y<.05&&Math.abs(x)<1.98)y-=.079;
    return f.at(x,y,z);
 }
 const mask=(j,r)=>Math.abs(Math.sin(j*TAU/N))*r;
 function band(j,ri,ro,y,z,color,tile='blank',sh){
    b.quad(point(j,ri,y),point(j+1,ri,y),point(j+1,ro,z),point(j,ro,z),color,tile,sh);
 }
 for(let i=0;i<N;i++){
    band(i,4.78,4.996,.019,.025,iron2);
    band(i,4.991,5.112,.034,.047,'#9b9382');
    band(i,5.11,5.35,.043,.047,'#67534b');
    band(i,5.35,6.8,.045,.048,'#e4d5be','walk',[.62,.65,1,1]);
    band(i,6.8,6.99,.046,.048,'#ac8067');
    band(i,6.99,9.56,.046,.048,'#f1e6db','paving');
    band(i,9.56,12.4,.045,.048,'#e1d8c8','paving');
    band(i,12.4,12.77,.045,.049,'#b6987b');
    band(i,12.77,12.77,.049,-3.64,'#776252','limestone');
    if(mask(i+.5,5.12)<3.19&&Math.cos(i*TAU/N)*(beach?1:-1)>0)continue;
    if(i%4!==0)band(i,5.43,5.51,.06,.06,'#e3b93c');
    if(i%2===1)continue;
    // The outward arc stands beyond the end of the rails, clear of both
    // the moving deck and the projecting front platform.
    const u=i,j=i+2,r=5.29;
    const railing=(j,h)=>{
       const end=(beach?-1:1)*Math.cos(j*TAU/N);
       return point(j,r+1.54*smooth((end-.61)/.235),h);
    };
    const a=railing(u,1.04),c=railing(j,1.04);
    if(mask(j,r)<2.96&&Math.cos(j*TAU/N)*(beach?1:-1)>0)continue;
    if(Math.sin((i+1)*TAU/N)>.905)continue;
    b.rod(railing(u,-.05),a,.064,iron2,8);
    b.rod(railing(u,.03),railing(u,.202),.132,iron,8,.086,true);
    b.rod(railing(u,1.021),railing(u,1.155),.073,brass,8,.059,true);
    b.rod(a,c,.099,'#624431',8,.099,true);
    b.rod(railing(j,-.06),railing(j,1.12),.052,iron,7);
    b.rod(railing(u,.666),railing(j,.666),.026,iron,4);
 }
 for(let q of [-1,1]){
   for(let k=0;k<6;k++){
     const a=f.child(q*(6.39+.88*k),0,-.2,0);
     a.box(0,.49,0,.113,.958,.113,iron);a.box(0,.978,0,.157,.06,.147,brass);
     if(k>0)a.box(-q*.44,.92,0,.88,.054,.064,iron);
   }
 }
 if(beach){
    parkSlopes(f,b);
    // Keep the exit to the bay open. From the cab on the centre mark,
    // beds on this far edge hid the stair down to the waterfront.
    for(const [x,z,t]of [[-8,-4,1.13],[9,-3.9,-1.13],[-10,2.3,1.81]]){
        const g=f.child(x,0,z,t);
        plantedBox(g,4.62,rng);
        bench(g.child(0,.049,1.21),2.23);parkFeet.push([g,7.97,4],[g.child(0,0,1.21),3.97,1.67]);
    }
    // Two canted paths out of the rotunda. Ground returns to the sloping lawn at their ends.
    for(let th of [-1.11,.1,1.11]){
       const g=f.child(0,-.03,0,th);
       for(let i=0;i<10;i++){
         const p=(x,j)=>g.at(x,-j*.225,-11-j*3);
         b.quad(p(-2,i),p(2,i),p(2,i+1),p(-2,i+1),'#e8d7bc','paving');
         for(let side of [-1,1]){
             b.rod(p(side*2,i),p(side*2,i+1),.17,parkStone,5);
             const pos=p(side*2.58,i);
             if(i%3===1&&Math.abs(th)>1)plantedBox(new Frame(b,pos,g.rx,g.rz).child(0,0,0,PI/2),2.6,rng);
             const a=p(side*2,i),c=p(side*2,i+1);
             b.quad(a,c,[c[0],c[1]-3.1,c[2]],[a[0],a[1]-3.1,a[2]],basalt);
         }
       }
    }
 }else{
    for(let q of [-1,1]){
       const g=f.child(q*6.94,0,2.42,-q*PI*.5);
       plantedBox(g,4.22,rng);
       g.box(0,1.89,-.97,3.51,1.83,.242,'#514638');
       g.face(0,1.91,-.81,3.28,1.58,WHITE,'marketBoard');
       for(let sign of [-1,1])g.rod([sign*1.26,0,-.97],[sign*1.26,3.11,-.97],.089,iron,7);
    }
 }
 sector(b,city,270,worldMaterial,true,true,'Terminal');
}
ART.add('marketBoard',3,2,(g,w,h)=>{
 fillRect(g,'#293c42',0,0,w,h);outline(g,'#daad64',7,7,w-14,h-14,3);
 ink(g,'#e7ce9b','SAN  FRANCISCO',w/2,47,21,w-46,'bold');
 ink(g,'#ffefd3','CABLE CARS',w/2,108,53,w-27,'bold','serif');
 traceLine(g,'#d5a865',36,155,w-36,155,2);
 ink(g,'#f9e7c4','POWELL  &  HYDE',w/2,192,31,w-38,'bold');
 ink(g,'#ddac62','BEACH  •  VIA  JACKSON',w/2,226,17,w-64);
});
terminalGround(0);terminalGround(MAP.turn);
function unionSquare(){
 const b=new Batch(),y=P(350).y,r=rand(41578);
 const base=new Frame(b,[0,y,-350]);
 const alabaster='#e0d6c3',f=base.child(73,0,0);
 // Terrace, stone risers and paving.
 for(let m=0;m<27;m++){
   for(let n=0;n<18;n++){
     const x=8+m*14/3,z=-39+n*13/3,tx=x+14/3,tz=z+13/3;
     const p=(a,c)=>base.at(a,clamp((a-12)/31)*.11+mix(lotHeight(a,-350+c)-y,.81,smooth((a-7)/35))+.209,c);
     b.quad(p(x,tz),p(tx,tz),p(tx,z),p(x,z),n%4===0||m%4===0?parkStone:alabaster,'paving');
   }
 }
 for(let i=0;i<6;i++)base.box(72,1-i*.175,28+i*.36,97,.205,.405,alabaster);
 for(let j=0;j<5;j++)f.box(0,1+.27*j,0,10-j*.85,.367,10-j*.85,j%2?curbBuff:alabaster);
 f.box(0,4,0,4.61,3.63,4.61,'#c5bcb2','limestone');
 f.box(0,5.8,0,5.47,.51,5.47,alabaster);
 f.rod([0,6,0],[0,26,0],1.73,alabaster,12,1.33,true);
 for(let [h,w]of [[6.23,2.12],[6.69,1.89],[25,1.63],[25.52,1.83],[26,2.28]]){
   f.rod([0,h-.24,0],[0,h+.24,0],w,curbBuff,12,w,true);
 }
 f.rod([0,26,0],[0,26.7,0],1.57,statuary,9,1.33,true);
 f.rod([0,26.42,0],[-.168,29.25,0],.86,statuary,8,.426,true);
 f.rod([-.17,29.18,0],[-.21,30.23,0],.42,statuary,6,.23,true);
 f.rod([-.27,28.86,0],[-.6,30.69,.93],.171,statuary,6,.126);
 f.rod([-.27,28.84,0],[-.27,28.33,-1.04],.181,statuary,6,.136);
 f.rod([-.6,30.58,.93],[-.6,31.34,.93],.167,'#d2a250',6,.427,true);
 for(let q of [-1,1]){
   for(let j=0;j<6;j++){
      const x=16+20.4*j,z=32*q;
      treeAt(base.at(x,.16,z),11+r()*4,3171+j+q*19,'palm');
      plantedBox(base.child(x,x<32?lotHeight(x,-350+z)-y+.22:1.09,z),5,r);
   }
   for(let k=0;k<4;k++){
     const g=base.child(32+k*27,1,18*q);
     bench(g.child(0,.26,0,q>0?PI:0),3);
     g.rod([0,1,-q*3],[0,15,-q*3],.097,iron,7,.06);
     g.face(1.68,13.83,-q*3,3.22,1.87,k%2?'#bc563a':'#548076');
   }
 }
 for(let j=0;j<6;j++){
   const z=-25+10*j;
   const a=lotHeight(11,-350+z)-y;
   const g=base.child(11.2,a+.17,z,-PI/2);
   if(j===0||j===5)treeAt(g.origin,11,224+j,'palm');
   else if(j===1||j===4){bench(g);plantedBox(g.child(0,0,-1.26),4,r);}
 }
 sector(b,city,345,worldMaterial,true,true,'Square');
}
unionSquare();
function crookedStreet(){
 const raw=MAP.roads.find(row=>row[0]==='Lombard'&&row[2].length>120);
 const points=unpack(raw[2]);
 const b=new Batch(),r=rand(31927);
 let prev;
 const z0=P(ST.Lombard).z,x0=P(ST.Lombard).x;
 const y=(x,z)=>streetHeight(x,z)+.093;
 for(let i=1;i<46;i++){
   const p=(j,q)=>{let x=x0+j*3.34,z=z0+q;return [x,y(x,z)-.12,z];};
   for(let off=-12;off<12;off+=3)b.quad(p(i,off+3),p(i+1,off+3),p(i+1,off),p(i,off),'#677c45');
   for(let sign of [-1,1]){
      if(i<2)continue;
      for(let j=0;j<5;j++){
         const x=x0+(i+j/5)*3.34,z=z0+sign*9.86;
         const f=new Frame(b,[x,y(x,z),z]);
         f.box(0,-.08,0,.696,.53,1.61,parkStone);
         f.box(0,-1.5,sign*1.79,.68,5.28,2.36,'#b69981','limestone',false);
         if(j===0)f.rod([0,-.17,-sign*.68],[0,1.14,-sign*.68],.042,iron,5);
         if(j===0&&i<44)b.rod(f.at(0,1.14,-sign*.68),[x+3.34,y(x+3.34,z)+1.14,z-sign*.68],.052,iron,6);
      }
   }
 }
 for(let i=0;i<points.length;i++){
    const [x,z]=points[i],a=points[Math.max(0,i-1)],c=points[Math.min(i+1,points.length-1)];
    const th=Math.atan2(c[1]-a[1],c[0]-a[0]);
    const section=[-2.47,-2.16,2.16,2.47].map((w,k)=>{
       const X=x-Math.sin(th)*w,Z=z+Math.cos(th)*w;
       return [X,y(X,Z)+(k===0||k===3?.186:.0),Z];
    });
    if(prev&&Math.min(x,prev[0][0])>x0+3.82){
       for(let k=0;k<3;k++)b.quad(prev[k],prev[k+1],section[k+1],section[k],k===1?'#e0a190':'#f4e1c1',k===1?'brickpath':'blank');
       if(i%3===0&&x>x0+8){
          const w=3.49;
          for(let sign of [-1,1]){
            const X=x-Math.sin(th)*w*sign,Z=z+Math.cos(th)*w*sign;
            if(Math.abs(Z-z0)>8.6||points.some(([a,b])=>Math.hypot(a-X,b-Z)<3.03))continue;
            const G=new Frame(groveAt(X,Z).spray,[X,y(X,Z)+.31,Z]);
            for(let u=0;u<4;u++)cluster(G,r,0,0,0,1.9,1.46,choose(r,foliagePalette),u*.75);
            for(let u=0;u<3;u++)cluster(G,r,0,.37,.159*u,.97,.57,choose(r,['#be6591','#eb8fac','#9770ca']),u*.89);
          }
       }
    }
    prev=section;
 }
 for(let i=0;i<9;i++)for(let side of [-1,1]){
    const X=x0+17.89+i*15.23,Z=z0+side*7.61;
    if(points.every(([a,b])=>Math.hypot(X-a,Z-b)>2.99)){
      treeAt([X,y(X,Z),Z],5.4+r()*2.7,71134+i*side,'cypress',.63);
    }
 }
 for(let i=0;i<1290;i++){
    const x=x0+8.22+r()*132,z=z0-8.33+r()*16.63;
    if(points.some(([a,b])=>Math.hypot(x-a,z-b)<3.27))continue;
    const g=new Frame(groveAt(x,z).spray,[x,y(x,z)+.24,z]);
    const c=choose(r,foliagePalette);
    cluster(g,r,0,.18,0,2.55,1.92,c,.25);
    cluster(g,r,0,.11,0,2.3,1.87,c,1.6);
    if(r()<.49)cluster(g,r,0,.59,0,1.65,.91,choose(r,['#e985ae','#b07ec7','#be7192','#d74f74']),1.4*r(),'spray4');
 }
 sector(b,city,290,worldMaterial,true,true,'Lombard');
}
crookedStreet();finishGroves();
