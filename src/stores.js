// The street signs need a wide texel grid. Keep the postcard-size
// signs on distant blocks in the general atlas and use gold-leaf
// lettering with a pressed edge for the names beside the track.
const fasciaColors=[
 '#265352','#6b2730','#365341','#77302b','#1e3744','#934927',
 '#433736','#254443','#30495a','#eccda3','#493330','#772b33',
 '#1f3940','#8c3829','#2a3439','#355449','#752a24','#435146',
 '#2f4a57','#883526','#35533a','#582a3a','#27394b','#97432b'
];
const insignia=new Map();
const fasciaMap=canvasTex(2048,2048,(g,W,H)=>{
   const r=rand(830143);
   function tile(key,x,y,w,h,paint){
      g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
      paint(w,h);
      insignia.set(key,[(x+5)/W,1-(y+h-5)/H,(x+w-5)/W,1-(y+5)/H]);g.restore();
   }
   function rivet(x,y,size){
       g.beginPath();g.arc(x+.6,y+1,size+2,0,TAU);g.fillStyle='#0e0c0c9f';g.fill();
       g.beginPath();g.arc(x,y,size,0,TAU);g.fillStyle='#a98659';g.fill();
       g.beginPath();g.arc(x-.7,y-.6,size*.56,0,TAU);g.fillStyle='#efddac';g.fill();
   }
   for(const [i,name]of shopNames.entries())tile(i,i%2*1024,(i>>1)*120,1024,120,(w,h)=>{
      fillRect(g,fasciaColors[i],0,0,w,h);
      fillRect(g,fade(g,0,0,0,h,'#08080ca9','#dad6c004','#22131e19','#c4a98a26','#22141652'),0,0,w,h);
      const type=i%5,light=i===9;
      const edge=light?'#71491f':'#d2a365';
      const face=light?'#5a3117':type===3?'#fff2d7':type===2?'#f3d298':'#f9e7c2';
      if(type===0||type===3){
         outline(g,edge,16,13,w-32,h-26,2.8);
         outline(g,edge,21,18,w-42,h-36,1.25);
      }else{
         for(const y of [13,107])traceLine(g,edge,14,y,w-14,y,2.6);
         for(const a of [-1,1]){
            const x=512+a*446;
            for(const b of [-1,1]){
               traceLine(g,edge,x,59,x+b*26,59,2.05);
               traceLine(g,edge,x,59,x,59+19*b,1.87);
               traceLine(g,edge,x,59,x+b*11,59-12*b,1.37);
               traceLine(g,edge,x,59,x+b*11,59+12*b,1.37);
            }
            rivet(x,59,5.7);
         }
      }
      const family=type===0||type===2||type===3?'serif':'sans-serif';
      const size=type===3?63:69,style=type===1?'700':'bold';
      const label=name.trim().replace(/\s+/g,' ');
      const text=Array.from(label).join(type===4||label.length<=8?' ':'');
      const width=type===0||type===3?909:798;
      ink(g,'#0d0b15bc',text,514,67,size,width,style,family);
      ink(g,light?'#fff7c9':'#99633d',text,512,64,size,width,style,family);
      ink(g,face,text,511,61,size,width,style,family);
      for(const y of [18,102])for(const x of [18,1006])rivet(x,y,3.25);
      noiseInk(g,w,h,r,.15,.025);
   });
   for(let i=0;i<4;i++)tile('vertical'+i,i*256,1440,256,608,(w,h)=>{
      const label=['HOTEL','CAFE','BOOKS','BAR'][i];
      fillRect(g,['#99272a','#225653','#294253','#421e23'][i],0,0,w,h);
      fillRect(g,fade(g,0,0,w,0,'#191420a7','#ddbda31c','#a8867740','#130e196f'),0,0,w,h);
      for(let j of [12,23])outline(g,'#eeb86b',j,j,w-2*j,h-2*j,j===12?4:1.8);
      for(let k=0;k<label.length;k++){
         const x=128,y=36+(k+.5)*533/label.length,ch=label[k];
         const size=label.length===5?121:139;
         ink(g,'#451b17',ch,x+4,y+6,size,163,'bold',i%2?'sans-serif':'serif');
         ink(g,'#ffefc9',ch,x,y,size,163,'bold',i%2?'sans-serif':'serif');
      }
      for(let y=28;y<h;y+=38)for(const x of [23,w-23])rivet(x,y,5.2);
      noiseInk(g,w,h,r,.15,.031);
   });
   tile('striped',1536,1840,512,200,(w,h)=>{
      fillRect(g,'#f3e5ca',0,0,w,h);
      for(let x=0;x<w;x+=46.6)fillRect(g,'#963939',x,0,23.1,h);
      fillRect(g,fade(g,0,0,0,h,'#402822a9','#2f1b1524','#e4c9a516','#49383350'),0,0,w,h);
      for(let y=0;y<=h;y+=3.47)fillRect(g,'#fffef420',0,y,w,1);
      noiseInk(g,w,h,r,.134,.048);
   });
   // Woven awning fabric with overstitched seams.
   for(let j=0;j<10;j++)tile('awning'+j,1024+(j%4)*256,1440+Math.floor(j/4)*200,256,200,(w,h)=>{
      fillRect(g,canopy[j],0,0,w,h);
      for(let k=0;k<=w;k++){
         const a=Math.sin(k*.106)+.58*Math.sin(k*.193)+.4*Math.cos(k*.034);
         g.globalAlpha=Math.abs(a)*.037+r()*.051;
         fillRect(g,a>0?'#fff7e0':'#080813',k,0,1,h);
      }
      g.globalAlpha=1;
      for(let k=0;k<h;k+=3.5)fillRect(g,'#fffaca18',0,k,w,1);
      for(let x=16;x<=250;x+=47){
         fillRect(g,'#16131b73',x,0,1.67,h);fillRect(g,'#fff4c332',x+1.67,0,1.67,h);
      }
      fillRect(g,fade(g,0,0,0,h,'#38323892','#5e524a08','#ffe1bc27','#30192332'),0,0,w,h);
   });
});
fasciaMap.anisotropy=8;
const fasciaSkin=new THREE.MeshStandardMaterial({map:fasciaMap,roughness:.514,metalness:.157,
   emissiveMap:fasciaMap,emissive:'#594a32',side:THREE.DoubleSide});
