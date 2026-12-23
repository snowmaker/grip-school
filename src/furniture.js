// Roadside fixtures. Distances to trunks and signs keep the walk and platforms clear.
function fixtureArt(){
 for(let [key,a,b,c]of [['banner0','POWELL','STREET','#a23f2e'],['banner1','UNION','SQUARE','#24615a'],['banner2','RUSSIAN','HILL','#8c4e39']]){
   ART.add(key,1,2,(g,w,h)=>{
     const gold='#efb152',inkColor='#fff0cd';
     fillRect(g,c,0,0,w,h);
     outline(g,'#eca756',5,5,w-10,h-10,2);
     ink(g,inkColor,a,64,38,24,98,'bold','serif');ink(g,gold,b,64,62,17,95);
     g.fillStyle=gold;g.beginPath();g.arc(65,135,42,0,TAU);g.fill();
     for(let i=0;i<7;i++){
       const x=9+i*16,y=176-Math.abs(Math.sin(i*4))*45;
       fillRect(g,i%2?c:'#334244',x,y,15,192-y);
       for(let j=1;j<4;j++)fillRect(g,inkColor,x+4,y+j*9,4,4);
     }
     for(let i=0;i<5;i++)traceLine(g,gold,12,184+i*5,w-12,184+i*5,2);
     ink(g,inkColor,'SAN FRANCISCO',64,231,14,103);
   });
 }
 for(let [i,title]of ['CITY NEWS','TODAY','THE BAY'].entries()){
   ART.add('news'+i,1,1,(g,w,h)=>{
     fillRect(g,['#e6b549','#bf432f','#376170'][i],0,0,w,h);
     ink(g,'#fffbe8',title,64,19,23,110,'bold','serif');
     fillRect(g,'#302e33',12,35,104,81);fillRect(g,'#f3e7ce',23,40,82,65);
     fillRect(g,'#7b8991',27,51,49,31);
     for(let j=0;j<8;j++)traceLine(g,'#686069',80,51+j*4,101,51+j*4,1);
     for(let j=0;j<4;j++)traceLine(g,'#686069',28,86+j*4,101,86+j*4,2);
   });
 }
 ART.add('meter',1,1,(g,w,h)=>{
   fillRect(g,'#1f554c',0,0,w,h);
   fillRect(g,'#e1d6be',0,43,w,h-43);ink(g,'#fffce5','2 HOUR',64,25,31,112,'900');
   ink(g,'#2d5c51','PARKING',64,69,25,110);
   ink(g,'#2d5c51','8 AM – 6 PM',64,104,20,112);
 });
}
fixtureArt();
function softFootprint(){
 const tx=canvasTex(128,128,(g,w,h)=>{
   const grad=g.createRadialGradient(64,64,0,64,64,64);
   for(let [t,a]of [[0,.86],[.13,.69],[.35,.34],[.62,.13],[1,0]])grad.addColorStop(t,'rgba(38,20,25,'+a+')');
   fillRect(g,grad,0,0,w,h);
 });
 const mat=new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,side:THREE.DoubleSide});
 mat.forceSinglePass=true;
 return mat;
}
const contactMaterial=softFootprint();
// A long chassis casts a wider shadow than a pedestrian. Keep the deepest
// occlusion inside the axle box and let a soft edge fall past each tyre.
const chassisWash=(()=>{
 const tx=canvasTex(128,128,(g,w,h)=>{
    for(let j=0;j<44;j++){
       const r=j/44;
       g.fillStyle='rgba(17,12,17,'+(.006+.048*r)+')';
       g.beginPath();
       const x=2+r*33,y=2+r*27;
       g.roundRect?.(x,y,128-2*x,128-2*y,28-r*13);g.fill();
    }
 });
 const mat=contactMaterial.clone();mat.map=tx;mat.opacity=.92;mat.forceSinglePass=true;return mat;
})();
const fixturePoints=[];
const cityFixtures=new Map();
function fixtures(s){
 const k=Math.floor(s/83);let g=cityFixtures.get(k);
 if(!g)cityFixtures.set(k,g={post:new Batch(),soft:new Batch(),field:new Batch()});
 return g;
}
function pool(s,off,w,d,y=.192){
 stripe(fixtures(s).soft,s-d*.5,s+d*.5,off-w*.5,off+w*.5,off-w*.5,off+w*.5,y,WHITE,[0,0,1,1]);
}
function urbanFrame(s,off,w,d,rotation=0){
 pool(s,off,w,d);
 const f=routeFrame(fixtures(s).post,s,off,.171,rotation);
 fixturePoints.push([s,off,w,d,...f.origin]);
 return f;
}
function fixtureClear(s,off,rad=.68){
 const [x,_,z]=offsetPoint(s,off);
 return !trunks.some(([u,h,v])=>(u-x)**2+(v-z)**2<rad*rad*2.3)&&!fixturePoints.some(([a,b])=>(s-a)**2+(off-b)**2<rad*rad*2.24);
}
const postGreen='#344940',postDark='#253331',postLacquer='#587062',postGold='#c29256',lamplight=[2.26,1.57,.789];
function standard(f,h,type=0){
 const m=type?postGreen:'#6d7871';
 f.rod([0,-.27,0],[0,.22,0],.224,postDark,8,.214,true);
 f.rod([0,.212,0],[0,.91,0],.172,m,8,.128,true);
 f.rod([0,.9,0],[0,h,0],.104,m,7,.07);
 for(let [y,r]of [[.22,.224],[.83,.16],[1.04,.116],[h-.12,.114]])f.rod([0,y,0],[0,y+.078,0],r,y>.95?postGold:postLacquer,8,r*.88,true);
}
// Cast iron bases, fluted opal glass and a spun cap. Smooth the normals
// round each course and keep the undercut between the courses sharp.
function lampTurning(f,stations,faces=16,flutes=0){
 const b=f.b;
 for(let i=1;i<stations.length;i++){
    const [a,r]=stations[i-1],[h,s,tint]=stations[i];
    const d=Math.hypot(h-a,s-r),nx=(h-a)/d,ny=(r-s)/d;
    const base=b.p.length/3;
    for(let j=0;j<=faces;j++){
       const t=TAU*j/faces,c=Math.cos(t),u=Math.sin(t);
       const dr=flutes&&j%2?1-flutes:1;
       const n=[(f.rx*c-f.rz*u)*nx,ny,(f.rz*c+f.rx*u)*nx];
       const lit=flutes?(j%2?.81:1.08)*(.86+.16*Math.cos(t-.61)):1;
       b.vertex(f.at(r*dr*c,a,r*dr*u),n,color3(tint),.025,.975,lit);
       b.vertex(f.at(s*dr*c,h,s*dr*u),n,color3(tint),.025,.975,lit);
       if(j){
          const k=base+j*2;
          b.i.push(k-2,k-1,k+1,k-2,k+1,k);
       }
    }
 }
}
function acorn(f){
 const brass='#957044',rim='#344037',dark='#192b27';
 lightPool(f.at(0,.374,0),1);
 lampTurning(f,[[-.08,.067],[.007,.09,postDark],[.037,.081,'#4e6655'],[.061,.102,rim],[.122,.164,dark],
    [.135,.186,postLacquer],[.159,.185,rim],[.166,.17,brass]]);
 const glow=[2.9,2.14,1.26],dusk=[1.24,.846,.465];
 lampTurning(f,[[.157,.167],[.248,.183,dusk],[.47,.24,lamplight],[.549,.248,glow],
       [.622,.246,lamplight],[.701,.21,lamplight],[.759,.155,dusk],[.79,.093,[.855,.663,.539]]],24,.029);
 lampTurning(f,[[.512,.242],[.526,.266,rim],[.543,.264,postLacquer],[.556,.266,brass],
       [.572,.267,rim],[.587,.244,dark]]);
 lampTurning(f,[[.761,.145],[.778,.166,rim],[.8,.157,postLacquer],[.818,.093,rim],
       [.868,.051,postGreen],[.89,.045,brass],[.906,.054,postLacquer],[.987,.005,dark]],12);
 for(let j=0;j<6;j++){
    const g=f.child(0,0,0,TAU*j/6);
    g.rod([0,.139,.17],[0,.529,.255],.0116,rim,5,.0088);
    g.rod([0,.581,.252],[0,.709,.212],.01,postDark,5,.008);
    g.rod([0,.709,.212],[0,.778,.141],.008,rim,5,.01);
    g.rod([0,.55,.264],[0,.55,.279],.0125,postGold,6,.01,true);
 }
}
function lantern(s,o,q,flag){
 const g=urbanFrame(s,o,1.64,1.44),h=4.62;
 standard(g,h,1);
 for(let sign of [-1,1]){
   const x=sign*.644;
   const p=t=>[x*(1-(1-t)**1.87),h-.537+.498*t*t,0];
   for(let j=0;j<7;j++)g.rod(p(j/7),p((j+1)/7),.051-j*.002,postGreen,7,.049-j*.002);
   g.rod([x,h-.064,0],[x,h+.139,0],.072,postGreen,9,.056);
   g.rod([0,h-.122,0],[x,h-.122,0],.027,postLacquer,6);
   g.rod([0,h-.56,0],[x*.69,h-.122,0],.023,postGreen,6);
   g.rod([x*.684,h-.122,.028],[x*.684,h-.122,-.028],.058,'#786441',8,.058,true);
   acorn(g.child(x,h+.115,0));
 }
 lampTurning(g,[[h-.14,.12],[h-.082,.111,postDark],[h-.034,.123,postGold],
       [h+.02,.132,postGreen],[h+.169,.049,postGreen],[h+.246,.042,postDark],[h+.273,.061,postGold],[h+.428,.004,postGreen]],12);
 if(flag>=0){
   const v=-q*.536;
   for(let y of [2.11,3.94])g.rod([0,y,.066],[v*2,y,.066],.029,postDark,5);
   g.face(v,3.018,.071,.823,1.785,WHITE,'banner'+flag);
 }
}
function cobra(s,o,q){
 const g=urbanFrame(s,o,1.99,1.71),h=7.64;
 standard(g,h);
 const a=-q;
 g.rod([0,h-.58,0],[a*1.7,h-.006,0],.059,'#64736f',5);
 g.rod([0,h-.126,0],[a*2.74,h+.32,0],.071,'#8b9593',6);
 g.box(a*2.88,h+.26,0,.91,.182,.348,'#657476');
 g.box(a*2.89,h+.148,0,.715,.092,.278,'#f9db98');
 lightPool(g.at(a*2.89,h+.095,0),1);
}
function lightHead(f,go,name){
 if(signalNodes[name]||name==='California'){signalLens(name,go,f);go=null;}
 if(go===true)lightPool(f.at(0,-.357,.251),-1);
 f.box(0,0,0,.425,1.17,.29,postDark);
 f.box(0,0,.148,.449,1.185,.041,'#dbaa3e');
 f.box(0,0,.179,.394,1.142,.047,'#25272a');
 for(let j=0;j<3;j++){
   const y=(j-1)*.357;
   const col=go===true&&j===0?[.032,2.95,1.41]:go===false&&j===2?[3.94,.073,.02]:'#403b38';
   f.rod([0,y,.197],[0,y,.241],.142,col,9,.144,true);
   f.box(0,y+.141,.271,.353,.043,.255,'#35312b');
 }
}
function trafficPole(s,off,q,long,name){
 const f=urbanFrame(s,off,1.46,1.416),h=long?6.18:4.75;
 standard(f,h);
 lightHead(f.child(-q*.274,3.61,.15),true,name);
 lightHead(f.child(.134,3.592,-.189,PI*.5*q),false,name);
 if(long){
    const dist=4.71;
    f.rod([0,h,0],[-q*dist,h+.202,0],.093,'#6d716e',7,.055,true);
    f.rod([0,h-.79,0],[-q*2.28,h+.12,0],.057,'#6d716e',5);
    const drop=signalNodes[name]?.91:.37;
    if(signalNodes[name])f.rod([-q*(dist-.34),h+.18,.022],[-q*(dist-.34),h-.44,.022],.051,postDark,6);
    lightHead(f.child(-q*(dist-.34),h-drop,.051),true,name);
 }
 f.box(-q*.24,2.44,0,.47,.48,.27,postDark);
 f.face(-q*.24,2.43,.14,.18,.25,[1.74,.28,.032]);
}
function crossStop(f){
 f.rod([0,-.21,0],[0,2.783,0],.041,'#68746a',6);
 f.rod([0,2.507,.0],[0,2.507,.048],.458,WHITE,8,.458,true);
 f.rod([0,2.507,.055],[0,2.507,.078],.434,'#ae231e',8,.434,true);
 f.face(0,2.507,.081,.61,.49,WHITE,'stop');
}
function firePlug(f){
 const porcelain='#efe5c6',red='#ca422d';
 f.rod([0,-.087,0],[0,.122,0],.231,postDark,8,.219,true);
 f.rod([0,.107,0],[0,.736,0],.163,porcelain,8,.148,true);
 f.rod([0,.706,0],[0,.844,0],.202,red,8,.116,true);
 f.rod([0,.83,0],[0,.936,0],.069,postGold,5,.072,true);
 f.rod([-.272,.513,0],[.272,.513,0],.11,porcelain,7,.109,true);
 f.rod([0,.365,.08],[0,.365,.258],.128,porcelain,7,.142,true);
 f.rod([0,.365,.251],[0,.365,.29],.071,red,6,.067,true);
}
function news(f,count){
 for(let j=0;j<count;j++){
   const col=['#b68220','#a34a32','#315466'][j];
   const x=(j-(count-1)/2)*.615;
   f.box(x,.36,0,.161,.729,.193,postDark);
   f.box(x,.897,0,.56,.702,.468,col);
   f.box(x,1.223,0,.582,.09,.488,shade(col,.6));
   f.face(x,.928,.238,.528,.524,WHITE,'news'+j);
 }
}
function bin(f){
 f.rod([0,-.04,0],[0,.917,0],.292,postGreen,10,.367,true);
 f.rod([0,.872,0],[0,1.139,0],.379,postDark,10,.282,true);
 for(let j=0;j<9;j++){
    const x=.31*Math.sin(TAU*j/9),z=.31*Math.cos(TAU*j/9);
    f.rod([x*.92,.118,z*.92],[x*1.19,.875,z*1.19],.013,'#698074',4);
 }
}
function bollard(f){
 f.rod([0,-.09,0],[0,.845,0],.116,postGreen,7,.103,true);
 f.rod([0,.68,0],[0,.78,0],.109,'#ede6ce',7);
 f.rod([0,.835,0],[0,.943,0],.124,postDark,7,.04,true);
}
function fixturesAlongLine(){
 const rng=rand(10693);
 for(let i=0;i<NODES.length;i++){
   const n=NODES[i],s=n.s,b=fixtures(s).field;
   const [l,r]=widths(s),cross=i>0&&i!==12&&i!==17;
   const heavy=!!signalNodes[n.name]||i<11||[13,18,19,22,28,29,30].includes(i);
   const rim=n.name==='Broadway'?11:n.name==='California'?9.48:7.25;
   for(let q of [-1,1]){
     const curb=q<0?l:r,offset=curb+q*.74;
     if(cross){
       const t=s+rim+.63;
       if(heavy)trafficPole(t,offset,q,q===1&&(!!signalNodes[n.name]||[6,7,19,28,30].includes(i)),n.name);
       else crossStop(urbanFrame(t,offset,.72,.71,q*PI*.5));
       const location=s-rim-(n.name==='Washington'?9.23:3.65);
       if(q<0&&fixtureClear(location,offset)&&i!==8)firePlug(urbanFrame(location,offset,1.248,1.1));
       if(q>0&&i!==8&&fixtureClear(t+3,offset,.89))bin(urbanFrame(t+3,offset,1.51,1.52));

     }
     if(i===30)continue;
     const z=NODES[i+1].s,d=z-s,shops=i<6,spacing=shops?25:41;
     const nLights=Math.floor(d/spacing);
     for(let j=0;j<nLights;j++){
       let u=s+((j+.55)/nLights)*d+(q<0?-1.89:1.3);
       if(i===0&&j===0)u=q>0?19.6:12.95;
       if(i===25&&j===0&&q===1)u=s+21;
       const o=widths(u)[q>0?1:0]+q*.7;
       for(let k=0;k<6&&!fixtureClear(u,o,1.3);k++)u+=.82;
       if(shops||i===29)lantern(u,o,q,i<2?0:i<5?1:2);
       else if(q<0?j%2===0:j%2===1)cobra(u,o,q);
       if(shops&&j%2===1&&fixtureClear(u-2.237,o,.92))news(urbanFrame(u-2.237,o,1.68,2.42,-q*PI*.5),q===1?3:2);
       if(!shops&&j===0&&i>15&&fixtureClear(u+8,o,.97)){
          const f=urbanFrame(u+8,o,.89,.85);
          f.rod([0,-.1,0],[0,2.66,0],.043,'#65685f',5);
          f.face(0,2.379,.055,.439,.5,WHITE,'meter');
       }
     }
     if(i<3)for(let u=s+7.8;u<z-7.1;u+=3.5){
       const o=widths(u)[q<0?0:1]+q*.39;
       if(fixtureClear(u,o,.811))bollard(urbanFrame(u,o,.81,.77));
     }
   }
   if(i<30){
     const end=NODES[i+1].s;
     for(let t=s+23;t<end-11;t+=27+rng()*11){
       ironCover(t,i);
     }
   }
   if([3,4,6,7,13,19,22,28].includes(i))overhead(s,b);
 }
 for(const [x,y,z,r]of trunks){
    const s=nearestStation(x,z),p=P(s),o=(x-p.x)*Math.cos(p.th)-(z-p.z)*Math.sin(p.th);
    if(Math.abs(o)<13&&Math.abs(y-p.y)<.26)pool(s,o,2.57+r*4,2.88+r*4);
 }
 for(const [g,w,d]of parkFeet){
    const f=new Frame(fixtures(MAP.turn).soft,[g.origin[0],P(MAP.turn).y+.054,g.origin[2]],g.rx,g.rz);
    f.top(0,0,0,w,d,WHITE,[0,0,1,1]);
 }
 const sideStreet=fixtures(ST.Broadway);
 const bridgeFrame=routeFrame(sideStreet.post,ST.Broadway);
 // At this distance a flat overlay cuts into the climbing sidewalk.
 // Use the same local pavement function for the rim and its contact shadow.
 const inset=(batch,x,z,r,dy,color,tile)=>{
    function p(u,w){
       const [X,,Z]=bridgeFrame.at(x+r*u,0,z+r*w);
       return [X,lotHeight(X,Z)+dy,Z];
    }
    batch.quad(p(-1,1),p(1,1),p(1,-1),p(-1,-1),color,tile);
 };
 for(const [X,,Z]of trunks){
    const dx=X-bridgeFrame.origin[0],dz=Z-bridgeFrame.origin[2];
    const x=dx*bridgeFrame.rx+dz*bridgeFrame.rz;
    const z=-dx*bridgeFrame.rz+dz*bridgeFrame.rx;
    if(Math.abs(x)>115||Math.abs(x)<14||z<26.578||z>29.4)continue;
    inset(sideStreet.post,x,z,.624,.172,'#746b5e','blank');
    inset(sideStreet.post,x,z,.593,.179,WHITE,'treeWell');
    inset(sideStreet.soft,x,z,1.023,.191,WHITE,[0,0,1,1]);
 }
 for(const [x,z,h,what]of [[-52,26.59,4.84,0],[-27.1,4.61,4.26,0],[31.18,26.61,4.715,0],
        [48.25,26.72,.48,1],[56.41,4.62,4.78,0],[74.1,26.71,4.42,0],[89.16,26.64,.48,1]]){
    const [X,,Z]=bridgeFrame.at(x,0,z);
    if(trunks.some(([a,,b])=>(X-a)**2+(Z-b)**2<3.73))continue;
    const at=bridgeFrame.child(x,lotHeight(X,Z)-bridgeFrame.origin[1]+.151,z);
    if(what===0){standard(at,h,1);acorn(at.child(0,h,0));}
    else firePlug(at);
    inset(sideStreet.soft,x,z,.822,.178,WHITE,[0,0,1,1]);
 }
 for(const g of cityFixtures.values()){
   sector(g.post,city,156,worldMaterial,true,true,'Street fixtures');sector(g.field,city,235,worldMaterial,false);
   sector(g.soft,city,156,contactMaterial,false,false);
 }
 cityFixtures.clear();
}
fixturesAlongLine();
mountLids();
