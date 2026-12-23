// Road textures, destination blades and signs all share the same UV sheet.
function roadArt(){
 const r=rand(45021);
 for(const [tile,tint,grain] of [['road','#928d8a',.115],['paving','#c3b6a9',.25],['track','#9e9894',.163],['walk','#d7cdbf',.13]]){
   ART.add(tile,2,2,(g,w,h)=>{
     fillRect(g,tint,0,0,w,h);
     for(let i=0;i<150;i++){
        const x=r()*w,y=r()*h,size=5+r()*38;
        const grad=g.createRadialGradient(x,y,0,x,y,size);
        grad.addColorStop(0,r()<.45?'#fff4df14':'#261d230d');grad.addColorStop(1,'#00000000');
        fillRect(g,grad,x-size,y-size,size*2,size*2);
     }
     noiseInk(g,w,h,r,grain,.24);
     if(tile==='walk'||tile==='paving'){
        const gap=tile==='walk'?128:64;
        for(let y=0;y<h;y+=gap){traceLine(g,'#6b655c7a',0,y,w,y,3);traceLine(g,'#fff4cd80',0,y+2,w,y+2);}
        for(let x=0;x<w;x+=gap){traceLine(g,'#6b655c80',x,0,x,h,3);traceLine(g,'#fff4cd90',x+2,0,x+2,h);}
        for(let j=0;j<4;j++)fillRect(g,'#61585109',r()*w|0,r()*h|0,40,55);
     }
     if(tile==='track'){
       for(let y of [0,128]){
         traceLine(g,'#312d2f77',0,y,w,y,3);traceLine(g,'#e3d7c87d',0,y+2,w,y+2,1);
         for(let px of [56,99,157,200]){
            fillRect(g,'#38383c',px-3,y+11,6,4);
            fillRect(g,'#bfbdb9',px-1,y+11,4,2);
         }
       }
       for(const x of [44,128,212]){
          let grad=fade(g,x-28,0,x+28,0,'#2f282400','#29242e3d','#221c219a','#29242e4a','#2f282400');
          fillRect(g,grad,x-28,0,56,h);
       }
     }
   });
 }
 ART.add('brickpath',5,5,(g,w,h)=>{
    // Narrow buff joints separate chamfered bricks. The crop repeats
    // the two half bricks at the edges of every other course.
    const grain=rand(219462);
    fillRect(g,'#876e5e',0,0,w,h);
    const cw=w/8,ch=h/16;
    const bricks=['#b5795c','#c48868','#c78d6d','#ae7562','#c78a6b','#b97c66','#b07157'];
    for(let row=0;row<16;row++){
       const half=row%2===0,base=grain();
       for(let i=0;i<8;i++){
          const face=choose(grain,bricks),h1=1.6+grain()*.82;
          const start=(i-(half?.5:0))*cw;
          for(const x of half&&!i?[start,start+w]:[start]){
             const y=row*ch;
             const f=x+h1,u=y+1.59+.61*base,W=cw-h1*2,H=ch-3.66;
             g.beginPath();g.roundRect(f-.9,u-.38,W+1.74,H+1.63,3.3);
             g.fillStyle='#684c42';g.fill();
             g.beginPath();g.roundRect(f,u,W,H,3.185);
             g.fillStyle=face;g.fill();
             g.fillStyle=fade(g,f,u,f+1,u+H,'#552d1b70','#582b1516','#ffffff19','#ffdb9f83');
             g.fill();
             traceLine(g,'#ffdcac8c',f+1.35,u+3,f+1.35,u+H-2,1.6);
             traceLine(g,'#783a275e',f+W-1.4,u+4,f+W-1.4,u+H-3,2.2);
             for(let j=0;j<17;j++){
                const a=j%2?f+1:f+W-1,e=grain()*W;
                const low=grain()>.5;
                fillRect(g,low?'#542e2252':'#ffddba83',j<3?a:f+e,
                   j<3?u+grain()*H:low?u:u+H-1.1,grain()*3.71,1+grain()*1.8);
             }
          }
       }
    }
    noiseInk(g,w,h,grain,.164,.131);
 });
 ART.add('drain',1,1,(g,w,h)=>{
   fillRect(g,'#5b5855',0,0,w,h);
   for(let i=6;i<=120;i+=10) for(let x of [8,66]){fillRect(g,'#252526',x,i,54,6);fillRect(g,'#b9a891',x,i+6,54,1);}
   outline(g,'#201e21',1,1,w-2,h-2,3);
 });
 for(const word of ['LET GO','CAR STOP','DIP','STOP']){
    ART.add(word,3,1,(g,w,h)=>{
       fillRect(g,word==='LET GO'?'#a03829':'#ffc754',0,0,w,h);
       const c=word==='LET GO'?WHITE:'#332b23';
       outline(g,c,5,5,w-10,h-10,4);
       ink(g,c,word,w/2,h*.53,96,w-30,'900');
       noiseInk(g,w,h,r,.42,.15);
    });
 }
 ART.add('dip-stop',4,2,(g,w,h)=>{
    fillRect(g,'#ae201a',0,0,w,h);
    ink(g,'#fffced','STOP',w/2,h*.531,254,w-22,'900','Arial,sans-serif');
 });
 const stopColor='#733329';
 ART.add('cs',1,2,(g,w,h)=>{
    fillRect(g,stopColor,0,0,w,h);
    outline(g,'#fee8be',5,5,w-10,h-10,4);
    for(let j=0;j<3;j++)ink(g,'#fff4db',['CABLE','CAR','STOP'][j],64,42+j*43,35,108,'900');
    traceLine(g,'#f9be50',14,160,114,160,4);
    ink(g,'#ffce81','▲',64,204,50,100);
 });
 for(const name of [...NODES.map(n=>n.name),'Powell']){
  ART.add('bl'+name,2,1,(g,w,h)=>{
    fillRect(g,'#164741',0,0,w,h);outline(g,'#fff5dd',4,6,w-8,h-12,4);
    ink(g,'#fff5dd',name.toUpperCase(),w*.465,h*.51,90,w-52,'bold');
    ink(g,'#fff5dd',name==='Broadway'?'':'ST',w-24,h*.41,33,29);
  });
 }
 ART.add('stop',1,1,(g,w,h)=>{
    fillRect(g,'#ae231e',0,0,w,h);outline(g,'white',2,2,w-4,h-4,6);
    ink(g,'white','STOP',64,68,38,112,'bold');
 });
 ART.add('table-stone',2,2,(g,w,h)=>{
    fillRect(g,'#d3c7b8',0,0,w,h);
    for(let j=0;j<2500;j++){
       const x=r()*w,y=r()*h,v=1.3+r()*3;
       fillRect(g,r()<.58?'#48342d48':'#fff8ec99',x,y,v,v*.66);
       if(j%9===0)traceLine(g,'#3930281f',x,y,x-v*2,y+v*.3,1.8);
    }
    traceLine(g,'#f6e5d7',2,0,2,h,3);
    traceLine(g,'#564538',w-2,0,w-2,h,4);
    noiseInk(g,w,h,r,.39,.27);
 });
}
roadArt();

