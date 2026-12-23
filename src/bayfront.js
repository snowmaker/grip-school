// Neighbouring storefronts can share a landlord but should not all have
// the same sign. Pick the nearest unused business on this face of the block.
const crossShops=[];
function marketTenant(lot,f,id,j){
 const x=f.origin[0],z=f.origin[2];
 if(id===16)return id;
 const choices=lot.s<788?[3,7,6,4,8,12,14,2,11,9,0,17,5,20]:
   lot.s>3180?[22,21,23,19,9,4,5,20,11,13,2,7]:
   [17,18,19,20,21,7,4,13,12,9,8,6,11,3,2];
 const blocked=new Set();
 for(const a of crossShops){
    if(Math.abs(a.x-x)>59||Math.abs(a.z-z)>59)continue;
    if((a.x-x)**2+(a.z-z)**2<59*59)blocked.add(a.id);
 }
 let t=id;
 const start=Math.abs(lot.id+j*7)%choices.length;
 if(blocked.has(t))for(let k=0;k<choices.length;k++){
    const u=choices[(start+k)%choices.length];
    if(!blocked.has(u)){t=u;break;}
 }
 crossShops.push({id:t,x,z});
 return t;
}
function noteFrontTenant(g,id){
 crossShops.push({x:g.origin[0],z:g.origin[2],id,main:true});
}

// The city's long walls retain their continuous window atlas at a distance.
// Give selected exposed cross-street windows a recessed sash, a projecting
// sill and a lintel. The frame sits outside the fallback wall at both LODs.
const upperFaces={bays:0,sashes:0,rooms:0,sets:0};
function crossSash(f,x,y,w,h,trim,salt,style,lead){
 const g=f.child(x,y,0),A=w*.5,C=h*.5;
 const deep=style===0||style===4;
 const paint=deep?shade(trim,.692):trim;
 const lintel=style===4?blend(trim,'#ba9870',.57):trim;
 const rim=shade(trim,.935),shadow=shade(trim,.408);
 const thick=lead?.127:.096;
 const step=lead?.17:.119;
 g.face(0,-.047,.011,w+.212,h+.238,shadow);
 if(lead){
    sash(g,0,0,.023,w,h,paint,salt,deep?2:style===2?1:0);
    upperFaces.rooms++;
 }else{
    const tint=shade('#cbdbdd',.815+(salt&3)*.053);
    g.face(0,0,.024,w,h,tint,'win'+(salt&7),[.82,.83,.752,.73]);
    g.face(0,.04,.062,w,.074,trim);
    if(w>1.43)g.face(0,0,.062,.071,h,trim);
 }
 for(const sign of [-1,1]){
    const a=sign*(A-.012);
    g.b.quad(g.at(a,-C,.021),g.at(a,-C,step),g.at(a,C,step),g.at(a,C,.021),
       shade(trim,sign>0?.73:.54),'blank',[.47,.78,.894,.392]);
    g.face(a+sign*thick*.5,0,step,thick,h+.076,rim,'blank',[.677,.682,.874,.896]);
 }
 const cap=lead?.323:.264;
 const len=w+2*thick+.195;
 g.top(0,-C+.009,cap*.5,len,cap,trim);
 g.face(0,-C-.064,cap,len,.145,shade(lintel,.78),'blank',[.634,.673,1,1]);
 g.face(0,-C-.151,.028,len*.947,.076,shadow);
 g.face(0,C+.077,step+.054,len,.159,lintel);
 g.b.quad(g.at(-len/2,C,.01),g.at(len/2,C,.01),
          g.at(len/2,C,step+.055),g.at(-len/2,C,step+.055),shadow);
 if(lead&&deep){
    g.top(0,C+.153,step*.624,len+.086,step*1.403,trim);
    g.face(0,C+.203,step*1.319,len+.086,.088,rim);
 }
 upperFaces.sashes++;
}
function streetUpper(lot,E,x,span,size,step,rise,base,n,depth,slot){
 const range=E.cross;
 if(!range||E.finished||lot.tower||n<1||n>12||step<1.88)return;
 const a=(x-span*.5+E.w*.5),c=a+span;
 if(c<range[0]*.1+.25||a>range[1]*.1-.25)return;
 const key=Math.floor(lot.s/58);
 const d=E.f.at(x,0,depth);
 const p=P(nearestStation(d[0],d[2]));
 const distance=Math.hypot(p.x-d[0],p.z-d[2]);
 const important=Math.abs(lot.s-ST.Broadway)<71||Math.abs(lot.s-ST.California)<37||
                 Math.abs(lot.s-ST.Lombard)<57||Math.abs(lot.s-ST.Mason)<41;
 if(distance>(important?113:53))return;
 const lead=distance<41||important&&distance<79;
 const tiers=Math.min(n,important?6:4),height=rise*tiers;
 if(!frontCache.has(key))frontCache.set(key,new Batch());
 const batch=frontCache.get(key),rng=rand(lot.id*235+slot*131+E.i);
 const style=lot.type;
 const origin=E.f.at(x,base,depth+.166);
 const f=new Frame(batch,origin,E.f.rx,E.f.rz);
 const painted=style===2||style===3;
 const mood=choose(rand(lot.id|0),['#f2e2c9','#ebdfba','#cfdbcb','#c8d9dc','#eee8da','#d3c4a4']);
 const trim=blend(lot.tint,mood,style===4?.631:.794);
 const paint=blend(lot.tint,style===4?'#934f46':'#b9a590',style===4?.35:.114);
 const keyStone=style===4?'masonry':painted?'clapboard':style===0?'limestone':'stucco';
 wallFace(f,0,height/2,0,span+.009,height+.029,paint,keyStone,[.733,.713,.938,.938]);
 const lip=lead?.371:.253;
 f.top(0,.081,lip*.36,span+.088,lip*1.495,trim);
 f.face(0,-.017,lip*1.087,span+.086,.186,trim,'blank',[.39,.41,.961,.944]);
 f.face(0,.163,.072,span,.177,shade(paint,.609));
 if(slot===0){
    f.face(-span/2+.092,height*.5,.154,.181,height,trim);
    f.b.quad(f.at(-span/2,0,-.218),f.at(-span/2,0,.154),f.at(-span/2,height,.154),f.at(-span/2,height,-.218),shade(paint,.7));
 }
 if(n===tiers){
    f.face(0,height-.248,lip*.679,span+.097,.188,trim);
    f.face(0,height-.391,.044,span,.117,shade(paint,.454));
    f.top(0,height-.027,lip*.452,span+.141,lip*1.782,trim);
    f.face(0,height-.105,lip*1.31,span+.137,.177,trim,'blank',[.718,.797,.953,.978]);
 }
 const realBay=tiers===n&&tiers>=2&&rise>2.54&&step>2.29&&step<4.19&&painted&&important&&distance<97;
 for(let k=0;k<size;k++){
    const u=(k+.5-size*.5)*step;
    if(realBay&&((slot+k+lot.id)&1)===0){
       bayWindow(f,u,.271,height-.715,step*.974,tiers,shade(paint,1.024),trim,rng,slot+lot.id+k);
       upperFaces.bays++;
       continue;
    }
    for(let j=0;j<tiers;j++){
       const y=rise*(j+.509);
       const w=Math.min(step*(style===0?.716:style===3?.551:.624),2.337),h=Math.min(rise*.609,2.27);
       crossSash(f,u,y,w,h,trim,lot.id+slot*7+j*3+k,style,lead);
    }
 }
 upperFaces.sets++;
}

