// Surveyed Financial District and South of Market skyline. The materials
// share one texture for the glass, stone, mullions and metal spandrels.
// OSM storeys index the window runs, including on the tapering towers.
const curtain=reliefLibrary.curtain=reliefSheet(63759),metalPanels=reliefSheet(85684);
curtain.colorSpace=THREE.SRGBColorSpace;
curtain.wrapS=curtain.wrapT=metalPanels.wrapS=metalPanels.wrapT=THREE.ClampToEdgeWrapping;
function fitCurtain(bytes,width,height){
 const finish=new Uint8Array(bytes.length);
 for(let i=0;i<bytes.length;i+=4){
    const k=bytes[i+3];
    finish[i]=255;finish[i+1]=Math.round(216-.821*k);finish[i+2]=k;finish[i+3]=255;
 }
 curtain.image={data:bytes,width,height};curtain.needsUpdate=true;
 metalPanels.image={data:finish,width,height};metalPanels.needsUpdate=true;
}
const curtainFallback=curtain.image.data;
for(let j=0;j<curtainFallback.length;j+=4){
 const lane=(j/4|0)%64;
 const k=lane%4&&(j>>8)%3?94:174;
 curtainFallback.set([k,k+4,k+9,k<100?128:43],j);
}
fitCurtain(curtainFallback,64,64);
const curtainMaterial=new THREE.MeshStandardMaterial({map:curtain,roughnessMap:metalPanels,
   metalnessMap:metalPanels,roughness:1,metalness:1,envMapIntensity:.763,
   side:THREE.DoubleSide,vertexColors:true,fog:false});
