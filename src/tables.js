// At each end the railheads meet a circular bearing. The apron, bolts and lock
// stay on the ground. A separate rotating mesh carries the boards and rails.
const tableRadius=4.487,tableRise=.054;
function tableRing(f,r1,r2,y,col,mark=()=>true,h=y){
 const p=(a,r,y)=>f.at(r*Math.sin(a*TAU/112),y,r*Math.cos(a*TAU/112));
 for(let i=0;i<112;i++)if(mark(i)){
    f.b.quad(p(i,r1,y),p(i+1,r1,y),p(i+1,r2,h),p(i,r2,h),col);
 }
}
// A beveled cross section for the outer race, plus 50 paired lengths of
// timber. Board width is constant. Only the end cuts follow the circle.
function timberPlatform(){
 const base=new Batch(),steel=new Batch(),wood=new Batch();
 const f=new Frame(base,[0,0,0]),m=new Frame(steel,[0,0,0]);
 const r=rand(8402),edge=4.361,span=edge/25;
 const radius=x=>Math.sqrt(Math.max(0,edge*edge-x*x));
 tableRing(f,.004,4.485,.036,'#201f20');
 for(let i=-25;i<25;i++){
   const a=i*span+.0023,b=(i+1)*span-.0023;
   for(const side of [1,-1]){
      const top=.0548+r()*.00166;
      const index=(206+i*7+(side<0?3:0)+Math.floor(4*r()))%12;
      const trim=(index+.047)/12,far=(index+.953)/12;
      const off=r()*.053;
      const split=.022+r()*.021;
      const wear=clamp(Math.abs((a+b)*.5)*1.136,.49,1);
      const tint=shade(choose(r,['#e6dfd4','#dacfbf','#d9d2c8','#d3d2cc','#e2d8cf']),(.7+.29*r())*wear);
      const step=Math.abs(i+.5)>21?5:1;
      for(let k=0;k<step;k++){
         const lo=(k/step),hi=(k+1)/step;
         const l=mix(a+.005,b-.005,lo),h=mix(a+.005,b-.005,hi);
         const end=x=>side*radius(x);
         const start=x=>side*split;
         const right=side<0?start:end,left=side<0?end:start;
         // Clip the grain to the end of the board. Stretching it would
         // turn every rim board into a wedge of repeated knots.
         const layer=wood.p.length/3;
         const v=z=>side===1?.975-off-z*.197:.051+off-z*.197;
         const corner=(x,u,z,bright)=>wood.vertex([x,top,z],UP,tint,u,v(z),bright);
         corner(l,mix(trim,far,lo),right(l),side<0?.68:.88);
         corner(h,mix(trim,far,hi),right(h),side<0?.68:.88);
         corner(h,mix(trim,far,hi),left(h),side<0?.88:.68);
         corner(l,mix(trim,far,lo),left(l),side<0?.88:.68);
         wood.i.push(layer,layer+1,layer+2,layer,layer+2,layer+3);
      }
      for(const q of [-1,1]){
         const x=q<0?a:b,t=x-q*.005,z=side*split,w=side*radius(t);
         const lip=shade(tint,q>0?.182:.36);
         base.quad([x,top-.007,z],[t,top,z],[t,top,w],[x,top-.007,w],lip);
         base.quad([x,.032,z],[x,top-.007,z],[x,top-.007,w],[x,.032,w],'#302723');
      }
      if(i%2===0){
         const cx=(a+b)*.5;
         for(const z of [.132,radius(cx)-.167]){
            if(z<.112)continue;
            f.top(cx,.057,side*z,.049,.052,'#41342c');
            m.top(cx,.058,side*z,.024,.029,'#a39781');
         }
      }
   }
 }
 function bolt(frame,x,z,y,size=.025){
    frame.rod([x,y,z],[x,y+.006,z],size*1.37,'#544c44',8,size*1.25,true);
    frame.rod([x,y+.006,z],[x,y+.017,z],size,'#b9a991',6,size*.84,true);
 }
 f.top(0,.060,0,8.74,.102,'#574335');
 m.top(0,.062,0,8.716,.047,'#8a7660');
 f.top(0,.065,0,.181,8.969,'#3f332c');
 f.top(0,.067,0,.122,8.969,'#17171a');
 for(let side of [-1,1]){
    const x=side*.535,half=Math.sqrt(tableRadius**2-x*x);
    f.top(x,.063,0,.176,half*2,'#47342b');
    f.top(x,.065,0,.145,half*2,'#292524');
    // Rolled running tops, dark inside grooves and a separate cable slot.
    m.top(x,.07,0,.102,half*2,'#786d62');
    m.top(x,tableRise+.027,0,.054,half*2,'#c9c7be');
    for(let k of [-1,1]){
       const l=x+k*.027,u=x+k*.045;
       steel.quad([l,.081,half],[u,.069,half],[u,.069,-half],[l,.081,-half],k===side?'#888382':'#48484a');
    }
    m.top(side*.054,.080,0,.044,8.972,'#a09789');
    f.top(side*1.616,.058,0,.11,8.173,'#534234');
    m.top(side*1.616,.062,0,.077,8.12,'#7a726c');
    for(let k=-10;k<=10;k++){
       const t=k*.418;
       if(Math.abs(k)<10)bolt(m,side*1.616,t,.061,.0157);
       f.top(side*.666,.061,t,.115,.079,'#493b31');
       m.top(side*.662,.064,t,.082,.062,'#68584b');
       bolt(m,side*.665,t,.064,.0176);
    }
    for(const j of [-1,1]){
       const end=j*half,z=j*4.486;
       f.face(x,.061,end,.13,.018,'#352b29');
       m.face(x,.072,end,.054,.018,'#89847d');
       m.face(side*.054,.072,z,.044,.016,'#6c6258');
       for(const q of [-1,1]){
          const a=x+q*.027,b=x+q*.045;
          steel.tri([a,.081,end],[b,.069,end],[a,.069,end],'#80766d');
       }
       f.top(side*.86,.074,j*4.169,.396,.087,'#d8aa54');
       f.top(side*1.306,.071,j*4.085,.224,.072,'#d2a751');
    }
 }
 tableRing(f,4.298,4.485,.059,'#39322d');
 tableRing(m,4.326,4.344,.063,'#978872');
 tableRing(m,4.344,4.459,.065,'#7a6b5a');
 tableRing(m,4.459,4.485,.068,'#b9ab94');
 tableRing(f,4.343,4.373,.068,'#ce9550',i=>i%4<3);
 tableRing(m,4.485,4.485,-.038,'#342f2f',undefined,.068);
 for(let i=0;i<56;i++){
    const g=m.child(0,0,0,TAU*i/56);
    if(i%28!==0)bolt(g,0,4.414,.065,.02);
    if(i%7===0&&i%28!==0){
       const plate=f.child(0,0,0,TAU*i/56);
       plate.top(0,.061,4.096,.505,.338,'#302c2b');
       g.top(0,.063,4.096,.461,.292,'#847669');
       plate.top(0,.064,4.096,.302,.146,'#18191b');
       g.rod([-.154,.071,4.101],[.154,.071,4.101],.018,'#b2a494',8);
       for(const u of [-1,1])for(const v of [-1,1])bolt(g,u*.19,4.096+v*.104,.064,.013);
    }
 }
 return {foundation:base.geometry(),iron:steel.geometry(),boards:wood.geometry()};
}
const tableGeometry=timberPlatform();
function makeTable(s){
 const p=P(s),fixed=new Batch(),polished=new Batch(),f=routeFrame(fixed,s);
 const trim=routeFrame(polished,s);
 const deck=new THREE.Mesh(tableGeometry.foundation,worldMaterial);
 const cap=new THREE.Mesh(tableGeometry.iron,steelMaterial);
 const boards=new THREE.Mesh(tableGeometry.boards,boardFinish);
 deck.name='Revolving table';cap.name='Running rails and edge bearing';boards.name='Split timber deck';
 boards.receiveShadow=cap.receiveShadow=true;
 deck.add(cap,boards);
 deck.receiveShadow=true;deck.position.fromArray(f.at());deck.rotation.y=p.th;city.add(deck);
 // Wide enough for the crew to walk around as the timber deck turns.
 tableRing(f,4.435,4.867,.022,'#1f1d20');
 tableRing(f,4.516,4.516,.022,'#292429',undefined,.055);
 tableRing(f,4.516,4.548,.055,'#726556');
 tableRing(trim,4.516,4.528,.057,'#a39a90');
 tableRing(f,4.533,4.592,.054,'#857568');
 tableRing(f,4.594,4.992,.042,'#4a4039');
 tableRing(f,4.972,5.012,.051,'#bea070');
 const r=rand(1647);
 for(let i=0;i<56;i++){
    const pt=(a,h,d)=>f.at(Math.sin(a*TAU/56)*d,h,Math.cos(a*TAU/56)*d);
    const a=i+.011,b=i+.989,c='#cfbbaa',br=.87+.15*r();
    const h=.049+r()*.002;
    fixed.quad(pt(a,h,4.969),pt(b,h,4.969),pt(b,h,4.597),pt(a,h,4.597),
         shade(c,br),'table-stone',[1,.95,.61,.66],UP);
    fixed.quad(pt(a,h,4.969),pt(b,h,4.969),pt(b,.034,4.975),pt(a,.034,4.975),'#978670');
 }

 for(let i=0;i<56;i++){
    const g=f.child(0,0,0,i*TAU/56);
    g.top(0,.055,4.563,.054,.048,'#c2b99d');
    if(i%7===0&&i%28!==0){
       g.top(0,.055,4.793,.095,.374,'#815334');
       g.top(0,.056,4.793,.087,.367,'#e1a94d');
    }
 }
 const dir=s===0?1:-1;
 // Blend the tangent of the very last survey point into the rail lead.
 function edge(x,k,y){
   const near=f.at(x,y,-dir*Math.sqrt(4.51**2-x*x));
   const far=offsetPoint(s+dir*8.64,x,y-tableRise);
   const guide=f.at(x,y,-dir*5.96);
   const pp=P(s+dir*8.64);
   const incoming=[far[0]+dir*1.39*Math.sin(pp.th),far[1],far[2]+dir*1.39*Math.cos(pp.th)];
   return near.map((a,j)=>a*(1-k)**3+3*k*(1-k)**2*guide[j]+3*k*k*(1-k)*incoming[j]+k**3*far[j]);
 }
 for(let i=0;i<6;i++){
    const u=i/6,v=(i+1)/6;
    function strip(x,w,h,col,tex='blank',batch=fixed){
       const a=x-dir*w*.5,b=x+dir*w*.5,y=h+tableRise;
       batch.quad(edge(a,u,y),edge(b,u,y),edge(b,v,y),edge(a,v,y),col,tex,null,UP);
    }
    strip(0,1.679,.009,WHITE,'track');
    for(let q of [-1,1]){
       strip(q*.535,.156,.019,'#46382e');
       strip(q*.535,.108,.021,'#29272b');
       strip(q*.535,.054,.027,'#c5c3bc','blank',polished);
       strip(q*.054,.044,.026,'#9e988f','blank',polished);
       for(const k of [-1,1]){
          const a=q*.535+k*.027,b=q*.535+k*.046;
          const h=tableRise+.027,l=tableRise+.017;
          polished.quad(edge(a,u,h),edge(b,u,l),edge(b,v,l),edge(a,v,h),'#6b645f');
       }
       if(!i)for(const [x,w,y]of [[q*.535,.054,.081],[q*.054,.044,.080]]){
          const a=x-w*.5,b=x+w*.5;
          polished.quad(edge(a,0,.061),edge(b,0,.061),edge(b,0,y),edge(a,0,y),'#615449');
       }
    }
    strip(0,.122,.02,'#272121');
 }
 for(let q of [-1,1]){
    // Radial shoe, guide cheeks and a recessed iron dog. The pivot is
    // on the fixed side of the rim so the table can turn past the nose.
    const tx=q*1.134,tz=-dir*Math.sqrt(4.731**2-tx**2);
    const angle=Math.atan2(-tx,-tz);
    const g=f.child(tx,0,tz,angle),a=trim.child(tx,0,tz,angle);
    g.top(0,.052,0,.304,.396,'#352f2b');
    g.box(0,.062,0,.283,.022,.378,'#503c31');
    a.box(0,.076,0,.249,.012,.356,'#796853');
    g.top(0,.083,0,.154,.329,'#292527');
    a.box(0,.094,.046,.076,.023,.31,'#ae916a');
    for(const l of [-1,1]){
       a.box(l*.064,.101,.04,.035,.038,.19,'#846e54');
       a.box(l*.064,.119,.04,.022,.004,.168,'#cca155');
       for(const j of [-1,1]){
          const x=l*.095,z=j*.144;
          a.rod([x,.082,z],[x,.088,z],.024,'#4b4139',9,.022,true);
          a.rod([x,.088,z],[x,.102,z],.016,'#beb49f',6,.014,true);
       }
    }
    a.rod([-.109,.122,-.051],[.109,.122,-.051],.024,'#8c877e',9,.024,true);
    a.rod([0,.117,-.052],[0,.131,-.137],.026,'#594838',8,.013,true);
    g.rod([-.065,.136,-.138],[.065,.136,-.138],.019,'#d6a14d',10,.019,true);
 }
 sector(fixed,city,205,worldMaterial,false);
 const lead=sector(polished,city,205,steelMaterial,false);
 return {s,x:p.x,y:p.y,z:p.z,th:p.th,frame:f,deck,boards,cap,lead};
}
const turntables={market:makeTable(0),beach:makeTable(MAP.turn)};