fasciaSkin.name='Shop lettering and textile';
function fascia(f,key,x,y,z,w,h){
 const batch=f.b.fascias??=new Batch();
 const g=new Frame(batch,f.origin,f.rx,f.rz);
 g.face(x,y,z,w,h,WHITE,insignia.get(key));
}
// Each painted display consists of interior fittings on the rear wall,
// a layer of merchandise just inside the glass and physical rails in
// front. Near a corner their separation is especially visible.
const specialty=[5,1,4,5,0,6,3,1,4,2,1,4,4,1,0,2,3,6,1,2,7,3,6,6];
function displayRoom(g,i){
   const type=i&7,r=rand(67139+i*3051);
   const red=['#683828','#59261f','#9e6347','#89513a'];
   const stock=['#aa5642','#735833','#7b3541','#cb9958','#64847b','#665757','#404747','#cbc1a4','#937d4b'];
   const wood=red[i%4],shadow='#181922',yellow='#e8b766';
   function glow(x,y,radius,warm){
      const arc=g.createRadialGradient(x,y,1,x,y,radius);
      arc.addColorStop(0,warm?'#ffcd72cc':'#fff5b780');
      arc.addColorStop(1,'#ffdf9400');
      fillRect(g,arc,x-radius,y-radius,radius*2,radius*2);
   }
   function oval(x,y,w,h,c,a=0){
      g.beginPath();g.ellipse(x,y,w,h,a,0,TAU);
      g.fillStyle=c;g.fill();
   }
   function bottle(x,y,scale,light=false){
      const c=light?'#c49350':choose(r,['#274138','#2d3525','#343532','#3c2026','#483230']);
      g.save();g.translate(x,y);g.scale(scale,scale);
      fillRect(g,c,-2,-27,4,13);oval(0,-17,5,5,c);fillRect(g,c,-5,-17,10,17);
      fillRect(g,'#ddc482',-2,-28,4,3);fillRect(g,choose(r,stock),-4.5,-12,9,9);fillRect(g,'#ffecca',-2,-9,4,2);
      fillRect(g,'#eed6a773',-3,-18,1.1,15);g.restore();
   }
   function shelf(y){
      fillRect(g,'#110f13',-4,y,267,11);
      fillRect(g,wood,-4,y,267,6);fillRect(g,'#ca9854',-4,y,267,1.45);
   }
   function cafe(x,y){
      // Bentwood chairs and a pale cafe table.
      for(let a of [-1,1]){
         const left=x+26*a;
         traceLine(g,shadow,left+12*a,y-14,left+10*a,y+42,2.2);
         traceLine(g,shadow,left-8*a,y+13,left-9*a,y+42,2);
         traceLine(g,wood,left-10,y+12,left+10,y+12,3);
         oval(left+12*a,y-9,3,8,wood);
      }
      fillRect(g,'#2d2221',x-3,y,6,41);
      oval(x,y+41,13,2.2,shadow);oval(x,y,30,3.3,'#ddb572');
      oval(x-8,y-2,8,1.27,'#ece3c4');
      fillRect(g,'#d2b493',x-12,y-10,9,8);
      g.beginPath();g.arc(x-2,y-6,2.74,0,TAU);g.strokeStyle='#d8c296';g.lineWidth=1.37;g.stroke();
   }
   // The shop on Powell has a framed Golden Gate print, used lenses,
   // a single showcase camera and round tins beside the register.
   function rangefinder(x,y,k,body){
      g.save();g.translate(x,y);g.scale(k,k);
      oval(0,1,25,3,'#15121eb2');
      fillRect(g,'#211c21',-21,-23,42,23);
      fillRect(g,body,-20,-18,40,16);
      fillRect(g,'#ddd1b7',-20,-24,40,6.37);
      fillRect(g,'#433e40',-19,-27,8,3);fillRect(g,'#5b5756',12,-27,6,3);
      fillRect(g,'#232231',-13,-22,7,3.4);
      fillRect(g,'#c8c2b7',-7,-29,14,6.29);
      fillRect(g,'#292026',-5.93,-27.5,11.86,3.8);
      fillRect(g,'#443335',15,-16,4,12);
      for(const [d,c]of [[12.8,'#252027'],[11.52,'#aca08c'],[10.6,'#292629'],[7.54,'#305566'],[6.1,'#141824']])oval(1,-10.7,d,d,c);
      oval(-2,-14,3.25,1.083,'#e2fcfd',-.67);
      oval(3,-9,1.7,1.7,'#a26e87');
      g.restore();
   }
   function lens(x,y,size){
      g.save();g.translate(x,y);g.scale(size,size);
      fillRect(g,fade(g,-10,0,10,0,'#1d191b','#636064','#262327','#141315'),-10,-23,20,23);
      for(let k=1;k<=6;k++)fillRect(g,k===5?'#b3442e':'#998772',-10,-3.1*k,20,k===5?1.4:.44);
      oval(0,-23,10,1.82,'#29323f');
      g.restore();
   }
   function printByTheBay(){
      fillRect(g,'#332726',33,50,145,91);
      fillRect(g,'#e7dbbd',36,53,139,85);
      fillRect(g,fade(g,0,58,0,132,'#355467','#7ca3a5','#e0be84','#f0c697'),42,59,126,73);
      fillRect(g,'#3d6371',42,114,126,18);
      g.fillStyle='#455957';g.beginPath();g.moveTo(42,99);g.lineTo(71,97);g.lineTo(98,108);g.lineTo(168,112);g.lineTo(168,115);g.lineTo(42,115);g.fill();
      for(const [x,h]of [[75,32],[133,49]]){
         for(const side of [-1,1])fillRect(g,'#953224',x+side*h*.079,119-h,h*.052,h);
         for(let j=0;j<3;j++)fillRect(g,'#983323',x-h*.079,119-h*.874+j*h*.202,h*.172,.053*h);
      }
      g.beginPath();g.moveTo(42,104);g.quadraticCurveTo(67,100,74,86);
      g.quadraticCurveTo(114,112,133,71);g.quadraticCurveTo(144,95,168,94);
      g.strokeStyle='#a73620';g.lineWidth=2;g.stroke();
      traceLine(g,'#88281b',42,111,168,103,3);
      for(let x=122;x<163;x+=6)fillRect(g,'#f8a25f8f',x,119,3+r()*9,1);
   }
   function stockShelf(y,t){
      if(t===3&&i===3){
         if(y===208){
            fillRect(g,'#98503c',84,178,68,31);fillRect(g,'#cc8361',83,177,70,4);
            rangefinder(118,176,1.54,'#29252b');
            for(let j=0;j<3;j++)lens(28+19*j,207,.78+j*.17);
            rangefinder(200,207,.96,'#663831');
            fillRect(g,'#e6cd93',131,199,26,9);
            for(let j=0;j<4;j++)fillRect(g,'#924a38',134+j*5,201,3,3.5);
         }else if(y===168)return;
         else if(y===87||y===121||y===155){
            for(let j=0;j<3;j++)lens(200+j*18,y,.42+r()*.528);
            fillRect(g,wood,186,y,74,4);return;
         }else for(let j=0;j<4;j++)rangefinder(26+57*j,y,.867,choose(r,stock));
         shelf(y);return;
      }
      for(let x=-2;x<250;){
         const w=4+r()*9;
         const h=11+r()*14;
         if(t===0){
            fillRect(g,choose(r,stock),x,y-h,w*.949,h);
            fillRect(g,'#fbe0bd88',x+1,y-h+3,w-2,1.4);
            fillRect(g,'#45271f77',x+1,y-4,w-1,2);
         }else if(t===3)bottle(x+4,y,.69+.25*r(),r()<.2);
         else if(t===2){
            oval(x+4,y-6,w,4.4,'#e0a052',-.42);
            oval(x+1,y-6,w*.74,1.92,'#f5ce80',-.39);
         }else if(t===4){
            const hue=choose(r,stock);
            traceLine(g,'#271f1e',x,y-23,x,y-24,4);
            fillRect(g,hue,x,y-26,w+3,26);
            fillRect(g,'#2d22274e',x+w*.5,y-24,w*.35,23);
         }else{
            fillRect(g,'#c8a974',x,y-h,w+4,h);
            fillRect(g,choose(r,stock),x+1,y-h+1,w+2,h-2);
            fillRect(g,'#e8d88f',x+2,y-h+3,w,2.27);
            fillRect(g,'#13080966',x+1,y-6,w*.46,2);
         }
         x+=t===3?11.3:w+(t===0?0:t===4?1.69:7.2);
      }
      shelf(y);
   }
   function plant(x,y,size,t){
      g.save();g.translate(x,y);g.scale(size,size);
      const bulb=choose(r,['#9c382f','#f3c369','#e0797a','#eee3d1']);
      for(let j=0;j<26;j++){
         const a=(r()-.5)*1.62,b=25+r()*34,l=b*Math.sin(a),q=-b*Math.cos(a);
         traceLine(g,'#28412b',0,-4,l,q,1.28);
         oval(l,q,3.68,9.92,choose(r,['#485f34','#293923','#55703b','#324727']),a);
         if(t&&j%2===1)oval(l,q-5,4.6,4.2,bulb);
      }
      fillRect(g,'#603321',-10,-21,20,21);fillRect(g,'#a85a37',-13,-25,26,6);
      fillRect(g,'#e48c57',-13,-26,26,1.43);g.restore();
   }
   // Back wall
   g.save();g.translate(i%4*256,(3-(i>>2))*256);g.beginPath();g.rect(0,0,256,256);g.clip();
   fillRect(g,fade(g,0,0,0,256,'#201d24','#b27949','#8d623e','#44312b','#2c2221','#97543b'),0,0,256,256);
   for(let y=18;y<182;y+=12){
      for(let x=y%24===6?0:-18;x<255;x+=36){
         fillRect(g,'#220c182d',x,y,35,10.64);
         fillRect(g,'#fff0c246',x,y,36,.92);
      }
   }
   if(type===1||type===5){
      for(let j=0;j<3;j++){
         const x=11+j*83;
         const fill=type===1?'#30342c':'#4f2322';
         fillRect(g,wood,x,49,68,89);fillRect(g,fill,x+3,53,62,79);
         for(let h=64;h<124;h+=6)fillRect(g,'#ead9b889',x+9,h,18+r()*33,1.2);
         if(i!==13)cafe(x+32,174+r()*9);
         else{
            fillRect(g,'#291f1b',x,147,71,84);fillRect(g,'#80583a',x,147,71,8);
            fillRect(g,'#a5845d',x,188,71,2);
         }
      }
   }else{
      for(let j=0;j<4;j++)stockShelf(87+j*34,type);
      if(i===3)printByTheBay();
      else for(const x of [51,141,231])fillRect(g,wood,x,45,4,157);
   }
   if(type===7)for(let j=0;j<8;j++)plant(j*33+10,225,1.62+r()*.72,true);
   for(let x=15;x<255;x+=49){
      fillRect(g,'#241d20',x,0,2,31);glow(x,42,47,true);
      oval(x,33,12,4,'#554036');oval(x,37,10.3,3.13,'#ffde98');oval(x,38,7,2.86,'#fff7d0');
   }
   fillRect(g,fade(g,0,0,0,256,'#10151c33','#04081667','#15221f39','#0d1014c0'),0,0,256,256);
   noiseInk(g,256,256,r,.09,.031);g.restore();
   // Near cases, leaves and pendants. The assortment is shared between
   // the adjoining windows of one shop, with alternating compositions.
   g.save();g.translate(1024+i%4*256,(3-(i>>2))*256);g.beginPath();g.rect(0,0,256,256);g.clip();
   if(i===13){
      // Keep a clear doorway through the display with opening hours
      // applied to the glass in white enamel.
      fillRect(g,fade(g,0,0,0,256,'#132433ab','#202c3f70','#171321a1'),0,0,256,256);
      ink(g,'#eddcb9','H O U R S',127,92,13,103,'bold');
      traceLine(g,'#f4ebcfa1',75,102,181,102,1.2);
      ink(g,'#fbf5de','9 AM  –  6 PM',128,115,12,118,'600');
      g.restore();return;
   }
   if(type===7){
      for(let k=0;k<8;k++)plant(k*37,210+r()*13,1.2+r()*1.45,k%3);
   }else if(type===1||type===5){
      plant(i>7?234:26,221,1.92,false);
      cafe(i>7?132:96,164);cafe(i>7?37:192,179);
   }else if(type===4){
      traceLine(g,'#d2aa69',-3,65,260,65,4);
      // Cut a shirt on the hanger, with a curved yoke, cuff and fold
      // shadows narrowing toward the hem. Leave a gap between hangers.
      const shirts=i>7?['#733e34','#334955','#7a6c57']:['#374552','#977a66','#4d5146'];
      for(let j=0;j<3;j++){
         const x=44+j*83,l=147+j*9+(i>7?8:-7);
         traceLine(g,'#c5975c',x,64,x,79,1.9);
         traceLine(g,'#ac8655',x-24,90,x,75,3);traceLine(g,'#ac8655',x+24,90,x,75,3);
         g.save();g.translate(x,0);
         const outline=[[-8,78],[-25,85],[-37,110],[-33,131],[-23,130],[-19,106],[-18,124],[-20,l-3],[-12,l],[17,l-1],[18,118],[19,105],[24,131],[34,130],[35,108],[24,86],[8,78]];
         g.beginPath();g.moveTo(...outline[0]);for(const pair of outline.slice(1))g.lineTo(...pair);
         g.closePath();g.fillStyle=shirts[j];g.fill();g.clip();
         fillRect(g,fade(g,-36,75,34,103,'#130b174d','#eadfc52a','#0f0c1441','#fff4da15','#0d0f1755'),-37,65,74,121);
         for(let k=0;k<11;k++){
            const dx=-21+r()*38,width=1+r()*2;
            traceLine(g,k%3?'#f8e7df12':'#21131b52',dx,96+r()*25,dx+4-r()*8,l,width);
         }
         fillRect(g,'#201c2488',-1,91,2,l-91);
         for(let k=98;k<l-3;k+=11)oval(.43,k,.94,1.29,'#eed8ac');
         fillRect(g,'#21151e57',6,101,10,9);
         fillRect(g,'#eadabc81',6,101,10,1.22);
         g.restore();
         for(const a of [-1,1]){
            g.fillStyle=shirts[j];g.beginPath();g.moveTo(x+a*3,82);g.lineTo(x+a*11,78);
            g.lineTo(x+a*14,86);g.lineTo(x+a*6,95);g.lineTo(x,87);g.fill();
            traceLine(g,'#ead8c394',x+a*10,79,x,87,1.28);
            traceLine(g,'#f5d9c654',x+a*6,94,x+a*13,86,.89);
         }
      }
   }else{
      stockShelf(208,type);if(type!==2)stockShelf(168,type);
      else for(let x=18;x<247;x+=37){
         oval(x,163,18,6,'#8a6142');oval(x,159,17,6,'#d4944f');oval(x-7,155,5,1.6,'#e7be78');
         traceLine(g,wood,x,166,x,190,3.66);
      }
      for(const x of [11,245])fillRect(g,'#50372c',x,129,3,87);
   }
   const x=i<8?57:204,y=i%2?82:65;
   traceLine(g,'#272227',x,0,x,y,1.93);glow(x,y+7,31,true);
   oval(x,y,11,6,'#412e27');oval(x,y+4,10,3,'#fde7aa');
   fillRect(g,fade(g,0,0,0,256,'#1e293a5c','#21414c13','#1426341d','#17131ab0'),0,0,256,256);
   g.restore();
}

