// Street-front texture painting. Fictional shop names, no photographic textures or branding.
const shopNames=[
 'BAY  &  BELL','POWELL  HOTEL','JUNIPER','THE  STRAND','CITY  BOOKS','GOLDEN  GATE  GIFTS','CAMERA  SHOP','UNION  COFFEE','NORTH  STAR','BREAD  &  BUTTER','ST. FRANCIS','POST  &  CO.','MERCER','LOTUS  HOUSE','THE  PRESS','MASON  MARKET','CABLE  CAR  BARN','CORNER  STORE','HYDE  STREET  CAFE','PIZZA','GREEN  FLORIST','WINE  BAR','THE  MARINER','FISHERMAN’S  WHARF'
];
const canopy=['#215e59','#7e2631','#2e3f53','#943324','#252e34','#4e6853','#c47732','#9d5940','#466275','#d8bf88'];
const facadeR=rand(872225);
function masonry(){
 const r=facadeR;
 for(const key of ['stucco','limestone','clapboard','masonry','stuccoBands','terracotta']){
  ART.add(key,1,1,(g,w,h)=>{
    fillRect(g,'#f5f4ee',0,0,w,h);
    if(key==='clapboard'){
      for(let y=0;y<h;y+=8){
        fillRect(g,'#c4c1b8',0,y,w,1);
        fillRect(g,'#fffefa',0,y+1,w,2);
      }
    }
    if(key==='masonry'||key==='limestone'||key==='terracotta'||key==='stuccoBands'){
      let bw=key==='masonry'?16:key==='terracotta'?32:key==='limestone'?64:128;
      let bh=bw===128?26:bw*.5;
      fillRect(g,key==='limestone'?'#bdb7ae':'#dcd7ca',0,0,w,h);
      for(let y=0;y<h;y+=bh)for(let x=-((y/bh)%2)*bw/2;x<w;x+=bw){
        const k=Math.round(222+r()*31);
        fillRect(g,'rgb('+k+','+k+','+(k-4)+')',x+.7,y+1,bw-1,bh-1);
        fillRect(g,'#fffefa90',x+1,y+1,bw-1,1);
      }
    }
    noiseInk(g,w,h,r,.14,.2);
  });
 }
 ART.add('ironwork',1,1,(g,w,h)=>{
   fillRect(g,'#5a5c60',0,0,w,h);
   for(let x=0;x<w;x+=8)for(let y=0;y<h;y+=8){
     fillRect(g,'#26262c',x,y,5,5);
   }
 });
}
function windowArt(){
 const r=facadeR;
 for(let i=0;i<14;i++)ART.add('win'+i,1,1,(g,w,h)=>{
   const warm=i===2||i===8||i===12,blinds=i%4===1,modern=i>=10;
   const frame=modern?'#514e4a':choose(r,['#ece6d7','#f4e2c9','#d9cfb9','#ced3d0']);
   const sill=modern?'#333739':'#ac9d86';
   // Dark inset, fillet and bevel.
   fillRect(g,'#443f3a',0,0,w,h);
   fillRect(g,sill,2,2,124,124);
   fillRect(g,frame,5,4,118,119);
   let top=warm?'#544338':choose(r,['#283545','#374354','#203246','#314451']);
   const glass=fade(g,0,8,0,120,top,warm?'#e9a76b':'#4a5e6e',warm?'#b07957':'#253340');
   fillRect(g,glass,11,10,106,107);
   if(!warm){
     fillRect(g,'#a9c0d534',11,10,106,49);
     for(let x=11;x<110;x+=17)fillRect(g,'#e0d7c11e',x,30+r()*18,14,48);
     fillRect(g,'#202c3a66',11,66+r()*7,106,38);
   }
   if(i%3!==0){
     const drop=clamp(7+r()*56,5,60);
     fillRect(g,choose(r,['#d4c9b3','#c6b49a','#d9cbb2','#968677']),11,10,106,drop);
     if(blinds)for(let y=10;y<10+drop;y+=3)fillRect(g,'#30272752',11,y,106,1);
     fillRect(g,'#d9d3c4',11,drop+9,106,2);
   }else{
     for(let x of [11,102])fillRect(g,'#f4d2a66b',x,10,15,107);
   }
   if(warm){
      fillRect(g,'#ffe3a9',39,39,38,12);fillRect(g,'#56473d',56,50,4,30);fillRect(g,'#614d3c',27,79,65,8);
      fillRect(g,'#392e2a',18,94,91,21);
   }
   g.beginPath();g.moveTo(11,48);g.lineTo(42,10);g.lineTo(63,10);g.lineTo(11,71);g.closePath();g.fillStyle='#cfeaff21';g.fill();
   if(i%4!==2)fillRect(g,frame,62,10,4,107);
   const cut=i%3===2?38:60;
   fillRect(g,'#1e212568',11,cut,106,7);fillRect(g,frame,11,cut,106,4);
   if(i%3===0)for(let x of [35,89])fillRect(g,frame,x,10,2.7,cut-10);
   if(i%6===1)for(let y of [26,86])fillRect(g,frame,11,y,106,1.9);
   fillRect(g,fade(g,0,0,0,25,'#291d1ae3','#362e2911'),0,0,w,25);
   fillRect(g,fade(g,0,0,10,0,'#20191891','#27191000'),0,0,10,h);
   fillRect(g,'#fff6dd',0,121,128,4);
   noiseInk(g,w,h,r,.07,.05);
 });
 for(let i=0;i<4;i++){
    ART.add('garage'+i,2,1,(g,w,h)=>{
      fillRect(g,'#615f57',0,0,w,h);
      fillRect(g,'#c4bcae',7,8,w-14,h-9);
      const panels=i%2?6:4;
      const fw=(w-20)/panels;
      for(let j=0;j<panels;j++){
        for(let l=0;l<4;l++){
           const x=11+j*fw,y=12+l*28;
           fillRect(g,'#f2ece3',x,y,fw-1,27);
           fillRect(g,'#b6b0a9',x+2,y+2,fw-5,23);
           fillRect(g,(i>0&&l===0)?'#43505e':'#dfd9cc',x+4,y+4,fw-8,18);
           if(l===0&&i>0)fillRect(g,'#a5bdcb',x+4,y+4,fw-8,7);
        }
      }
      fillRect(g,fade(g,0,0,0,25,'#2c211ec9','#2c211e00'),0,0,w,25);
      fillRect(g,'#292822a1',0,h-4,w,4);
      noiseInk(g,w,h,r,.08,.12);
    });
    ART.add('door'+i,1,2,(g,w,h)=>{
      let c=choose(r,['#354449','#195451','#643739','#89603e','#543c33']);
      fillRect(g,'#2c272b',0,0,w,h);fillRect(g,c,8,8,w-16,h-10);
      fillRect(g,fade(g,0,20,0,137,'#c8c3ab','#323443','#435461','#292c31'),20,20,88,116);
      outline(g,'#d9b88c91',16,16,96,125,4);
      for(let x=48;x<100;x+=30)fillRect(g,c,x,20,4,116);
      for(let y=48;y<131;y+=30)fillRect(g,c,20,y,88,5);
      for(let j=0;j<2;j++){outline(g,'#f4d4b242',21+48*j,156,39,81,4);outline(g,'#271f24a0',22+48*j,158,36,76,3);}
      fillRect(g,'#d1b071',91,143,9,17);fillRect(g,'#fff19a',92,145,11,7);
      noiseInk(g,w,h,r,.14,.1);
    });
 }
}
function displayArt(){
 const r=facadeR;
 for(let i=0;i<8;i++)ART.add('store'+i,2,2,(g,w,h)=>{
  const t=i%3;
  const light=fade(g,0,8,0,h,'#1b2430','#624637','#c3834f','#664d3c','#2d2523');
  fillRect(g,light,0,0,w,h);
  for(let x=24;x<w;x+=65){
    fillRect(g,'#181e24',x,0,2,35);fillRect(g,'#ffe7a7',x-10,34,22,5);
    const halo=g.createRadialGradient(x,40,0,x,40,42);
    halo.addColorStop(0,'#ffd5808c');halo.addColorStop(1,'#fff7d500');fillRect(g,halo,x-42,0,84,82);
  }
  if(t===0){
    for(let y=93;y<h;y+=30){
      fillRect(g,'#40261c',0,y,w,8);
      for(let x=3;x<w;x+=9)fillRect(g,choose(r,['#c68a4c','#dbc787','#886d49','#7c403f','#967c68','#63776c']),x,y-r()*9-8,7,11+r()*6);
    }
  }else if(t===1){
    for(let j=0;j<6;j++){
        let x=12+j*43,y=124+r()*35;
        fillRect(g,'#63391b',x+9,y,10,32);fillRect(g,'#37291e',x-6,y+24,38,3);
        g.fillStyle=choose(r,['#be865e','#dca763','#dfca91']);g.beginPath();g.ellipse(x+14,y+26,20,5,0,0,TAU);g.fill();
    }
  }else for(let x=44;x<w-14;x+=75){
    g.fillStyle='#b79572';g.beginPath();g.arc(x,84,13,0,TAU);g.fill();
    fillRect(g,'#282834',x-15,145,13,68);fillRect(g,'#282834',x+3,145,13,68);
    fillRect(g,choose(r,['#c06b51','#e9d3ac','#495761','#80634b']),x-20,99,40,59);
  }
  fillRect(g,fade(g,0,0,0,h,'#13213080','#55879a70','#372e3238','#22323cca'),0,0,w,h);
  for(let x=0;x<w;x+=27){
    fillRect(g,'#6e859267',x,77+r()*53,23,108);
    fillRect(g,'#13202f3b',x+5,152,8,17);
  }
  for(let x of [-15,5,40,160]){
    g.beginPath();g.moveTo(x+54,4);g.lineTo(x+72,4);g.lineTo(x-30,235);g.lineTo(x-48,235);g.fillStyle='#ddebee12';g.fill();
  }
  for(let x of [0,82,167,248]){fillRect(g,'#9b805e',x,0,8,h);fillRect(g,'#25252a',x+2,0,7,h);}
  for(let y of [0,52,216,242])fillRect(g,'#262329',0,y,w,8);
  fillRect(g,'#231e1b',0,221,w,35);
  fillRect(g,'#9c7758',0,218,w,5);
  if(i%2) {
     fillRect(g,'#e2cdab',179,114,55,83);
     ink(g,'#854234',i===1?'SALE':i===3?'OPEN':'CAFE',207,135,16,44,'bold');
     for(let y=154;y<188;y+=8)fillRect(g,'#745843',189,y,37,2);
  }
  noiseInk(g,w,h,r,.12,.09);
 });
 for(const [i,name]of shopNames.entries()){
    ART.add('shop'+i,2,1,(g,w,h)=>{
       fillRect(g,canopy[i%canopy.length],0,0,w,h);
       const col=i%10===9?'#281d1c':'#fff1c9';
       outline(g,col,3,9,w-6,h-18,2);
       ink(g,col,name,w/2,h/2+3,68,w-20,i%4===1?'bold':'600',i%3===0?'serif':'sans-serif');
       noiseInk(g,w,h,r,.12,.065);
    });
 }
 for(let i=0;i<4;i++)ART.add('vertical'+i,1,3,(g,w,h)=>{
    const word=['HOTEL','CAFE','BOOKS','BAR'][i];
    fillRect(g,['#9e2e27','#235454','#203845','#31262b'][i],0,0,w,h);
    outline(g,'#efb25f',5,6,w-10,h-12,3);
    for(let y=19;y<h;y+=16)for(let x of [13,w-13]){
        g.fillStyle='#ffe7a2';g.beginPath();g.arc(x,y,2.4,0,TAU);g.fill();
    }
    [...word].forEach((ch,j)=>ink(g,i===3?'#ff785b':'#ffefc2',ch,w/2,26+(j+.5)*(h-52)/word.length,65,79,'bold',i%2?'sans-serif':'serif'));
 });
 ART.add('stripe',1,1,(g,w,h)=>{
   fillRect(g,'#f9e9cc',0,0,w,h);for(let j=0;j<w;j+=16)fillRect(g,'#a44d3c',j,0,8,h);
 });
}
masonry();windowArt();displayArt();
