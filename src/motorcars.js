// Street vehicles. Hatchback, hybrid taxi, estate and high-roof panel van.
// Share a body draw per finish. Glazing and wheels are instanced separately.
function trafficPaint(){
 for(let id=0;id<12;id++)ART.add('motorPlate'+id,1,1,(g,w,h)=>{
    fillRect(g,'#eee6cc',0,0,w,h);
    ink(g,'#b03932','California',64,22,27,120,'italic bold','serif');
    ink(g,'#292e40',['8BY 391','5VL 271','8KR 582','6FC 052','7PX 144','9LH 529','CAB 27','5RB 681','7FS 822','6SD 203','9YX 101','7VC 873'][id],64,85,60,116);
 });
 ART.add('vanMark',2,1,(g,w,h)=>{
    fillRect(g,'#e7e3d8',0,0,w,h);
    ink(g,'#a73424','BAY',128,47,72,229,'italic bold','serif');
    ink(g,'#2c555e','COFFEE  ROASTERS',128,99,24,234);
 });
 ART.add('taxi',1,1,(g,w,h)=>{
    fillRect(g,fade(g,0,0,0,h,'#ffefbc','#fff3d1','#f7cd70'),0,0,w,h);
    ink(g,'#1f1d22','TAXI',64,67,90,108,'900');
    for(const x of [6,122])fillRect(g,'#d39545',x,28,1.5,72);
 });
 ART.add('medallion',2,1,(g,w,h)=>{
    fillRect(g,'#e5a430',0,0,w,h);
    const tone='#312324';
    for(const x of [8,183])fillRect(g,tone,x,24,62,3);
    ink(g,tone,'SAN FRANCISCO',128,22,23,107,'bold');
    ink(g,tone,'SUNSET CAB',128,65,55,242,'bold','serif');
    ink(g,tone,'Nº  027',128,105,26,81,'bold');
    for(const x of [9,185])fillRect(g,tone,x,103,62,3);

 });
}
const halfAxleSpacing=style=>style===3?1.809:style===2?1.54:1.365;
const carFinishes=['#794034','#708790','#d3d4cf','#454a54','#7d8b7c','#304861','#e3ae44','#ad3735','#42685f','#b9babe','#f3e6d6','#555563'];
// The top-left tile is white. Sample different points within that tile
// to assign paint, lamp and chrome finishes without another draw group.
const vehicleGloss=(()=>{
 const W=128,pack=new Uint8Array(W*W*4);
 for(let i=0;i<W*W;i++)pack.set([0,161,19,255],i*4);
 // Roughness G and metalness B, in the same space as the other materials.
 for(let j=123;j<128;j++){
    pack.set([255,64,106,255],(W*j+5)*4);
    pack.set([96,38,225,255],(W*j+6)*4);
    pack.set([170,53,43,255],(W*j+1)*4);
 }
 const map=new THREE.DataTexture(pack,W,W,THREE.RGBAFormat);
 map.magFilter=map.minFilter=THREE.NearestFilter;map.needsUpdate=true;
 return map;
})();
// One small street-level panorama for lacquer and glazing. The roof
// silhouettes and upper windows break up the reflection as the car turns.
function motorProbe(){
 const result=canvasTex(1536,768,(g,w,h)=>{
    const random=rand(279336);
    fillRect(g,fade(g,0,0,0,h*.512,'#83b8e8','#b6cdec','#fff1da','#ffd1a2'),0,0,w,h*.512);
    fillRect(g,fade(g,0,h*.486,0,h,'#7c767b','#57505a','#302832'),0,h*.486,w,h);
    for(let x=-72;x<w;){
       const width=44+Math.round(random()*112),y=107+Math.round(random()*174);
       const cols=Math.ceil(width/37),col=width/cols;
       if(Math.abs(Math.cos((x+width*.5)/w*TAU))<.31){x+=width;continue;}
       const sun=x>340&&x<1230&&random()>.25;
       const wall=choose(random,sun?['#f2d4b3','#fff3ce','#c1815a','#f4cf88']:['#554450','#3a3540','#75697a','#483737']);
       const edge=sun?'#fff5cd':'#998580';
       fillRect(g,wall,x,y,width,377-y);
       fillRect(g,'#2c2630',x,340,width,65);
       for(let left=x;left<x+width-.05;left+=col){
          for(let top=y+9;top<340-19;top+=38){
             const glass=random()>.904?'#faebbd':sun?'#322837':'#1b2033';
             fillRect(g,glass,left+.14*col,top,col*.66,29);
             fillRect(g,'#a0b7d366',left+.15*col,top+1,col*.64,11);
             fillRect(g,wall,left+.43*col,top,2,29);
             fillRect(g,edge,left+.05*col,top+29,col*.83,2);
          }
          fillRect(g,random()>.74?'#edc091':'#121523',left,347,col*.78,37);
       }
       fillRect(g,'#232433',x,y-1,width,5);
       fillRect(g,edge,x-1,y-3,width+2,3);
       fillRect(g,edge,x,339,width,3);
       fillRect(g,'#101622',x-2,y,5,381-y);
       x+=width;
    }
    for(const x of [82,354,659,848,941,1231,1458]){
       fillRect(g,'#3a3637',x-3,221,5,185);
       for(let i=0;i<67;i++){
          const s=random()*TAU,r=random()*57;
          g.beginPath();g.arc(x+Math.cos(s)*r,273+Math.sin(s)*r,5+random()*11,0,TAU);
          g.fillStyle=choose(random,['#2b302b','#182129','#2a3729','#595838']);g.fill();
       }
    }
    for(const y of [224,232,349]){
       g.beginPath();g.moveTo(0,y);
       for(let x=0;x<w;x+=384)g.quadraticCurveTo(x+192,y+51,x+384,y);
       g.strokeStyle='#1c1d29';g.lineWidth=2;g.stroke();
    }
 });
 result.wrapS=THREE.RepeatWrapping;
 result.name='Cross street in the side glass';
 return result;
}
const shopProbe=motorProbe();
const bonnetProbe=shopProbe.clone();
bonnetProbe.mapping=THREE.EquirectangularReflectionMapping;
bonnetProbe.needsUpdate=true;

const vehiclePaint=new THREE.MeshPhysicalMaterial({
 clearcoat:.937,clearcoatRoughness:.117,clearcoatMap:vehicleGloss,
 map:ART.map,roughnessMap:vehicleGloss,metalnessMap:vehicleGloss,roughness:1,metalness:1,
 vertexColors:true,envMap:bonnetProbe,envMapIntensity:1.48,side:THREE.DoubleSide
});
const lacquer=5.5/128,alloy=6.5/128,lampGlass=1.5/128;

