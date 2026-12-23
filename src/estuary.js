// In the sightline from Jackson and the east-facing photo cameras the
// near islands and distant hills occupy very different pixel scales.
const estuaryGrid=readHeights(BAYDATA.estuary.bed);
const eastBayGrid=readHeights(BAYDATA.oakland.bed);
const easternSegments=[],crossingSheets=[];
drawCoastalTerrain('estuary',estuaryGrid,'Yerba Buena and Treasure Island',easternSegments);
// A separate UV range in the alpha channel holds the cast shadows on the water.
sea.material.uniforms.easternChart={value:reliefLibrary.estuary};
for(let i=3;i<reliefLibrary.estuary.image.data.length;i+=4)reliefLibrary.estuary.image.data[i]=0;
drawCoastalTerrain('oakland',eastBayGrid,'Oakland and the Berkeley Hills',easternSegments);
function easternDetail(){
 const b=new Batch(),wood=new Batch(),r=rand(15384);
 const shoreline=(x,z)=>demAt(estuaryGrid,x,z);
 for(const [x,z,w,d,a,h]of BAYDATA.estuary.lots){
    const y=shoreline(x,z);
    const f=new Frame(b,[x,Math.max(1,y)-2.8,z],Math.cos(a),Math.sin(a));
    const colour=choose(r,['#817b72','#8e8582','#9f927e','#808289','#948d85','#6b7179']);
    const t=h+2.8;
    f.box(0,t*.5,0,w,t,d,shade(colour,.724),'blank',false);
    f.top(0,t+.213,0,w+1.212,d+1.689,colour);
    if(h>=9&&w>8)f.box(.104*w,t+.735,.11*d,w*.415,1.986,d*.389,'#6e7779');
    if(h>12)for(let j=0;j<4;j++){
       const frame=f.child(0,0,0,j*PI/2);
       const span=j%2?d:w,wide=j%2?w:d,skin=frame.child(0,0,wide*.5+.11);
       const stone=shade('#aaa596',.86),glass='#46515e';
       if(h>33){
          // Bruton Street. The street podium projects past the upper floors.
          const bays=Math.ceil(span/4.11);
          const step=(h-4.14)/17;
          skin.face(0,t*.5,0,span,t,glass);
          for(let k=0;k<=bays;k++){
             const x=span*(k/bays-.5);
             skin.face(x,t*.5,.32,k%3===0?1.43:.4,t,stone);
          }
          for(let floor=0;floor<18;floor++){
             const y=6.46+step*floor;
             skin.face(0,y,.37,span,.582,stone);
             if(floor%2===0)skin.top(0,y+.285,.59,span,.994,stone);
          }
          skin.box(0,5.66,1.6,span+2,7.8,3.982,'#979281','blank',false);
          skin.face(0,5.74,3.614,span,5.966,'#3b4755');
          skin.box(0,t-.1,0,span+1.12,1.295,1.65,stone);
       }else if(w>85&&d>80){
          // The two hangars have broad doorways, a line of upper glazing
          // and light ribs across the long concrete apron.
          skin.face(0,9.48,.07,span*.67,13.88,glass);
          skin.face(0,t-3.86,.076,span,2.214,glass);
          const bays=Math.ceil(span/9.67);
          for(let k=0;k<=bays;k++)
             skin.box(span*(k/bays-.5),t*.5,.5,.991,t+1.37,1.505,stone,'blank',false);
          skin.box(0,17.44,.679,span,1.091,1.237,stone,'blank',false);
          skin.box(0,t-.226,.314,span+.8,1.485,.941,stone,'blank',false);
       }else{
          const floors=Math.max(2,Math.round(h/3.37));
          for(let k=0;k<floors;k++)skin.face(0,4.78+k*(h-1.24)/floors,.17,span*.95,1.85,glass);
          for(let k=0;k<13;k++)skin.face(span*(k/12-.5),t*.5,.23,1.087,t,stone);
          skin.face(0,t-.48,.167,span,.9,stone);
       }
    }
 }
 for(const [x,z,u,v]of BAYDATA.estuary.quays){
    b.rod([x,2.3,z],[u,2.3,v],1.671,'#777579',4,1.71);
 }
 for(let j=0;j<6700;j++){
    const x=3525+1190*r(),z=-2760+919*r();
    const y=shoreline(x,z);
    const grove=Math.sin(z*.046+x*.007)+.61*Math.cos(x*.032-z*.012)+.53*Math.sin(z*.068+x*.047);
    if(y<5||grove<-.48&&y<55||grove<.2&&y<16||r()>.824)continue;
    const h=7.17+12.63*r()+grove*2.59,w=h*(.82+.893*r());
    const tile=Math.floor(r()*8);
    const paint=shade('#ebe7ea',1.62+.547*r());
    treeSilhouette(wood,x,y-3.85,z,w,h,tile,PI*.5+.864*(r()-.5),paint);
    if(grove>0)treeSilhouette(wood,x+4,y-4.92,z-6,w*.937,h*.857,tile,PI*.566,paint);
 }
 for(let i=0;i<147;i++){
    const x=3692+206*r(),z=-4414+955*r();
    if(shoreline(x,z)<1)continue;
    treeSilhouette(wood,x,0,z,9+r()*11,11+r()*9,r()<.5?4:5,PI*.5+.352*r(),'#c7d7ef');
 }
 const haze=cragCanopy.clone();
 haze.color.setRGB(1.024,1.173,1.31);
 const canopy=wood.mesh(bayGroup,haze,false,false);
 canopy.name='Yerba Buena · cypress and eucalyptus';
 const homes=b.mesh(bayGroup,harbourMat,false,false);
 homes.name='Island houses and naval hangars';
 crossingSheets.push(homes,canopy);
}
easternDetail();

