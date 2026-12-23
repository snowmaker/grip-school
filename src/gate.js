// WebGPU also asks line shaders for a view normal when compiling the
// post-processing outputs. Give each segment a stable perpendicular
// shared by its ends, including the vertical stays.
function wireGeometry(points){
 const geometry=new THREE.BufferGeometry();
 const normal=new Float32Array(points.length);
 for(let i=0;i<points.length;i+=6){
    const u=points[i+3]-points[i],w=points[i+5]-points[i+2];
    const n=Math.hypot(u,w);
    const a=n<1e-7?1:w/n,b=n<1e-7?0:-u/n;
    normal[i]=normal[i+3]=a;normal[i+2]=normal[i+5]=b;
 }
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
 geometry.setAttribute('normal',new THREE.BufferAttribute(normal,3));
 return geometry;
}
// Map coordinates are metres in the Powell frame. The tower sections
// use centimetre-quantised OSM polygons, preserving the Art Deco steps
// visible edge-on from San Francisco. Local +z points toward the Presidio.
const spanSteel=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false});
const strait=BAYDATA.gate;
const mainSpan=Math.hypot(...strait.north.map((x,i)=>x-strait.south[i]));
const sideSpan=342.9;
function atGoldenGate(b){
 const [ax,az]=strait.south,[bx,bz]=strait.north;
 return new Frame(b,[ax,0,az],(az-bz)/mainSpan,(bx-ax)/mainSpan);
}
const roadwayY=z=>75.21-3.26*((z+.5*mainSpan)/(.5*mainSpan))**2;
function suspensionY(z){
 if(z<=0&&z>=-mainSpan)return 82.18+144.82*(1+2*z/mainSpan)**2;
 const d=(z>0?z:-mainSpan-z)/sideSpan;
 return 227-214.24*d+58.14*d*d;
}
function gateTowers(b,bridge){
 const r=rand(179);
 for(let tower=0;tower<2;tower++){
    const base=bridge.child(0,0,-mainSpan*tower);
    for(const [,lo,top,packed]of strait.towers[tower]){
       const p=unpack(packed,100);
       const pier=lo===0,portal=p.length===4,h=top-(pier?-6:lo);
       const paint=pier?'#7d7770':portal?'#af402b':'#c4482d';
       b.roof(p,top,pier?'#998c79':'#cd5436');
       for(let j=0;j<p.length;j++){
          const a=p[j],c=p[(j+1)%p.length],w=Math.hypot(c[0]-a[0],c[1]-a[1]);
          if(w<.011)continue;
          const g=wharfSpan(b,...a,...c,top);
          const normal=(c[0]-a[0])/w;
          const level=(.653+.297*normal+.122*r());
          const body=shade(paint,level);
          g.face(0,-h*.5,0,w,h,body,'blank',[.68,.649,1.,1.062]);
          if(pier){
             g.box(0,-.751,0,w+.155,1.342,1.23,'#958a77');
             g.face(0,-11.72,.087,w,3.45,'#635e5e');
          }else if(portal){
             for(let dy of [-.376,.411-h])g.box(0,dy,0,w+.106,.689,.672,'#ce502b');
             if(w>11)for(let x=-w/2+.7;x<w/2;x+=3.781)
                g.box(x,-h*.5,0,.323,h,.487,'#772d27');
          }else if(w>1.26){
             g.box(w*.5,-h*.5,0,.329,h,.466,'#de5e35');
             g.box(-w*.5+.37,-h*.5,0,.481,h,.382,'#742621');
             for(let k=8;k<h;k+=9.87)g.box(0,-k,0,w,.22,.268,'#7d3021');
          }
       }
    }
    // Saddle blocks, horizontal work platforms and the lit catwalks.
    for(let dx of [-1,1]){
       const x=13.716*dx;
       base.box(x,225.42,0,5.675,1.909,10.274,'#782622');
       base.box(x,226.788,0,4.86,1.44,9.16,'#c2442d');
       base.box(x,227.802,0,6.816,.748,10.836,'#ed7039');
       base.rod([x,228.029,0],[x,230.86,0],.413,'#74312a',5);
       base.rod([x,230.86,0],[x,232.03,0],.889,[3.1,.284,.031],6,.847,true);
       base.box(x,73.5,0,11.,5.35,18.4,'#97342b');
       for(const h of [22.12,53.445,110.68,150.63,184.76,215.2]){
          base.box(x,h,0,h<74?10.71:8.447,.928,h<74?16.61:10.28,'#7b3026');
       }
       for(let j=0;j<8;j++){
          const m=dx*(16.48-.33*j),n=m-dx*.275;
          base.rod([m,76+j*18.65,.18],[n,76+(j+1)*18.65,.18],.408,'#8f3228',4);
       }
    }
    if(!tower){
       // Southern fender surrounds the caisson out in the strait.
       const xx=39.21,zz=22.2;
       for(let i=0;i<32;i++){
          const a=i/32*TAU,t=a+TAU/32;
          const point=(u,h)=>base.at(Math.cos(u)*xx,h,Math.sin(u)*zz);
          b.quad(point(a,-4),point(t,-4),point(t,3.682),point(a,3.682),
             '#80796f','blank',[.27,.31,.877,.812]);
          b.quad(point(a,3.682),point(t,3.682),point(t,4.911),point(a,4.911),'#a99c88');
       }
    }
 }
}
const suspenders=[];
function buildSpan(){
 const b=new Batch(),bridge=atGoldenGate(b);
 gateTowers(b,bridge);
 const r=rand(424318),wire=[],wireTint=[];
 function line(a,c,paint,alpha=1){
    const t=shade(paint,alpha);
    wire.push(...bridge.at(...a),...bridge.at(...c));wireTint.push(...t,...t);
 }
 // The visibility of a physical wire falls below one sample at 4 km.
 // Place a fine line along its centre for long-lens and cab cameras.
 function cable(a,c,radius,col){
    bridge.rod(a,c,radius,col,6,radius);
    line(a,c,col);
 }
 for(let side of [-1,1]){
    const x=side*13.716;
    const tone=side<0?'#934232':'#b2462a';
    for(const [start,end,n] of [[sideSpan,0,23],[0,-mainSpan,84],[-mainSpan,-mainSpan-sideSpan,23]]){
       for(let i=0;i<n;i++){
          const z=mix(start,end,i/n),q=mix(start,end,(i+1)/n);
          const h=suspensionY(z),H=suspensionY(q);
          cable([x,h,z],[x,H,q],.484,tone);
          line([x,h+.882,z],[x,H+.882,q],'#d6673a');
          if(i===0||n===23&&i===(start>0?1:n-1))continue;
          const bottom=roadwayY(z);
          if(h<=bottom+.633)continue;
          suspenders.push([x,bottom,z,h]);
          const shadeWire=side<0?'#986862':'#a8634e';
          line([x,bottom-.67,z],[x,h,z],shadeWire,.952+r()*.189);
          if(h>bottom+8)bridge.box(x,h,z,1.33,1.17,1.288,tone);
       }
    }
 }
 // Steel under the deck is an open truss, curved from end to end.
 const north=-mainSpan-757.1,south=881.18;
 // Follow the surveyed arch, then flare east to meet the toll plaza.
 const sweep=z=>z<459?0:Math.min(73,Math.pow((z-459)/219,2)*37);
 const deck={at:(x,y,z)=>bridge.at(x+sweep(z),y,z)};
 function road(a,c){
    const t=roadwayY(a),u=roadwayY(c),X=sweep(a),Y=sweep(c);
    function section(x,dy,z){return deck.at(x,roadwayY(z)+dy,z);}
    function sideEdge(x,y,Y,paint){
       b.quad(section(x,y,a),section(x,y,c),section(x,Y,c),section(x,Y,a),paint,'blank',[.71,.733,1,1]);
    }
    b.quad(section(-13.73,0,a),section(13.73,0,a),section(13.73,0,c),section(-13.73,0,c),'#514a40');
    for(let side of [-1,1]){
       const x=side*13.73,edge=side>0?'#b04327':'#953125';
       sideEdge(x,-2.116,.11,edge);
       sideEdge(x,-7.873,-6.661,'#853425');
       sideEdge(x,1.047,1.611,'#c25432');
       line([x+X,t+1.622,a],[x+Y,u+1.622,c],'#c5512a');
       line([x+X,t-7.485,a],[x+Y,u-7.485,c],'#7a3429');
       bridge.rod([x+X,t-7.46,a],[x+Y,u-1.91,c],.494,edge,4);
       bridge.rod([x+X,t-1.62,a],[x+Y,u-7.45,c],.484,edge,4);
       bridge.box(x+X,t-3.49,a,.813,9.86,.771,'#b63d24');
    }
    bridge.box(X,t-6.973,a,27.73,.994,.792,'#872e22');
 }
 for(const [a,c,n] of [[south,sideSpan,26],[sideSpan,0,23],[0,-mainSpan,84],
      [-mainSpan,-mainSpan-sideSpan,23],[-mainSpan-sideSpan,north,27]]){
    for(let i=0;i<n;i++){
       const z=mix(a,c,i/n),x=sweep(z);
       road(z,mix(a,c,(i+1)/n));
       if(i%4===0){
          const h=roadwayY(z);
          bridge.rod([x+13,h,z],[x+13,h+8.7,z],.206,'#783f30',5,.164);
          bridge.box(x+12.41,h+8.44,z,2.981,.458,.545,'#9c5732');
          bridge.box(x+11.46,h+8.18,z,1.326,.44,.624,[1.28,.782,.249]);
       }
       if(r()>.31){
          const lane=(r()>.45?-1:1)*(3+4*r());
          bridge.box(x+lane,roadwayY(z)+.953,z,2.327,1.787,4.32+r()*2.349,choose(r,['#646268','#a69982','#57555a','#d0c6ad']));
       }
    }
 }
 // The arch and abutments have very different silhouettes from the bay.
 // Use the endpoints of the OSM S1/S2 piers in the roadway's frame.
 for(const side of [-1,1]){
    const x=side*14.67;
    for(const z of [341.25,454.2]){
       const h=roadwayY(z);
       bridge.box(x,h*.5-2.87,z,4.99,h+5.82,9.9,'#a4412a');
       bridge.box(x,5.127,z,6.76,16.62,11.44,'#8b7664');
       for(let dz of [-3.33,0,3.33])
          bridge.box(x,h*.5+6,z+dz,5.63,h-7.76,.878,'#d56138');
       for(let y=15;y<h;y+=8)
          bridge.box(x,y,z,6.04,.637,10.32,'#923521');
       bridge.box(x,h+.128,z,6.23,3.81,9.12,'#bc4a2b');
       bridge.box(x,h+4.33,z,4.54,5.7,8.3,'#bd4e30');
    }
    // Riveted truss arch between the two pylons.
    const arch=(p,lift=0)=>[x,14.06+158*p*(1-p)+lift,341.25+p*112.95];
    for(let j=0;j<18;j++){
       const p=j/18,q=(j+1)/18,[,h,z]=arch(p);
       bridge.rod(arch(p),arch(q),1.226,'#912e21',6);
       bridge.rod(arch(p,5.77),arch(q,5.77),.924,'#b84426',5);
       bridge.rod(arch(p),arch(q,5.77),.465,'#b74427',4);
       bridge.rod(arch(p,5.77),arch(q),.453,'#ae3623',4);
       if(j%2===0){
          bridge.rod(arch(p),[x,roadwayY(z)-3,z],.86,'#9d3926',4);
          if(side>0)bridge.rod(arch(p),[-x,h,z],.687,'#913724',4);
       }
    }
 }
 // Low brick fort, casemate galleries, parapet, and light below the arch.
 const fort=bridge.child(34.03,2.03,391.77,.172);
 fort.box(0,-4,0,82,9,82,'#928471');
 fort.box(0,6,0,64.4,14.87,59.304,'#854c3b');
 fort.box(0,13.553,0,65.27,.83,60.42,'#b39777');
 for(const side of [-1,1]){
    const front=fort.child(32.27*side,0,0,side*PI/2);
    for(let j=0;j<3;j++){
       front.box(0,4.42*j+.455,.056,59.09,.763,.552,'#623e34');
       for(let z=-26;z<28;z+=5.24)
          front.face(z,j*4.33+2.4,.453,1.824,1.041,'#413639');
    }
 }
 const light=bridge.child(17,16.03,388.11);
 light.rod([0,-4,0],[0,5.67,0],2.438,'#5f4b40',8,1.531,true);
 light.box(0,5.78,0,4.483,.56,4.483,'#423232');
 light.rod([0,6.001,0],[0,8.376,0],1.653,'#ebd49b',8,1.647,true);
 light.rod([0,8.405,0],[0,9.954,0],2.114,'#4d3732',8,.291,true);
 for(const end of [-1,1]){
    const far=end<0,z=(far?-mainSpan:0)+end*sideSpan;
    const anchor=far?z-52:509.7,top=roadwayY(anchor);
    const f=bridge.child(sweep(anchor),top,anchor);
    f.box(0,-37,0,39,70.5,101,'#846959');
    f.box(0,-4.55,0,41.42,5.7,102.33,'#a0422d');
    for(let dx of [-1,1]){
       for(let j=-2;j<3;j++){
          f.box(dx*18.21,-33.73,21.05*j,6,71.6,13.367,'#a04530');
          f.box(dx*18.21,.318,21.05*j,6.6,2.569,15.624,'#c25234');
       }
    }
    for(let a of far?[-108,-172,-236,-300,-364]:[229,298,373,443,501]){
       const at=z+a,h=roadwayY(at);
       const viaduct=bridge.child(sweep(at),0,at);
       const span=far?14.12:12.39;
       for(let side of [-1,1]){
          viaduct.box(side*span,h*.5-2.8,0,4.44,h+4.85,8.655,'#943524');
          for(let v of [-3.44,3.44])
             viaduct.box(side*span,h*.5-3,v,5.13,h+4.816,1.87,'#b74428');
          viaduct.rod([side*span,3.34,0],[-side*span,h-6.86,0],.572,'#843224',4);
       }
       viaduct.box(0,h-8.551,0,32.438,4.581,8.01,'#a33e29');
       viaduct.box(0,8.851,0,28.93,4.552,8.36,'#84362c');
    }
 }
 const frame=b.mesh(bayGroup,spanSteel,false,false);
 frame.name='Golden Gate · main span and approaches';
 const threads=wireGeometry(wire);
 threads.setAttribute('color',new THREE.Float32BufferAttribute(wireTint,3));
 const brush=new THREE.LineBasicMaterial({vertexColors:true,fog:false,transparent:true,opacity:.535,depthWrite:false});
 const strands=new THREE.LineSegments(threads,brush);
 strands.name='Gate · suspension rods and handrails';
 bayGroup.add(strands);
 return {frame,strands};
}
const gate=buildSpan();
