// Car 27. The centre of the front is open, with two glazed lights to the sides.
const riders=[];
function platform(a,m,glass){
 a.box(0,.658,0,2.196,.117,8.022,mahogany,'wood0');
 for(let j=0;j<22;j++){
   const x=(j-10.5)*.098;
   for(let z of [-2.015,2.011]){
      a.top(x,.72,z,.096,4.024,j%4===0?'#dbba98':WHITE,'wood0');
   }
 }
 for(let q of [-1,1]){
   a.box(q*1.069,.769,0,.101,.239,7.994,skyPaint);
   a.box(q*1.124,.843,0,.017,.016,7.979,pale);
   a.box(q*1.127,.891,0,.025,.057,7.975,oxblood);
   openSeats(a,m,q);
 }
 const out=a.child(0,0,-4.002,PI),rail=m.child(0,0,-4.002,PI);
 out.box(0,1.103,0,2.258,.874,.125,'#fff5d5','enamel');
 out.box(0,.755,.078,2.347,.139,.05,skyPaint);
 out.box(0,.859,.082,2.264,.037,.062,oxblood);
 out.box(0,1.484,.032,2.348,.103,.17,wine);
 out.box(0,1.537,.045,2.314,.046,.141,ivory);
 out.box(0,1.511,.116,2.343,.018,.034,gold);
 out.face(0,1.315,.075,.318,.273,WHITE,'number');
 for(let q of [-1,1]){
   out.box(q*.72,1.149,.085,.571,.618,.032,wine);
   out.face(q*.72,1.149,.105,.549,.595,WHITE,'destination'+(q<0?0:1));
   out.box(q*.36,1.176,.085,.022,.623,.031,wine);
   out.box(q*1.098,1.185,.083,.035,.782,.06,oxblood);
   rail.rod([q*1.163,.69,.041],[q*1.163,1.554,.047],.025,gold,8);
   for(let j of [-1,1])screw(rail,q*1.068,1.186+j*.249,.106,.012,gold);
 }
 // Polished headlight, reflector, bezel and pilot light.
 for(let [z,r,clr]of [[.112,.168,blackIron],[.143,.144,gold],[.152,.13,nickel],[.16,.12,[2.13,1.77,1.27]]]){
    rail.rod([0,1.054,.056],[0,1.054,z],r,clr,24,r,true);
 }
 for(let q of [-1,1]){
   const x=q*.773;
   windowArch(out,rail,x,1.527,2.953,.713,WHITE,pale,glass.child(0,0,-4.002,PI));
   a.box(q*.418,2.242,-3.943,.063,1.431,.068,WHITE,'wood0');
   a.box(q*1.118,2.242,-3.943,.078,1.443,.066,WHITE,'wood0');
   a.box(x,1.546,-3.935,.748,.066,.081,WHITE,'wood2');
   a.box(x,2.883,-3.94,.773,.144,.079,WHITE,'wood2');
   m.box(q*.413,2.226,-3.894,.012,1.367,.018,gold);
   m.box(q*1.094,2.214,-3.895,.013,1.246,.019,gold);
   for(let y of [1.632,2.753])screw(m,q*.418,y,-3.879,.014,castGold);
 }
 a.face(0,1.123,-3.925,2.173,.75,WHITE,'hatch');
 for(let j=0;j<3;j++){
    const x=(j-1)*.718;
    for(let t of [-1,1]){
      a.box(x+t*.328,1.104,-3.913,.032,.627,.061,oxblood);
      a.box(x,1.104+t*.305,-3.912,.671,.032,.063,claret);
      a.box(x,1.104+t*.271,-3.877,.584,.012,.007,castGold);
      a.box(x+t*.291,1.104,-3.88,.012,.548,.014,castGold);
    }
 }
 a.box(0,1.465,-3.941,2.282,.113,.21,WHITE,'wood2');
 a.box(0,1.512,-3.934,2.296,.022,.203,castGold);
 a.top(0,1.539,-3.935,2.278,.186,WHITE,'wood2');
 m.rod([-1.107,1.53,-3.821],[1.107,1.53,-3.821],.021,castGold,14,.021,true);
 a.box(0,1.312,-3.897,.523,.161,.035,wine);
 a.face(0,1.312,-3.871,.515,.151,WHITE,'scroll');
 for(let y of [.807,1.436])for(let x of [-1.021,-.366,.366,1.021])screw(m,x,y,-3.867,.014);
 // Corner grab handles linked into the forward dash.
 for(let q of [-1,1]){
    for(let x of [.804,.991])m.rod([q*x,1.528,-3.868],[q*x,1.603,-3.841],.018,copper,9);
    m.rod([q*.801,1.603,-3.841],[q*.995,1.603,-3.841],.023,gold,9,.023,true);
 }
}
function saloon(a,m,glass){
 for(let q of [-1,1]){
    const g=a.child(1.075*q,0,1.499,q*PI*.5);
    const bar=m.child(1.075*q,0,1.499,q*PI*.5);
    const window=glass.child(1.075*q,0,1.499,q*PI*.5);
    g.box(0,1.162,0,3.359,.632,.11,wine);
    g.face(0,1.183,.062,3.263,.566,WHITE,'hatch');
    g.face(0,1.183,.068,1.754,.489,WHITE,'scroll');
    for(let y of [.945,1.403]){
       g.face(0,y,.079,3.284,.011,gold);
       g.face(0,y-.021,.077,3.284,.008,'#e1ad66');
    }
    g.face(0,.769,.062,2.653,.213,WHITE,'routeSide');
    for(let j=0;j<5;j++)windowArch(g,bar,(j-2)*.669,1.496,2.973,.669,WHITE,pale,window);
    g.box(0,2.985,0,3.41,.142,.164,oxblood);
    g.box(0,2.931,.08,3.43,.032,.042,gold);
    for(let side of [-1,1]){
       const x=side*1.666;
       g.box(x,1.858,.009,.112,2.138,.151,WHITE,'wood0');
       bar.rod([x,1.354,.115],[x,2.938,.115],.028,castGold,10);
    }
    a.box(q*.811,.936,1.474,.512,.323,3.12,mahogany,'wood2');
    a.top(q*.802,1.122,1.474,.481,3.12,WHITE,'wood0');
    for(let j=0;j<5;j++){
       a.box(q*.974,1.153+.063*j,1.474,.046,.058,3.17,WHITE,'wood0');
    }
 }
 for(let q of [-1,1]){
    const z=q<0?-.146:3.146;
    const g=a.child(0,0,z,q<0?PI:0),pillar=m.child(0,0,z,q<0?PI:0),window=glass.child(0,0,z,q<0?PI:0);
    g.box(0,1.094,0,2.18,.762,.106,wine);
    for(let side of [-1,1])windowArch(g,pillar,side*.75,1.485,2.918,.676,WHITE,ivory,window);
    g.box(0,1.096,.068,.743,.71,.058,WHITE,'wood0');
    g.box(0,1.108,.105,.612,.528,.036,walnut);
    g.face(0,1.111,.131,.552,.481,WHITE,'wood2');
    windowArch(g,pillar,0,1.474,2.831,.799,WHITE,ivory,window);
    g.box(0,2.901,0,2.227,.225,.146,wine);
    g.face(0,2.897,.079,.562,.17,WHITE,'scroll');
    pillar.rod([.318,1.066,.176],[.318,1.488,.176],.017,gold,8);
    for(let y of [1.114,1.442])pillar.rod([.318,y,.091],[.318,y,.176],.019,gold,8);
 }
 // Conductor's platform and scissor gate.
 a.box(0,1.044,3.986,2.28,.714,.141,wine);
 a.face(0,1.05,4.061,2.17,.647,WHITE,'enamel');
 a.box(0,1.401,3.981,2.367,.111,.156,WHITE,'wood2');
 a.box(0,.769,4.035,2.334,.146,.076,skyPaint);
 a.face(0,1.104,4.071,.554,.482,WHITE,'number');
 for(let q of [-1,1]){
   a.face(q*.746,1.103,4.078,.523,.54,WHITE,'destination'+(q<0?1:0));
   m.rod([q*1.123,.716,3.933],[q*1.123,2.978,3.933],.034,gold,9);
   for(let j=0;j<6;j++){
     const u=3.165+j*.128;
     for(let k of [0,1]){
       const x=q*(1.128+k*.023);
       m.rod([x,.714,u+k*.121],[x,1.456,u+(1-k)*.121],.012,hardware,4);
     }
   }
   m.rod([q*1.132,1.456,3.147],[q*1.132,1.456,3.958],.019,castGold,8);
   m.rod([q*1.142,1.452,4.04],[q*1.142,1.452,3.104],.012,gold,8);
   m.rod([q*.296,.748,4.132],[q*.296,1.349,4.129],.022,brushed,7);
 }
}
function carRoof(a,m,glass){
 const B=a.b;
 function shell(width,length,y,rise,edge,tile,segs){
   const x=j=>(2*j/segs-1)*width;
   const ht=j=>y+rise*(1-(x(j)/width)**2);
   for(let i=0;i<segs;i++){
     const u=x(i),v=x(i+1),t=ht(i),w=ht(i+1),z=length;
     B.quad([u,t,z],[v,w,z],[v,w,-z],[u,t,-z],edge);
     B.quad([u,t-.072,-z],[v,w-.072,-z],[v,w-.072,z],[u,t-.072,z],i%3===1?'#e4af6d':'#ffe8ba',tile,[.53,.53,.92,.92]);
     for(let q of [-1,1]){
       B.quad([u,t-.12,q*z],[v,w-.12,q*z],[v,w,q*z],[u,t,q*z],wine);
       m.rod([u,t-.074,q*z],[v,w-.074,q*z],.014,gold,5);
       a.rod([u,t-.127,q*z],[v,w-.127,q*z],.022,mahogany,5);
     }
     for(let j=0;j<7;j++){
        const d=(j-3)*length*.309;
        a.rod([u,t-.094,d],[v,w-.094,d],.031,mahogany,5);
     }
   }
   for(let q of [-1,1]){
     a.box(q*width,y-.052,0,.089,.124,2*length+.04,oxblood);
     m.rod([q*width,y-.027,-length],[q*width,y-.027,length],.017,castGold,8);
     a.box(q*width,y-.115,0,.092,.031,2*length+.04,ivory);
   }
 }
 shell(1.3,4.189,3.061,.192,'#4d3832','wood0',22);
 for(let q of [-1,1]){
    const f=a.child(.73*q,0,0,q*PI*.5);
    f.box(0,3.32,0,7.217,.312,.058,oxblood);
    for(let i=0;i<18;i++){
      const x=(i-8.5)*.392;
      f.face(x,3.331,.04,.337,.211,'#314646');
      f.box(x-.186,3.331,.049,.042,.306,.071,WHITE,'wood0');
    }
    f.box(0,3.18,.061,7.31,.044,.091,gold);
    f.box(q*1.796,3.349,.093,3.777,.326,.075,mahogany);
    f.face(q*1.796,3.349,.134,3.722,.282,WHITE,'roofSign');
    a.box(0,3.308,q*3.597,1.48,.219,.065,oxblood);
    a.child(0,0,q*3.647,q===1?0:PI).face(0,3.324,.01,1.394,.168,WHITE,'roofSign');
 }
 shell(.86,3.863,3.525,.127,'#49322e','wood2',14);
 // Bell cords and pull rings.
 for(let q of [-1,1]){
   const x=q*.479;
   m.rod([x,2.861,-3.924],[x,2.861,3.981],.009,'#d2b17a',5);
   for(let t of [-3.87,-1.69,-.22,2.973,3.91]){
     m.rod([x,2.846,t],[x,3.151,t],.014,castGold,6);
   }
   const ring=group(body,x,2.858,-2.942);pullRings.push(ring);
   assembly(ring,(a,metal)=>{
     metal.rod([0,.017,0],[0,-.162,0],.009,'#e9b75a',6);
     for(let i=0;i<12;i++){
        const p=j=>[.051*Math.cos(j*TAU/12),-.21+.061*Math.sin(j*TAU/12),0];
        metal.rod(p(i),p(i+1),.009,gold,5);
     }
   });
 }
}
underframe();
assembly(body,(a,m,g)=>{platform(a,m,g);saloon(a,m,g);carRoof(a,m,g);});
function carAlignment(s){
 const center=s-CAR_HALF;
 const a=P(center-AXLE_CENTRE),b=P(center+AXLE_CENTRE);
 const nearEnd=Math.min(Math.abs(center),Math.abs(center-MAP.turn));
 const y=(a.y+b.y)/2+tableRise*(1-smooth((nearEnd-3.5)/6.29));
 return {a,b,x:(a.x+b.x)/2,y,z:(a.z+b.z)/2,
    pitch:Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z)),yaw:Math.atan2(a.x-b.x,a.z-b.z)};
}
function placeCar(s){
 const {a,b,x,y,z,pitch,yaw}=carAlignment(s);
 car.position.set(x,y,z);
 car.rotation.set(pitch,yaw,0,'YXZ');
 for(let i=0;i<2;i++){
   const p=i===0?b:a;
   trucks[i].rotation.set(Math.atan(p.g)-car.rotation.x,p.th-car.rotation.y,0,'YXZ');
 }
 for(const g of wheelsets)g.rotation.x=-s/.319;
}
