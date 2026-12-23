// The rooms sit several metres behind the virtual sash. The left half
// of the atlas is a collection of rear walls. The right half carries
// foreground curtains and blinds. A window varies both independently.
const roomCount=4,roomSize=256;
const roomSheet=canvasTex(roomSize*roomCount*2,roomSize*roomCount*2,(g,W,H)=>{
 for(let i=0;i<16;i++)displayRoom(g,i);
 g.translate(0,H*.5);
 for(let j=0;j<16;j++){
   const r=rand(7084057+j*8254),x=j%4*256,y=Math.floor(j/4)*256;
   const warm=j%4===0||j===6;
   g.save();g.translate(x,y);g.beginPath();g.rect(0,0,256,256);g.clip();
   const top=warm?'#643d29':choose(r,['#2f3e48','#323238','#25282d','#363b43']);
   const paper=warm?'#bd8154':choose(r,['#657080','#586473','#594d45','#767474','#434a59']);
   fillRect(g,fade(g,0,0,0,256,top,paper,paper,'#211f24'),0,0,256,256);
   const wood=warm?'#593520':'#2d2c30';
   fillRect(g,wood,0,0,256,11);
   fillRect(g,warm?'#e5b786':'#74777d',0,11,256,3);
   fillRect(g,wood,0,226,256,30);
   for(let i=0;i<3;i++)traceLine(g,'#221e2552',0,236+6*i,256,236+6*i,1.3);
   const light=(x,y,d,c)=>{
      const a=g.createRadialGradient(x,y,d*.07,x,y,d);
      a.addColorStop(0,c);a.addColorStop(1,'#ffb66800');
      fillRect(g,a,x-d,y-d,d*2,d*2);
   };
   const pick=j%3;
   if(pick===1||j===6){
      // Backlit rows of books, with the top two shelves left partly open.
      const l=-17+Math.floor(r()*32);
      fillRect(g,'#1c1f23',l,23,116,215);
      for(let i=0;i<6;i++){
         const y=53+i*32;
         fillRect(g,wood,l,y,116,5);
         fillRect(g,'#ffffff40',l,y,116,1.44);
         for(let x=3;x<(i<2?60:106);x+=5+r()*5){
            const h=16+r()*14;
            fillRect(g,choose(r,['#834233','#585054','#6b7163','#af906b','#403637']),x+l,y-h,5+r()*3,h);
            fillRect(g,'#fffbe24a',x+l,y-6,6,1);
         }
      }
      if(warm)light(l+60,124,116,'#ffb66069');
   }else{
      const bx=pick===2?104:36,by=48+r()*19;
      fillRect(g,'#33261f',bx+4,by+7,77,63);
      fillRect(g,warm?'#cfaa75':'#938a79',bx,by,77,63);
      fillRect(g,'#4b4641',bx+4,by+4,69,55);
      fillRect(g,'#87949a',bx+8,by+8,61,46);
      g.beginPath();g.moveTo(bx+8,by+46);g.lineTo(bx+29,by+25);g.lineTo(bx+69,by+48);g.lineTo(bx+69,by+54);g.lineTo(bx+8,by+54);g.fillStyle='#404b44';g.fill();
      fillRect(g,'#677570',bx+8,by+46,61,8);
      if(pick===2){
          fillRect(g,wood,-5,164,201,50);fillRect(g,'#2a2525',-5,209,199,23);
          fillRect(g,choose(r,['#694845','#78644e','#4a5a5e']),0,159,194,41);
          for(let k=0;k<3;k++){
             fillRect(g,'#494850',8+61*k,148,57,43);
             fillRect(g,choose(r,['#786653','#64606a','#405055']),8+61*k,147,53,39);
          }
       }
   }
   const desk=(j%2?99:-6);
   fillRect(g,wood,desk,172,174,12);
   fillRect(g,'#48413b',desk+6,184,14,51);
   if(warm){
      const a=desk+68,b=126+r()*7;
      light(a,b,125,'#ffc378d8');
      fillRect(g,wood,a-3,b+5,6,171-b);
      fillRect(g,'#29242a',a-17,169,34,3);
      g.fillStyle=fade(g,a-26,0,a+26,0,'#e2a364','#fff7c3','#e19d5f');
      g.beginPath();g.moveTo(a-16,b-15);g.lineTo(a+16,b-15);g.lineTo(a+25,b+12);g.lineTo(a-25,b+12);g.fill();
      light(a,b+6,42,'#fff4ca8b');
   }else{
      const ax=desk+42;
      fillRect(g,'#302d30',ax-13,145,25,27);
      for(let k=0;k<23;k++){
         const a=(r()-.5)*1.8,length=24+36*r(),ex=ax+Math.sin(a)*length,ey=148-Math.cos(a)*length;
         traceLine(g,'#343327',ax,151,ex,ey,1.45);
         g.beginPath();g.ellipse(ex,ey,6,14,a,0,TAU);g.fillStyle=choose(r,['#2c4036','#263e30','#384337','#444537']);g.fill();
      }
   }
   fillRect(g,fade(g,0,0,256,0,'#07121b82','#060c1810','#060c1810','#07121b96'),0,0,256,256);
   noiseInk(g,256,256,r,.056,.086);g.restore();

   g.save();g.translate(x+W*.5,y);g.beginPath();g.rect(0,0,256,256);g.clip();
   const fabric=choose(r,['#bab09b','#afa798','#a7a19a','#ada297','#989fa3']);
   const drapes=j%4;
   if(drapes===0||drapes===3){
      for(const q of [-1,1]){
         const w=24+r()*44;
         const l=q<0?0:256-w;
         for(let i=0;i<w;i++){
            g.globalAlpha=.807;
            fillRect(g,fabric,l+i,-3,1,263);
            const n=Math.sin(i*.35)+Math.sin(i*.557)*.56;
            g.globalAlpha=.362-.177*n;
            fillRect(g,'#1a1922',l+i,-3,1,263);
         }
      }
      g.globalAlpha=1;
   }
   if(drapes!==0){
      const h=j===9?249:j===3?32:25+r()*139;
      fillRect(g,fabric,0,-1,256,h+1);
      for(let k=0;k<h-1&&j%3!==0;k+=5.24){
         fillRect(g,'#352f3272',0,k,256,2.4);fillRect(g,'#f7ece04d',0,k+2.4,256,.89);
      }
      if(j%3!==0)for(const x of [31,220])fillRect(g,'#4c484447',x,0,1.08,h);
      fillRect(g,'#716962',0,h-1,256,4);
      fillRect(g,'#dcd6c9',0,h,256,1.6);
      fillRect(g,fade(g,0,0,0,h,'#1d1b2289','#1d1b2211','#1d1b2200'),0,0,256,h);
      traceLine(g,'#9c958c',210,h,210,h+29,1.1);fillRect(g,'#696059',208,h+28,3,7);
   }
   g.restore();
 }
});