function parkArt(){
 const r=rand(433);
 ART.add('meadow',2,2,(g,w,h)=>{
    fillRect(g,'#788249',0,0,w,h);
    for(let j=0;j<124;j++){
       const x=r()*w,y=r()*h,l=r()*45+5;
       const grd=g.createRadialGradient(x,y,0,x,y,l);
       grd.addColorStop(0,r()>.5?'#3f6d3949':'#ddd07646');
       grd.addColorStop(1,'#cfda8700');fillRect(g,grd,x-l,y-l,l*2,l*2);
    }
    for(let j=0;j<4500;j++){
       const x=r()*w,y=r()*h;
       traceLine(g,j%2?'#b4bb714d':'#36453255',x,y,x-1-r()*2.41,y+.4+r()*2.88,.5+r()*.88);
    }
    noiseInk(g,w,h,r,.171,.141);
 });
 ART.add('tickets',2,1,(g,w,h)=>{
    fillRect(g,'#244443',0,0,w,h);
    outline(g,'#ebc78c',5,5,w-10,h-10,3);
    ink(g,'#f1c385','CABLE CAR',w/2,36,38,w-30,'bold','serif');
    ink(g,'#fff3d6','TICKETS',w/2,86,54,w-21,'bold','serif');
 });
 ART.add('clockface',1,1,(g,w,h)=>{
    g.translate(64,64);fillRect(g,'#24534b',-64,-64,128,128);
    for(const [r,c]of [[63,'#dbb57e'],[56,'#212c32'],[51,'#f6eacf'],[6,'#6c3028']]){
       g.beginPath();g.arc(0,0,r,0,TAU);g.fillStyle=c;g.fill();
    }
    for(let i=0;i<12;i++){
       g.rotate(PI/6);fillRect(g,'#263532',-1.7,38,3.4,11);
    }
    traceLine(g,'#402622',0,0,18,19,6);
    traceLine(g,'#402622',0,0,-18,-33,4);
 });
}
parkArt();
// The three panes share a high reflection of the sea, with a different thing
// to read behind each one. Keep the tiny lettering on the atlas.
for(let i=0;i<3;i++)ART.add('booth'+i,1,2,(g,w,h)=>{
 fillRect(g,fade(g,0,0,0,h,'#263739','#344445','#5f4840','#302d29'),0,0,w,h);
 if(i===1){
    for(let j=0;j<3;j++){
       fillRect(g,'#977754',9,77+j*35,110,2);
       for(let k=0;k<6;k++)fillRect(g,j===1?'#b38b61':'#b9a889',10+18*k,61+j*35,15,14);
    }
    fillRect(g,'#0d2327',25,146,75,58);fillRect(g,'#4e6163',29,150,68,44);
    traceLine(g,'#fff2c7',24,34,104,34,3);
    fillRect(g,'#edcb81',50,25,27,17);
    fillRect(g,'#a97b51',0,206,w,50);
 }else{
    const isMap=i===0;
    fillRect(g,'#f2ebcf',13,46,102,178);
    fillRect(g,isMap?'#2a6059':'#8f3127',13,46,102,38);
    ink(g,'#fff3c9',isMap?'HYDE':'FARES',64,65,26,94);
    if(isMap){
       for(let j=0;j<5;j++){
          traceLine(g,'#ad9e86',19,100+j*24,107,100+j*24,1);
          traceLine(g,'#ad9e86',21+j*20,96,21+j*20,210,1);
       }
       g.strokeStyle='#9d3121';g.lineWidth=6;g.beginPath();g.moveTo(46,208);g.lineTo(46,142);g.lineTo(82,142);g.lineTo(82,92);g.stroke();
       for(let j=0;j<6;j++){const x=j<4?46:82,y=204-j*21.5;fillRect(g,'#263833',x-6,y-6,12,12);fillRect(g,'#fffccf',x-3,y-3,6,6);}
    }else{
       for(let j=0;j<7;j++){
          fillRect(g,j===5?'#9f3928':'#43483f',25,101+j*16,38+j%4*5,5);
          fillRect(g,'#253e38',83,101+j*16,23,4);
       }
    }
 }
 const colors=['#a7d9da2f','#b0dde22a','#f9d38a05'];
 for(let j=0;j<3;j++){
    const x=-27+j*48;
    g.fillStyle=colors[j];g.beginPath();
    g.moveTo(x,0);g.lineTo(x+47,0);g.lineTo(x-6,232);g.lineTo(x-37,232);g.fill();
 }
 fillRect(g,'#13272a85',0,0,w,14);
});
