// The quieter rows between Russian Hill and the Presidio. A survey height
// conveys the principal cornice but seldom the form of a wooden roof. Give
// narrow lots a mixture of hips, paired parapets and pitched gables. Ridges
// follow the long lot axis. Use a separate stream to preserve all neighbours.
const hillDetails={near:0,town:0,far:0,hips:0,gables:0,dormers:0,bays:0,chimneys:0};
function hillsideHouse(f,w,d,h,base,where,seed,distance,front=0){
 const r=rand(seed^30875201);
 // Reserve the wider lots and the taller flats for apartment buildings.
 if(w<6.54||d<4.76||d>15.62||w>37.99||h<5.17||h>17.02||r()>(d>12?.466:.711))return false;
 if(!f.b)return true;
 hillDetails[where]++;
 const x=w*.5-.075,z=d*.5-.083;
 const face=r(),hip=face>.528,low=distance>1460;
 const roof=shade(choose(r,['#665353','#584e4a','#715341','#84604b','#69615c','#524e4b','#585c63','#7e6762','#674e45','#454b53','#766058']),.84+r()*.32);
 const paint=blend(base,choose(r,['#438980','#853b40','#928468','#375366','#c7976d','#6a8871']),.237);
 const trim=blend(base,'#fff4d8',.491);
 const rise=Math.min(h*.32,z*(hip?.458:.623)+r()*.721,3.68);
 const A=f.at(-x,.046,-z),B=f.at(-x,.046,z),C=f.at(x,.046,z),D=f.at(x,.046,-z);
 const hipRun=hip?Math.min(x*.62,z*(.76+r()*.301)):0;
 const L=f.at(-x+hipRun,rise,0),R=f.at(x-hipRun,rise,0);
 const mesh=f.b;
 // Lay the horizontal seams parallel to the eaves.
 mesh.quad(B,C,R,L,roof,'rolled',[.724,.861,1.12,1.18]);
 mesh.quad(D,A,L,R,roof,'rolled',[.812,.757,1.12,1.18]);
 if(hip){
    hillDetails.hips++;
    mesh.tri(A,B,L,shade(roof,.914),[.916,.727,1.1]);
    mesh.tri(C,D,R,shade(roof,.876),[.873,.742,1.12]);
 }else{
    hillDetails.gables++;
    mesh.tri(A,B,L,paint,[.614,.796,1.011]);mesh.tri(C,D,R,paint,[.686,.774,1.01]);
 }
 if(low)return true;
 const [X,Y,Z]=f.origin;
 const q=front||(((-729-X)*f.rx+(-1663-Z)*f.rz)<0?-1:1);
 const end=f.child(q*x,0,0,q*PI*.5);
 const strong=distance<821;
 if(!hip){
    end.face(0,.218,.114,z*2+.44,.409,trim,'blank',[.58,.524,1.11,1.16]);
    const H=Math.min(rise*.441,1.14);
    end.face(0,.466+H*.5,.15,H*1.163,H,trim);
    end.face(0,.466+H*.5,.19,H*.858,H*.759,'#4c4d49','machine');
    for(let side of [-1,1]){
       const a=end.at(side*(z+.09),-.081,.128),b=end.at(0,rise-.117,.128);
       const c=end.at(0,rise+.142,.128),e=end.at(side*(z+.09),.152,.128);
       mesh.quad(a,b,c,e,trim);
    }
 }
 // The end bay returns at an angle on either side of the centre sash.
 // Reserve this layer for an exposed street frontage, never a party wall.
 if(front&&h>6.91&&z>2.69){
    const rim=Math.min(2.44,z*.685),ext=.881;
    const N=clamp(Math.floor(h/3.03)-1,1,4),H=Math.min(N*3.31,h-3.021);
    const uv=ART.boxes.far2,pitch=(uv[2]-uv[0])*.25;
    function sash(x0,z0,x1,z1,n,colour){
       mesh.quad(end.at(x0,-H,z0),end.at(x1,-H,z1),end.at(x1,-.03,z1),end.at(x0,-.03,z0),colour,
          [uv[0],mix(uv[3],uv[1],N*.25),uv[0]+n*pitch,uv[3]],[.537,.521,1.04,.984]);
    }
    sash(-rim,.13,-rim*.553,ext,1,shade(base,.89));
    sash(-rim*.553,ext,rim*.553,ext,2,base);
    sash(rim*.553,ext,rim,.13,1,shade(base,.834));
    end.top(0,.105,.52,rim*1.38,1.012,trim);
    for(let j=0;j<=N;j++)end.face(0,-H*j/N,ext+.064,rim*1.28,.276,trim,'blank',[.456,.487,.97,.92]);
    hillDetails.bays++;
 }
 if(strong&&w>9&&r()<.587){
    // A dormer faces the nearest downhill view.
    const sign=((-729-X)*-f.rz+(-1663-Z)*f.rx)<0?-1:1;
    const k=f.child((r()-.5)*x*.778,0,0,sign<0?PI:0);
    const at=z*.73,W=Math.min(1.438,x*.295),Y1=rise*.748,Y2=Y1+.793;
    const start=rise*.232;
    k.face(0,(start+Y1)*.5,at,W*2,Y1-start,trim);
    k.face(0,(start+Y1)*.5,at+.06,W*1.47,(Y1-start)*.748,'#435362','skylight');
    mesh.tri(k.at(-W,Y1,at),k.at(W,Y1,at),k.at(0,Y2,at),paint);
    for(const s of [-1,1]){
       mesh.tri(k.at(s*W,start,at),k.at(s*W,Y1,at),k.at(s*W,Y1,.101),base);
       mesh.quad(k.at(s*W,Y1,at+.154),k.at(0,Y2,at+.154),k.at(0,Y2,.071),k.at(s*W,Y1,.071),shade(roof,.787));
    }
    hillDetails.dormers++;
 }
 if(r()<.677){
    const atX=x*.612,atZ=z*.338,y=rise+.571;
    f.box(atX,(y+rise*.552)*.5,atZ,.86,y-rise*.552,.868,'#884e3e','blank',false);
    f.top(atX,y+.064,atZ,1.021,1.036,'#beac98');
    hillDetails.chimneys++;
 }
 return true;
}
// Fit a rectangular roof behind the survey parapet. Reject irregular
// courtyards. The same clearance check protects the stair enclosures.
function fittedRidge(lot,b,where,p=roofLayout(lot),front=0){
 if(lot.h<5||lot.h>18||p.depth>16.14||p.width>41.2||p.depth<4.9)return false;
 const a=p.x0+p.width*.5,c=p.z0+p.depth*.5;
 const seed=(lot.id*94391+Math.round(lot.centroid[0]*20+lot.centroid[1]*89))|0;
 for(let k of [.993,.932,.841,.766]){
    const w=p.width*k,d=p.depth*k;
    if(!roofClear(p.ring,a,c,w*.5,d*.5))continue;
    const f=new Frame(b,[lot.centroid[0],lot.top,lot.centroid[1]],p.rx,p.rz).child(a,0,c);
    return hillsideHouse(f,w,d,lot.h,lot.tint,where,seed,Math.abs(f.origin[0]+718),front||(where==='town'&&k>.93?frontOnGrid(f,w):0));
 }
 return false;
}

// Locate the lot end on an approximate street grid. Equally plausible
// frontages keep the flush window treatment. Never build into a lane.
function frontOnGrid(f,w){
 const [x,,z]=f.origin;
 const along=Math.abs(f.rx)>.943,down=Math.abs(f.rz)>.943;
 if(!along&&!down)return 0;
 const axis=along?x+1028:z+1425,spacing=along?146.7:92.1;
 const end=(along?f.rx:f.rz)*w*.5;
 const distance=t=>Math.abs(t-spacing*Math.round(t/spacing));
 const a=distance(axis-end),b=distance(axis+end);
 if(Math.min(a,b)<7.93||Math.min(a,b)>17.57||Math.abs(a-b)<1.3)return 0;
 return a<b?-1:1;
}