// The metal grille is set in front of the pane. The top lights
// have a thinner frame and a small amber accent at the crossing.
function displayCase(f,x,y,z,w,h,shop,variation,door=false){
 if(w<.37||h<.48)return;
 const g=f.child(x,y,z);
 const base=fasciaColors[shop]??'#242729',brass='#aa8652';
 const paint=blend(base,'#211d21',.61);
 const a=w*.5,c=h*.5;
 g.face(0,0,-.014,w,h,paint);
 const lift=door?.079:.042;
 const X=a-.045,Y=c-lift;
 const b=f.b.rooms??=new Batch();
 const kind=specialty[shop]??5;
 const idx=door?13:kind===3?shop===21?11:3:kind===5?5:kind+(variation&1)*8;
 const u=idx%4,v=4+(idx>>2);
 const uv=[(u+.004)*.25,(v+.004)*.125,(u+.996)*.25,(v+.996)*.125];
 b.quad(g.at(-X,-Y),g.at(X,-Y),g.at(X,Y),g.at(-X,Y),WHITE,uv,null,[-g.rz,0,g.rx]);
 const beam=(x,y,w,h,reach=.039)=>{
    g.box(x,y,reach*.6,w,h,reach+.022,paint,'blank',false);
    g.face(x-.003,y+.012,.015+reach*1.1,w>.15?w-.019:.011,w>.15?.012:h-.03,brass);
 };
 for(let q of [-1,1]){
    beam(q*(a-.021),0,.056,h,.083);
    beam(0,q*(c-lift*.45),w,lift*1.098,.069);
 }
 const fan=Y*.569;
 beam(0,fan,w,.068,.08);
 const panes=Math.max(1,Math.round(w/.998));
 for(let j=1;j<panes;j++)beam(w*(j/panes-.5),0,.047,h-.047);
 for(let j=0;j<panes;j++)g.face(w*((j+.5)/panes-.5),(fan+Y)*.5,.039,.021,Y-fan,brass);
 if(door&&h>1.1){
    const k=-X+.127;
    g.face(0,-Y+.076,.039,w-.112,.158,brass,'blank',[.395,.452,.93,.874]);
    g.face(k,-h*.09,.039,.114,.46,paint);
    for(let a of [-1,1])g.rod([k,-h*.09+a*.19,.031],[k,-h*.09+a*.19,.173],.021,brass,6);
    g.rod([k,-h*.09-.195,.171],[k,-h*.09+.195,.171],.026,'#dfbc83',8,.026,true);
 }
}
function textile(f,base,top,z,reach,w,kind){
 const b=f.b.fascias??=new Batch();
 const frame=new Frame(b,f.origin,f.rx,f.rz);
 const key=kind==='striped'?'striped':'awning'+kind,left=-w*.5,right=w*.5;
 b.quad(frame.at(left,base,reach),frame.at(right,base,reach),frame.at(right,top,z),frame.at(left,top,z),WHITE,insignia.get(key));
 fascia(f,key,0,base-.12,reach,w,.242);
}
