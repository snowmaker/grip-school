// A shared book of small surface paintings. One texture fetch in the
// street material, including signs, glazing, shop lights and tram hardware.
let textured,leafPaint,canopyShade,penumbra,backdrop,metalWhite;
const brass='#dfac61',rainBrass='#bb9459',iron='#30353b',chalk='#ffeec6';
const faces=['#dba880','#ebd5b2','#9da6a1','#ced0c0','#f0c5a6','#dbd1b5','#68928e',
 '#925749','#b9c7c9','#eeae8e','#dcd3c4','#9d897a','#debba1','#b8b2aa','#e9d6ac'];
const storefronts=[
 ['CABLE BOOKS','#23545a'],['THE ROASTERY','#883327'],['FLOWERS','#22625a'],
 ['PACIFIC HOTEL','#224055'],['WINE     &     SPIRITS','#762b3b'],['B A K E R Y','#764228'],
 ['HYDE & CO.','#27413f'],['C A F É','#893d28'],['GROCERY','#286151']];
const groundSigns=['STOP','LET GO','SLOW','HYDE','POWELL','CAR  27','BAY COFFEE','MARKET'];
function tilePainter(){
 const put=(k,w,h,fn)=>ART.add(k,w,h,fn);
 put('street',8,8,(g,w,h)=>{
   const r=rand(7961),px=g.createImageData(w,h),t=px.data;
   for(let n=0;n<t.length;n+=4){
      const x=n/4%w,y=(n/4/w)|0,q=x/w;
      const grain=(r()-.49)*29+(r()-.49)*11+6*Math.sin(q*76)*Math.cos(y*.032)+4*Math.sin(q*35);
      const rounded=116+grain-16*Math.exp(-Math.pow((q-.24)*18,2))-14*Math.exp(-Math.pow((q-.76)*16,2));
      t[n]=rounded+6;t[n+1]=rounded+4;t[n+2]=rounded+6;t[n+3]=255;
   }
   // putImageData ignores the Atlas transform. Copy the grain into this
   // cell from a temporary canvas, then paint joints in ordinary pixels.
   const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').putImageData(px,0,0);
   g.drawImage(c,0,0);c.width=c.height=1;
   for(let i=0;i<8;i++){
      const y=r()*h,x=r()*w;
      fillRect(g,'#29293420',x,y,6+r()*42,20+r()*34);
   }
   for(let i=0;i<10;i++){
     let x=r()*w,y=r()*h;
     for(let j=0;j<8;j++){
        const a=x+r()*13-6,b=y+r()*13;
        traceLine(g,'#26293480',x,y,a,b,1+r());x=a;y=b;
     }
   }
   noiseInk(g,w,h,r,.21,.041);
 });
 put('pavement',4,4,(g,w,h)=>{
   fillRect(g,'#c0b5a3',0,0,w,h);
   const r=rand(11);
   for(let x=0;x<w;x+=64)for(let y=0;y<h;y+=64){
      fillRect(g,choose(r,['#c1baac','#d7cbb8','#cfc4b4','#c8bfb1']),x+1,y+1,62,62);
      traceLine(g,'#746f697f',x,y,x,y+64,1.4);traceLine(g,'#807970a3',x,y,x+64,y);
      traceLine(g,'#f2e5ca',x+1,y+2,x+62,y+2);
   }
   noiseInk(g,w,h,r,.27,.18);
 });
 put('plaster',3,3,(g,w,h)=>{
   fillRect(g,'#eeeae4',0,0,w,h);noiseInk(g,w,h,rand(6174),.25,.54);
 });
 put('siding',3,3,(g,w,h)=>{
    for(let y=0;y<h;y+=12){
       fillRect(g,fade(g,0,y,0,y+12,'#91847e','#d6cfc5','#f2eadc','#fff5e6'),0,y,w,12);
       traceLine(g,'#aa9b87',0,y+1,w,y+1);
    }
    noiseInk(g,w,h,rand(818),.15,.15);
 });
 put('brickwork',4,4,(g,w,h)=>{
    fillRect(g,'#c09670',0,0,w,h);
    const r=rand(2302);
    for(let y=0;y<h;y+=8)for(let x=y%16?-10:0;x<w;x+=20){
      fillRect(g,choose(r,['#975349','#7c4640','#965947','#855048','#b36b53']),x+.35,y+.5,19.2,7);
      traceLine(g,'#512423',x+.4,y,x+18.6,y);
    }
    noiseInk(g,w,h,r,.18,.18);
 });
 for(let n=0;n<8;n++)put('pane'+n,2,3,(g,w,h)=>{
    const r=rand(1122+n*7),on=n===2||n===5,side=n%3===1;
    fillRect(g,'#3e3430',0,0,w,h);
    const a=on?'#e9b666':side?'#324764':'#51697f',b=on?'#6e4030':'#203041';
    fillRect(g,fade(g,0,0,0,h,a,b),8,8,w-16,h-16);
    for(let i=0;i<9;i++){
      const x=i*17-8,dy=.3*h+r()*.4*h;
      fillRect(g,choose(r,['#afb9c539','#ccad944c','#4052616b','#c0a59145']),x,dy,17,h-dy);
      for(let j=dy+5;j<h;j+=13)fillRect(g,'#17233855',x+2,j,4,8);
    }
    const trim=side?'#9ca9b4':'#edddc3';
    if(n>2){
       const dy=n===7?127:22+r()*85;
       fillRect(g,on?'#ffdfac':'#b8af9d',5,4,w-10,dy);
       for(let i=5;i<dy;i+=4)traceLine(g,'#7c716888',5,i,w-6,i,.9);
    }
    if(!side){
       fillRect(g,'#f5ebca72',5,0,11,h);fillRect(g,'#ece2c577',w-25,0,16,h);
    }
    for(const t of n===4||side?[.333,.667]:[.5])fillRect(g,trim,w*t-2,4,4,h-7);
    fillRect(g,trim,2,75,w-3,5);
    if(n%2===0)fillRect(g,trim,4,38,w-7,3);
    outline(g,trim,3,3,w-6,h-6,6);
    fillRect(g,fade(g,0,0,0,32,'#140d15af','#34211900'),0,3,w,30);
    fillRect(g,fade(g,0,0,14,0,'#1e151678','#2c222200'),0,2,13,h-4);
 });
 put('garage',4,3,(g,w,h)=>{
   for(let n=0;n<4;n++){
      const y=n*h/4;
      fillRect(g,fade(g,0,y,0,y+h/4,'#5a473b','#e2d2b7','#f8e5c3'),0,y,w,h/4);
      for(let i=0;i<5;i++){
         const x=i*w/5;
         fillRect(g,n?'#98846b':'#2c3a41',x+6,y+8,39,31);
         if(n)fillRect(g,'#cdbb9c',x+9,y+10,34,25);
         else fillRect(g,'#8e9897',x+7,y+9,36,8);
      }
   }
   fillRect(g,'#574740',109,105,38,5);
 });
 for(let i=0;i<storefronts.length;i++)put('shop'+i,4,3,(g,w,h)=>{
    const r=rand(5922+i),[name,color]=storefronts[i];
    fillRect(g,color,0,0,w,h);
    fillRect(g,'#262738',4,45,w-8,h-64);
    for(let j=0;j<7;j++){
       const x=9+j*36;
       fillRect(g,fade(g,x,47,x,162,'#222331','#654738','#142334'),x,47,29,126);
       for(let y=0;y<5;y++){
          if(y===0)fillRect(g,'#fae1a4',x+8,51,14,4);
          else{
             const h=58+y*18;
             fillRect(g,'#ffe7bc66',x,h,31,2);
             for(let k=0;k<6;k++){
                fillRect(g,choose(r,['#f7bd67','#df8253','#6e5252','#74433c','#795738','#a8a299']),x+5*k,h-r()*14,3,12);
             }
          }
       }
       fillRect(g,fade(g,x,49,x+33,163,'#9ab2cf70','#e0eff251','#2e52772e','#647788cc'),x,47,31,123);
    }
    fillRect(g,color,99,41,58,152);fillRect(g,'#242c37',105,48,46,109);
    fillRect(g,'#ad8553',109,100,3,27);outline(g,'#feecbf',4,4,w-8,32,1.2);
    ink(g,chalk,name,w/2,20,20,w-20,'bold','Georgia,serif');
    fillRect(g,fade(g,0,42,0,99,'#160d16a1','#22213000'),0,41,w,62);
 });
 for(let i=0;i<groundSigns.length;i++)put('call'+i,3,1,(g,w,h)=>{
    const bg=['#79221e','#b1462f','#dea861','#0a514b','#0a514b','#671818','#17645f','#823934'][i];
    fillRect(g,bg,0,0,w,h);outline(g,chalk,3,3,w-6,h-6,2.5);
    ink(g,i===2?iron:'#fff8e1',groundSigns[i],w/2,h*.55,39,w-16,'bold','Arial,sans-serif');
 });
 put('wash',4,2,(g,w,h)=>{
    fillRect(g,fade(g,0,0,0,h,'#cffdf5','#86a4b3','#2c4456','#233346'),0,0,w,h);
    for(let i=0;i<4;i++){
       fillRect(g,'#eee8be26',i*44,i%2?27:48,35,h);
       traceLine(g,'#f9eaca34',23+52*i,0,i*52-4,h,7);
    }
    outline(g,'#28343c',3,2,w-6,h-4,7);
 });
 put('metal',1,3,(g,w,h)=>{
    fillRect(g,fade(g,0,0,w,0,'#584f4c','#a4a7a5','#94999c','#fbf7ea','#acb4bd','#5b5d69'),0,0,w,h);
    for(let i=0;i<w;i+=6)traceLine(g,'#fff5dd56',i,0,i,h);
 });
 put('wood',2,6,(g,w,h)=>{
    const r=rand(35);fillRect(g,'#93522c',0,0,w,h);
    for(let i=0;i<260;i++){let x=r()*w;traceLine(g,r()<.5?'#4c211a3e':'#ffddb43e',x,0,x+r()*8,h,r()*1.5);}
 });
 put('27',2,2,(g,w,h)=>{
    fillRect(g,'#f5ddae',0,0,w,h);outline(g,'#712324',6,6,w-12,h-12,5);ink(g,'#672121','27',w/2,h*.54,91,w-22,'bold','Georgia,serif');
 });
 put('board',5,1,(g,w,h)=>{
    fillRect(g,'#551d18',0,0,w,h);outline(g,'#edca8b',3,3,w-6,h-6,3);ink(g,'#f0dfa9','POWELL & HYDE STS.',w/2,h*.56,38,w-14,'bold','Georgia,serif');
 });
 ART.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 textured=new THREE.MeshBasicMaterial({map:ART.map,side:THREE.DoubleSide,vertexColors:true});
 const sheet=new THREE.Texture(images.people);
 sheet.colorSpace=THREE.SRGBColorSpace;sheet.needsUpdate=true;
 leafPaint=new THREE.MeshBasicMaterial({map:sheet,side:THREE.DoubleSide,alphaTest:.32,vertexColors:true});
 // These translucent patches sit on the pavement. They have no
 // interior which needs a separate pass for back faces.
 canopyShade=new THREE.MeshBasicMaterial({map:sheet,transparent:true,forceSinglePass:true,depthWrite:false,color:'#11122c',side:THREE.DoubleSide,opacity:.38});
 penumbra=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true,
   transparent:true,forceSinglePass:true,opacity:.31,color:'#19141b',depthWrite:false});
 metalWhite=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true});
}
