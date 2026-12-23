// Wheelsets, suspension and the two pivoted trucks, in metres about the car centre.
const CAR_HALF=4.19,AXLE_CENTRE=2.33;
const car=group(scene);car.rotation.order='YXZ';
const body=group(car);
const eye=group(body,0,2.269,-1.421);eye.add(camera);
const trucks=[],wheelsets=[];
const pullRings=[];
function truckFrame(sign){
 const axle=group(car,0,0,sign*AXLE_CENTRE);trucks.push(axle);
 assembly(axle,(a,m)=>{
   a.box(0,.435,0,1.25,.263,1.97,hardware);
   for(let q of [-1,1]){
      const x=.679*q;
      a.box(x,.405,0,.183,.19,1.73,hardware);
      a.box(x,.575,0,.206,.112,1.96,blackIron);
      a.box(x,.31,0,.123,.114,.895,blackIron);
      for(let j of [-1,1]){
          const z=.633*j;
          m.rod([x*.94,.335,z],[x*1.144,.335,z],.134,blackIron,8,.116,true);
          m.rod([x*1.134,.335,z],[x*1.173,.335,z],.067,nickel,8,.061,true);
          a.box(x,.503,z,.166,.107,.348,hardware);
          m.rod([x*.91,.39,.371*j],[x*.91,.191,.504*j],.038,hardware,5);
      }
      for(let j=-1;j<=1;j++){
         for(let i=0;i<6;i++){
           const y=.3+.043*i;
           m.rod([x,y,.157*j],[x,y+.023,.157*j],.075,nickel,7,.075);
         }
      }
   }
 });
 for(let q of [-1,1]){
    const axis=group(axle,0,.346,q*.633);wheelsets.push(axis);
    assembly(axis,(a,m)=>{
       m.rod([-.687,0,0],[.687,0,0],.078,hardware,9);
       for(let side of [-1,1]){
          const rot=(x1,x2,r,c,r2=r)=>m.rod([x1*side,0,0],[x2*side,0,0],r,c,24,r2,true);
          rot(.46,.58,.309,blackIron,.317);
          rot(.493,.555,.318,nickel);
          rot(.451,.48,.341,hardware,.33);
          rot(.58,.592,.249,graphite);
          rot(.591,.62,.112,blackIron);
          for(let j=0;j<7;j++){
             const y=Math.cos(TAU*j/7)*.196,z=Math.sin(TAU*j/7)*.196;
             m.rod([.59*side,y,z],[.604*side,y,z],.023,brushed,5,.022,true);
          }
       }
    });
 }
}
function underframe(){
  truckFrame(-1);truckFrame(1);
  assembly(body,(a,m)=>{
     a.box(0,.571,0,1.918,.242,7.89,blackIron,'slate');
     for(let q of [-1,1]){
        a.box(q*.982,.595,0,.094,.191,8.01,hardware);
        m.box(q*.995,.605,0,.093,.041,8.046,nickel);
        a.box(q*.593,.446,0,.178,.119,7.344,hardware);
        for(let j=0;j<13;j++)m.rod([q*1.022,.569,j*.626-3.748],[q*1.043,.569,j*.626-3.748],.022,brushed,5,.021,true);
        for(let j=0;j<8;j++){
            const z=-3.87+j*1.102;
            m.rod([q*.806,.604,z],[q*1.217,.296,z],.034,hardware,5);
            m.box(q*1.11,.309,z,.434,.048,.065,hardware);
        }
        for(let l of [-1,1]){
           const z=l<0?-2.08:3.594,len=l<0?3.783:1.064;
           a.box(q*1.108,.333,z,.343,.092,len,blackIron);
           a.top(q*1.117,.389,z,.323,len,WHITE,'stepPlate');
           a.box(q*1.271,.356,z,.037,.099,len,'#ead3a1');
           a.box(q*1.267,.312,z,.052,.027,len,graphite);
           a.box(q*1.293,.33,z,.014,.019,len,blackIron);
           m.box(q*1.296,.39,z,.018,.012,len,brushed);
           for(let j=0;j<(l<0?12:4);j++){
              const u=z-len/2+.13+j*(l<0?.316:.263);
              m.rod([q*1.286,.357,u],[q*1.298,.357,u],.015,hardware,6,.012,true);
           }
        }
     }
     // Buffer beams, coupler sockets, chains and pilot guard.
     for(let k of [-1,1]){
        const f=a.child(0,0,4.018*k,k<0?PI:0),g=m.child(0,0,4.018*k,k<0?PI:0);
        f.box(0,.598,.048,2.335,.181,.202,hardware,'slate');
        g.box(0,.615,.129,2.403,.093,.088,blackIron);
        f.box(0,.557,.146,.327,.172,.052,graphite);
        f.face(0,.558,.179,.225,.096,'#100e0d');
        for(let side of [-1,1]){
           for(let j=0;j<5;j++)screw(g,side*(.288+j*.191),.615,.172,.02,nickel);
           g.rod([side*.995,.63,.1],[side*1.018,.222,.154],.043,hardware);
           g.rod([side*.782,.49,-.13],[side*.782,.187,.11],.047,hardware,6);
        }
        f.box(0,.166,.118,1.895,.226,.093,'#56422d','wood2');
        for(let j=0;j<4;j++)f.box(0,.083+.046*j,.17,1.82,.023,.024,blackIron);
     }
     // Rail hangers and grip shank disappearing into the slot.
     m.box(0,.231,-1.061,.071,.677,.49,hardware);
     m.box(0,.073,-1.061,.081,.19,.571,graphite);
     for(let k of [-1,1])m.rod([k*.4,.544,-.259],[k*.536,.154,-.139],.044,nickel,6);
  });
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(3.88,11.2),chassisWash);
  shadow.rotation.x=-PI*.5;shadow.position.y=.084;car.add(shadow);
}
function windowArch(a,m,cx,start,end,w,sill,clr=ivory,addGlass=null){
 const low=end-.167,h=end-start;
 for(let q of [-1,1]){
    const x=cx+q*w*.5;
    a.box(x,start+h/2,0,.067,h,.101,sill,'wood0');
    a.box(x-.048*q,start+h/2,.044,.027,h,.046,clr);
    a.box(x-.07*q,start+h/2,.057,.014,h-.104,.022,mahogany);
    m.box(x+.011*q,start+h/2,.059,.009,h-.073,.009,gold);
 }
 a.box(cx,start,0,w+.092,.112,.147,sill,'wood2');
 a.box(cx,start+.077,.02,w,.039,.101,clr);
 a.box(cx,start-.053,.052,w+.09,.027,.119,clr);
 for(let i=0;i<12;i++){
    const Q=j=>[cx+w*(j/12-.5),low+.131*(1-((j-6)/6)**2)];
    const [x,y]=Q(i),[x1,y1]=Q(i+1);
    a.b.quad(a.at(x,y,.035),a.at(x1,y1,.035),a.at(x1,end+.046,.035),a.at(x,end+.046,.035),sill===WHITE?walnut:sill);
    a.rod([x,y,.052],[x1,y1,.052],.024,clr,5);
    m.rod([x,y-.029,.059],[x1,y1-.029,.059],.007,gold,4);
 }
 if(addGlass)addGlass.face(cx,start+h*.5,-.015,w-.094,h-.138,'#cee0d9');
}
function openSeats(a,m,q){
 const x=q*.833;
 const back=a.child(q*.587,1.336,-2,-q*PI*.5);
 back.face(0,0,0,3.623,.324,WHITE,'wood2',[.69,.72,1,1]);
 for(let z of [-3.71,-2.865,-1.88,-1.11,-.3]){
   m.rod([q*.547,1.067,z],[q*.569,1.537,z],.024,hardware,6);
   for(let y of [1.23,1.419])m.rod([q*.576,y,z],[q*.541,y,z],.021,castGold,6,.015,true);
 }
 for(let z of [-3.712,-2.89,-1.92,-1.01,-.26]){
   a.box(x,.904,z,.435,.344,.088,mahogany,'wood0');
   m.rod([q*.601,.747,z],[q*.713,1.502,z],.026,graphite,7);
   m.rod([q*.641,.953,z],[q*1.025,1.087,z],.021,hardware);
 }
 for(let j=0;j<7;j++){
   const dx=.667+j*.059;
   a.box(q*dx,1.106+.03*((j-2.5)/4)**2,-2,.055,.053,3.636,j%2?'#f4dcc4':WHITE,'wood0');
   if(j<6){
     const y=1.187+j*.062,w=.652-j*.011;
     a.box(q*w,y,-2,.057,.057,3.656,j%2?'#f4dcc4':WHITE,'wood0');
   }
 }
 a.box(q*.619,1.541,-2,.104,.081,3.741,WHITE,'wood0');
 m.rod([q*.619,1.59,-3.861],[q*.619,1.59,-.147],.036,castGold,10,.036,true);
 for(let z of [-3.655,-2.91,-1.922,-1.016,-.372]){
    m.rod([q*.569,1.541,z],[q*.633,1.541,z],.015,gold,6,.014,true);
    m.rod([q*.549,1.536,z],[q*.539,1.536,z],.021,blackIron,6,.021,true);
 }
 for(let z of [-3.806,-.23]){
   a.box(q*.856,1.243,z,.484,.364,.089,WHITE,'wood2');
   a.box(q*.846,1.422,z,.533,.078,.117,WHITE,'wood2');
   m.rod([q*.579,1.531,z],[q*1.013,1.408,z],.024,castGold,8);
 }
 // Vertical stanchions supporting the open portion of the roof.
 for(let z of [-3.892,-2.682,-1.443,-.195]){
    const g=m.child(q*1.097,0,z);
    g.rod([0,.657,0],[0,3.078,0],.026,'#d89c47',20,.025);
    for(let y of [.764,1.062,2.769,2.894])collar(g,y,.044,.068,y>2?copper:castGold);
    for(let y of [.802,1.025,2.808])collar(g,y,.047,.012,brushed);
    g.rod([0,2.692,0],[-q*.28,3.039,0],.015,gold,8);
    g.rod([0,2.752,0],[0,2.961,z< -2?.271:-.271],.015,castGold,8);
 }
}