curtainMaterial.name='Bay windows and curtain walls';
const skylineGroup=[],coreLocations=new Map();
function downtown(){
 const cityTiles=new Map();
 for(const [id,x,y,z,h,floors,width,depth,th,ring] of BAYDATA.core.towers){
    const key=Math.floor(x/328)+' '+Math.floor(z/351);
    if(!cityTiles.has(key))cityTiles.set(key,{b:new Batch(),c:new Batch()});
    const {b,c}=cityTiles.get(key);
    const r=rand(id+356941);
    const f=new Frame(b,[x,y,z],Math.cos(th),Math.sin(th));
    const top=y+h,kind=id===24222973?'pyramid':id===431972186?'crown':id===445566153?'brace':
        id===288511106?'bays':id===1279505488?'drum':id===129142347?'steps':'office';
    const start=b.p.length,offset=c.p.length;
    const windows=rand(id+5672);
    const mid=[x,y,z],pale='#d7d2ca',steel='#636b77',slate='#404558';
    const quad=(a,d,e,g,style,tint=WHITE,low=.8,high=1,cols=8,rows=8)=>{
       const u=(style%4)*.25,v=(style>>2)*.25,pad=.00131;
       const du=clamp(cols,1,8)/32,dv=clamp(rows,1,8)/32;
       // Flip whole runs so that lit rooms do not stack into bright vertical stripes.
       const flip=windows()>.5,du0=u+pad,du1=u+du-pad;
       c.quad(a,d,e,g,tint,[flip?du1:du0,v+pad,flip?du0:du1,v+dv-pad],[low,low,high,high]);
    };
    const ledge=(frame,y,z,w,scale,col)=>{
       frame.face(0,y,z,w,scale,col,'blank',[.748,.748,.966,1]);
       frame.top(0,y+scale*.51,z-.224,w,.614,shade(col,1.146));
    };
    // Subdivide the facade in bays instead of scaling up its windows.
    const facade=(corners,style,base,roof,fl,w,bay=2.69,tint=WHITE)=>{
       const n=Math.max(1,Math.round(w/bay));
       const bottom=1+Math.floor(windows()*7);
       for(let a=0;a<fl;a+=a===0?bottom:8){
          const count=Math.min(a===0?bottom:8,fl-a),v0=a/fl,v1=(a+count)/fl;
          const lower=mix(base,roof,v0),upper=mix(base,roof,v1);
          const lo=.408+.531*v0,hi=.408+.531*v1;
          for(let i=0;i<n;i+=8){
             const span=Math.min(8,n-i),left=i/n,right=(i+span)/n;
             quad(corners(left,lower),corners(right,lower),corners(right,upper),corners(left,upper),
                  style,tint,lo,hi,span,count);
          }
       }
    };
    // Montgomery Street. Exposed transfer truss on four sides,
    // projecting stair and elevator wings, and an aluminium spire.
    function pyramid(){
       const size=u=>27.16-20.343*clamp((u-15.8)/(195.04-15.8));
       const skin=(a,v)=>a.at(0,v,size(v));
       const marble='#ede7da',beam='#d7cec1',deep='#807568';
       f.box(0,4.4,0,34.4,23.2,34.4,'#515664');
       f.box(0,14.73,0,54.532,2.112,54.532,marble);
       const cornice=(v,w,t,col)=>f.box(0,v,0,w,t,w,col,'blank',false);
       for(let j=0;j<4;j++){
          const g=f.child(0,0,0,j*PI/2);
          const screen=(u,v)=>g.at((2*u-1)*size(v),v,size(v));
          facade(screen,1,15.78,195.6,45,53.32,2.08,'#fffdf7');
          for(let i=0;i<6;i++){
             const l=-26.455+8.82*i,r=l+8.82;
             const foot=[l+.5*8.82,1.41,25.3];
             g.rod(foot,[l,13.87,26.436],.789,beam,6,.608,true);
             g.rod(foot,[r,13.87,26.436],.789,marble,6,.608,true);
             g.rod([foot[0],-2.57,25.3],foot,.919,deep,7,.833);
          }
          g.rod([-26.97,15.44,26.97],[-6.75,195.57,6.75],.39,marble,6,.14);
          // Long vertical seams take light along the spire.
          const point=(u,v)=>{const rad=mix(6.76,.89,clamp((v-195.4)/(h-195.4)));return g.at(u*rad,v,rad);};
          b.quad(point(-1,195.4),point(1,195.4),point(1,h-.68),point(-1,h-.68),'#e2e3de','blank',[.778,.778,1,1]);
          for(let u=-.91;u<=.98;u+=.305)b.rod(point(u,196.44),point(u,h-.81),.113,marble,5,.052);
          for(const v of [198.48,203.6,214.62,225.61,236.58,247.6])b.rod(point(-1,v),point(1,v),.046,'#a69e8f',4);
       }
       for(const sign of [-1,1]){
          const g=f.child(0,0,0,sign>0?PI:0);
          const height=sign>0?186.1:175.82;
          const z=18.254;
          const low=15.8+(27.16-z)*(195.04-15.8)/20.343;
          for(const s of [-1,1]){
             const side=(v,u)=>g.at(s*3.411,v,u);
             b.quad(side(low,z),side(low,z-1),side(height+5.15,size(height)-.629),side(height,z),beam);
          }
          g.face(0,low+(height-low)/2,z,6.83,height-low,marble,'blank',[.662,.771,1,1]);
          g.face(0,height-2.35,z+.078,5.96,.893,deep);
          g.face(0,height-4.24,z+.12,6.66,.912,beam);
          b.quad(g.at(-3.411,height,z),g.at(3.411,height,z),g.at(3.411,height+5.15,size(height)-.629),
                 g.at(-3.411,height+5.15,size(height)-.629),pale);
       }
       cornice(194.97,13.968,1.29,steel);
       cornice(195.86,13.866,.56,marble);
       cornice(h-.34,1.9,.68,'#e4bea1');
    }
    // Rounded square on First Street, taper and a lattice crown.
    function salesforce(){
       const cuts=44,roof=h-42.64;
       const point=(i,v,edge=0)=>{
          const phi=i*TAU/cuts;
          const curve=t=>Math.sign(t)*Math.abs(t)**.721;
          const k=v/h,size=27.41+1.32*Math.sin(k*PI)-6.36*k*k-.659*smooth((k-.845)/.155)+edge;
          return f.at(size*curve(Math.sin(phi)),v,size*curve(Math.cos(phi)));
       };
       // Continuous arc normals avoid flat glints on curved plate glass.
       function panel(i,v0,v1,kind,cols,rows,amount){
          const u=kind%4*.25,v=(kind>>2)*.25,pad=.00163;
          const vertex=(j,y,a,h,brightness)=>{
             const p=point(j,y),left=point(j-1,y),right=point(j+1,y);
             const d=[right[0]-left[0],0,right[2]-left[2]];
             const low=point(j,y-.2),high=point(j,y+.2);
             const up=high.map((x,n)=>x-low[n]);
             const N=faceNormal([0,0,0],d,up);
             c.vertex(p,N,[brightness*.988,brightness,brightness],a,h);
          };
          const start=c.p.length/3,top=v+rows/32-pad,next=u+cols/32-pad;
          vertex(i,v0,u+pad,v+pad,amount);
          vertex(i+1,v0,next,v+pad,amount);
          vertex(i+1,v1,next,top,amount+.052);
          vertex(i,v1,u+pad,top,amount+.052);
          c.i.push(start,start+1,start+2,start,start+2,start+3);
       }
       let cap=[];
       for(let i=0;i<cuts;i++){
          const p=point(i,0),q=point(i+1,0);
          const n=Math.max(2,Math.round(Math.hypot(p[0]-q[0],p[2]-q[2])/2.047));
          const roofEdge=(y,depth,z,col)=>{
             b.quad(point(i,y,z),point(i+1,y,z),point(i+1,y+depth,z),point(i,y+depth,z),col,'blank',[.63,.63,1,1]);
          };
          for(let k=0;k<floors;k+=8){
             const rows=Math.min(floors-k,8);
             panel(i,k*roof/floors,(k+rows)*roof/floors,3,Math.min(8,n),rows,.616+.334*k/floors);
          }
          panel(i,roof,h,11,Math.min(8,n),8,1.115);
          // Deep, thin horizontal sunshades on every storey.
          for(let k=2;k<floors;k++){
             const v=k*roof/floors;
             roofEdge(v,k%12===0?.842:.326,.42,k%12===0?'#91a6ab':'#c3cdd0');
          }
          for(let k=0;k<10;k++)roofEdge(mix(roof,h,k/10),.315,.27,pale);
          roofEdge(h-.267,.267,.245,'#edf0ef');
          roofEdge(roof-.736,.816,.38,'#e6e1d7');
          const v=point(i,h);cap.push([v[0],v[2]]);
          b.quad(point(i,-6),point(i+1,-6),q,p,steel);
       }
       b.roof(cap,y+h,'#adb4b6');
    }
    function fremont(){
       const tiers=[0,53,104,141,191,h-11.5],paleSteel='#c2c8c7';
       const radius=v=>.994-.145*v/h;
       const at=(q,j,v,k=0)=>f.at(q*width*.5*radius(v)+2.222*v/h,v,j*(depth*.5*radius(v)+k));
       for(let i=0;i<4;i++){
          const point=(t,v,offset=0)=>{
             const u=t*2-1,ed=1+offset*.04;
             return i===0?at(u,ed,v):i===1?at(ed,-u,v):i===2?at(-u,-ed,v):at(-ed,u,v);
          };
          facade(point,7,0,h-11.5,floors,40,2.05);
          for(let k=0;k<tiers.length-1;k++){
             const floor=tiers[k],ceiling=tiers[k+1],mid=(floor+ceiling)*.5;
             for(let l=0;l<=1;l++){
                b.rod(point(l,floor,.44),point(1-l,ceiling,.44),l?.655:.577,l?paleSteel:'#7a8a92',6,.522,true);
                b.rod(point(l,floor),point(l,ceiling),.886,paleSteel,5,.722);
             }
             b.rod(point(0,floor,.658),point(1,floor,.658),.77,steel,6);
             b.rod(point(0,ceiling,.42),point(1,ceiling,.42),.736,paleSteel,5);
             b.rod(point(.5,mid,.42),point(.5,mid+1.14,.42),.831,slate,6);
          }
          const high=point(0,h-6+((i+1)%4)*2);
          const near=point(1,h-6+((i+2)%4)*2);
          quad(point(0,tiers.at(-1)),point(1,tiers.at(-1)),near,high,8,WHITE,.71,1,7,2);
          b.rod(high,near,.436,paleSteel,5);
          b.rod(point(0,tiers.at(-1)),high,.366,paleSteel,6);
       }
       const floor=tiers.at(-1);
       b.roof([at(1,1,floor),at(1,-1,floor),at(-1,-1,floor),at(-1,1,floor)].map(v=>[v[0],v[2]]),y+floor,steel);
    }
    function california(){
       const granite='#8a5243',copper='#b88365',ridge='#674342',roof='#5c4a49';
       for(let j=0;j<4;j++){
          const g=f.child(0,0,0,j*PI/2);
          const w=j%2?depth:width,d=(j%2?width:depth)*.5,half=w*.5;
          const n=Math.round((w-1.81)/4.74),step=(w-1.81)/n;
          for(let i=0;i<n;i++){
             const left=-half+.905+step*i;
             for(let sign of [-1,1]){
                const point=(u,v)=>{
                   const t=sign<0?.5*u:.5+.5*u;
                   return g.at(left+t*step,v,d-1.071+Math.min(t,1-t)*2.22);
                };
                facade(point,2,7.7,h-4.3,floors,step*.5,2.4,sign<0?'#ffe8da':'#ebe7e6');
             }
             if(i)b.rod(g.at(left,3.5,d-.829),g.at(left,h,d-.829),.246,ridge,4);
             g.box(left+step*.5,h-2.147,d-.43,step-.111,4.295,1.2,i%3?granite:ridge);
          }
          g.face(0,1.66,d-1.06,w,12.78,ridge);
          ledge(g,8.054,d+.226,w,.846,copper);
          for(let s of [-1,1])
             g.box(s*(half-.615),(h-1)*.5,d-.446,1.286,h+1.982,1.166,granite);
          for(let k=0;k<4;k++)ledge(g,h-4.57-.6*k,d+.062,w,.337,granite);
       }
       f.top(0,h,0,width,depth,roof);
       f.box(0,h+.648,0,width*.883,1.29,depth*.879,ridge);
       f.box(0,h+2.174,0,width*.773,3.669,depth*.711,roof);
       for(let i=-3;i<4;i++)f.box(i*8.73,h+5.148,0,6.76,1.964,16.49,granite);
    }
    function drum(){
       // Each successive terrace steps back from the lower plaza.
       const radius=32.87,step=h/floors;
       const pt=(a,v,d=0)=>f.at((radius+d)*Math.sin(a),v,(radius+d)*Math.cos(a));
       const n=54,crown=[];
       for(let j=0;j<n;j++){
          const l=TAU*j/n,u=TAU*(j+1)/n;
          const cut=Math.max(0,Math.round((Math.cos((l+u)*.5+.531)-.133)*14));
          const roof=h-step*cut;
          const bend=(a,v)=>pt(mix(l,u,a),v);
          facade(bend,0,0,roof,floors-cut,4.46,2.23);
          for(let k=0;k<floors-cut;k+=4){
             const at=k*step;
             b.quad(pt(l,at,.093),pt(u,at,.093),pt(u,at+.287,.093),pt(l,at+.287,.093),'#cbb198');
          }
          b.quad(pt(l,roof-.548,.35),pt(u,roof-.548,.35),pt(u,roof,.35),pt(l,roof,.35),pale);
          b.tri(pt(l,roof),pt(u,roof),f.at(0,roof,0),'#978e83',null,UP);
          if(cut&&j>0)b.quad(pt(l,roof-step*2),pt(l,roof+step*2),f.at(0,roof+2*step,0),f.at(0,roof-step*2,0),steel);
          crown.push(pt(l,roof));
       }
    }
    function russ(){
       const stair=(w,d,bottom,head,fl,a,z)=>{
          const root=f.child(a,0,z);
          for(let j=0;j<4;j++){
             const g=root.child(0,0,0,j*PI/2);
             const span=j%2?d:w,l=(j%2?w:d)*.5;
             facade((u,v)=>g.at((u-.5)*span,v,l),6,bottom,head,fl,span,2.69);
             ledge(g,head-.61,l+.62,span+1.26,1.23,'#d1bd9f');
             for(let i=-.5;i<=.501;i+=.25)
                g.box(i*span,(bottom+head+1)*.5,l,.963,head-bottom+1.52,.768,'#c6aa8d');
          }
          root.top(0,head,0,w,d,'#8a7970');
       };
       stair(width,depth,0,57.7,13,0,0);
       stair(57.8,34.19,57.7,85.38,7,0,0);
       stair(29.4,22.65,85.38,h-12.3,9,0,0);
       stair(18,16,h-12.3,h,3,0,0);
       for(const s of [-1,1])stair(18,depth-2,57.7,69.27,3,s*31,.2);
    }
    function office(){
       const point=unpack(ring).map(([a,v])=>[x+a,z+v]);
       const embarcadero=[32612608,32612520,32612538,32612484,32947500].includes(id);
       const ivory=embarcadero||id===260520160;
       const type=id===588355355?5:ivory?4:choose(r,[0,0,3,4,5,6,7,8,9,10,12,13,14]);
       const concrete=[1,4,6,13,14].includes(type);
       const seam=concrete?'#ccbcaa':type===5?'#755e57':'#798189';
       const window=choose(r,['#e2dfd9','#eff0ee','#e8edf2','#f7f7fa','#e8ede9']);
       const cornice=concrete?1.05:.87;
       const roof=top-.34;
       for(let j=0;j<point.length;j++){
          const [a,b0]=point[j],[p,q]=point[(j+1)%point.length];
          const w=Math.hypot(a-p,b0-q);
          if(w<.24)continue;
          const g=new Frame(b,[(a+p)*.5,y,(b0+q)*.5],(p-a)/w,(q-b0)/w);
          const along=(u,v)=>g.at((u-.5)*w,v,0);
          const inset=embarcadero?2.686:concrete?3.017:id===588355355?2.062:2.563;
          g.face(0,-2.98,0,w,11.06,slate);
          if(w<1.82)g.face(0,h*.5,0,w,h,seam);
          else{
             facade(along,type,2.402,h-.324,floors,w,inset,window);
             if(embarcadero&&w>10){
                const count=Math.max(3,Math.round(w/4.76));
                for(let k=0;k<count;k++){
                   g.box(((k+.5)/count-.5)*w,h*.5,.311,.594,h-.29,.92,'#c3c1ba','blank',false);
                }
             }else if(id===588355355){
                for(let k=1;k<=3;k++)g.face(0,h*.25*k,.141,w,2.704,'#322e35');
                for(let k=-1;k<2;k++)g.face(k*w*.487,h*.5,.104,.844,h,'#352a26');
             }else if(h>67&&w>9){
                g.face(0,h*.414,.086,w,h/floors*.632,seam);
                if(!concrete&&r()<.58)g.face(w*.44,h*.5,.08,.833,h,'#889094');
             }
          }
          if(w>1.25)ledge(g,h-.232,.164,w,cornice,seam);
          if(embarcadero)g.box(-w*.5,h*.5-.22,0,.941,h+2.14,.947,pale);
       }
       b.roof(point,roof,shade(seam,.61));
       if(width>13&&depth>17){
          const capW=width*(.226+r()*.324),capD=depth*(.234+r()*.281);
          const height=2.73+r()*3.17;
          f.box(0,h+height*.5-.272,0,capW,height,capD,shade(seam,.677),'blank',false);
          if(r()<.551)f.box(0,h+height,0,capW+.382,.43,capD+.571,seam);
          if(h>98&&r()<.539){
             f.rod([1.9,h+height,0],[1.9,h+height+r()*9.13+8.3,0],.328,steel,5,.133);
             f.rod([-2,h+height,0],[-2,h+height+r()*6.19+4.4,0],.205,steel,5,.168);
          }
       }
    }
    ({pyramid,crown:salesforce,brace:fremont,bays:california,drum,steps:russ,office})[kind]();
    let hi=-Infinity,lo=Infinity;
    for(let [batch,k] of [[b,start],[c,offset]])for(let j=k+1;j<batch.p.length;j+=3){
       hi=Math.max(hi,batch.p[j]);lo=Math.min(lo,batch.p[j]);
    }
    coreLocations.set(id,{kind,mid,top,floors,hi,lo,spans:(c.p.length-offset)/12});
 }
 for(const [k,{b,c}]of cityTiles){
    for(const [batch,mat,label] of [[b,worldMaterial,'Frames'],[c,curtainMaterial,'Glass']]){
       const m=sector(batch,distantCity,1495,mat,false,false);
       if(!m)continue;
       m.name=label+' · '+k;
       m.userData.photoRadius=3300;
       skylineGroup.push(m);
    }
 }
}
downtown();