// The four west towers are set on the surveyed piers. Distance along
// the two decks is in local X. Both cable saddles use that same axis.
const bridgeStations=[],bridgeWires=[],easternSpan=[];
function doubleSuspension(){
 const {towers,approaches}=BAYDATA.estuary;
 const b=new Batch();
 const [x,z]=towers[0],[u,v]=towers[4],l=Math.hypot(u-x,v-z);
 const f=new Frame(b,[x,0,z],(u-x)/l,(v-z)/l);
 const axis=([a,d])=>(a-x)*f.rx+(d-z)*f.rz;
 const [a,b1,k,a2,b2]=towers.map(axis);
 const ramp=axis(approaches[0]),bank=axis(approaches.at(-1));
 const steel='#5b6876',dove='#8e9193',light='#babbba',dark='#505c68';
 function pier(s,h){
    const g=f.child(s,0,0);
    g.box(0,1,0,17.89,11.3,39.8,'#777b82','blank',false);
    for(const side of [-1,1]){
       const w=13.77*side;
       g.box(0,h*.5,w,7.406,h-3,5.99,steel,'blank',false);
       g.box(0,h*.5,w+3.017*side,7.14,h-2,.46,'#919ba1','blank',false);
       g.box(0,h-1.74,w,8.12,5.2,6.22,dove);
       g.box(0,h+.9,w,5.61,2.7,5.76,light);
       for(const high of [8.93,66.24,90,112,134,155]){
          g.box(0,high,w,8.09,1.253,7.998,dark,'blank',false);
       }
    }
    for(const row of [[7,35],[35,62],[90,112],[112,134],[134,154]]){
       const [bottom,top]=row;
       for(const side of [-1,1])
          g.rod([.1*side,bottom,12.9*side],[.1*side,top,-12.9*side],1.276,dove,4,1.276);
       g.box(0,top,0,6.85,2.98,26,steel,'blank',false);
    }
    g.box(0,88,0,6.1,2.3,26,dove,'blank',false);
    g.box(0,h-6.78,0,6.2,6.291,26,steel,'blank',false);
    bridgeStations.push(f.at(s,h));
 }
 for(const s of [a,b1,a2,b2])pier(s,160);
 // Paired concrete walls sit in stepped caissons.
 f.box(k,1.91,0,77.65,12.81,45.6,'#656776');
 f.box(k,31.97,0,62.41,69.44,38.46,'#787f89');
 for(let i=-1;i<=1;i+=2){
    f.box(k+27.84*i,35.48,0,7.821,63.52,39.88,'#999591');
    for(let j=-1;j<=1;j++)f.box(k+j*17.29,35.41,19.47*i,2.85,63.33,1.918,'#737b80');
    f.box(k,61.93,19.42*i,64.51,.927,1.64,'#555d62');
 }
 f.box(k,65.15,0,66.89,4.316,40.812,'#aeabad');
 const deck=s=>67.18+3.71*Math.sin(PI*clamp((s-ramp)/(bank-ramp)));
 const low=a-366.76;
 for(const q of [ramp,low,(low+a)*.5,bank]){
    const pier=f.child(q,0,0);
    for(const side of [-1,1])pier.box(0,30,side*9.83,7.76,68.322,7.77,'#858689');
 }
 for(let i=0;i<170;i++){
    const p=mix(ramp,bank,i/170),q=mix(ramp,bank,(i+1)/170),t=deck(p),h=deck(q);
    f.box((p+q)*.5,t-2.974,0,q-p+.08,4.167,24.96,dark,'blank',false);
    for(const sign of [-1,1]){
       const w=sign*12.885;
       for(const m of [-5.48,4.9])f.rod([p,t+m,w],[q,h+m,w],1.115,steel,4);
       f.rod([p,t-5.68,w],[q,h+4.96,w],.843,dove,4);
    }
    f.top((p+q)*.5,t+5.06,0,q-p+.12,25.931,'#b9b7b4');
 }
 function curtain(m,n,h0,h1,dip,N){
    for(let side of [-1,1]){
       let last;
       for(let j=0;j<=N;j++){
          const t=j/N,s=mix(m,n,t),h=mix(h0,h1,t)-dip*4*t*(1-t);
          const current=f.at(s,h,side*13.7);
          if(j)b.rod(last,current,.946,steel,4);
          if(j>0&&j<N&&h>deck(s)+5.39){
             const sole=f.at(s,deck(s)+4.71,side*13.491);
             bridgeWires.push(...current,...sole);
          }
          last=current;
       }
    }
 }
 curtain(low,a,70.2,160,14.63,26);
 curtain(a,b1,160,160,77.65,52);
 curtain(b1,k-22,160,69.91,14.64,26);
 curtain(k+22,a2,69.91,160,14.64,26);
 curtain(a2,b2,160,160,77.65,52);
 curtain(b2,bank,160,72.04,15.8,26);
 const west=b.mesh(bayGroup,harbourMat,false,false);
 west.name='Bay Bridge · west suspension spans';
 crossingSheets.push(west);
}
doubleSuspension();

