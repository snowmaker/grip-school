// The grip tightens by swinging aft. The pawl drives over the toothed sector;
// its vertical pull rod and release bar are attached to the long arm.
const gripPivot=group(car,0,.692,-2.937);
gripPivot.scale.x=.918;
const wheelPivot=group(car,.234,.754,-2.275);
const gongHammer=group(car,-.445,1.524,-3.91);
const sandValve=group(car),brakeShoes=[];
function sectorRack(f,x,y,z,length,theta0,theta1,span,teeth,dull){
 const ox=span*.5;
 for(let side of [-1,1]){
   const arc=(theta,r)=>[x+side*ox,y+Math.cos(theta)*r,z+Math.sin(theta)*r];
   for(let j=0;j<teeth;j++){
      const a=mix(theta0,theta1,j/teeth),c=mix(theta0,theta1,(j+1)/teeth);
      const p=arc(a,length),q=arc(c,length);
      f.rod(p,q,.023,dull,5);
      f.rod(arc(a,length-.054),arc(c,length-.054),.015,hardware,5);
      f.rod(p,arc(a+.006,length+.034),.011,brushed,4,.008,true);
   }
   for(let a of [theta0,theta1]){
      const p=arc(a,length);f.rod(p,[p[0],.721,p[2]],.031,dull,5,.042,true);
   }
 }
}
function brakeRig(){
 assembly(car,(a,m)=>{
   const panel=a.child(0,.745,-2.764);
   panel.box(.02,0,0,1.11,.046,1.12,hardware,'slate');
   for(let i of [-1,1]){
      for(let j of [-1,1]){
         m.rod([.02+i*.505,.753,-2.764+j*.495],[.02+i*.505,.781,-2.764+j*.495],.031,brushed,6,.029,true);
      }
      m.rod([i*.517,.779,-2.754],[i*.517,.776,-3.216],.014,nickel);
   }
   for(let [x,z,w,l]of [[0,-2.937,.203,.94]]){
      a.top(x,.775,z,w,l,'#130f0c');
      for(let q of [-1,1])m.box(x+q*(w*.5+.015),.781,z,.023,.02,l+.04,nickel);
   }
   sectorRack(m,0,.696,-2.937,.364,-.37,.69,.142,27,hardware);
   // Footboard, pedal hinge, gong stud and sand valve.
   m.rod([.145,.754,-2.275],[.356,.754,-2.275],.024,brushed,12,.024,true);
   m.rod([-.298,.712,-2.05],[-.298,.85,-2.05],.046,castGold,12,.038,true);
   m.rod([-.298,.848,-2.05],[-.298,.874,-2.05],.065,gold,16,.058,true);
   a.top(.23,.757,-2.062,.183,.09,WHITE,'pedalPlate');
   // Round gong mounted inside the forward dashboard. Its striker is linked to the stud.
   m.rod([-.445,1.304,-3.938],[-.445,1.304,-3.865],.167,blackIron,24,.166,true);
   m.rod([-.445,1.304,-3.855],[-.445,1.304,-3.837],.158,gold,28,.146);
   m.rod([-.445,1.304,-3.842],[-.445,1.304,-3.782],.147,castGold,28,.098);
   m.rod([-.445,1.304,-3.784],[-.445,1.304,-3.762],.1,gold,28,.039,true);
   screw(m,-.445,1.304,-3.754,.021,blackIron);
   a.face(.443,1.253,-3.843,.337,.199,WHITE,'bells');
   for(let q of [-.145,.145])for(let w of [-.086,.086])screw(m,.443+q,1.253+w,-3.84,.007);
 });
 assembly(gripPivot,(a,m)=>{
   // Worn cast steel, polished bright edges and a sprung latch on the rear face.
   m.box(0,.637,0,.067,1.273,.063,blackIron);
   for(let q of [-1,1]){
     m.box(.033*q,.639,.021,.006,1.226,.022,nickel);
     m.rod([.019*q,.386,.05],[.019*q,.991,.05],.008,brushed,8);
     m.box(.047*q,.391,.006,.025,.185,.104,hardware);
   }
   m.rod([-.093,.4,.014],[.093,.4,.014],.017,brushed,10,.017,true);
   m.box(0,.838,.049,.083,.151,.042,graphite);
   m.box(0,.84,.068,.087,.154,.015,copper);
   // Keep the name above the low dashboard and the caption line.
   m.box(0,1.014,.086,.132,.071,.052,blackIron);
   m.box(0,1.014,.111,.133,.072,.013,castGold);
   a.face(0,1.014,.119,.13,.069,WHITE,'gripPlate');
   for(let y of [.343,.428,.793,.914,1.159])screw(m,0,y,y>.7?.077:.038,.011,brushed);
   m.rod([0,.956,.081],[0,1.215,.087],.013,nickel,8);
   for(let i=0;i<12;i++)m.rod([0,.966+.009*i,.081],[0,.971+.009*i,.081],.019,i%2?graphite:brushed,9,.02,true);
   for(let y of [1.11,1.161,1.22,1.247])collar(m,y,.051,.023,y<1.2?copper:gold);
   m.rod([0,1.19,0],[0,1.302,0],.038,hardware,10,.044,true);
   m.rod([-.191,1.28,0],[.191,1.28,0],.033,castGold,14,.033,true);
   for(let sign of [-1,1]){
     m.rod([.048*sign,1.28,0],[.178*sign,1.28,0],.037,'#d49741',24,.035,true);
     for(let j=0;j<12;j++){
        const u=.055+j*.01;
        m.rod([u*sign,1.28,0],[(u+.0015)*sign,1.28,0],.0375-.002*j/12,copper,16,.0374-.002*j/12);
     }
     for(let x of [.051,.177,.189])m.rod([(x-.003)*sign,1.28,0],[(x+.004)*sign,1.28,0],.041,x===.177?copper:gold,14,.041,true);
     m.rod([.19*sign,1.28,0],[.209*sign,1.28,0],.034,gold,14,.017,true);
   }
   m.rod([0,1.102,.079],[-.073,1.197,.078],.016,brushed,8);
   m.rod([-.148,1.193,.076],[.12,1.193,.076],.017,brushed,12,.016,true);
   m.rod([-.149,1.193,.077],[-.175,1.222,.077],.017,graphite,8,.01,true);
   // Fine ratchet pointer over the start band.
   m.rod([-.067,.554,.033],[.067,.554,.033],.019,castGold,8,.019,true);
   m.box(0,.549,.051,.134,.026,.022,'#328565');
 });
 assembly(sandValve,(a,m)=>{
   m.rod([-.55,.826,-2.39],[-.51,.949,-2.383],.041,graphite,8,.021);
   m.rod([-.57,.938,-2.383],[-.406,.938,-2.383],.023,castGold,10,.023,true);
   a.top(-.479,.778,-2.218,.18,.086,WHITE,'sandPlate');
 });
 assembly(wheelPivot,(a,m)=>{
    m.rod([0,0,0],[0,.194,-.241],.036,hardware);
    a.box(0,.187,-.248,.204,.032,.253,nickel);
    a.top(0,.205,-.248,.19,.228,WHITE,'stepPlate');
    for(let j=0;j<6;j++)m.box(0,.21,-.348+j*.038,.171,.012,.012,blackIron);
 });
 assembly(gongHammer,(a,m)=>{
   m.rod([0,0,0],[.115,-.178,.16],.008,hardware,7);
   m.rod([.115,-.178,.139],[.115,-.178,.183],.036,mahogany,9,.041,true);
 });
 // Each shoe moves radially against its own tread as the pedal goes down.
 // Bind to the truck frame so the pair follows the curve and the local grade.
 for(const truck of trucks)for(const j of [-1,1]){
    const brake=group(truck,0,.346,j*.633);
    brakeShoes.push({brake,j});
    assembly(brake,(a,m)=>{
       for(const q of [-1,1]){
          const x=.531*q;
          const p=(ang,r)=>[x,r*Math.sin(ang),j*r*Math.cos(ang)];
          for(let n=-4;n<4;n++){
             m.rod(p(n*.111,.352),p((n+1)*.111,.352),.032,'#2a2929',7,.031,true);
             m.rod(p(n*.111,.378),p((n+1)*.111,.378),.026,hardware,5,.026,true);
          }
          m.rod([x,.001,.389*j],[x,.204,.256*j],.031,hardware,7);
          m.rod([x,.116,.28*j],[x+q*.057,.116,.28*j],.027,brushed,8,.027,true);
       }
       m.rod([-.526,.11,j*.31],[.526,.11,j*.31],.02,hardware);
    });
 }
}
brakeRig();
let gongMotion=0;
function moveControls(dt){
 gripPivot.rotation.x=(S?.grip||0)*.362;
 wheelPivot.rotation.x=-(S?.wheel||0)*.473;
 sandValve.visible=!carriage&&L?.id==='L5';
 // Only the first part of the pedal stroke takes up the air gap. After
 // contact the pedal adds pressure, even when the rope limits its travel.
 const clearance=.029*Math.max(0,1-10*(S?.wheel||0));
 for(const {brake,j} of brakeShoes)brake.position.z=j*(.633+clearance);
 gongMotion=Math.max(0,gongMotion-dt);
 gongHammer.rotation.x=-(gongMotion>0?.352*Math.sin(gongMotion*34):0);
}
// Conductor's punched-ticket block and rear signal ring.
const fareBook=group(body),rearPull=group(body,.479,2.612,3.625);
assembly(fareBook,(a,m)=>{
 a.box(0,0,0,.197,.114,.022,'#422924');
 a.box(0,.005,.003,.188,.114,.013,'#d8c08a');
 a.face(.013,.009,.014,.155,.091,WHITE,'ticket');
 m.box(-.076,.008,0,.019,.111,.028,castGold);
 for(const y of [-.027,.044])m.rod([-.076,y,.012],[-.076,y,.019],.005,gold,6,.005,true);
});
assembly(rearPull,(a,m)=>{
 m.rod([0,.057,0],[0,.265,0],.007,copper,5);
 for(let j=0;j<16;j++){
   const p=i=>[Math.cos(i*TAU/16)*.055,Math.sin(i*TAU/16)*.065,0];
   m.rod(p(j),p(j+1),.01,gold,6);
 }
});
