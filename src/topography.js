// Local heights for the lots and side streets. Blend from the rail profile to surveyed terrain.
const [gridX,gridZ,gridStep,gridW,gridH,gridDEM]=MAP.terrain;
function dem(x,z){
 const u=clamp((x-gridX)/gridStep,0,gridW-1.0001),v=clamp((z-gridZ)/gridStep,0,gridH-1.0001);
 const i=u|0,j=v|0,k=j*gridW+i;
 return .1*mix(mix(gridDEM[k],gridDEM[k+1],u-i),mix(gridDEM[k+gridW],gridDEM[k+gridW+1],u-i),v-j);
}
function nearestStation(x,z){
 const a=clamp(-z,S0,ST.Jackson),b=clamp(1217-x,ST.Jackson,ST.Hyde),c=clamp(719-z,ST.Hyde,MAP.turn);
 let best=Infinity,s=a;
 for(const u of [a,b,c]){
  const i=Math.round((u-S0)/DS),dist=(x-PX[i])**2+(z-PZ[i])**2;
  if(dist<best){best=dist;s=u;}
 }
 for(let k=0;k<3;k++){
   const i=Math.round((s-S0)/DS);
   s=clamp(s-(x-PX[i])*Math.sin(PT[i])-(z-PZ[i])*Math.cos(PT[i]),S0,S1);
 }
 return s;
}
const crookedTop=P(ST.Lombard);
function streetHeight(x,z){
 const t=x-crookedTop.x;
 const guide=crookedTop.y-Math.max(0,t-7)*.231;
 return mix(guide,dem(x,z),smooth((t-76)/57));
}
function originalHeight(x,z,s){
 const p=P(s);
 const d=Math.hypot(x-p.x,z-p.z);
 if(d<12)return p.y;
 const y=dem(x,z);
 const u=x-crookedTop.x,v=Math.abs(z-crookedTop.z);
 if(u>6&&u<164&&v<35){
   const near=p.y+clamp((y-p.y)*smooth((d-12)/52),-(d-12)*.24,(d-12)*.24);
   return mix(near,streetHeight(x,z),smooth((u-6)/6)*(1-smooth((v-13)/22)));
 }
 return p.y+clamp((y-p.y)*smooth((d-12)/52),-(d-12)*.24,(d-12)*.24);
}
// A DEM can span several steep property lots across one carriageway.
// Preserve the climb along each road. Limit the transverse fall to 2.2%
// on the shoulder, match the shop plinths and blend back across the yards.
const roadByMetre=new Map();
for(const node of NODES){
 if(['Market','Jackson','Hyde','Beach'].includes(node.name))continue;
 const p=P(node.s),w=node.name==='Broadway'?10:node.name==='California'?7.9:6;
 const row={p,w,ct:Math.cos(p.th),st:Math.sin(p.th)};
 for(let s=Math.floor(node.s-w-19);s<node.s+w+20;s++)roadByMetre.set(s,row);
}
// Broadway's DEM samples the two carriageways at the foot of the cut.
// Buildings, crossing traffic and the side roads sit on the rim instead.
const broadCentre=P(ST.Broadway),broadCos=Math.cos(broadCentre.th),broadSin=Math.sin(broadCentre.th);
function broadLevel(t,r){
 const slope=Math.max(0,Math.abs(t)-12);
 const rise=t>=0?slope*.0374:-slope*.111;
 const offset=P(ST.Broadway-Math.max(0,r)).y-broadCentre.y;
 return broadCentre.y+rise+offset;
}
function lotHeight(x,z){
 const bx=x-broadCentre.x,bz=z-broadCentre.z;
 if(Math.abs(bx)<150&&Math.abs(bz)<62){
   const t=bx*broadCos-bz*broadSin,zSide=bx*broadSin+bz*broadCos;
   const weight=(1-smooth((Math.abs(t)-76)/56))*(1-smooth((Math.abs(zSide-8)-22)/24));
   if(weight>0){
      const h=broadLevel(t,zSide);
      if(weight>.999999)return h;
      return mix(streetSurvey(x,z),h,weight);
   }
 }
 return streetSurvey(x,z);
}
function streetSurvey(x,z){
 const s=nearestStation(x,z),y=originalHeight(x,z,s),row=roadByMetre.get(Math.round(s));
 if(!row)return y;
 const {p,w,ct,st}=row,dx=x-p.x,dz=z-p.z;
 const t=dx*ct-dz*st,d=Math.abs(t),side=Math.abs(dz*ct+dx*st);
 if(d<=12||d>=193||side>w+19||side<.001)return y;
 const originX=p.x+t*ct,originZ=p.z-t*st;
 const level=originalHeight(originX,originZ,nearestStation(originX,originZ));
 const limit=.022*Math.max(0,side-3.39);
 const strength=smooth((d-12)/4)*smooth((193-d)/25)*smooth((w+19-side)/11);
 return mix(y,level+clamp(y-level,-limit,limit),strength);
}
function terrain(){
 // A low foundation below the opaque streets. Separate sections keep most of the city culled.
 for(let x=-1020;x<280;x+=200)for(let z=-2760;z<160;z+=200){
   const b=new Batch(),paths=new Batch(),step=10;
   const grid=[];
   for(let j=0;j<=20;j++)for(let i=0;i<=20;i++){
      const X=x+i*step,Z=z+j*step;
      const near=nearestStation(X,Z),p=P(near),d=Math.hypot(X-p.x,Z-p.z);
      let y=lotHeight(X,Z)-1.75;
      if(d<20)y=Math.min(y,p.y-2.35);
      if(X>crookedTop.x-6&&X<crookedTop.x+163&&Math.abs(Z-crookedTop.z)<23)y=Math.min(y,streetHeight(X,crookedTop.z)-2.36);
      // Lower the coarse 10 m grid under the retaining walls. The walk
      // and bridge slabs close the top, using a much denser grade grid.
      if(X>broadCentre.x-151&&X<broadCentre.x+120&&Z>broadCentre.z-7&&Z<broadCentre.z+31)
         y=Math.min(y,broadCentre.y-20.3);
      if(Z< -2600){
        const tide=-2683-clamp((X+940)/200)*113;
        y=Math.min(y,Math.max(-2,7.7+(Z+2630)*.062),(Z-tide+34)*.12-4);
      }
      grid.push([X,y,Z]);
   }
   for(let j=0;j<20;j++)for(let i=0;i<20;i++){
     const k=i+j*21;
     const park=(z+j*step<-2030&&x+i*step<-730) || (z+j*step<-2590);
     if(park)b.quad(grid[k+21],grid[k+22],grid[k+1],grid[k],'#deeadc','meadow');
     else paths.quad(grid[k+21],grid[k+22],grid[k+1],grid[k],WHITE,districtTexture(grid[k][0],grid[k][2],step));
   }
   sector(b,city,650,worldMaterial,false);
   const pavement=sector(paths,city,731,districtSkin,false,false);
   if(pavement)pavement.userData.photoRadius=2780;
 }
}
function otherSlot(s){
 if(s<=ST.Washington-6.72)return (-3.28+.25*(1-smooth(s/120)))*smooth((s-11.5)/23);
 if(s<=ST.Washington){
    const r=6.72,z=r+s-ST.Washington;
    return Math.sqrt(Math.max(0,r*r-z*z))-10;
 }
 if(s<ST.Hyde+12)return null;
 return -3.32*smooth((ST.Beach+22-s)/22);
}
function jacksonSlot(s){
 return -1.07*smooth((s-ST.Jackson-7)/11)*smooth((ST.Mason-7-s)/14);
}