function thresholdReturn(f,w,trim){
 const width=w+.218,half=width*.5,range=[.115,.37];
 const base=Math.max(.046,pavementAt(f,-half,range[0]),pavementAt(f,half,range[0]),
                     pavementAt(f,-half,range[1]),pavementAt(f,half,range[1]))+.014;
 const rock=shade(trim,.71);
 for(const side of [-1,1]){
    const x=half*side;
    f.b.quad(f.at(x,pavementAt(f,x,range[0])-.176,range[0]),f.at(x,pavementAt(f,x,range[1])-.176,range[1]),
       f.at(x,base,range[1]),f.at(x,base,range[0]),rock);
 }
 const z=range[1];
 f.b.quad(f.at(-half,pavementAt(f,-half,z)-.164,z),f.at(half,pavementAt(f,half,z)-.164,z),
    f.at(half,base,z),f.at(-half,base,z),rock,'blank',[.491,.492,.819,.827]);
 f.top(0,base,.216,width,.311,trim);
 f.face(0,base+.086,.145,w-.097,.108,'#866033');
}
function shopBrackets(f,x0,x1,top,col,id){
 const depth=.79;
 const steel=shade(col,.64);
 const q=f.child(0,top,.152);
 const ribbon=(u,y)=>q.at(u,y,depth);
 for(const x of [x0+.19,x1-.19]){
   q.rod([x,-.527,.019],[x,.012,depth-.029],.027,steel,6);
   q.rod([x,.063,.059],[x,.071,depth],.027,steel,6);
 }
 const hue=['#45544a','#614338','#515961','#4c4640'][(id+421)&3];
 q.b.quad(q.at(x0,.159,.026),q.at(x1,.159,.026),ribbon(x1,.041),ribbon(x0,.041),hue);
 q.face(0,.01,depth,x1-x0,.105,col);
}
