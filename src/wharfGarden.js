// A small fare shelter and garden at the upper edge of Victorian Park.
// The boardwalk, rows of flower beds and ramps share a common grade.
function fareWindow(g,b){
 const jade='#24504d',dark='#123433',cream='#f8d799',roof='#315655';
 g.box(0,.174,0,2.75,.263,2.143,'#56403a');
 g.box(0,1.322,0,2.51,2.12,1.94,jade);
 for(let angle of [0,PI,-PI*.5,PI*.5]){
   const front=angle===0,side=Math.abs(angle)===PI*.5;
   const w=side?1.94:2.51;
   const f=g.child(0,0,0,angle).child(0,0,side?1.262:.983);
   f.box(0,.75,0,w-.114,.895,.092,dark);
   for(let i=-1;i<=1;i++){
      const x=(w-.18)*i/3;
      f.box(x,.724,.043,w/3-.111,.61,.077,'#4b7565');
      f.box(x,.724,.088,w/3-.194,.527,.015,jade);
      f.face(x,1.687,.089,w/3-.067,.956,WHITE,front?'booth'+(i+1):'win1');
      if(front&&i===0){
         f.box(0,1.293,.117,.59,.167,.042,'#162525');
         f.box(0,1.346,.144,.398,.022,.023,'#dfbd79');
         f.box(0,1.216,.218,.48,.033,.254,'#ae8650');
         f.rod([0,1.568,.124],[0,1.568,.169],.106,'#e4bd72',18,.106,true);
         for(let q=-2;q<=2;q++)f.rod([0,1.568+q*.029,.168],[0,1.568+q*.029,.176],.01,dark,8,.008,true);
      }
      for(let q of (i===1?[-1,1]:[-1]))f.box(x+q*(w-.18)/6,1.693,.093,.059,.988,.087,cream);
   }
   for(let q of [-1,1]){
      f.box(q*(w*.5-.064),1.272,.056,.125,1.955,.135,cream);
      f.box(q*(w*.5-.064),1.249,.129,.068,1.691,.051,jade);
      f.box(q*(w*.5-.064),2.175,.084,.176,.091,.223,cream);
   }
   f.box(0,1.159,front?.254:.125,w+.147,.067,front?.41:.126,cream);
   if(front)for(let q of [-1,1])f.rod([q*.891,.798,.05],[q*.891,1.123,.436],.049,'#946a37',6);
   f.box(0,2.21,.057,w+.093,.093,.124,cream);
   f.box(0,2.511,.051,w+.14,.552,.143,dark);
   if(!side)f.face(0,2.513,.135,1.417,.517,WHITE,'tickets');
   else f.face(0,2.508,.136,.524,.524,WHITE,'clockface');
   f.box(0,2.774,.092,w+.38,.073,.277,cream);
 }
 g.box(0,2.882,0,3.44,.183,2.81,dark);g.box(0,2.929,0,3.53,.079,2.868,cream);
 const apex=g.at(0,3.869,0);
 for(let q of [-1,1]){
    b.tri(g.at(-1.82,2.96,q*1.491),g.at(1.82,2.96,q*1.491),apex,roof);
    b.tri(g.at(q*1.82,2.96,-1.491),g.at(q*1.82,2.96,1.491),apex,roof);
    for(let j of [-1,1])g.rod([q*1.82,2.961,j*1.491],[0,3.869,0],.04,'#44756d',6);
 }
 g.rod([0,3.79,0],[0,4.136,0],.112,cream,9,.03,true);
}
function gardenLamp(g){
 const jade='#183233',bright='#ffe7ad',rim='#cf9e51';
 g.rod([0,-.27,0],[0,.32,0],.172,jade,8,.14,true);
 g.rod([0,.32,0],[0,3.245,0],.108,jade,8,.053,true);
 for(let h of [.33,.5,2.84,3.13])g.rod([0,h,0],[0,h+.047,0],h<1?.144:.092,rim,8);
 g.rod([0,3.12,0],[0,3.233,0],.105,jade,8,.23,true);
 g.rod([0,3.23,0],[0,3.591,0],.131,bright,6,.219,true);
 g.rod([0,3.583,0],[0,3.865,0],.315,jade,8,.022,true);
 for(let i=0;i<4;i++){
    const c=Math.cos(i*PI/2),s=Math.sin(i*PI/2);
    g.rod([c*.143,3.2,s*.143],[c*.228,3.625,s*.228],.025,jade,5);
 }
 lightPool(g.at(0,3.41,0),1);
}
function parkSlopes(f,b){
 const r=rand(12317);
 // Gently sloping fan behind the apron. Keep the rail approach clear.
 const angle=t=>mix(-2.16,2.136,t),height=r=>-.171-(r-11)*.077;
 const point=(t,rad)=>f.at(Math.sin(t)*rad,height(rad),-Math.cos(t)*rad);
 for(let j=0;j<22;j++){
    const a=angle(j/22),c=angle((j+1)/22);
    for(let k=0;k<6;k++){
       const lo=11+k*5.7,hi=lo+5.7;
       const tint=mix(.912,1.096,r());
       b.quad(point(a,lo),point(c,lo),point(c,hi),point(a,hi),shade('#e4f6ea',tint),'meadow',[.88,.86,1,1.02]);
    }
 }
 const shadeGrass=['#7c964c','#52734a','#6e8b49','#8c964b','#4d7052'];
 for(let k=0;k<97;k++){
    const th=angle(r()),len=13.27+r()*18;
    if([-1.11,.1,1.11].some(a=>Math.abs(th+a)*len<3.38))continue;
    if(r()<.43&&len>16.77)continue;
    const origin=point(th,len);
    const group=groveAt(origin[0],origin[2]),g=new Frame(group.spray,origin);
    const c=choose(r,shadeGrass),size=.66+r()*1.73;
    for(let i=0;i<5;i++){
       const x=(r()-.5)*1.77,z=(r()-.5)*1.77;
       cluster(g,r,x,.22,z,size,.6*size,c,r()*PI,null,.044);
       if(i===4&&r()<.53)cluster(g,r,x,.486,z,.992,.716,choose(r,['#dc8777','#d7b4bb','#dfce89']),r()*PI,null,0);
    }
 }
 for(const q of [-1,1]){
    gardenLamp(f.child(q*10.91,.056,1.326));
    gardenLamp(f.child(q*6.617,.05,-8.51));
 }
 // A transverse promenade connects the ramps at the base of the lawn.
 const outer=(a,rad,y)=>f.at(Math.sin(a)*rad,-.03-.075*(rad-11)+y,-Math.cos(a)*rad);
 for(let j=0;j<63;j++){
    const a=mix(-1.961,2.121,j/63),c=mix(-1.961,2.121,(j+1)/63);
    b.quad(outer(a,38.386,.033),outer(c,38.386,.033),outer(c,41.464,.033),outer(a,41.464,.033),'#ebe5d4','paving');
    b.rod(outer(a,41.46,.03),outer(c,41.46,.03),.127,'#d4c2a4',5);
    const x=outer(a,41.53,1.21);
    b.rod(outer(a,41.53,0),x,.06,'#273c38',6);
    b.rod(x,outer(c,41.53,1.21),.051,'#3d4b49',6);
    if(j%9===2)gardenLamp(new Frame(b,outer(a,41.53,0)));
 }
 // Low ornamental fence along the open part of the garden edge.
 for(const [a,z]of [[-1.918,-1.54],[-.830,-.416],[.357,.827],[1.381,1.773]]){
    for(let j=0;j<7;j++){
       const t=mix(a,z,j/6),x=Math.sin(t)*12.23,y=-Math.cos(t)*12.23;
       const p=f.at(x,1.006,y);
       b.rod(f.at(x,-.51,y),p,.052,'#23504b',7);
       b.rod(p,f.at(x,1.123,y),.067,'#cb954c',7,.02,true);
       if(j===0)continue;
       const last=mix(a,z,(j-1)/6),v=Math.sin(last)*12.23,w=-Math.cos(last)*12.23;
       for(const u of [.274,.933])b.rod(f.at(x,u,y),f.at(v,u,w),.038,'#234d49',6);
    }
 }
 // Windbreak on the landward side of the green.
 for(let j=0;j<17;j++){
    const a=-1.128+j*.058,d=45.72+Math.cos(j*4.7)*2.91;
    const [x,y,z]=point(a,d);
    treeAt([x,Math.min(y-.42,lotHeight(x,z)-1.916),z],10.4+3.91*Math.cos(j*1.656),21530+j,j%3===2?'cypress':'fig',.927);
 }
 const booth=f.child(9.237,.007,4.11,-1.303);
 fareWindow(booth,b);
 // Keep the *curved* approach clear. Rectangular planters aligned to
 // the deck tangent crossed the actual rails at 3347 metres.
 parkFeet.push([booth,6.3,5.3],[f.child(-8.119,0,5.241,2.308),5.73,3.9]);
 const g=f.child(-8.119,.055,5.241,2.308);
 plantedBox(g,3.274,r);bench(g.child(0,0,1.271),2.293);
}
