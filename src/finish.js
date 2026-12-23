// Varnished ash, enamel, machined brass and painted lettering. A second atlas is
// kept at cab resolution, separate from the shared city sheet.
const cabArt=new Atlas(2048,1536);
cabArt.wrapWood=true;
const wine='#801e20',oxblood='#58191c',claret='#a4352b',ivory='#ffe8b6',pale='#fff1cc',skyPaint='#5496ab',railBlue='#2e6071';
const copper='#c67b3f',gold='#f4c167',brushed='#bfc5c1',nickel='#879295',blackIron='#272426',graphite='#535357',hardware='#38383c',rubber='#221d1d';
const ash='#cb7c34',walnut='#89512a',mahogany='#662f1d',castGold='#d7973d',crimson='#da3826';
function rollingStockArt(){
 const r=rand(63018);
 for(let k=0;k<3;k++){
   cabArt.add('wood'+k,4,2,(g,w,h)=>{
     const base=k===0?'#e0a45a':k===1?'#ab6236':'#82452e';
     fillRect(g,base,0,0,w,h);
     const vertical=k!==2;
     if(!vertical){g.translate(w,0);g.rotate(PI*.5);g.scale(.5,2);}
     for(let j=0;j<1980;j++){
        const x=r()*w,y=(r()-.5)*h*2,len=r()*h*1.36;
        const c=r()<.61?'#4a1e14':'#fff2b2';
        g.globalAlpha=.022+r()*.217;g.strokeStyle=c;
        g.lineWidth=.2+r()*1.8;g.beginPath();
        g.moveTo(x,y);g.bezierCurveTo(x+Math.sin(x*.17)*5,y+len*.33,x+6*Math.sin(x*.061),y+.77*len,x+r()*2,y+len);g.stroke();
     }
     g.globalAlpha=1;
     fillRect(g,fade(g,0,0,w,0,'#31150466','#fff6b511','#512a1400','#7139101a','#fff8d830','#37180268'),0,0,w,h);
     noiseInk(g,w,h,r,.14,.132);
   });
 }
 cabArt.add('enamel',4,2,(g,w,h)=>{
    fillRect(g,fade(g,0,0,0,h,'#fff5dc','#f5e1bc','#fef2cd','#fff2d8','#d5b391'),0,0,w,h);
    for(let i=0;i<22;i++)traceLine(g,'#6a320908',i*24,3,i*24,h-2,2);
    noiseInk(g,w,h,r,.09,.19);
 });
 cabArt.add('stepPlate',2,1,(g,w,h)=>{
    fillRect(g,'#534843',0,0,w,h);
    for(let j=0;j<8;j++)for(let i=0;i<12;i++){
       const x=i*22+(j%2)*11,y=j*16;
       traceLine(g,'#25201f',x-5,y+4,x+5,y-4,5);
       traceLine(g,'#96887a',x-6,y+3,x+4,y-5,3);
    }
    noiseInk(g,w,h,r,.21,.33);
 });
 cabArt.add('slate',3,1,(g,w,h)=>{
    fillRect(g,fade(g,0,0,0,h,'#1e1c1b','#514742','#39322d','#292522'),0,0,w,h);
    for(let i=0;i<480;i++)traceLine(g,'#ece7bc12',r()*w,i*.271,r()*w,i*.271+.66,.6+r()*.85);
    noiseInk(g,w,h,r,.19,.23);
 });
 cabArt.add('hatch',2,2,(g,w,h)=>{
    fillRect(g,'#833525',0,0,w,h);
    for(let i=0;i<10;i++){
       fillRect(g,fade(g,i*26,0,i*26+26,0,'#4b201a','#812d1b','#84261e','#792016','#ae4727'),i*26,0,26,h);
    }
    noiseInk(g,w,h,r,.12,.12);
 });
 for(const [k,label]of [['gripPlate','GRIP'],['pedalPlate','WHEEL'],['sandPlate','SAND']]){
   cabArt.add(k,2,1,(g,w,h)=>{
     fillRect(g,fade(g,0,0,w,h,'#b57223','#f9d77c','#d39641','#e8b157','#a56c28'),0,0,w,h);
     const c='#362319';
     outline(g,c,9,9,w-18,h-18,4);
     ink(g,c,label,w*.5,h*.54,64,w-55,'900','serif');
     for(let x of [22,w-22]){
        g.fillStyle='#513322';g.beginPath();g.arc(x,64,6,0,TAU);g.fill();
        traceLine(g,'#fbe4ae',x-3,62,x+3,66,2);
     }
     noiseInk(g,w,h,r,.2,.09);
   });
 }
 cabArt.add('bells',4,2,(g,w,h)=>{
   fillRect(g,'#263836',0,0,w,h);
   outline(g,'#d7a563',7,7,w-14,h-14,5);outline(g,'#d7a563',17,17,w-34,h-34,1.5);
   ink(g,'#f4c579','S I G N A L   B E L L S',w/2,50,32,w-75,'bold','serif');
   traceLine(g,'#e3b975',53,75,w-53,75,2);
   ['NEXT STOP','GO AHEAD','STOP NOW'].forEach((text,i)=>{
      ink(g,'#fff2d3',text,w-56,107+i*49,33,309,'bold','serif','right');
      for(let j=0;j<=i;j++){g.fillStyle='#f6c87b';g.beginPath();g.arc(68+j*27,106+i*49,9,0,TAU);g.fill();}
   });
   noiseInk(g,w,h,r,.12,.065);
 });
 cabArt.add('number',2,2,(g,w,h)=>{
   fillRect(g,'#ffe7ad',0,0,w,h);
   ink(g,'#872d1b','27',w/2+4,h/2+7,180,w-36,'bold','serif');
   ink(g,'#b48335','27',w/2,h/2,180,w-36,'bold','serif');
   traceLine(g,'#983627',48,213,w-48,213,4);
 });
 cabArt.add('roofSign',8,1,(g,w,h)=>{
   fillRect(g,'#3e2c1d',0,0,w,h);
   fillRect(g,fade(g,0,0,0,h,'#d19b46','#ffe28f','#f4ba56'),5,5,w-10,h-10);
   outline(g,'#79501f',11,11,w-22,h-22,2.6);
   ink(g,'#251b17','POWELL & HYDE STS.',w*.5,68,101,w-66,'900','serif');
 });
 for(let k=0;k<2;k++)cabArt.add('destination'+k,3,4,(g,w,h)=>{
    const base=k===0?'#6d191a':'#213f46',t='#fff2cf',line='#f1c77e';
    fillRect(g,base,0,0,w,h);
    outline(g,line,8,8,w-16,h-16,5);outline(g,line,18,18,w-36,h-36,1.3);
    ink(g,t,k?'HYDE':'POWELL',w*.5,95,89,w-55,'900','serif');
    ink(g,line,k?'A N D':'A N D',w*.5,173,42,w-93,'bold','serif');
    ink(g,t,k?'BEACH':'MARKET',w*.5,245,87,w-55,'900','serif');
    traceLine(g,line,60,315,w-60,315,3);
    ink(g,t,k?'FISHERMAN’S':'HYDE • BEACH',w*.5,374,47,w-60,'bold','serif');
    ink(g,line,k?'WHARF':'VIA JACKSON',w*.5,438,51,w-62,'bold','serif');
    noiseInk(g,w,h,r,.2,.042);
 });
 cabArt.add('routeSide',8,1,(g,w,h)=>{
   fillRect(g,skyPaint,0,0,w,h);
   outline(g,'#f1d59c',7,7,w-14,h-14,3);
   ink(g,'#153441','S A N   F R A N C I S C O',w*.5,69,74,w-118,'bold','serif');
 });
 cabArt.add('ticket',2,1,(g,w,h)=>{
    fillRect(g,'#f4e5bf',0,0,w,h);
    const dark='#194042',red='#862d26';
    outline(g,dark,7,7,w-14,h-14,3);
    fillRect(g,red,12,12,w-24,34);
    ink(g,'#fff4d6','POWELL & HYDE STS.',w*.5,31,23,w-32,'bold','serif');
    ink(g,dark,'27',52,84,63,69,'bold','serif');
    ink(g,red,'ONE RIDE',158,67,23,112,'bold','serif');
    for(let i=0;i<6;i++){
      g.fillStyle=i===4?'#3b241b':dark;g.beginPath();
      g.arc(111+i*21,96,i===4?8:5,0,TAU);g.fill();
    }
 });
 cabArt.add('scroll',4,1,(g,w,h)=>{
    fillRect(g,wine,0,0,w,h);
    outline(g,'#e2ae5b',6,6,w-12,h-12,4);
    outline(g,'#e2ae5b',13,13,w-26,h-26,1);
    ink(g,'#f3b957','27',w/2,70,92,151,'bold','serif');
    for(let side of [-1,1]){
       g.save();g.translate(w/2,h/2);g.scale(side,1);g.lineWidth=3;g.strokeStyle='#e1ae62';
       for(let z of [-1,1]){
          g.beginPath();g.moveTo(75,0);g.bezierCurveTo(125,45*z,155,-39*z,205,0);g.stroke();
          g.beginPath();g.arc(109,10*z,13,0,PI*1.65);g.stroke();
       }
       g.restore();
    }
 });
}
rollingStockArt();
const cabPaint=new THREE.MeshPhongMaterial({vertexColors:true,map:cabArt.map,specular:'#635044',shininess:33,side:THREE.DoubleSide});
cabPaint.onBeforeCompile=shader=>{
  shader.vertexShader='varying float cosy;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    cosy=1.-.28*smoothstep(2.1,3.,position.y)*(1.-smoothstep(3.,3.32,position.y));
  `);
  shader.fragmentShader='varying float cosy;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     outgoingLight*=cosy;
     #include <opaque_fragment>
  `);
};
const cabGlass=new THREE.MeshPhongMaterial({color:'#b0cbd1',emissive:'#23313a',specular:'#f6e3cc',transparent:true,opacity:.17,depthWrite:false,side:THREE.DoubleSide,shininess:120});
cabGlass.forceSinglePass=true;
// A soft sky, door highlights and the dark street reflected in the curved handrails.
// View-dependent highlights remain legible even in the deep shade of Powell Street.
const cabMetal=new THREE.MeshPhongMaterial({vertexColors:true,specular:'#eee1be',shininess:64,side:THREE.DoubleSide});
cabMetal.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 v=normalize(vViewPosition);
   vec3 r=inverseTransformDirection(reflect(-v,normal),viewMatrix);
   float f=pow(1.-clamp(dot(v,normal),0.,1.),4.);
   float lightBand=.123+.39*smoothstep(-.26,.62,r.y)+.128*sin(6.*r.x+3.*r.z);
   lightBand+=.31*pow(max(0.,1.-abs(r.y-.22)),13.)+.935*pow(abs(r.x),18.);
   float streak=pow(max(0.,1.-abs(dot(r,normalize(vec3(.77,.22,.36)))+.35)),14.);
   vec3 glint=vec3(1.,.93,.84)*(streak*.308+.104*f);
   outgoingLight=outgoingLight*.283+diffuseColor.rgb*lightBand+glint*(.28+diffuseColor.g);
   #include <opaque_fragment>
 `);
};
class MetalBatch extends Batch{
 // Smooth-shaded machined cylinders, including small flats and cap faces.
 rod(a,b,r,col,n=10,r2=r,caps=false){
   const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),axis=B.sub(A),len=axis.length();
   if(len<.000001)return;
   axis.normalize();
   const ref=Math.abs(axis.y)>.956?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0);
   const e=ref.cross(axis).normalize(),f=new THREE.Vector3().crossVectors(axis,e).normalize(),color=color3(col);
   let av,bv;
   for(let j=0;j<=n;j++){
      const t=TAU*j/n,cs=Math.cos(t),sn=Math.sin(t);
      const u=e.x*cs+f.x*sn,v=e.y*cs+f.y*sn,w=e.z*cs+f.z*sn;
      const or=[u+axis.x*(r-r2)/len,v+axis.y*(r-r2)/len,w+axis.z*(r-r2)/len];
      const pa=[a[0]+r*u,a[1]+r*v,a[2]+r*w],pb=[b[0]+r2*u,b[1]+r2*v,b[2]+r2*w];
      const idx=this.p.length/3;
      this.vertex(pa,or,color,.02,.97);this.vertex(pb,or,color,.02,.97);
      if(j){
        this.i.push(av,idx,idx+1,av,idx+1,bv);
        if(caps){
           const va=[this.p[av*3],this.p[av*3+1],this.p[av*3+2]],vb=[this.p[bv*3],this.p[bv*3+1],this.p[bv*3+2]];
           this.tri(a,pa,va,col);this.tri(b,vb,pb,col);
        }
      }
      av=idx;bv=idx+1;
   }
 }
}
function assembly(node,callback,cast=true){
 const a=new Batch(cabArt),m=new MetalBatch(),g=new Batch(cabArt);
 callback(new Frame(a,[0,0,0]),new Frame(m,[0,0,0]),new Frame(g,[0,0,0]));
 a.mesh(node,cabPaint,cast,true);m.mesh(node,cabMetal,cast,true);g.mesh(node,cabGlass,false,false);
 return node;
}
function group(parent,x=0,y=0,z=0){
 const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;
}
function screw(f,x,y,z,r=.013,col=gold){
 f.rod([x,y,z],[x,y,z+.008],r,col,7,r*.751,true);
}
function collar(f,y,r,thick=.018,col=gold){
 f.rod([0,y-thick*.5,0],[0,y+thick*.5,0],r,col,12,r,true);
}