// A line through the frame hits either the painted wall, a return or
// the ceiling. Window furnishings sit just behind the meeting rail.
const roomGlass=new THREE.MeshStandardMaterial({roughness:.186,metalness:.12,
  color:'#18222a',emissiveMap:roomSheet,emissive:'#ffffff'});
roomGlass.name='Sash glass';
roomGlass.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
   vec2 boxUV=vEmissiveMapUv*vec2(4.,8.);
   vec2 tile=floor(boxUV),q=fract(boxUV);
   float shop=step(4.,tile.y);
   vec3 N=inverseTransformDirection(normal,viewMatrix);
   vec3 ray=inverseTransformDirection(-vViewPosition,viewMatrix);
   float head=max(.064,-dot(ray,N));
   vec2 d=vec2(dot(ray,vec3(N.z,0.,-N.x))*1.26,ray.y)*.915/head;
   d*=1.-.64*shop;
   vec2 offset=mix(.158+.684*q,.062+.876*q,shop);
   vec2 end=mix(offset,1.-offset,step(vec2(0.),d))/max(abs(d),vec2(.0001));
   float depth=min(1.,min(end.x,end.y));
   vec2 scaleRoom=vec2(.125);
   vec2 hit=clamp(offset+d*depth,.018,.982);
   vec3 paint=texture2D(emissiveMap,(tile+hit)*scaleRoom).rgb;
   vec2 drapeID=mod(tile+vec2(3.,1.)+tile.yx*2.,4.);
   drapeID=mix(drapeID,tile,shop);
   vec4 drape=texture2D(emissiveMap,(drapeID+clamp(q+(.034+.164*shop)*d,.026,.974))*scaleRoom+vec2(.5,0.));
   float cornerLight=smoothstep(.013,.155,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));
   vec3 sidePaint=mix(vec3(.034,.041,.059),vec3(.132,.084,.048),1.-step(.5,tile.x));
   vec3 inside=mix(sidePaint*(.52+.48*depth)+paint*.105,paint,smoothstep(.74,1.,depth));
   // Broad reflections of the facing street continue over adjacent
   // panes. Soften the shadow of each window into the distant haze.
   vec3 P=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
   vec3 opposite=P+ray*(17.4/head);
   vec2 pane=abs(fract(vec2(dot(opposite,vec3(N.z,0.,-N.x))/2.765,opposite.y/3.329))-.5);
   float lit=smoothstep(.207,.387,max(pane.x,pane.y));
   float level=smoothstep(.421,.491,pane.y)*.4;
   float weight=(1.-smoothstep(17.,64.,length(vViewPosition)))*smoothstep(.16,.6,head);
   vec3 sheen=mix(vec3(.019,.028,.043),vec3(.062,.064,.071),mix(.31,lit+level,weight));
   totalEmissiveRadiance=mix(inside*(.681+shop*.216),drape.rgb*(.456+.435*shop),drape.a)
      *(.522+.478*cornerLight)*mix(.276+.724*smoothstep(.10,.78,head), .41+.59*smoothstep(.04,.69,head),shop);
   totalEmissiveRadiance+=sheen*(.321+.204*shop)*(.47+.53*cornerLight);

 `);
};
function sash(f,x,y,z,w,h,trim,salt,style=0){
 const g=f.child(x,y,z),b=f.b.rooms??=new Batch();
 const a=w*.5,c=h*.5;
 const fg=style===2?deepIron:trim;
 const edge=shade(fg,.43),lip=shade(fg,.75);
 const X=a-.058,Y=c-.063,depth=style===1?.098:.081;
 const idx=(Math.floor(g.origin[0]*13+g.origin[2]*19+g.origin[1]*17)+salt*41)&15;
 const u=idx%4,v=idx>>2;
 const uv=[(u+.004)*.25,(v+.004)*.125,(u+.996)*.25,(v+.996)*.125];
 b.quad(g.at(-X,-Y),g.at(X,-Y),g.at(X,Y),g.at(-X,Y),WHITE,uv,null,[-f.rz,0,f.rx]);
 // Each return includes the putty bevel. Corner occlusion is baked into
 // the reveal rather than a stripe over the front of the wall.
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
 for(let i=0;i<4;i++){
   const [l,t]=corners[i],[r,k]=corners[(i+1)%4];
   const L=g.at(l*(X+.017),t*(Y+.017),depth),R=g.at(r*(X+.017),k*(Y+.017),depth);
   g.b.quad(g.at(l*X,t*Y),g.at(r*X,k*Y),R,L,lip,'blank',[.5,.5,1,1]);
   const A=g.at(l*a,t*c,depth+.004),B=g.at(r*a,k*c,depth+.004);
   g.b.quad(L,R,B,A,fg);
   g.b.quad(A,B,g.at(r*a,k*c,-.009),g.at(l*a,t*c,-.009),lip,'blank',[1,1,.54,.54]);
 }
 const yBar=style===2?Y*.51:style===1?Y*.32:Y*(salt%5===3?.39:.056);
 g.face(0,yBar-.028,.013,w-.103,.085,edge);
 g.face(0,yBar,.041,w-.104,.054,fg);
 if(w>1.41||style===1&&w>1.07){
    const count=w>2.015?2:1;
    for(let j=1;j<=count;j++){
       const px=X*(2*j/(count+1)-1);
       g.face(px,0,.025,.069,h-.111,lip);
       g.face(px,0,.053,.046,h-.111,fg);
    }
 }
 if(style===1&&w>.66){
    for(let sign of [-1,1])g.face(sign*X*.61,(Y+yBar)*.5,.036,.022,Y-yBar,fg);
 }
}

// Painted four-panel front doors with a divided upper light, an inset
// letter chute and a cast brass strike. The trim outside belongs to the
// porch, so a cross-street door can reuse the joinery on a smaller lot.
function entrance(f,x,y,z,w,h,i){
 const g=f.child(x,y,z),type=i&3;
 const paint=['#204f4e','#6d3035','#51413b','#3e5163'][type];
 const outside=shade(paint,.51),edge=shade(paint,1.64);
 g.face(0,0,-.002,w,h,'#251d1d');
 g.face(0,0,0,w-.047,h-.026,paint,'blank',[.924,.883,.721,.547]);
 const lit=w*.755,height=h*.421;
 sash(g,0,h*.221,.008,lit,height,paint,i,0);
 for(const k of [-1,1]){
    g.face(k*lit*.153,h*.221,.058,.032,height-.102,paint);
    const off=k*w*.184,a=w*.292,b=h*.306;
    const floor=-h*.263;
    g.face(off,floor,.002,a+.027,b+.028,outside);
    g.face(off,floor-.01,.009,a,b,edge,'blank',[1,.916,.67,.49]);
    g.face(off,floor,.016,a-.018,b-.045,outside);
    g.face(off,floor-.013,.023,a-.066,b-.084,paint,'blank',[.832,.832,1,1]);
 }
 // Hand the door away from the projecting bay. The outer stile
 // stays reachable on the small return walls beside corner lots.
 const keyZ=.046,keyX=w*.376*(type===0||type===2?-1:1);
 g.face(keyX,-h*.071,keyZ,.049,.211,'#ab804c');
 g.face(0,-h*.051,.021,.333,.069,'#483323');
 g.face(0,-h*.044,.036,.326,.055,'#b78649','blank',[.812,.747,1.29,1.34]);
 g.face(0,-h*.056,.041,.297,.011,'#392422');
 g.face(0,-h*.453,.021,w-.119,.103,'#99764a','blank',[.351,.382,.87,1.29]);
 g.rod([keyX,-h*.059,.025],[keyX,-h*.059,.111],.017,'#806145',6,.03);
 g.rod([keyX,-h*.059,.111],[keyX,-h*.059,.148],.044,'#dec180',8,.032,true);
}
