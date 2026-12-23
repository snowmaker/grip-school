const roadside=new THREE.Group();
scene.add(roadside);
const bands=[],screenSigns=[],temporary=[],movements=[],humans=[];
let activeStreet=null,currentStop=null,lastStreet='';
function skyForPhone(){
 const map=new THREE.Texture(images.bay);
 map.colorSpace=THREE.SRGBColorSpace;map.needsUpdate=true;
 const sky=new THREE.ShaderMaterial({
    uniforms:{photo:{value:map},slope:{value:0},tv:{value:new THREE.Vector2()},cool:{value:0},bay:{value:0}},
    vertexShader:`varying vec2 p; void main(){
        p=position.xy;
        gl_Position=vec4(p,1.0,1.0);
    }`,
    fragmentShader:`
      varying vec2 p;
      uniform float slope,cool,bay;
      uniform sampler2D photo;
      uniform vec2 tv;
      void main(){
        vec2 ray=p*tv;
        float angle=atan(ray.y)+slope;
        vec2 t=vec2(.509+ray.x*.618,.517+angle*1.912);
        vec3 view=texture2D(photo,clamp(t,vec2(.003),vec2(.997))).rgb;
        float open=1.-smoothstep(.37,.495,abs(t.x-.5));
        vec3 sky=mix(vec3(1.,.724,.435),vec3(.29,.555,.76),smoothstep(.04,.58,angle));
        vec3 colour=mix(sky,view,open*smoothstep(.004,.076,t.y)*(1.-smoothstep(.87,1.02,t.y))*mix(smoothstep(.52,.64,t.y),1.,bay));
        colour=mix(colour,vec3(.515,.595,.641),cool*.95);
        gl_FragColor=vec4(colour,1.);
        #include <colorspace_fragment>
      }`,
    // The sky plane is at the far clip. Draw it after the solid street
    // so covered pixels can skip the panorama and colour calculations.
    depthTest:true,depthWrite:false
 });
 backdrop=new THREE.Mesh(new THREE.PlaneGeometry(2,2),sky);
 backdrop.frustumCulled=false;backdrop.renderOrder=999;
 scene.add(backdrop);
}
function nameTile(name){
 const id='road-'+name;
 if(ART.boxes[id])return id;
 return ART.add(id,3,1,(g,w,h)=>{
    fillRect(g,'#174635',0,0,w,h);
    outline(g,'#fffbec',3,3,w-6,h-6,2);
    ink(g,'#fff9e6',name,w*.476,h*.547,34,w-36,'bold','Arial,sans-serif');
    ink(g,'#fff9e6',name==='Broadway'?'':'ST',w-16,19,13,18,'bold','Arial,sans-serif');
 });
}
function addCards(batch,place,index,w,h,lit=1){
 const px=1/1536,py=1/768;
 const uv=index<12?[index/12+px,py,(index+1)/12-px,218*py]:[(index-12)*.25+px,228*py,(index-11)*.25-px,644*py];
 place.face(0,h*.5,0,w,h,shade(WHITE,lit),uv);
}
function lineLighting(s,side=0){
 if(weather==='fog')return .765;
 const r=s+side*3.4;
 const k=clamp(.48+Math.sin(r*.147)*.86+Math.cos(r*.233)*.43+.25*Math.sin(r*.785));
 return mix(.44,1.47,k);
}
function streetPath(batch,s1,s2,dest){
 const seg=s1>dest+66?4:1.5;
 const point=(s,o,h=0)=>offsetPoint(s,o,h);
 for(let s=s1;s<s2-.0001;s+=seg){
    const t=Math.min(s+seg,s2),mid=(s+t)/2,p=P(mid);
    const [l,r]=widths(mid);
    const cross=NODES.find(n=>Math.abs(mid-n.s)<(n.name==='Broadway'?9:6.3));
    const wet=weather==='fog';
    const line=(u0,u1,v0,v1,h,col,src='blank',sh=null)=>{
      batch.quad(point(s,u0,h),point(s,u1,h),point(t,v1,h),point(t,v0,h),col,src,sh);
    };
    const along=(a,b,h,c,m,sh)=>line(a,b,a,b,h,c,m,sh);
    const [a,b,c,d]=[lineLighting(s,-.6),lineLighting(s,.8),lineLighting(t,.8),lineLighting(t,-.6)];
    const tile=name=>{
      const [x,y,x1,y1]=ART.boxes[name];
      return [x,mix(y,y1,((s-s1)/seg%4)/4),x1,mix(y,y1,((s-s1)/seg%4+1)/4)];
    };
    const surface=wet?'#acbbc5':'#f5f1f8';
    along(l-3.1,r+3.1,-.204,'#554f4a');
    along(l-.12,r+.12,.001,surface,tile('street'),[a*.81,b*.77,c*.77,d*.81]);
    if(cross&&cross.name!=='Jackson'&&cross.name!=='Hyde'){
       for(const q of [-1,1]){
          const e=q<0?l:r;
          for(let j=0;j<6;j++){
             const inside=e+q*(j*9),outside=e+q*(j*9+9);
             const surf=(st,x)=>{
                const u=point(st,x,-.02);
                u[1]=Math.min(u[1]+1.2,lotHeight(u[0],u[2]))-.024;return u;
             };
             batch.quad(surf(s,inside),surf(s,outside),surf(t,outside),surf(t,inside),surface,tile('street'),[a,b,c,d]);
          }
       }
    }else{
       for(const q of [-1,1]){
          const e=q<0?l:r;
          const y=q<0?a:b,z=q<0?d:c;
          const kerb=(u,h)=>point(u,e,h);
          along(e,e+.224*q,.169,'#d1c8b8','blank',[y,y,z,z]);
          batch.quad(kerb(s,-.36),kerb(t,-.36),kerb(t,.169),kerb(s,.169),'#998f82','blank',[.39,.45,.86,.93]);
          along(e+q*.21,e+q*4.55,.166,WHITE,tile('pavement'),[y,.5*y,.5*z,z]);
          along(e-q*.57,e,.007,wet?'#616471':'#675e53',tile('pavement'),[.58,.31,.36,.57]);
          along(e-q*.157,e,.016,'#a34432');
       }
    }
    // Two rail heads with light catching one shoulder, and a black slot
    // with a pair of bright steel lips in the middle. No centre line.
    function rails(u,v,main){
       if(u==null||v==null||!main&&Math.max(Math.abs(u),Math.abs(v))<.031)return;
       const below=main?0:.0015;
       function strip(x,w,h,c,m='blank',sh){
          line(u+x-w*.5,u+x+w*.5,v+x-w*.5,v+x+w*.5,h-below,c,m,sh);
       }
       const close=mid<dest+42;
       for(let j of [-.535,.535,0]){
          if(close){
             strip(j,j?.188:.23,.011,'#554941','blank',[a,b,c,d]);
             strip(j,.126,.016,'#29252a');
             strip(j-.063,.018,.021,'#939597');
             strip(j+.068,.017,.023,'#968b81');
          }else strip(j,.237,.016,'#2c2c32');
          if(j)strip(j-.01,.068,.029,wet?'#eaf4ff':'#f7f0df','metal',[1+a,1+b,1+c,1+d]);
          else strip(0,.081,.032,'#141719');
       }
    }
    rails(0,0,true);
    rails(otherSlot(s),otherSlot(t),false);
    if(mid>ST.Jackson+7&&mid<ST.Mason-7)rails(jacksonSlot(s),jacksonSlot(t),false);
    if(Math.abs(mid-ST.California)<7.5){
       along(l,r,.003,'#948777',tile('pavement'),[a,b,c,d]);
    }
 }
}
function lampAt(b,station,x,side,sign=null){
 const f=routeFrame(b,station,x,.16);
 const pole='#425055';
 f.rod([0,0,0],[0,5.95,0],.082,pole,5,.044);
 f.rod([0,0,0],[0,.996,0],.144,'#3e4542',6,.094);
 f.rod([0,5.71,0],[-side*1.38,6.11,0],.049,pole,4,.038);
 f.box(-side*1.46,6.093,0,.665,.114,.301,pole);
 f.face(-side*1.46,6.022,.157,.47,.057,'#fff2b4');
 if(sign){
    f.face(-side*.7,3.14,.098,1.844,.485,WHITE,nameTile(sign));
    f.face(-side*.69,3.448,.09,1.226,.242,WHITE,station>ST.Hyde?'call3':'call4');
 }
}
// The curved track bed leaves the straight continuation of Powell
// outside its sweep. Carry pavement beneath the lots on that corner.
function powellApron(batch){
 const corner=P(ST.Jackson);
 const floor=(x,z)=>{
    const rail=P(nearestStation(x,z));
    const edge=Math.hypot(x-rail.x,z-rail.z);
    const wide=clamp(lotHeight(x,z),corner.y-.8-.084*edge,corner.y+.045*edge);
    return [x,mix(rail.y-.53,wide-.26,smooth((edge-8)/13)),z];
 };
 for(let i=-11;i<=14;i++)for(let z=-1206;z>-1320;z-=4){
    const x1=-10+i*3.5,x2=x1+3.5,road=i>=0&&i<3;
    const k=road?.56:.74;
    batch.quad(floor(x1,z),floor(x2,z),floor(x2,z-4),floor(x1,z-4),
        road?'#ada7a1':'#bfaa95',road?'street':'pavement',[k,k,k*.91,k*.91]);
 }
}
function boulevard(batch,s1,s2){
 for(const n of NODES){
    const s=n.s;
    if(s<s1||s>=s2||s<4)continue;
    const [l,r]=widths(s);
    if(n.name==='Jackson')powellApron(batch);
    for(let dir of [-1,1]){
       const {z,length}=walkSpec(n,-dir),front=s+dir*z;
       if(n.name==='Jackson'||n.name==='Hyde')continue;
       for(let u=l+.47;u<r-.3;u+=.767){
          if(Math.abs(u)<.597)continue;
          const f=routeFrame(batch,front,u,.026);
          f.top(0,0,0,.446,length,'#ded8c2');
       }
    }
    lampAt(batch,s-7.7,r+.68,1,n.name);
    lampAt(batch,s+7.65,l-.73,-1);
    if(n.s===ST.California){
       for(const k of [-2,1.72]){
          const f=routeFrame(batch,s,0,0);
          for(let d of [-.53,0,.53]){
             f.top(0,.04,k+d,65,.164,'#302d30');
             if(d)f.top(0,.05,k+d,65,.079,WHITE,'metal');
          }
       }
    }
 }
}
function canopyShadow(b,s,o,h,index){
 const pts=(u,k)=>offsetPoint(s+u*h*.649+(k-.5)*h*.462,o+(k-.5)*h*.573+u*h*1.04,.044);
 const count=8;
 for(let j=0;j<count;j++){
    const u=j/count,v=(j+1)/count;
    b.quad(pts(u,0),pts(u,1),pts(v,1),pts(v,0),WHITE,
       [index*.25+.001,(228+416*u)/768,(index+1)*.25-.001,(228+416*v)/768]);
 }
}
function greenLine(batch,leaves,shadeBatch,shadows,s1,s2,detail,limited){
 const randAt=rand(496293+Math.round(s1));
 for(let i=0;i<2;i++){
   const q=i===0?-1:1;
   for(let s=s1+6+randAt()*3;s<s2;s+=11+randAt()*9){
      if(NODES.some(n=>Math.abs(n.s-s)<10.8))continue;
      if(s>=ST.Lombard-24&&s<ST.Lombard+31&&i===1)continue;
      const o=widths(s)[i]+q*(.99+randAt()*.69);
      const h=(s<ST.Geary?.774:.98)*(8.1+randAt()*6.05);
      const which=randAt()<.45?2:randAt()<.25?3:randAt()<.12?1:0;
      const loc=routeFrame(leaves,s,o,.119,(randAt()-.5)*.69);
      addCards(leaves,loc,which+12,h*.83,h,1.12);
      if(detail&&which!==1){
         const more=loc.child(0,0,.02,(q<0?1:-1)*1.4);
         addCards(leaves,more,12+which,h*.76,h*.97,.93);
      }
      if(!limited){
         const tree=routeFrame(batch,s,o,.15);
         tree.top(0,.041,0,1.124,1.264,'#675344');
         tree.rod([0,0,0],[0,h*.33,0],.142,'#5d4838',5,.088);
         const line=routeFrame(shadeBatch,s,o,.208);
         line.top(0,0,0,1.57,1.09,'#2d2730');
      }
      if(!limited&&weather!=='fog'&&q===-1)canopyShadow(shadows,s,o,h,which);
   }
 }
 if(!limited)for(let u=s1+18;u<s2;u+=36){
    if(NODES.some(n=>Math.abs(n.s-u)<11))continue;
    const [l,r]=widths(u);
    for(let q of [-1,1]){
       const x=q<0?l-.5:r+.53;
       if(q>0)lampAt(batch,u,x,q);
       else batch.rod(offsetPoint(u,x,.155),offsetPoint(u,x,6.927),.052,'#665d55',4,.037);
    }
    batch.rod(offsetPoint(u,l-.5,6.75),offsetPoint(u,r+.58,5.7),.033,'#786e69',4);
 }
}
function makeStretch(s1,s2,limit){
 const slab=new THREE.Group();
 const b=new StreetBatch(),foliage=new Batch(),shadows=new Batch(),crown=new Batch();
 const detail=s1<limit,limited=s1>limit+56;
 blockLotsFor(b,s1,s2,L.start,limit);
 streetPath(b,s1,s2,limit);
 boulevard(b,s1,s2);
 greenLine(b,foliage,shadows,crown,s1,s2,detail,limited);
 if(!limited)parkStreet(b,foliage,s1,s2,detail);
 b.deliver(slab);
 foliage.mesh(slab,leafPaint,false,false);
 shadows.mesh(slab,penumbra,false,false);
 crown.mesh(slab,canopyShade,false,false);
 roadside.add(slab);bands.push({s1,s2,slab});
}