// Passengers can see the same driver through the side window and windshield.
// A single model sits between the panels. The reflected sky changes with view.
const windscreenMaterial=new THREE.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms:{...skyU,shopProbe:{value:shopProbe}},
 vertexShader:`varying vec3 sight,n;varying vec2 st;
  void main(){
    mat4 world=modelMatrix*instanceMatrix;
    vec4 p=world*vec4(position,1.);
    st=uv;sight=p.xyz-cameraPosition;
    n=mat3(world)*normal;
    gl_Position=projectionMatrix*viewMatrix*p;
  }`,
 fragmentShader:radianceShader+`varying vec3 sight,n;varying vec2 st;
  uniform vec3 sun;uniform float grey;uniform sampler2D shopProbe;
  void main(){
    vec3 v=normalize(sight),nn=normalize(n),r=reflect(v,nn);
    float low=pow(1.-abs(dot(nn,v)),3.);
    float roof=fract(sin(floor((r.x*.66+r.z)*8.21))*165.72)*.35;
    float horizon=smoothstep(roof-.095,roof+.04,r.y);
    vec3 tint=mix(vec3(.029,.048,.078),vec3(.188,.282,.367),horizon);
    float flare=pow(max(dot(r,sun),0.),42.)*(1.-grey);
    tint+=vec3(.709,.495,.269)*flare;
    float edge=fract((r.x+.4*r.z)*9.664);
    tint+=.079*(1.-smoothstep(.015,.097,abs(edge-.36)))*(1.-horizon);
    vec2 axis=vec2(atan(r.z,r.x)*.15915494,asin(clamp(r.y,-1.,1.))*.31830989)+.5;
    vec3 front=texture2D(shopProbe,axis).rgb;
    tint+=front*vec3(.243,.278,.293)*(1.-.53*grey);
    vec2 strip=min(st,1.-st);
    float seal=1.-smoothstep(.026,.074,min(strip.x,strip.y));
    float crown=smoothstep(.67,1.,st.y);
    tint*=.88-.47*crown;
    tint=mix(tint,vec3(.041,.051,.079),seal);
    float alpha=.496+.263*low+.115*horizon+.184*crown+.336*seal;
    float mist=grey*(1.-exp(-.00024*dot(sight,sight)));
    tint=mix(tint,vec3(.792,.837,.859),mist);
    gl_FragColor=vec4(swatch(tint),min(.941,alpha));
  }`
});
function steeringDimensions(style,tint){
 const van=style===3,wagon=style===2;
 const cap=van?2.192:wagon?1.719:1.418+(tint%3)*.018;
 const x=van?.403:.366,z=van?.669:wagon?.022:-.069;
 const eye=van?1.744:cap-.271;
 const floor=(van?1.011:wagon?.967:.853)+.011;
 return {x,z,eye,cap,floor,at:i=>[x+.169*Math.cos(i*TAU/12),eye-.32+.153*Math.sin(i*TAU/12),z+.417+.071*Math.sin(i*TAU/12)]};
}
function seatedDriver(f,code,van,wagon,bottom,t,hood,up,side0,parked){
 const clothes=['#94644e','#4c6a78','#47786e','#424763','#93643f','#507268'];
 const shirt=clothes[code%6],skin=['#bf8768','#835543','#d9a785','#aa684c'][code%4];
 const hair=['#47312c','#30292b','#453122','#634639','#342827'][code%5];
 const {x,z,eye,at:rim}=steeringDimensions(van?3:wagon?2:0,code);
 const dark='#1d2026',seat='#30353e',trim='#494c52';
 if(van){
    f.box(0,(t+bottom)*.5,.33,side0*1.826,t-bottom+.016,.071,'#30313a');
    for(let col=-2;col<=2;col++)f.box(col*.28,(bottom+t)*.5,.379,.018,t-bottom,.022,trim);
 }else{
    // A full-width backrest and the retractable luggage cover behind it.
    if(wagon){
       f.box(0,bottom+.061,-.816,1.508,.175,.18,seat);
       f.box(0,bottom+.028,-1.441,1.594,.045,1.119,dark);
       for(const side of [-1,1]){
          const x=side*.659;
          f.rod([x-.054,bottom+.096,-.811],[x+.054,bottom+.096,-.811],.078,seat,7,.072,true);
       }
    }else f.box(0,bottom+.031,-.791,.985,.102,.32,seat);
    for(let k of [-1,1]){
       const x=k*(wagon?.424:.341),h=bottom+(wagon?.248:.127);
       f.rod([x-.07,h,-.823],[x+.07,h,-.823],.069,trim,8,.069,true);
       f.rod([x-.082,h,-.823],[x+.082,h,-.823],.058,trim,8,.058,true);
    }
 }
 const h=eye-.217-bottom+.089;

 f.box(0,bottom+.004,0,side0*1.94,.069,hood*1.95,dark);
 f.box(0,bottom+.031,hood-.227,side0*1.902,.055,.356,seat);
 f.box(0,t-.056,up-.186,.246,.061,.043,dark);
 f.rod([0,t-.056,up-.186],[0,t,up-.162],.013,trim,4);
 for(let q of [-1,1]){
    const point=(x,y)=>[x,bottom+y,mix(hood,up,y/(t-bottom))+.019];
    const start=.051+q*.339;
    f.rod(point(start-.255,.038),point(start+.232,.092),.009,'#1d1e26',4);
    f.rod(point(start-.221,.005),point(start-.044,.059),.012,trim,4);
 }
 for(let q of [-1,1]){
    const back=eye-.217;
    f.box(x*q,bottom-.089+h/2,z-.191,.361,h,.092,seat);
    f.rod([x*q-.174,back-.012,z-.191],[x*q+.174,back-.012,z-.191],.049,seat,6,.049,true);
    for(let wing of [-1,1]){
       const px=x*q+.173*wing;
       f.rod([px+wing*.021,bottom-.051,z-.148],[px,back,z-.171],.067,trim,6,.053,true);
       f.rod([x*q+.073*wing,back,z-.199],[x*q+.073*wing,eye-.087,z-.216],.011,'#aab0b7',4);
    }
    f.rod([x*q-.072,eye-.065,z-.216],[x*q+.072,eye-.065,z-.216],.084,seat,8,.084,true);
    f.rod([x*q-.102,eye-.065,z-.216],[x*q+.102,eye-.065,z-.216],.071,seat,8,.071,true);

 }
 if(!parked){
 f.rod([x,eye-.46,z-.003],[x,eye-.223,z-.014],.21,shirt,7,.185,true);
 f.rod([x,eye-.233,z],[x,eye-.073,z],.074,skin,6,.064);
 f.rod([x,eye-.13,z+.032],[x,eye+.043,z],.077,skin,9,.103,true);
 f.rod([x,eye+.04,z],[x,eye+.113,z-.012],.119,hair,9,.084,true);
 f.rod([x,eye-.044,z-.049],[x,eye+.057,z-.061],.078,hair,8,.087,true);
 if(van||code===6){
    f.rod([x,eye+.065,z],[x,eye+.133,z-.012],.125,'#374753',8,.097,true);
    f.box(x,eye+.058,z+.098,.202,.021,.187,'#374753');
 }
 f.box(x,eye-.011,z+.109,.029,.051,.057,skin);
 f.box(x,eye-.067,z+.119,.053,.009,.008,'#814535');
 }
 const wheelY=eye-.32,wheelZ=z+.417;
 for(let i=0;i<12;i++)f.rod(rim(i),rim(i+1),.017,'#151c22',4);
 const hub=[x,wheelY,wheelZ],column=[x,bottom-.027,hood-.184];
 f.rod(hub,column,.047,dark,6);
 f.rod([x,wheelY+.014,wheelZ-.034],[x,wheelY-.027,wheelZ+.047],.071,trim,8,.067,true);
 for(let k of [6.316,9,11.684])f.rod(hub,rim(k),.022,dark,5,.017);
 if(van){
    // Higher cowl and instrument binnacle. Keep the window defroster
    // vents inside the windscreen as the glass curves away.
    f.box(0,bottom+.079,hood-.342,1.634,.213,.452,seat);
    f.box(0,bottom+.183,hood-.312,1.645,.044,.493,dark);
    f.rod([x-.175,bottom+.189,hood-.417],[x+.17,bottom+.189,hood-.417],.114,trim,9,.116,true);
    for(let q of [-1,1]){
       const u=.566*q;
       for(let j=0;j<3;j++)f.box(u,bottom+.207,hood-.211+.021*j,.312,.012,.012,'#10131d');
    }
 }
 if(parked)return;
 for(let side of [-1,1]){
    f.box(x+.044*side,eye+.004,z+.104,.082,.038,.016,'#24232a');
    const hand=rim(side>0?1:5),elbow=[x+.204*side,eye-.368,z+.174];
    f.rod([x+.127*side,eye-.213,z],elbow,.073,shirt,6,.057,true);
    f.rod(elbow,hand,.054,shirt,6,.036,true);
    f.rod([hand[0],hand[1]-.029,hand[2]-.027],hand,.044,skin,6,.037,true);
 }
}
function motorBody(style,code,windowBatch=null,parked=false){
 const b=new Batch(),f=new Frame(b,[0,0,0]);
 const c=carFinishes[code],taxi=style===1,wagon=style===2,van=style===3;
 const paint=van?'#e7e3d8':taxi?'#e5a430':c;
 const trim='#252830',dark='#191c21',rim='#b8bfc1',frontLamp=[1.35,1.42,1.52];
 const w=van?.963:wagon?.943:.884;
 const {cap,floor}=steeringDimensions(style,code);
 const waist=floor-.011;
 const len=van?2.596:wagon?2.339:2.164;
 const hood=van?1.565:wagon?1.081:1.071;
 const up=van?1.143:wagon?.482:.176;
 const hatch=van?-2.401:wagon?-2.115:code===7?-1.956:-1.792;
 const roofZ=van?-2.356:wagon?-1.843:code===7?-1.371:-1.006-(code%2)*.122;
 // Cross-sections are rounded at the four corners with a shallow crown
 // across each wide panel. Keep normals continuous at both tangencies.
 const hull=[
   [.147,w-.087,-len+.091,len-.117,.218,.36],
   [.196,w-.034,-len+.009,len-.038,.187,.66],
   [.258,w-.003,-len-.018,len-.009,.184,.85],
   [.346,w-.014,-len-.032,len-.012,.221,.887],
   [.416,w-.012,-len+.001,len-.043,.204,.786],
   [waist-.289,w-.002,-len+.022,len-.021,.219,.91],
   [waist-.184,w,-len+.036,len-.048,.237,.966],
   [waist-.143,w-.009,-len+.037,len-.077,.218,.92],
   [waist-.108,w-.004,-len+.05,len-.111,.207,1.09],
   [waist-.047,w-.024,-len+.087,len-.204,.174,1.123],
   [waist,w-.056,-len+.143,len-.271,.161,1.065]
 ];
 function section(row){
   const [y,u,back,front,r]=row,ring=[];
   for(let c=0;c<4;c++){
      const sx=c===0||c===3?1:-1,sz=c<2?1:-1;
      const x=(u-r)*sx,z=(sz===1?front:back)-sz*r;
      for(let i=0;i<=4;i++){
         const angle=(c+.25*i)*PI/2,dx=Math.cos(angle),dz=Math.sin(angle);
         ring.push([x+dx*r,y,z+dz*r]);
      }
      if(c%2){
         for(let i=1;i<6;i++){
            const t=i/6;
            ring.push([u*sx,y,mix(z,sz===1?back+r:front-r,t)]);
         }
      }else{
         for(let i=1;i<6;i++){
            const t=i/6;
            ring.push([x*(1-t*2),y,z+sz*(r+.034*Math.sin(t*PI))]);
         }
      }
   }
   return ring;
 }
 function shell(rows){
   const rings=rows.map(section),n=rings[0].length;
   for(let k=0;k<rows.length;k++){
      const start=b.p.length/3;
      for(let j=0;j<n;j++){
         const prev=rings[k][(j+n-1)%n],next=rings[k][(j+1)%n];
         const lo=rings[Math.max(0,k-1)][j],hi=rings[Math.min(k+1,rows.length-1)][j];
         const low=[hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]];
         const along=[next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]];
         const normal=faceNormal([0,0,0],low,along);
         if(k===rows.length-1){
            normal[1]+=.62;
            const l=Math.hypot(...normal);
            for(let m=0;m<3;m++)normal[m]/=l;
         }
         b.vertex(rings[k][j],normal,color3(paint),lacquer,.975,rows[k][5]);
         if(k){
            const a=start+j,e=start+(j+1)%n;
            b.i.push(a-n,a,e,a-n,e,e-n);
         }
      }
   }
   const last=rings.at(-1),roof=rows.at(-1),center=b.p.length/3;
   b.vertex([0,roof[0]+.034,(roof[2]+roof[3])*.5],UP,color3(paint),lacquer,.975,1.098);
   for(let j=0;j<n;j++)b.i.push(center,center-n+(j+1)%n,center-n+j);
 }
 shell(hull);
 // Evaluate an actual bumper cross-section at a height. Fittings anchored
 // here wrap around the fenders and stay flush with the sheet metal.
 function atEnd(sign,x,y,offset){
    let i=1;
    while(i<hull.length-1&&y>hull[i][0])i++;
    const l=hull[i-1],h=hull[i],t=clamp((y-l[0])/(h[0]-l[0]));
    const width=mix(l[1],h[1],t),r=mix(l[4],h[4],t),k=sign>0?3:2;
    const edge=sign*mix(l[k],h[k],t);
    const a=Math.abs(x),d=clamp(a-(width-r),0,r);
    const side=d/r,ax=Math.min(a,width);
    const z=side>0?edge-r+Math.sqrt(Math.max(0,r*r-d*d)):edge+.034*Math.cos(a/(width-r)*1.571);
    return [Math.sign(x)*(ax+side*offset),y,sign*(z+offset*(1-.714*side))];
 }
 // An inset or strip described in normalised x, y and thickness. Each
 // endpoint follows the curved body. Both directions face outwards.
 function applique(sign,rows,c,material=lacquer){
    const tex=[material,.975,material,.975];
    for(let i=1;i<rows.length;i++){
       const l=rows[i-1],r=rows[i];
       // Bumper corners need samples across the bend as well as along
       // it. A single chord would dip below the convex paint surface.
       const steps=Math.max(1,Math.ceil(Math.abs(r[0]-l[0])/(Math.max(Math.abs(l[0]),Math.abs(r[0]))>w-.23?.062:.255)));
       let a=l;
       for(let k=1;k<=steps;k++){
          const z=k===steps?r:l.map((x,j)=>mix(x,r[j],k/steps));
          const count=Math.max(1,Math.ceil(Math.max(a[2]-a[1],z[2]-z[1])/.049));
          const step=(v,j)=>atEnd(sign,v[0],mix(v[1],v[2],j/count),v[3]||.009);
          for(let j=0;j<count;j++){
             const p=[step(a,j),step(z,j),step(z,j+1),step(a,j+1)];
             if((a[0]>z[0])===(sign>0))p.reverse();
             const value=.848+.156*j/count;
             b.quad(...p,c,tex,[value,value,value+.07/count,value+.07/count]);
          }
          a=z;
       }
    }
 }
 function arcStrip(sign,x,y,h,offset,shade,material=lacquer,curve=0){
    const profile=[];
    for(let i=-5;i<=5;i++){
       const t=i/5,base=y+curve*t*t;
       profile.push([x*t,base-h*.5,base+h*.5,offset]);
    }
    applique(sign,profile,shade,material);
 }
 f.box(0,.199,0,w*1.91,.056,len*1.829,trim);
 // Each painted surface and its adjacent pane share the same parametric
 // edge. A continuous normal field carries a specular highlight over the
 // curve from the belt line to the roof on the near vehicles.
 const side0=w-.053,side1=w-(van?.118:.221),bottom=waist+.011,t=cap-.084;
 const belt=van?.01:wagon?.051:.069,ox=van?.021:.038;
 const bow=u=>4*u*(1-u);
 const ramp=(a,b,u)=>a.map((x,i)=>mix(x,b[i],u));
 function surface(cols,rows,point,col,flip=false,finish=lacquer){
    const pane=col===null,out=pane?windowBatch:b;
    if(!out)return;
    const base=out.p.length/3;
    for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
       const u=k/cols,v=j/rows,p=point(u,v);
       const dx=point(Math.min(1,u+.001),v),x0=point(Math.max(0,u-.001),v);
       const dy=point(u,Math.min(1,v+.001)),y0=point(u,Math.max(0,v-.001));
       const a=dx.map((x,i)=>x-x0[i]),c=dy.map((x,i)=>x-y0[i]);
       const n=flip?faceNormal([0,0,0],c,a):faceNormal([0,0,0],a,c);
       if(finish==='vanMark'){
          // Screen-print onto the bowed metal. Extend the unprinted ivory
          // margin to each door edge without a second plane casting a shadow.
          const [left,low,right,top]=b.a.boxes.vanMark;
          const x=clamp(.5-Math.sign(p[0])*(p[2]-mix(hatch,mid,.5))/1.776,.02,.98);
          const y=clamp(.5+(p[1]-(bottom+t)*.5)/.669,.02,.98);
          out.vertex(p,n,color3(WHITE),mix(left,right,x),mix(low,top,y));
       }else out.vertex(p,n,color3(col??WHITE),pane?u:finish,pane?v:.975);
       if(!j||!k)continue;
       const e=base+k+j*(cols+1),d=e-1,prev=e-cols-1,l=prev-1;
       if(flip)out.i.push(l,d,e,l,e,prev);
       else out.i.push(l,prev,e,l,e,d);
    }
 }
 // Continuous weatherstripping on a bowed flank, using a single UV for
 // polished metal. Reuse a ring of vertices along each change of direction.
 function bead(count,line,normal,r,col,finish=lacquer,profile=6){
    const base=b.p.length/3;
    for(let j=0;j<=count;j++){
       const u=j/count,anchor=line(u);
       const a=line(Math.max(0,u-.005)),c=line(Math.min(1,u+.005));
       const dir=c.map((x,i)=>x-a[i]);
       const n=faceNormal([0,0,0],dir,normal),e=faceNormal([0,0,0],n,dir);
       for(let i=0;i<profile;i++){
          const phi=TAU*i/profile;
          const N=n.map((x,j)=>x*Math.cos(phi)+e[j]*Math.sin(phi));
          b.vertex(anchor.map((x,i)=>x+r*N[i]),N,color3(col),finish,.975);
          if(j){
             const k=base+profile*j+i,l=base+profile*j+(i+1)%profile;
             b.i.push(k-profile,k,l,k-profile,l,l-profile);
          }
       }
    }
 }
 seatedDriver(f,code,van,wagon,bottom,t,hood,up,side0,parked);
 const mid=van?.427:-.344;
 const gap=van?.02:.067;
 const roof=(u,v)=>{
    const x=u*2-1;
    return [x*(side1+.031*bow(v)),t+.016+.058*bow(v)+.035*bow(u)-.037*x**8,
            mix(roofZ,up,v)+(2*v-1)*.061*bow(u)];
 };
 surface(10,8,roof,paint,true);
 const rearward=van?.117:wagon?.262:.29;
 const height=(r,v)=>mix(bottom+belt*(1-r)**2,t-.033+.058*bow(r),v);
 const wind=(s,u,v)=>{
    const x=u*2-1;
    const y=mix(bottom+(s<0?belt*.64:0),t-.039,v)+.036*bow(u)*v;
    return [x*(mix(side0-.055,side1-.046,v)+ox*bow(v)),y,
       mix(s>0?hood:hatch,s>0?up:roofZ,v)+s*(.041*bow(v)+mix(.049,.061,v)*bow(u))];
 };
 const flank=(s,r,v)=>{
    const heightAt=height(r,v);
    const z=mix(mix(hatch,hood,r),mix(roofZ,up,r),v);
    return [s*(mix(side0,side1,v)+ox*bow(v)+.006*bow(r)),heightAt,z];
 };

 // Pressed hood. The seams run back to the windshield, pulling a pair of
 // shallow folds through the reflection of the street. Both folds ease
 // before they reach the rolled front lip.
 const sill=waist-.011,edge=w-.081;
 const bonnet=(u,v)=>{
    const x=(2*u-1)*edge,k=Math.abs(2*u-1);
    const nose=atEnd(1,x,sill,.004)[2];
    const glass=hood+.067+.049*bow(u);
    const ridge=Math.exp(-(((k-.497-.225*v)/.113)**2));
    const swell=(.032+.011*bow(v))*(1-k*k);
    const fold=(.014*ridge-.007*Math.exp(-(((k-.713-.162*v)/.084)**2)))*bow(v);
    const arc=(swell+fold+.008)*smooth(v*9);
    return [x,waist-.007+arc+.005*bow(v),mix(nose,glass,v)];
 };
 surface(30,10,bonnet,paint);
 function bonnetLine(f,n,r,col,material=lacquer){
    bead(n,u=>{const [x,y,z]=bonnet(...f(u));return [x,y+.002,z];},UP,r,col,material,4);
 }
 for(const sign of [-1,1]){
    bonnetLine(u=>[.5+sign*(.368+.095*u-.014*bow(u)),u],10,.0047,shade(paint,.144));
    bonnetLine(u=>[.5+sign*(.375+.095*u-.014*bow(u)),u],9,.0024,shade(paint,1.275));
    const jet=bonnet(.5+.192*sign,.884);
    f.box(jet[0],jet[1],jet[2],.037,.013,.034,trim);
    // Separate rubber blades, their support arches and swivel mounts.
    const blade=k=>{
       const [x,y,z]=wind(1,(sign>0?.522:.078)+.364*k,.116-.044*k+.028*bow(k));
       return [x,y+.008,z+.015];
    };
    bead(8,blade,[0,0,1],.009,dark,alloy,5);
    const hinge=k=>{
       const [x,y,z]=blade(.132+.654*k);
       return [x,y+.008+.012*bow(k),z+.004+.011*bow(k)];
    };
    bead(5,hinge,UP,.006,trim,lacquer,5);
    const base=wind(1,sign<0?.381:.823,.071);
    base[1]+=.008;base[2]+=.024;
    f.rod(base,hinge(.42),.009,trim,6);
    f.box(...base,.041,.025,.028,dark);
 }
 bonnetLine(u=>[.132+u*.736,.027],12,.005,shade(paint,.239));
 bonnetLine(u=>[.041+u*.918,.988],18,.014,trim);
 // The dark rubber border under the glass meets the hood all the way across.
 surface(14,1,(u,v)=>ramp(bonnet(.035+.93*u,1),wind(1,u,.019),v),trim);
 for(const s of [-1,1]){
    const panel=(u,v)=>wind(s,u,v);
    surface(8,4,panel,s<0&&van?paint:null,s<0);
    // Roof roll and a lower gasket against the front screen and hatch.
    const edge=(u,v)=>{
       const p=ramp(panel(u,1),roof(u,s>0?1:0),v);
       p[2]+=s*.027*bow(v);return p;
    };
    surface(10,4,edge,paint,s<0);
    surface(10,2,(u,v)=>{
       const p=panel(u,0);
       return [p[0],mix(waist-.019,p[1],v),p[2]+s*.044*(1-v)];
    },paint,s<0);
    bead(10,u=>panel(u,0),[0,0,s],.018,trim);
    bead(10,u=>panel(u,1),[0,0,s],.014,trim);
    bead(10,u=>roof(u,s>0?1:0),[0,1,0],.017,paint);
 }
 if(!van){
    // The brake lamp sits in the lip of the spoiler.
    const lip=(u,v)=>{
       const p=roof(u,0);
       return [p[0]+(u*2-1)*v*.025,p[1]+.014-.009*v,p[2]-(wagon?.115:.077)*v];
    };
    surface(9,2,lip,paint);
    bead(10,u=>lip(u,1),[0,1,0],.024,paint);
    bead(6,u=>{
       const p=lip(.303+u*.394,1);p[1]-=.023;p[2]-=.006;return p;
    },[0,0,-1],.017,[1.16,.052,.021],lampGlass,5);
    if(wagon)f.rod([-.334,waist+.117,hatch-.033],[.242,waist+.196,hatch+.01],.013,trim,5);
 }
 for(let q of [-1,1]){
    const normal=[q,0,0];
    const face=(r,v)=>flank(q,r,v);
    const endAt=(s,v)=>{
       const length=mix(hood-hatch,up-roofZ,v);
       return s<0?(rearward+gap*v+.081*smooth((v-.71)/.29))/length:
                     1-(.069+.044*v+.053*smooth((v-.74)/.26))/length;
    };
    const upright=(s,v)=>face(endAt(s,v),v);
    const bPost=v=>(mid-.066*v-mix(hatch,roofZ,v))/mix(hood-hatch,up-roofZ,v);
    // Two side panes and the centre mullion between them.
    for(const s of [-1,1]){
       const pane=(u,v)=>face(mix(bPost(v),endAt(s,v),u),v);
       if(s<0&&van){
          surface(14,11,pane,paint,q*s>0,'vanMark');
       }else surface(6,4,pane,null,q*s>0);
       // Roll the A and C pillars back into the glass without exposed
       // cylinder ends or a square transition at the lower corners.
       const pillar=(u,v)=>{
          const rear=wind(s,q>0?1:0,v),outer=upright(s,v);
          const p=ramp(rear,outer,u),bend=bow(u);
          p[0]+=q*(s<0?.031:.016)*bend;
          p[2]+=s*(s<0?.044:.011)*bend;return p;
       };
       surface(5,6,pillar,paint,q*s<0);
       bead(6,v=>pillar(1,v),normal,.013,dark);
       bead(6,v=>pillar(0,v),[0,0,s],.012,dark);
       surface(5,2,(u,v)=>{
          const p=pillar(u,0);
          return [p[0]+q*(1-v)*.005,mix(waist-.016,p[1],v),p[2]+s*.017*(1-v)];
       },paint,q*s<0);
       // Fold a triangular cap across the shoulder at the top of each pillar.
       const top=roof(q>0?1:0,s>0?1:0);
       surface(5,2,(u,v)=>{
          const pin=pillar(u,1),p=ramp(pin,top,v);
          p[1]+=.017*bow(v);return p;
       },paint,q*s<0);
    }
    surface(3,4,(u,v)=>face(bPost(v)+(.034+v*.016)*(u-.5),v),dark,q>0);
    // Tuck the glass above the waist and into the side roof panel.
    const edge=(u,v)=>face(mix(endAt(-1,v),endAt(1,v),u),v);
    surface(9,3,(u,v)=>{
       const p=edge(u,0);
       return [p[0]+q*(1-v)*.016,mix(waist-.014,p[1],v),p[2]];
    },paint,q>0);
    surface(11,3,(u,v)=>{
       const a=edge(u,1),c=roof(q>0?1:0,u),p=ramp(a,c,v);
       p[0]+=q*.017*bow(v);return p;
    },paint,q>0);
    bead(12,u=>edge(u,1),normal,.014,trim);
    bead(14,u=>roof(q>0?1:0,u),normal,.019,paint);
    bead(10,u=>edge(u,0),normal,.018,trim);
    bead(10,u=>{const p=edge(u,0);p[1]-=.014;p[0]+=q*.011;return p;},normal,.009,rim,alloy,5);
    bead(5,v=>face(bPost(v),v),normal,.037,dark);
    f.rod([q*w*.961,waist-.146,-len+.14],[q*w*.969,waist-.103,len-.239],.017,shade(paint,1.41),5);

    const dz=mid;
    const side=f.child(q*w,0,0,q*PI*.5);
    // The skirt sits below the moving rim, clear of both tyres.
    const sillLength=halfAxleSpacing(style)*2-(van?.723:wagon?.681:.629);
    side.box(0,.22,-.016,sillLength,.081,.038,trim);

    for(let j of [0,1]){
       const z=q*(.133+j*1.021);
       side.box(z,waist-.168,.009,.17,.023,.035,shade(paint,.48));
       side.box(z-.021,waist-.154,.014,.143,.019,.04,rim);
    }
    if(taxi){
        for(let j=0;j<30;j++){
           const u=(j-14.5)*.0817;
           const v=waist-.266;
           side.face(u,v,.019,.083,.083,'#ddb54e');
           side.face(u-.0204,v+.02,.021,.041,.041,'#252329');
           side.face(u+.0204,v-.02,.021,.041,.041,'#252329');
        }
        side.face(-q*.276,.444,.01,.539,.222,WHITE,'medallion');
    }
    // Moulded mirror cap. All sections meet at the polished perimeter of
    // the mirror, with a dark gasket just inside the lip.
    const axis=[q*(w+.123),bottom+.099,hood-.057],back=axis[2]-.052;
    const base=[q*(w-.016),bottom+.048,hood-.011];
    f.rod(base,[q*(w+.114),bottom+.063,hood-.052],.031,trim,7,.022,true);
    const shell=(u,v)=>{
       const phi=u*TAU,x=Math.cos(phi),y=Math.sin(phi),r=Math.cos(v*1.5702);
       const roll=x*x*.149;
       return [axis[0]+q*.138*r*(1+.061*y)*x,axis[1]+.065*r*(1-roll)*y,
        back+.092*Math.sin(v*PI*.5)+.038*(1-x)*r];
    };
    // Deep rubber liner beneath a painted cap. Follow the outer housing
    // with a lens and a seam rather than wrapping a stripe through the glass.
    surface(10,5,(u,v)=>shell(.53+.44*u,v),trim,q<0);
    surface(12,5,(u,v)=>shell(-.03+.56*u,v),paint,q<0);
    bead(9,t=>{
       const p=shell(.97,.108+.872*t);p[2]+=.002;return p;
    },[0,1,0],.0069,'#d2dae1',lampGlass,5);
    bead(8,t=>{
       const p=shell(.963,.147+.686*t);p[2]+=.002;p[1]+=.003;return p;
    },[0,1,0],.0038,'#d5994a',lampGlass,4);
    const edgeOfMirror=(u,v)=>{
       const p=shell(u,0),x=(p[0]-axis[0]),y=(p[1]-axis[1]);
       return [axis[0]+v*x,axis[1]+v*y,back+.038*(1-Math.cos(TAU*u))*v-.016*bow(v)];
    };
    surface(16,2,(u,v)=>edgeOfMirror(u,v*.874),'#a1b3c1',q<0,alloy);
    surface(16,1,(u,v)=>edgeOfMirror(u,.874+v*.126),trim,q<0);
    bead(14,u=>shell(u,0),[0,0,-1],.008,trim,alloy,4);
    bead(7,u=>{
       const p=shell(.582+.415*u,.278);
       p[1]-=.002;p[2]+=.003;return p;
    },[0,0,1],.004,'#f5dbb6',lampGlass,4);
    // Side panels and the pressed flange around the wheel well.
    const cill=y=>{
       let i=1;while(i<hull.length-1&&hull[i][0]<y)i++;
       const a=hull[i-1],b=hull[i];
       return mix(a[1],b[1],clamp((y-a[0])/(b[0]-a[0])));
    };
    const seam=(points,colour,width=.0071)=>{
       for(let k=1;k<points.length;k++){
          const [z0,y0]=points[k-1],[z1,y1]=points[k];
          const n=Math.ceil(Math.abs(y1-y0)/.035)||1;
          const nrm=Math.hypot(y1-y0,z1-z0)||1;
          surface(n,1,(u,v)=>{
             const scale=(v*2-1)*width/nrm;
             const y=mix(y0,y1,u)+(z1-z0)*scale;
             return [q*(cill(y)+.006),y,mix(z0,z1,u)-(y1-y0)*scale];
          },colour,q>0);
       }
    };
    const doorGap=shade(paint,.176);
    if(van){
       seam([[-1.063,waist-.037],[-1.051,.334],[-.998,.276],[1.223,.276],[1.298,.354],[1.331,waist-.047]],doorGap);
       side.box(q*.898,waist-.077,.017,.219,.028,.027,trim);
    }else{
       seam([[.742,.257],[.862,.318],[.903,waist-.14],[hood-.132,waist-.05]],doorGap);
       seam([[.744,.257],[-.902,.257],[-.951,.314],[-.965,.469],[-1.226,waist-.112],[-1.18,waist-.028]],doorGap);
    }
    seam([[dz,.266],[dz,.39],[dz+.022,.64],[dz,waist-.008]],doorGap);
    for(let sign of [-1,1]){
       const z=sign*halfAxleSpacing(style),r=van?.363:wagon?.347:.312;
       const edge=(j,k,e)=>{
          const th=PI*j,y=r*(1+k*Math.sin(th))-.012;
          return [q*(cill(y)+e),y,z+r*k*Math.cos(th)];
       };
       const paintTrim=wagon||van?'#363841':shade(paint,.89);
       const outside=van||wagon;
       const crown=(u,v)=>edge(u,1.15-v*.084,.002+.025*v+.004*bow(v));
       surface(26,3,crown,paintTrim,q>0,outside?.025:lacquer);
       surface(21,1,(u,v)=>edge(u,1.066-.256*v,.028-.01*v),'#171618',q>0,.025);
    }
 }
 // Wrap front and rear lights around each corner. The red guides, clear
 // inserts and reflectors are separate strips so a highlight can travel
 // the length of the lamp without painting a bright square on the bumper.
 for(const q of [-1,1]){
    const rear=q<0;
    const band=waist-(rear?.203:.224);
    const marker=(x,y,k)=>atEnd(q,x,y,k);
    const black='#23242a';
    const seam=shade(paint,.437);
    const red='#a31a1e';
    const redLens=[1.14,.031,.013],silver=[.865,.894,.918];
    const amber=[1.27,.373,.081];
    arcStrip(q,w*.778,.251,.111,.017,black,lacquer,.032);
    arcStrip(q,w*.735,.192,.029,.011,shade(trim,.703),alloy);
    arcStrip(q,w*.718,.284,.015,.018,van?trim:rim,alloy,.021);
    if(rear){
       arcStrip(q,(w-.364)*.8,.351,.008,.007,seam,lacquer,.002);
       arcStrip(q,w*.75,band-.012,.093,.009,shade(paint,.69),lacquer,.017);
       arcStrip(q,w*.624,band-.049,.013,.016,shade(black,.71),alloy,.001);
       if(wagon||code===7){
          arcStrip(q,w*.716,band+.021,.025,.016,shade(red,.665),lampGlass,.013);
          arcStrip(q,w*.585,band+.026,.007,.018,shade(redLens,.66),lampGlass,.009);
       }else{
          arcStrip(q,w*.637,band+.051,.016,.011,shade(rim,.768),alloy);
       }
       for(const side of [-1,1]){
          const x=side*(w-.364),exhaust=side*(w-.304);
          const pipe=marker(exhaust,.22,.047);
          if(!van&&(side<0||wagon)){
             f.rod([pipe[0],.22,pipe[2]+.113],pipe,.048,shade(dark,.67),9,.048,true);
             // Brushed lip in front of the hole.
             const lip=marker(exhaust,.22,.059);
             f.rod(pipe,lip,.045,shade(rim,.386),10,.048,true);
             f.rod(lip,marker(exhaust,.22,.062),.039,'#19191c',10,.039,true);
          }
          applique(q,[[.583*side,.309,.35,.021],[(w-.174)*side,.32,.366,.021],[(w-.117)*side,.361,.384,.02]],red,lampGlass);
          // Follow the shoulders of the hatch at the actual stamped heights.
          // A single chord across the bends appears and disappears in the paint.
          const gap=shade(paint,.224);
          const seam=[[x*.79,.352],[x*.931,.359],[x,.382],[x*1.028,.416],
                      [x*1.029,waist-.289],[x*1.036,waist-.184],
                      [x*1.072,waist-.143],[x*1.127,waist-.108],
                      [x*1.193,waist-.047],[x*1.209,waist]];
          for(let k=1;k<seam.length;k++)
             f.rod(marker(...seam[k-1],.005),marker(...seam[k],.005),.0035,gap,4);
       }
       if(van)arcStrip(q,w*.743,waist-.09,.037,.009,black);
       // Two rolled highlights with a shadow line under the latch.
       arcStrip(q,.266,.56,.019,.019,shade(paint,.563),alloy,.002);
       arcStrip(q,.171,.568,.013,.024,shade(rim,.941),alloy,.001);
    }else{
       const top=band+.051;
       // Formed grille around the registration plate. Curve the lower
       // corners inward. Each blade follows both the hood and the opening.
       const y0=van?.316:wagon?.342:.315,cy=(top+y0)*.5,ry=(top-y0)*.5;
       const lip=van?.194:wagon?.247:taxi?.384:.292;
       const radius=(t)=>(van?.426:.459)*(1+(wagon?-.122:van?.044:.115)*t)*Math.pow(Math.max(0,1-t*t),lip);
       const center=t=>cy+ry*t;
       const x=(a,t)=>a*radius(t);
       const surround=t=>{
          const a=t*TAU,v=Math.sin(a);
          return marker(Math.sign(Math.cos(a))*radius(v),center(v),.028);
       };
       // Subdivide in Y so the bumper never shows through the charcoal mesh.
       surface(10,16,(u,v)=>{
          const t=v*2-1;return marker(x(u*2-1,t),center(t),.013);
       },'#141923',true,alloy);
       bead(48,surround,[0,0,1],.0106,van?'#838d94':'#c4d1d4',alloy,6);
       const blade=(t,u,high)=>{
          const lateral=2*u-1,s=t+.036*lateral*lateral;
          return marker(x(lateral,s)*.968,center(s)+high,.027+.006*(1-lateral*lateral));
       };
       for(let k=0;k<8;k++){
          const t=(k-3.5)*.233;
          // The bright front edge rises at the ends and the underside
          // falls back to the matte core.
          surface(10,1,(u,v)=>{
             const point=blade(t,u,.017*(v-.5));point[2]-=.011*(1-v);return point;
          },'#2f393e',true,alloy);
          surface(10,1,(u,v)=>blade(t,u,.008+.005*v),k%2?'#84949b':'#606c71',true,alloy);
       }
       for(const side of [-1,1]){
          const base=w-.242;
          const low=(u,v,offset)=>{
             const t=2*u-1,span=.059*Math.sqrt(Math.max(0,1-t*t));
             return marker(side*(base+.127*t),.389+.025*t+span*(v*2-1),offset);
          };
          surface(12,4,(u,v)=>low(u,v,.022),black,side>0,alloy);
          surface(12,2,(u,v)=>low(.063+.83*u,.41+v*.22,.03),silver,side>0,lampGlass);
          bead(9,u=>low(.087+.779*u,.378,.031),[0,0,1],.0055,trim,alloy,4);
       }
    }
    // Plates fit a small plinth whose centre touches the high point of
    // the curved boot or radiator. Keep both face normals outward.
    const mid=.476,offset=marker(0,mid,rear?.019:.047)[2];
    const plate=f.child(0,mid,offset,q===1?0:PI);
    plate.box(0,0,-.018,.387,.191,.051,black);
    plate.face(0,0,.011,.343,.164,WHITE,'motorPlate'+code);
    for(const side of [-1,1]){
       plate.box(side*.15,.072,.014,.012,.008,.009,rim);
       const j=side;
       const left=w-(van?.47:.513),right=w-.052;
       const lamps=rear?[
          [0,-.025,.031],[.165,-.077,.058],[.585,-.079,.071],
          [.774,-.054,.074],[.944,-.033,.085],[1,-.012,.081]
       ]:[
          [0,.009,.041],[.234,-.045,.063],[.602,-.042,.071],
          [.77,-.004,.096],[.886,.005,.114],[1,.053,.106]
       ];
       const path=(bandMin,bandMax,d,from=0,to=1)=>{
          const result=[];
          for(const [s,base,height]of lamps){
             if(s>=from&&s<=to)result.push([j*mix(left,right,s),band+mix(base,height,bandMin),band+mix(base,height,bandMax),d]);
          }
          return result;
       };
       applique(q,path(-.065,1.084,.014),black);
       applique(q,path(.01,.973,.022),rear?red:'#353e4c',lampGlass);
       applique(q,path(.64,.907,.026),rear?redLens:frontLamp,lampGlass);
       if(rear){
          applique(q,path(.16,.458,.026,.16,.63),'#d6c8ab',lampGlass);
          applique(q,path(.13,.38,.03,.58,.91),redLens,lampGlass);
          applique(q,path(.223,.539,.029,.77),amber,lampGlass);
       }else{
          applique(q,path(.114,.184,.027,.23,.78),silver,lampGlass);
          applique(q,path(.232,.61,.033,.77),amber,lampGlass);
          // Projector optics inset in a smoked bowl. A soft centre,
          // a pair of silver baffles and an unsaturated ring of LEDs.
          for(let l=0;l<2;l++){
             const cx=j*(left+(l===0?.143:.245)),cy=band+(l===0?-.002:.005);
             const radius=l===0?.039:.032;
             const rings=[[1,0,'#242732'],[.878,.004,'#d2d9df'],[.772,.007,'#81898f'],
                [.672,.009,'#252733'],[.57,.011,'#45596b'],[ .42,.014,[.168,.312,.47]],[.008,.017,[1.47,1.39,1.36]]];
             const start=b.p.length/3;
             for(let a=0;a<rings.length;a++){
                const [r,d,tone]=rings[a];
                for(let k=0;k<12;k++){
                   const xx=Math.cos(k*PI/6),yy=Math.sin(k*PI/6);
                   const p=marker(cx+radius*r*xx,cy+radius*r*yy,.032+d);
                   b.vertex(p,[xx*r*.62,yy*r*.62,Math.sqrt(1-r*r*.3844)],color3(tone),a===1?alloy:lampGlass,.975,.842+.147*yy);
                   if(a){
                      const i=start+12*a+k,z=start+12*a+(k+1)%12;
                      b.i.push(i-12,z-12,i,i,z-12,z);
                   }
                }
             }
          }
          for(let n=0;n<4;n++){
             const u=j*(left+.307+.011*n);
             applique(q,[[u,band+.008+n*.005,band+.078,.032],[u+.006*j,band+.01+n*.005,band+.077,.032]],n%2?amber:rim,lampGlass);
          }

       }
       const tail=path(.334,.857,.017).at(-1);
       // Follow the rolled corner through to the side of the wing.
       // A single quad leaves a little triangle of lamp above the paint.
       const run=(t,h)=>{
          const y=mix(tail[1]+t*.009,tail[2]-t*.016,h);
          let i=1;while(i<hull.length-1&&hull[i][0]<y)i++;
          const a=hull[i-1],c=hull[i];
          const width=mix(a[1],c[1],clamp((y-a[0])/(c[0]-a[0])));
          const r=Math.sin(Math.min(t*1.7,1)*PI*.5);
          const p=marker(mix(tail[0],j*(width-.0001),r),y,.015);
          const z=clamp((t-.58)/.42);
          p[0]-=j*z*.005;
          p[2]=mix(p[2],q*(len-.34-h*.041),z);
          return p;
       };
       for(let i=0;i<6;i++){
          const a=i/6,c=(i+1)/6;
          const strip=[run(a,0),run(c,0),run(c,1),run(a,1)];
          if(side*q===-1)strip.reverse();
          b.quad(...strip,rear?red:shade(amber,.746),[lampGlass,.975,lampGlass,.975]);
       }
    }
 }
 if(taxi){
    // A lit cab sign with a curved ivory cap, ceramic endplates and two
    // separate rubber feet. The brass lip follows the rolled top edge.
    const x0=.255,base=cap+.052;
    const front=(s,u,v)=>{
       const x=2*u-1;
       return [x*(x0-.017*v**3),base+.137*v+.008*bow(u)*v,
          -.293+s*(.115-.061*v+.012*bow(v)+.016*bow(u))];
    };
    for(const sign of [-1,1]){
       const end=u=>front(sign,u,1);
       surface(7,4,(u,v)=>front(sign,u,v),'#ffeeb6',sign<0,lampGlass);
       bead(6,end,UP,.006,'#e8c179',alloy,5);
       bead(8,u=>front(sign,u,0),[0,0,sign],.018,trim,lacquer,6);
       const tile=b.a.boxes.taxi;
       for(let j=0;j<5;j++)for(let i=0;i<8;i++){
          const lo=i/8,hi=lo+.125;
          const label=(u,v)=>{
             const point=front(sign,.039+.922*u,.05+.896*(j+v)/5);
             point[2]+=.003*sign;return point;
          };
          const part=[label(lo,0),label(hi,0),label(hi,1),label(lo,1)];
          if(sign<0)part.splice(0,4,part[1],part[0],part[3],part[2]);
          const start=sign>0?lo:1-lo,stop=sign>0?hi:1-hi;
          b.quad(...part,[1.085,1.073,1.053],[mix(tile[0],tile[2],start),mix(tile[1],tile[3],j/5),mix(tile[0],tile[2],stop),mix(tile[1],tile[3],(j+1)/5)]);
       }
       surface(3,5,(u,v)=>ramp(front(-1,sign===1?1:0,v),front(1,sign===1?1:0,v),u),'#f9e1a2',sign>0);
       f.box(.185*sign,base-.019,-.293,.039,.049,.234,trim);
    }
    surface(8,3,(u,v)=>{
       const p=ramp(front(-1,u,1),front(1,u,1),v);
       p[1]+=.011*bow(v);return p;
    },'#f9eaba',true);
    f.box(0,base-.011,-.293,.508,.031,.227,trim);
 }
 if(wagon)for(let sign of [-1,1]){
    const rack=u=>{
       const p=roof(.5+sign*.414,mix(.091,.934,u));
       p[1]+=.064-.053*(1-smooth(Math.min(u,1-u)*8));
       return p;
    };
    bead(11,rack,[0,1,0],.023,rim,alloy);
    for(const u of [.045,.524,.955]){
       const [x,y,z]=rack(u);
       f.box(x,y-.038,z,.059,.081,.097,dark);
    }
 }

 return b.geometry();
}