function eastSuspension(){
 const b=new Batch(),{skyway,tower:[x,z]}=BAYDATA.estuary;
 const base=skyway[4],end=skyway[5],len=Math.hypot(end[0]-base[0],end[1]-base[1]);
 const f=new Frame(b,[x,0,z],(end[0]-base[0])/len,(end[1]-base[1])/len);
 const light='#c0c6c7',deep='#858e99',cool='#9ca7ac';
 const y=X=>66-51*clamp((X-5193)/2264);
 const start=-Math.hypot(x-base[0],z-base[1]),last=len+start;
 f.box(0,4.15,0,26.29,16.24,27.2,deep,'blank',false);
 for(let i=0;i<4;i++){
    const a=TAU*i/4;
    f.rod([Math.cos(a)*9.7,6,Math.sin(a)*9.7],[Math.cos(a)*4.7,153,Math.sin(a)*4.7],
       4.34,i===3?deep:light,4,2.64);
 }
 f.box(0,155,0,11.431,10.74,9.579,light,'blank',false);
 bridgeStations.push(f.at(0,160));
 for(let side of [-1,1]){
    for(let edge of [start,last]){
       let prev;
       for(let n=0;n<=34;n++){
          const u=n/34;
          const q=f.at(u*edge,mix(160,68,u)-4*(edge<0?15:22.55)*u*(1-u),Math.pow(u,.705)*29*side);
          if(n){
             b.rod(prev,q,.903,light,5);
             bridgeWires.push(...q,...f.at(edge*u,66,side*29));
          }
          prev=q;
       }
    }
 }
 const viaduct=skyway.concat([[8430,-2994],[8820,-3010]]);
 let d=0,next=0;
 for(let j=1;j<viaduct.length;j++){
    const [x,z]=viaduct[j-1],[u,v]=viaduct[j];
    const delta=Math.hypot(u-x,v-z);
    const g=new Frame(b,[x,0,z],(u-x)/delta,(v-z)/delta);
    for(const sign of [-1,1]){
       const ll=sign*4.217,rr=sign*30.47,h0=y(x),h1=y(u);
       b.quad(g.at(0,h0,ll),g.at(delta,h1,ll),g.at(delta,h1,rr),g.at(0,h0,rr),cool);
       b.quad(g.at(0,h0,rr),g.at(delta,h1,rr),g.at(delta,h1-6,rr),g.at(0,h0-6,rr),deep);
       g.rod([0,h0+.763,rr],[delta+.26,h1+.763,rr],1.164,light,4);
    }
    while(next<=d+delta){
       const ds=next-d;
       if(j!==5||ds<5||ds>delta-5){
          const h=y(x+ds*g.rx);
          for(const side of [-1,1]){
             g.box(ds,h*.5-3,side*15,6.65,h+2,11.84,cool);
             g.box(ds,h-7.5,side*15,8.678,4.956,24.273,light);
             g.box(ds,0,side*15,12.638,7,20.43,'#6b7279');
          }
          easternSpan.push(g.at(ds,h));
       }
       next+=j<5?81:124;
    }
    if(j===5)next=d+delta;
    d+=delta;
 }
 const steel=b.mesh(bayGroup,harbourMat,false,false);
 steel.name='Bay Bridge · white tower and skyway';
 const stays=new THREE.LineSegments(wireGeometry(bridgeWires),
   new THREE.LineBasicMaterial({fog:false,color:'#8f969f',transparent:true,opacity:.365,depthWrite:false}));
 stays.name='Bay Bridge · suspension rods';
 bayGroup.add(stays);
 crossingSheets.push(steel,stays);
}
eastSuspension();
