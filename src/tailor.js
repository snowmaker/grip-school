// Tailor shop. All sections are in joint-local metres, facing local +Z.
// A person has one skinned draw, even with all of the costume fittings.
const clothMaterial=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
const wardrobe=new Map();
const portraits=[
 // skin, hair, jacket, second colour, trousers, hat, hair style, accessory
 ['#aa664b','#b0a298','#1e3f54','#e9dcc8','#26313a','service','crop','ticket'],
 ['#c88760','#39291f','#275766','#bcdacf','#2b3439','service','crop','driver'],
 ['#a56348','#593732','#c65b39','#fff3d5','#293856','none','bun','scarf'],
 ['#d48d69','#40252a','#306881','#f0e2cf','#313641','rust','crop','camera'],
 ['#edb98d','#ae7553','#3d855e','#b3d3b5','#464657','none','bob','shades'],
 ['#714436','#251f2a','#dda844','#e1eaeb','#2d4261','none','curl','headphones'],
 ['#be7759','#241f22','#5766a1','#f3c865','#202635','none','braid','satchel'],
 ['#e2a581','#65402b','#2c516a','#fae5cd','#a38362','blue','crop','beard'],
 ['#c2835f','#352722','#f4d999','#da6546','#4d544a','none','bob','scarf'],
 ['#dca57f','#c5baad','#675664','#efdaca','#31394b','none','crop','glasses'],
 ['#874a32','#27212b','#00827c','#f0b842','#263554','gold','crop','satchel'],
 ['#f1bf99','#a34a2c','#873851','#d9b8a4','#282533','none','bun','shades'],
 ['#bc7652','#211619','#457086','#dadedb','#334451','none','crop','camera'],
 ['#e6ad86','#4e3331','#698e6e','#ecddb6','#263339','none','braid','headphones'],
 ['#7a4130','#2e2223','#e4cfad','#b55136','#5f4a42','none','crop','glasses'],
 ['#d5906c','#312421','#a14b32','#f1d7a5','#29373b','none','bob','satchel'],
 ['#dca37c','#cdc0ab','#3e606d','#c26e4c','#292b30','rust','crop','beard'],
 ['#9b6145','#282123','#695981','#d1bfc2','#30373c','none','curl','glasses'],
 ['#df9a71','#4a2724','#c9a76b','#cfd9d6','#30435d','blue','crop','camera'],
 ['#d5a074','#38241d','#a94436','#d3d5c4','#353349','none','bun','scarf'],
 ['#a76646','#202122','#557ea5','#ebcf9f','#343844','none','crop','beard'],
 ['#ebb490','#82533b','#436a6e','#fff4d4','#69564c','none','bob','shades'],
 ['#cd865c','#40252a','#d48b35','#ffe0c5','#453541','none','crop','headphones'],
 ['#a26b53','#322929','#996757','#c2b9a3','#243049','none','braid','scarf']
];
const TORSO=0,HEAD=1,THIGH=2,SHIN=4,SHOE=6,UPPER=8,FORE=10,HAND=12,JOINTS=14;
const shoulderY=.438, hipY=.899,neckY=.546,footY=.078;
function characterPattern(id,small=false,working=false){
 const key=id+(small?100:0)+(working?200:0);
 if(wardrobe.has(key))return wardrobe.get(key);
 // Reserve a separate run of wardrobe keys for the SantaCon walkers.
 // Keeping costumes outside the everyday portraits keeps the sidewalks
 // independent of the interruption seed.
 const holiday=id>=40&&id<=46;
 const outfit=portraits[holiday?[20,21,9,13,14,4,17][id-40]:id];
 const [skin,hair,coat,lining,pants,headgear,haircut,extra]=outfit;
 const trim='#fff3dd';
 const jacket=holiday?['#d21d21','#f63a2b','#9b1328','#dd1726','#cc2626','#f02b29','#b0222a'][id-40]:coat;
 const jeans=holiday&&id%3!==2?shade(jacket,.81):pants;
 const hat=holiday?'santa':headgear,style=holiday&&haircut==='curl'?'crop':haircut;
 const crew=id<2,r=rand(941+59*id),lo=style!=='crop'&&style!=='curl';
 const shoe=holiday?'#31262a':crew?'#5f4439':choose(r,['#332b2d','#754035','#fdf3df','#c9bb9f','#394256']);
 const torsoWidth=(lo?.916:1.02)*(.96+r()*.09);
 const B=new Batch(),f=new Frame(B,[0,0,0]);
 const idx=[],weight=[];
 function seam(j){while(idx.length<B.p.length/3*4){idx.push(j,0,0,0);weight.push(255,0,0,0)}}
 // Elliptical contours let the sleeve, shoe, waist and face have distinct profiles.
 function weave(col,sections,n=small?6:10){
    const first=B.p.length/3,c=color3(col);
    for(let i=0;i<sections.length;i++){
      const [y,rx,rz,z=0,x=0,light=1]=sections[i];
      const u=sections[Math.max(0,i-1)],v=sections[Math.min(sections.length-1,i+1)];
      for(let j=0;j<n;j++){
         const angle=j*TAU/n,s=Math.sin(angle),co=Math.cos(angle),nx=s*rz,nz=co*rx;
         let ny=-(nx*((v[1]-u[1])*s+(v[4]||0)-(u[4]||0))+nz*((v[2]-u[2])*co+(v[3]||0)-(u[3]||0)))/(v[0]-u[0]||.0001);
         const l=Math.hypot(nx,ny,nz)||1;
         B.vertex([x+s*rx,y,z+co*rz],[nx/l,ny/l,nz/l],c,0,0,light);
         if(i){
            const a=first+(i-1)*n+j,b=first+(i-1)*n+(j+1)%n;
            B.i.push(a,b,b+n,a,b+n,a+n);
         }
      }
    }
 }
 const form=(x,y,z,w,h,d,color,n=small?5:8)=>weave(color,[
    [y-h,.001,.001,z,x,.64],[y-h*.62,w*.8,d*.8,z,x,.86],[y+h*.1,w,d,z,x],
    [y+h*.72,w*.75,d*.75,z,x],[y+h,.001,.001,z,x]
 ],n);
 const line=(x,y,z,x2,y2,z2,r,c)=>f.rod([x,y,z],[x2,y2,z2],r,c,small?3:5);
 const steel='#31343c',sole=crew?'#171b1c':'#ddd6c4',piping=shade(jacket,.64);
 const wd=torsoWidth;
 weave(jeans,[[-.08,.12*wd,.074,-.01,0,.58],[-.042,.164*wd,.102,-.006],[.068,.155*wd,.107],[.096,.134*wd,.093]]);
 weave(jacket,[
   [-.018,.153*wd,.103,0,0,.63],[.023,.18*wd,.123,.002],[.106,.169*wd,.124,.004],
   [.192,.157*wd,.11,0,0,.92],[.282,.182*wd,.12,.01],[.366,.206*wd,.124,.017],
   [.44,.22*wd,.107,.003],[.48,.191*wd,.092],[.509,.103,.079,-.002],[.514,.042,.047,0,0,.6]
 ],small?7:12);
 weave(skin,[[.47,.069,.061],[.522,.053,.056,-.003,0,.73],[.585,.051,.055,.002,0,.72]],small?5:9);
 if(!small){
    weave(piping,[[.012,.182*wd,.124,.002],[.031,.182*wd,.126,.002]]);
    // V opening, rounded collar, placket, pocket welts and cuffs.
    if(extra!=='scarf'){
       B.quad([-.045,.405,.148],[.045,.405,.148],[.076,.492,.093],[-.076,.492,.093],lining);
       B.tri([-.045,.405,.148],[0,.323,.152],[.045,.405,.148],lining);
    }
    for(let q of [-1,1]){
      B.tri([q*.068,.503,.071],[q*.109,.436,.129],[q*.034,.39,.162],shade(jacket,1.39));
      line(q*.059,.492,.097,q*.031,.404,.155,.006,piping);
      line(q*.031,.404,.155,q*.006,.323,.156,.006,piping);
      line(q*.122*wd,.187,.085,q*.073*wd,.09,.113,.006,piping);
    }
    for(const [y,z,b,t]of [[.021,.129,.158,.126],[.144,.126,.218,.119],[.209,.119,.311,.142],[.31,.143,.329,.146]]){
       line(.002,y,z,.002,b,t,.0045,shade(jacket,1.67));
    }
    if(crew){
       const tie='#243044',silk='#415069';
       weave(shade(lining,.84),[[.492,.082,.07,.002],[.51,.075,.067,.003],[.522,.062,.058,.002]],10);
       for(let sign of [-1,1]){
          B.tri([0,.484,.108],[sign*.065,.496,.099],[sign*.05,.439,.138],'#fff2d4');
          B.tri([0,.466,.125],[sign*.022,.466,.125],[sign*.012,.443,.141],tie);
       }
       B.quad([-.013,.441,.14],[.013,.441,.14],[.024,.473,.123],[-.024,.473,.123],silk);
       B.quad([-.021,.37,.159],[.021,.37,.159],[.013,.442,.141],[-.013,.442,.141],tie);
       B.tri([-.021,.371,.16],[0,.336,.16],[.021,.371,.16],tie);
       f.box(0,.384,.163,.043,.006,.005,'#e4be71');
       f.box(-.103,.36,.132,.07,.025,.014,'#e4be71');
       for(let q of [-1,1]){
           f.box(q*.108,.307,.11,.098,.057,.028,piping);
           f.box(q*.108,.335,.117,.107,.013,.023,shade(jacket,1.34));
           form(q*.108,.33,.133,.006,.006,.005,'#d3b05f',4);
       }
    }else if(extra==='scarf'){
       weave(lining,[[.427,.092,.093,.035],[.453,.122,.123,.024],[.486,.129,.117,.012],[.521,.104,.087],[.536,.069,.061]],14);
       weave(lining,[[.252,.044,.012,.139,.048,.86],[.357,.042,.014,.154,.053],[.428,.038,.017,.137,.049],[.475,.031,.021,.121,.024]],8);
       for(let j=0;j<3;j++)line(.007,.263+.009*j,.15,.087,.263+.009*j,.15,.002,j%2?jacket:hair);
    }
    if(extra==='camera'){
       for(let q of [-1,1]){
          line(q*.078,.481,.089,q*.109,.343,.124,.009,steel);
          line(q*.109,.343,.124,q*.088,.239,.14,.011,steel);
       }
       f.box(0,.244,.154,.184,.111,.077,steel);
       f.box(0,.286,.159,.185,.026,.079,'#aaa69d');
       f.box(-.052,.31,.144,.061,.033,.044,steel);
       f.rod([0,.241,.186],[0,.241,.23],.045,'#242628',12,.051,true);
       f.rod([0,.241,.229],[0,.241,.236],.038,'#275067',12,.036,true);
    }
    if(extra==='ticket'||extra==='satchel'){
       const leather=extra==='ticket'?'#503323':'#935933';
       line(.144,.477,.067,.052,.342,.142,.014,leather);
       line(.052,.342,.142,-.116,.154,.107,.014,leather);
       f.box(-.136,.09,.106,.202,.166,.078,leather);
       f.box(-.138,.127,.147,.209,.082,.025,shade(leather,1.25));
       f.box(-.136,.087,.162,.033,.027,.011,'#d2b36c');
    }
 }
 if(holiday){
    weave(trim,[[-.011,.175*wd,.123],[.006,.191*wd,.132],[.044,.188*wd,.133],[.054,.169*wd,.127]],12);
    weave(trim,[[.43,.107,.104,.036],[.461,.175,.123,.014],[.518,.108,.092],[.534,.067,.072]],9);
    weave('#302329',[[.126,.177*wd,.13],[.186,.168*wd,.125]],12);
    f.box(0,.153,.131,.094,.061,.014,'#ffc154');
    f.box(0,.153,.142,.062,.036,.012,'#38211b');
    for(const [y,z] of [[.23,.128],[.321,.145],[.4,.14]])form(0,y,z,.019,.018,.014,trim);
 }
 seam(TORSO);
 // Face, cheekbones and chin.
 const hw=lo?.946:1;
 weave(skin,[[.015,.034,.039,.036,0,.62],[.038,.056*hw,.068,.025,0,.88],[.078,.077*hw,.085,.012],
  [.115,.083*hw,.093,.007],[.154,.081*hw,.091,.001],[.189,.078*hw,.082,-.002,0,.87],
  [.217,.056,.057,-.003],[.229,.008,.01]],small?7:16);
 if(small){
    for(let q of [-1,1])form(q*.031,.119,.087,.01,.007,.007,'#35221d',4);
    line(-.022,.065,.092,.022,.066,.092,.0037,shade(skin,.37));
 }else{
    for(let q of [-1,1]){
       form(.08*q*hw,.104,-.004,.015,.027,.019,skin,6);
       if(lo)form(.085*q*hw,.081,.002,.007,.01,.009,'#e0b764',5);
       const x=q*.034;
       if(id===0){
          const brow=shade(hair,.61);
          line(q*.015,.137,.096,q*.036,.145,.088,.0058,brow);
          line(q*.036,.145,.088,q*.053,.137,.076,.0036,brow);
          line(q*.052,.115,.082,q*.061,.112,.07,.0019,shade(skin,.72));
       }else line(q*.016,.14,.095,q*.048,.139,.077,.0053,shade(hair,.82));
       form(x,.118,.089,.0115,.0062,.006,shade('#fff4dd',.73),7);
       form(x,.118,.092,.008,.007,.006,'#2e2422',6);
       form(x-.001,.12,.098,.002,.002,.002,'#f2d4b4',4);
       if(extra==='glasses'||extra==='shades'){
           const col='#2b2525';
           if(extra==='shades')form(x,.117,.099,.032,.021,.009,'#273237',8);
           else for(let j=0;j<9;j++){
             const p=i=>[x+.026*Math.sin(i*TAU/9),.115+.019*Math.cos(i*TAU/9),.103-.005*q*Math.sin(i*TAU/9)];
             f.rod(p(j),p(j+1),.0028,col,4);
           }
           line(q*.056,.124,.097,q*.08,.127,-.009,.003,col);
           line(0,.119,.104,q*.012,.119,.104,.003,col);
       }
       if(extra==='headphones'){
          form(q*.089,.11,-.003,.024,.041,.044,lining);
          form(q*.105,.11,-.003,.015,.035,.036,piping);
          line(q*.096,.125,-.008,q*.07,.229,-.016,.011,piping);
       }
    }
    weave(skin,[[.081,.012,.008,.092],[.089,.015,.018,.098],[.102,.011,.014,.098],[.13,.005,.003,.091]],6);
    const lips=blend(skin,'#702428',.63);
    for(let q of [-1,1])line(0,.061,.096,q*.023,.066,.093,.0034,lips);
    if(extra==='beard'||id===0){
       for(let q of [-1,1]){
          form(q*.011,.076,.099,.014,.0075,.009,hair,7);
          f.rod([q*.012,.076,.099],[q*.025,.072,.094],.007,shade(hair,.94),6,.006,true);
          f.rod([q*.025,.072,.094],[q*.035,.065,.09],.006,hair,6,.002,true);
       }
       if(extra==='beard')weave(hair,[[.004,.024,.041,.035],[.034,.063,.074,.022],[.068,.078,.082,.009]],10);
    }
 }
 // Scalp, hairline and individual locks. The crown varies in silhouette by style.
 weave(hair,[[.117,.071,.067,-.037],[.158,.092,.103,-.009],[.196,.089,.098,-.007],
    [.231,.064,.069,-.004],[.245,.012,.013,-.003]],small?7:12);
 if(!small){
    // Sideburns and the sweep above the ears, with darker roots at the nape.
    form(0,.134,-.073,.079,.064,.054,hair);
    for(let q of [-1,1])form(.076*q,.144,-.034,.016,.034,.054,hair);
    for(let j=-3;j<4;j++)form(.022*j,.119+.002*j*j,-.099+.003*j*j,.017,.047,.021,shade(hair,.91+.056*Math.sin(2.4*j)),6);
 }
 if(style==='bun'){
    form(.009,.207,-.101,.061,.059,.062,shade(hair,1.42));
    form(.005,.205,-.112,.065,.013,.06,blend(jacket,hair,.27),9);
 }
 if(style==='braid'||style==='bun'||style==='bob'){
   form(0,.124,-.069,.09,.113,.053,hair);
   if(style==='braid')for(let j=0;j<6;j++)form(.013*Math.sin(j*2),.104-.039*j,-.11-.009*j,.043-.003*j,.046,.038,hair,6);
   if(style==='bob')for(let q of [-1,1])form(q*.076,.115,-.013,.032,.119,.081,hair);
 }
 if(style==='curl'){
   form(0,.187,-.035,.127,.115,.124,hair);
   if(!small)for(let j=0;j<13;j++){
     const a=j*TAU/13;
     form(.095*Math.sin(a),.17+.019*Math.cos(a),-.024+.103*Math.cos(a),.036,.051,.038,shade(hair,.8+r()*.46),6);
   }
 }else if(hat==='none'&&!small){
   form(-.022,.193,.058,.067,.035,.048,hair);
   for(let q of [-1,1])form(q*.076,.149,.016,.016,.037,.039,hair);
 }
 if(holiday){
   // Rolled wool brim, a folded point and a pompom all turn with
   // the skull. Two bearded walkers and a mix of coats and trousers.
   const side=id%2?1:-1;
   weave(jacket,[[.16,.104,.11],[.237,.107,.12,-.012],[.299,.082,.082,-.007,side*.029],
      [.33,.05,.046,-.003,side*.092],[.316,.014,.013,-.021,side*.147]],10);
   form(.146*side,.297,-.022,.046,.046,.046,trim,8);
   weave(trim,[[.143,.09,.094],[.154,.115,.123],[.193,.112,.122],[.207,.106,.113]],12);
   if(id===40||id===42)weave(trim,[[-.091,.018,.014,.133],[-.048,.069,.057,.092],
      [.013,.089,.068,.051],[.066,.083,.061,.041],[.087,.065,.033,.015]],10);
 }else if(hat!=='none'){
   const c=crew?'#213849':hat==='rust'?'#ab4634':hat==='gold'?'#ecb845':'#36465f';
   weave(c,[[.155,.095,.111,-.005],[.185,.101,.113,0],[.215,.097,.109,0],[.248,.07,.079],[.261,.008,.008]]);
   form(0,.161,.1,.098,.007,.074,crew?'#2b2523':c);
   if(crew){
     weave('#bd954f',[[.173,.102,.115],[.187,.103,.116]]);
     form(0,.207,.112,.019,.018,.008,'#e5c472');
   }
 }
 seam(HEAD);
 for(let k=0;k<2;k++){
    const q=2*k-1;
    weave(jeans,[[-.462,.038,.033],[-.431,.064,.061],[-.319,.072,.077],[-.219,.081,.087,.003],[-.081,.088,.093],[.018,.078,.079],[.044,.045,.057]],small?5:9);seam(THIGH+k);
    weave(jeans,[[-.366,.049,.053,-.002,0,.7],[-.346,.056,.056,-.004],[-.239,.052,.064,-.009],[-.144,.063,.072,-.011],[-.032,.066,.065],[.023,.06,.054]],small?5:8);seam(SHIN+k);
    weave(shoe,[[-.067,.054,.125,.058],[-.038,.056,.131,.061],[-.007,.054,.111,.037],[.036,.046,.06,.002],[.066,.038,.044,0]],small?6:10);
    weave(sole,[[-.078,.053,.124,.06],[-.06,.056,.13,.06]],small?6:10);
    if(crew){
       weave('#8f6749',[[-.061,.057,.131,.06],[-.054,.057,.131,.06]],10);
       weave('#432e25',[[.034,.047,.062,.002],[.072,.049,.052,0]],10);
    }
    if(!small)for(let j=0;j<4;j++){
       const y=.041-j*.009,z=.057+.017*j;
       for(let q of [-1,1])line(q*.029,y-.012,z,0,y+.002,z+.006,.0025,crew?'#b39772':sole);
    }
    seam(SHOE+k);
    weave(jacket,[[-.323,.044,.045],[-.281,.053,.056],[-.103,.061,.066],[-.034,.069,.074],[.013,.063,.062],[.04,.042,.042],[.052,.001,.002]],small?5:8);
    seam(UPPER+k);
    weave(jacket,[[-.273,.041,.043],[-.223,.048,.049],[-.103,.053,.056],[-.027,.056,.057],[.029,.045,.043]],small?5:8);
    if(!small)weave(crew?lining:piping,[[-.279,.042,.044],[-.255,.044,.045]],8);
    if(working&&id===1)weave('#86502e',[[-.305,.037,.036],[-.284,.042,.044],[-.261,.044,.046]],9);
    if(holiday)weave(trim,[[-.281,.05,.054],[-.261,.062,.06],[-.214,.058,.058],[-.206,.05,.052]],8);
    seam(FORE+k);
    if(working&&id===0&&k===1){
       // Lou hooks the fingers over the bottom of the brass ring.
       form(0,-.025,-.017,.043,.047,.025,skin,8);
       for(let j=0;j<4;j++){
          const x=(j-1.5)*.018;
          form(x,.004,-.011,.011,.022,.014,skin,6);
          form(x,.014,.004,.01,.012,.013,skin,6);
          form(x,.002,.016,.01,.017,.009,skin,6);
       }
       form(-.029,-.012,.009,.015,.027,.016,skin,6);
       seam(HAND+k);continue;
    }
    if(working&&id===1){
       // Each glove curves around a horizontal handle. The fingers run over
       // its top, with an opposing thumb tucked beneath the brass cylinder.
       const leather='#bb7940',pad='#dc9a57';
       form(0,.012,-.038,.052,.036,.022,leather,9);
       form(0,.022,-.047,.042,.024,.016,pad,8);
       for(let j=0;j<4;j++){
          // Sweep a continuous section so that the leather doesn't split
          // at a bend. Length and knuckle position vary across the hand.
          const x=q*(j-1.5)*.022,l=[.93,1,.955,.829][j];
          const first=B.p.length/3,n=7;
          const profile=[[-1.34,.011,.7],[-.91,.014,1],[-.34,.013,1.08],
            [.23,.012,1.04],[.62,.0116,.97],[.86,.0125,1.13],[1.23,.0116,1],
            [1.55,.0108,.94],[1.91,.011,1.01],[2.22,.0093,.92],[2.4,.001,.57]];
          for(let i=0;i<profile.length;i++){
             const [r,tone,light]=profile[i],t=r*(r>0?l:1),co=Math.cos(t),si=Math.sin(t);
             const leatherColor=color3(i<4?pad:leather);
             for(let u=0;u<n;u++){
                const c=Math.cos(u*TAU/n),s=Math.sin(u*TAU/n),radius=.043+tone*s;
                B.vertex([x+tone*c,co*radius,si*radius],[c,co*s,si*s],leatherColor,0,0,light);
                if(i>0){
                   const a=first+(i-1)*n+u,b=first+(i-1)*n+(u+1)%n;
                   B.i.push(a,b,b+n,a,b+n,a+n);
                }
             }
          }
       }
       line(-q*.043,.01,-.038,-q*.048,-.037,-.018,.016,leather);
       line(-q*.048,-.037,-.018,-q*.023,-.041,.015,.015,pad);
       seam(HAND+k);continue;
    }
    const glove=extra==='driver'?'#aa7849':skin;
    form(0,.017,0,.027,.05,.038,glove,small?5:8);
    if(!small){
      for(let i=0;i<4;i++){
         const dz=(i-1.5)*.016,tip=-.052-Math.cos((i-1)*.96)*.01;
         f.rod([0,.001,dz],[-q*.01,tip,dz],.012,shade(glove,.98-i*.029),5,.009,true);
      }
      form(-q*.019,.015,.031,.017,.033,.016,glove,6);
    }
    if(small&&[11,13,8,19].includes(id)&&k===0){
       f.box(.079,0,0,.16,.076,.012,'#202127');
       f.box(.128,.02,.01,.023,.023,.009,'#52596a');
    }
    seam(HAND+k);
 }
 const geometry=B.geometry();
 geometry.setAttribute('skinIndex',new THREE.Uint8BufferAttribute(idx,4));
 geometry.setAttribute('skinWeight',new THREE.Uint8BufferAttribute(weight,4,true));
 geometry.deleteAttribute('uv');
 geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.9,0),1.34);
 const entry={geometry,wd,scale:crew?(id===0?1.013:1.037):.943+r()*.131};
 wardrobe.set(key,entry);
 return entry;
}
