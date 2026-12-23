// Aquatic Park and the Hyde Street waterfront, projected into the same coordinates as the street.
function buildWharf(){
 const b=new Batch(),wharf=new Frame(b,[0,0,0]);
 const sand='#d7bb82',wood='#825b40',tar='#413b37',white='#fff3de',blue='#314659';
 const shoreline=[[-1228,-2780],[-1208,-2734],[-1162,-2684],[-1095,-2638],[-992,-2651],[-861,-2708],[-749,-2798],[-705,-2752],[-471,-2761],[-322,-2766],[-242,-2786],[-132,-2751]];
 const beachRim=shoreline.map(([x,z])=>[x,0,z]);
 for(let i=1;i<beachRim.length;i++){
   const a=beachRim[i-1],c=beachRim[i],d=[c[0],5.9,-2610],e=[a[0],5.9,-2610];
   b.quad(a,c,d,e,i<7?sand:'#b9ab8f','blank',[.6,.6,1,1]);
   const u=[a[0],1.43,a[2]+12],v=[c[0],1.43,c[2]+12];
   b.quad(a,c,v,u,'#e3c888','blank',[.55,.53,1,1]);
   if(i>6)b.rod(u,v,2.5,'#727779',4);
 }
 function jetty(x,z,X,Z,w=12){
   const len=Math.hypot(X-x,Z-z),dx=(X-x)/len,dz=(Z-z)/len;
   const f=new Frame(b,[(x+X)/2,2.4,(z+Z)/2],dx,dz);
   f.box(0,0,0,len,1.72,w,wood);
   f.top(0,.89,0,len,w,'#d4bb99');
   for(let sign of [-1,1]){
      f.box(0,-.2,sign*w*.5,len,.48,.8,tar);
      for(let j=0;j<len;j+=12)f.box(j-len/2,-1,sign*w*.5,1.24,5,1.24,'#53443c');
   }
   return f;
 }
 const promenade=jetty(-737,-2693,-739,-2836,21);
 for(let j=0;j<26;j++){
    const u=j*5.48-68.7;
    promenade.top(u,.914,0,.058,20.99,'#8c7c6e');
    for(let side of [-1,1]){
       const v=10.12*side;
       promenade.box(u,1.336,v,.271,1.35,.273,tar);
       promenade.box(u,2.14,v,.298,.271,.31,white);
       if(j)promenade.box(u-2.74,1.793,v,5.493,.137,.132,tar);
       if(j%4===0){
         promenade.rod([u,.85,v-side*.7],[u,5.4,v-side*.7],.156,blue,5);
         promenade.rod([u,5.32,v-side*.7],[u,6.231,v-side*.7],.295,white,6,.44,true);
         promenade.rod([u,6.22,v-side*.7],[u,6.711,v-side*.7],.572,blue,6,.021);
       }
    }
 }
 for(let k of [-1,1]){
    const shed=promenade.child(6+k*27,.924,k*6.079);
    shed.box(0,1.715,0,11.87,3.43,5.94,k<0?'#8b4336':'#eee1bd');
    shed.box(0,.384,0,12.14,.72,6.157,tar);
    for(let q of [-1,1]){
       b.quad(shed.at(-6.41,3.366,q*3.482),shed.at(6.41,3.366,q*3.482),shed.at(6.41,4.95,0),shed.at(-6.41,4.95,0),'#526563');
       for(let i=-4;i<=4;i+=2)shed.box(i,2.112,q*2.988,1.407,1.522,.121,blue);
       b.tri(shed.at(5.935*q,3.329,3.11),shed.at(5.935*q,3.329,-3.11),shed.at(5.935*q,4.911,0),white);
    }
 }

 wharfWork();yachtRow();museumFerry();
 jetty(-801,-2714,-811,-2787,4);
 // Long sheds run along Pier 45. Leave space on the outer deck.
 const halls=[[-586,-3028],[-524,-2957],[-462,-2890],[-398,-2878],[-460,-2949],[-518,-3020]];
 for(const [k,[x,z]] of halls.entries()){
   const g=wharf.child(x,3.268,z,.711);
   g.box(0,4,0,28,8,65,k%2?'#ccad76':'#9b7254');
   for(let side of [-1,1]){
     b.quad(g.at(0,13,33),g.at(0,13,-33),g.at(side*15,8,-33),g.at(side*15,8,33),'#7a847f');
     for(let j=-27;j<31;j+=7)g.box(side*14,5,j,.73,3.5,5,blue);
   }
   b.tri(g.at(0,13,32.5),g.at(14,8,32.5),g.at(-14,8,32.5),white);
   g.face(0,4,32.6,19,7,blue);
 }
 const hull=marineHull;
 const sailer=quayFrame(b,marina.schooner);
 hull(sailer,7.6,44,6,'#203c43','#cfc5ae',true);
 rigTallShip(sailer);
 function ferry(g,length,funnel='#a2352a',series=0){
    const a=length/66;
    hull(g,9*a,33*a,4*a,blue);
    const decks=series%2===0?3:2;
    for(let i=0;i<decks;i++){
       const w=16-i*(2+series*.43),l=49-i*(10+series*1.45),h=6+i*3.42;
       g.box(0,h*a,0,w*a,4*a,l*a,white);
       g.box(0,(h+.37)*a,0,(w+.38)*a,1.83*a,(l+.42)*a,'#333e48');
       g.box(0,(h+1.61)*a,0,(w+1.9)*a,.54*a,(l+2.1)*a,white);
       for(let k=0;k<l;k+=2.87+series*.52)g.box(0,h*a,(k-l/2)*a,(w+.51)*a,2.8*a,.48*a,white);
    }
    const h=decks*3.42+4.4;
    g.box(0,(h+1.4)*a,9*a,(series===1?8:4)*a,7*a,4*a,funnel);
    g.box(0,(h+4.4)*a,9*a,(series===1?8.6:4.6)*a,1.8*a,4.6*a,tar);
    g.box(0,(h+.83)*a,-7.6*a,8.2*a,2.25*a,7.63*a,white);
    g.box(0,(h+1.1)*a,-7.66*a,8.36*a,1.04*a,7.77*a,'#294455');
    g.rod([0,h*a,-8*a],[0,(h+7.44)*a,-8*a],.267*a,white,5);
    g.box(0,(h+5.9)*a,-8*a,6.2*a,.36*a,.451*a,white);
    g.box(0,4.442*a,1.3*a,16.71*a,.52*a,47*a,funnel);
    for(const side of [-1,1]){
       const x=side*8.27*a;
       g.rod([x,5.3*a,-26*a],[x,5.3*a,26*a],.117*a,white,4);
       for(let k=-26;k<=26;k+=4)g.rod([x,4*a,k*a],[x,5.3*a,k*a],.086*a,white,4);
       for(let k of [-17,14]){
          g.rod([x,5.2*a,k*a],[x*1.036,5.2*a,k*a],.71*a,'#de5728',7,.71*a,true);
          g.rod([x*1.032,5.2*a,k*a],[x*1.048,5.2*a,k*a],.359*a,white,6,.359*a,true);
       }
    }
 }
 const rng=rand(713);
 addFleet(hull,ferry,rng,blue,white);
 const mesh=b.mesh(bayGroup,harbourMat,false,false);
 mesh.name='Aquatic Park';
 return mesh;
}
const pier=buildWharf();
