// The immediate streetscape is a second layer. Window bays, shop doors, signs, sills,
// fire escapes and corner details share a small number of culled meshes.
const frontCache=new Map();
// Project the actual stoop, including the posts of its handrail, onto
// the local street axes. A footprint by itself ends at the front door.
const stoops=[];
function registerStoop(f,depth){
 const [x,,z]=f.at(0,0,depth*.5);
 const s=nearestStation(x,z),p=P(s);
 const co=Math.cos(p.th),si=Math.sin(p.th);
 const offset=(x-p.x)*co-(z-p.z)*si;
 if(Math.abs(offset)>15)return;
 const a=Math.abs(f.rx*co-f.rz*si),b=Math.abs(f.rx*si+f.rz*co);
 const along=.73*b+depth*.5*a,across=.73*a+depth*.5*b;
 const projected=s-(x-p.x)*si-(z-p.z)*co;
 stoops.push({s:projected,along,offset,across,x,z,rx:f.rx,rz:f.rz,depth});
}
function cornice(f,y,w,col,reach=.24,style=0){
  f.box(0,y-.133,.066,w+.04,.19,reach*.59,shade(col,.74),'blank',false);
  f.box(0,y,.102,w+.15,.13,reach*1.38,col,'blank',false);
  if(style===1){
    const count=Math.max(1,Math.floor(w/.83));
    for(let i=0;i<count;i++)f.box((i+.5-count/2)*w/count,y-.28,.111,.19,.25,.22,col,'blank',false);
  }
}
function shopNumber(lot,j,r){
 if(lot.id===30029681)return 16;
 if(lot.id===332378158&&j===1)return 10;
 if(lot.id===256037015&&j===0)return 1;
 if(lot.s>3100)return j%2===0?22:23;
 if(lot.s>1960)return 17+Math.floor(r()*5);
 if(lot.s>1200)return 13+Math.floor(r()*3);
 return [0,2,3,4,5,6,7,8,9,11,12,13,14][Math.floor(r()*13)];
}
function hangingSign(f,x,y,sign){
 const g=f.child(x,y,1.02,PI/2);
 const w=1.18,h=sign===0?4.8:3.64;
 g.box(0,0,0,w+.085,h+.11,.23,'#493d33');
 for(const q of [-1,1]){
    fascia(g.child(0,0,0,q<0?PI:0),'vertical'+sign,0,0,.123,w,h);
    f.box(x,y+q*h*.39,.49,.088,.105,.94,iron);
 }
 g.box(0,h*.52,0,w+.21,.18,.31,'#bf8751');
 g.box(0,-h*.52,0,w+.21,.17,.31,'#bf8751');
}
function canopyRoof(f,y,w,col,type,depth){
 const z=.175,d=depth,left=-w*.5,right=w*.5;
 const frontY=y-.48;
 textile(f,frontY,y,z,d,w,type==='striped'?'striped':Math.max(0,canopy.indexOf(col)));
 for(let side of [-1,1]){
    const x=(w*.5-.11)*side;
    f.rod([x,frontY-.42,.22],[x,frontY-.052,d-.035],.019,iron,5);
    f.rod([x,frontY-.067,d-.035],[x,y-.073,z],.022,iron,5);
 }
 f.box(0,frontY-.045,d-.08,w+.011,.037,.048,iron,'blank',false);
 f.face(0,frontY-.222,d+.008,w,.024,'#edd4a3');
 for(let x of [left,right])f.b.tri(f.at(x,y,z),f.at(x,frontY,d),f.at(x,frontY-.22,z),shade(col,.8));
}
function shopFront(f,lot,w,groundH,r){
 const n=clamp(Math.round(w/(lot.group==='shop'?8.8:7.1)),1,10),unit=w/n,brick=lot.id===30029681;
 const baseColor=brick?'#aa593d':blend(lot.tint,'#eddcc8',.27);
 const shopH=Math.min(lot.h-.12,groundH);
 for(let j=0;j<n;j++){
   const x=(j+.5-n*.5)*unit,of=f.at(x);
   const gy=lotHeight(of[0],of[2])-lot.y+.16;
   const h=clamp(shopH-gy,.6,4.95);
   const g=f.child(x,gy,.05);
   const sign=lot.id===-1547963?[8,11,2,3,4,0,9,7,6,12][j]:shopNumber(lot,j,r);
   noteFrontTenant(g,sign);
   const dark=choose(r,['#343739','#382a24','#29524e','#4b4141','#2a3538']);
   const sill=blend(baseColor,'#423026',.29);
   const width=unit-.46;
   const doorway=width>4.2?1.42:0;
   const glassTop=Math.min(h-.82,3.1);
   const nBays=Math.max(1,Math.floor((width-doorway)/2.75));
   const displayW=(width-doorway)/nBays;
   // Accessible storefront, narrow piers and lit fanlights under the cornice.
   g.box(0,glassTop/2,.018,width+.06,glassTop+.12,.078,dark,'blank',false);
   g.box(0,-.11,.04,unit,.46,.12,sill,'blank',false);
   if(doorway){
     const doorX=(width-doorway)/2;
     displayCase(g,doorX,glassTop*.48,.083,doorway-.12,glassTop*.96,sign,j+1,true);
     g.box(doorX,.035,.23,doorway+.08,.1,.4,shade(sill,1.44));
   }
   for(let k=0;k<nBays;k++){
      const dx=-width/2+displayW*(k+.5);
      displayCase(g,dx,glassTop*.49,.095,displayW-.055,glassTop*.96,sign,j+k);
      g.box(dx,.18,.154,displayW,.28,.20,dark,'blank',false);
      g.box(dx,.366,.173,displayW,.072,.22,shade(sill,1.4),'blank',false);
   }
   for(let q of [-1,1]){
      const at=q*(unit-.21)/2;
      g.box(at,h*.46,.137,.32,h*1.12,.32,baseColor,brick?'masonry':'limestone',false);
      g.box(at,.225,.199,.4,.63,.37,sill,'blank',false);
      g.box(at,glassTop-.055,.206,.43,.17,.38,shade(baseColor,1.09),'blank',false);
   }
   const signY=glassTop+.36;
   const signWidth=Math.min(width,9.4);
   g.box(0,signY,.141,width+.09,.76,.28,dark,'blank',false);
   fascia(g,sign,0,signY,.29,signWidth,.65);
   g.box(0,signY+.404,.20,width+.22,.079,.4,baseColor,'blank',false);
   const up=h-signY-.482;
   if(up>.105){
      const Y=signY+.435+up*.5;
      const panes=Math.max(2,Math.round(width/.674));
      g.face(0,Y,.219,width+.012,up+.059,dark);
      for(let i=0;i<panes;i++){
         const dx=width*((i+.5)/panes-.5);
         const c=(i+sign)%4===0?'#9c7550':'#53646b';
         g.face(dx,Y,.24,width/panes-.046,up-.025,c,'blank',[1,1.065,.369,.456]);
         if(up>.321)g.face(dx,Y-.064,.254,width/panes-.02,.024,'#897254');
      }
      g.box(0,Y+up*.473,.191,width,.054,.133,shade(baseColor,.831),'blank',false);
   }
   if(sign%4!==1&&!brick&&unit>3.65&&h>2.75){
     canopyRoof(g,glassTop-.035,width-.05,canopy[sign%canopy.length],sign%6===0?'striped':'solid',1.36);
   }
 }
 if(w>7.2&&lot.h>9&&(lot.id===256037015||lot.id===79375215||lot.id===35024390||lot.id===332378158||lot.id===35024395||r()<.25)){
    const hotel=[256037015,79375215,35024390,332378158].includes(lot.id);
    hangingSign(f,w*.32,groundH+2.45,hotel?0:1+Math.floor(r()*3));
 }
}
function residence(f,lot,w,h,r){
 const garageCount=Math.max(1,Math.floor(w/6.2)),entrySide=r()>.5?1:-1;
 for(let j=0;j<garageCount;j++){
    const len=w/garageCount,x=(j+.5-garageCount/2)*len;
    const entry=len>=5.3?1.62:0;
    const dx=x-entry*entrySide/2,gw=clamp(len-entry-.9,2.1,4.87);
    const pos=f.at(dx);
    const gy=lotHeight(pos[0],pos[2])-lot.y+.155;
    const z=.075;
    const g=f.child(dx,gy,z);
    const shadeC=blend(lot.tint,'#403533',.32);
    const gh=clamp(h-gy-.42,1.92,2.48);
    garageDoor(g,gw,gh,choose(r,['#fffaf0','#ccb293','#c1bab0','#a5b9be']),Math.abs(lot.id+j),shadeC);
    if(entry){
       const ex=x+(len-entry)*entrySide/2-entrySide*.185,a=f.at(ex);
       const ey=lotHeight(a[0],a[2])-lot.y+.18;
       const door=f.child(ex,ey,z);const stepN=clamp(Math.round((h-ey-2.39)/.16),1,5);
       entrySteps(door,stepN,h-ey,lot.id+j*7);
    }
 }
}
function bayWindow(f,x,start,height,w,stories,tint,trim,r,win){
 const g=f.child(x,start,.038);
 const sideW=w*.207,mainW=w-sideW*2,reach=clamp(w*.235,.5,.81),depth=reach-.045;
 const angle=Math.atan2(depth,sideW),sideLen=Math.hypot(sideW,depth);
 const faces=[[-(mainW+sideW)/2,reach*.5,-angle,sideLen],[0,reach,0,mainW],[(mainW+sideW)/2,reach*.5,angle,sideLen]];
 const step=height/stories;
 for(let [u,z,theta,width]of faces){
    const side=g.child(u,0,z,theta);
    wallFace(side,0,height/2,0,width+.035,height,tint,'clapboard',[.64,.64,1,1]);
    side.box(-width/2,height/2,.045,.09,height,.09,trim,'blank',false);
    side.box(width/2,height/2,.045,.09,height,.09,trim,'blank',false);
    for(let j=0;j<stories;j++){
       const h=clamp(step*.695,1.42,2.28),y=step*(j+.526);
       sash(side,0,y,.022,width-.114,h,trim,win+j,1);
       side.box(0,y-h/2-.056,.065,width+.045,.122,.173,trim,'blank',false);
       if(!theta)side.box(0,y+h/2+.07,.081,width+.088,.124,.193,trim,'blank',false);
    }
    side.box(0,height-.04,.062,width+.086,.24,.18,trim);
    side.box(0,.075,.053,width+.09,.18,.18,shade(trim,.76));
    side.box(0,-.008,.081,width+.094,.054,.194,shade(trim,.84),'blank',false);
    if(!theta)for(const q of [-1,1]){
       const corbel=side.child(q*(width*.5-.109),-.062,-.025);
       corbel.box(0,0,-.11,.155,.072,.353,trim,'blank',false);
       corbel.box(0,-.079,-.195,.111,.111,.183,shade(trim,.862),'blank',false);
    }
    const a=side.at(-width/2,0,0),b=side.at(width/2,0,0);
    g.b.tri(a,b,g.at(0,-.065,0),shade(trim,.698));
    g.b.tri(side.at(-width/2,height),g.at(0,height+.48),side.at(width/2,height),'#514541');
 }
}
function fireEscape(f,x,hLevel,stories,y0){
 const width=2.85;
 const g=f.child(x,y0,.16);
 for(let k=0;k<Math.min(6,stories);k++){
   const y=k*hLevel+.23;
   g.box(0,y,.54,width,.104,1.14,deepIron,'ironwork');
   for(let i=0;i<3;i++)g.box(0,y+(i===2?.956:i===1?.32:.13),1.08,width,.043,.046,iron);
   for(let i=0;i<12;i++)g.face((i-5.5)*width/11.1,y+.52,1.096,.032,.94,deepIron);
   for(let sign of [-1,1]){
     g.box(sign*1.4,y+.98,.54,.052,.055,1.10,deepIron);
     g.rod([sign*1.19,y-.72,.02],[sign*1.19,y,1.02],.034,iron,4);
   }
   if(k<stories-1){
     const a=k%2===0?-1:1;
     const bar=(x1,x2,r)=>g.rod([x1*a,y,.85],[x2*a,y+hLevel,.85],r,deepIron,4);
     bar(-1.26,.34,.034);bar(-.73,.87,.034);
     for(let j=1;j<11;j++)g.face((-1+1.6*j/11)*a,y+hLevel*j/11,.85,.62,.046,iron);
   }
 }
}
// In a few blocks the mapper has already traced the individual angled sides
// of bay windows. Dress those short faces in place to keep the footprint intact.
function surveyBay(lot,e){
 const {s,h,tint,d}=lot,{f:orig,x,z,w}=e;
 const p=P(nearestStation(x,z)),dx=p.x-x,dz=p.z-z;
 const facing=-dx*orig.rz+dz*orig.rx,dist=Math.hypot(dx,dz);
 if(d>23||dist>28||h<3.48||facing< -1.5||w<.72)return false;
 const key=Math.floor(s/58);
 if(!frontCache.has(key))frontCache.set(key,new Batch());
 const f=new Frame(frontCache.get(key),orig.at(0,0,.04),orig.rx,orig.rz);
 const gy=lotHeight(x,z)-lot.y,top=h-.35,n=clamp(Math.round((top-gy)/3.17),1,10),step=(top-gy)/n;
 wallFace(f,0,(top+gy-1.2)/2,0,w,h-gy+1.2,tint,'clapboard',[.41,.41,.93,1]);
 const trim=blend(tint,creamPaint,.8),lc=shade(tint,.64);
 wallFace(f,0,gy+.33,.018,w,1.01,lc,'limestone');
 for(let i=0;i<n;i++){
   const mid=gy+(i+.52)*step,frameW=Math.min(1.54,w-.17),frameH=Math.min(2.21,i===0?step*.43:step*.715);
   if(frameH<.5||frameW<.43)continue;
   f.face(0,mid,.02,frameW+.069,frameH+.09,lc);
   sash(f,0,mid,.04,frameW,frameH,trim,lot.id+i,1);
   f.box(0,mid-frameH*.5-.02,.063,frameW+.14,.117,.145,trim,'blank',false);
   if(i>0||n===1)f.face(0,mid+frameH*.5+.02,.052,frameW+.137,.123,trim);
 }
 f.face(-w/2+.03,(top+gy)/2,.067,.086,top-gy,trim);
 f.box(0,top+.06,.113,w+.06,.21,.22,trim,'blank',false);
 return true;
}
function dressEdge(lot,E){
 const {id,s,h,kind,group,tint,d}=lot;
 const {x,z,w,f:orig,dot}=E;
 if(h<3.35||d>32)return false;
 if(w<2.5)return surveyBay(lot,E);
 const p=P(nearestStation(x,z)),dx=p.x-x,dz=p.z-z;
 const toward=-dx*orig.rz+dz*orig.rx,dist=Math.hypot(dx,dz);
 // Corner walls can face an intersecting street while visible from a long way up the hill.
 const side=Math.abs(toward/dist)<.38;
 if(toward< -2.1&&!side||dist>43||side&&dist>32&&h<23)return false;
 if(!side&&toward/dist<.46&&dist>24)return false;
 const primary=!side&&dist<22&&toward>dist*.70;
 const modern=id===32946774||h>48&&s>590;
 const r=rand(id*77+Math.round(x*37+z*.1));
 const shop=primary&&(s<560||id===30029681||s>3240||s<1165&&r()<.41||s>1950&&s<2480&&r()<.32);
 const areaKey=Math.floor(s/58);
 if(!frontCache.has(areaKey))frontCache.set(areaKey,new Batch());
 const b=frontCache.get(areaKey);
 const f=new Frame(b,orig.at(0,0,.038),orig.rx,orig.rz);
 const ly=lotHeight(...E.a)-lot.y,ry=lotHeight(...E.v)-lot.y,hy=Math.max(ly,ry);
 const base=Math.min(hy+(shop?4.34:3.28),h-.56),low=Math.min(ly,ry,-1)-1.9;
 const trim=modern?'#e1ded6':choose(r,['#fff0ce','#ece3cb','#f2e2be','#e3d0a7','#f4f2de']);
 const edgeTrim=blend(trim,tint,.34);
 const commercial=shop||s<570&&h>10;
 const wallFamily=modern?'stuccoBands':commercial&&r()>.59||id===30029681?'masonry':group==='home'&&r()>.36?'clapboard':group==='shop'?'limestone':'stucco';
 const wallColor=wallFamily==='masonry'?choose(r,['#ad6955','#b98364','#ac6757','#c89480']):tint;
 const top=h-.42;
 const stories=clamp(Math.round((top-base)/3.12),0,25);
 const storyH=(top-base)/Math.max(1,stories);
 const cols=clamp(Math.round(w/(commercial?2.95:2.55)),1,28),unit=w/cols;
 const rowW=Math.min(unit*(modern?.79:.59),2.33);
 const rowH=clamp(storyH*(modern?.72:.62),1.18,2.72);
 const windows=modern?10:choose(r,[0,1,3,4,6,8]);
 const bays=primary&&!modern&&s>520&&s<3210&&stories>0&&stories<=5&&w>=4.95&&r()<(group==='home'?.89:.53);
 // Horizontal wall courses. Darkening at the base and beneath each projecting edge
 // keeps the contact shadows stable when the sun passes the far end of a block.
 wallFace(f,0,(base+low)/2,0,w,base-low,commercial?edgeTrim:blend(tint,'#b49e89',.26),'limestone',[.4,.38,.9,.93]);
 if(!primary&&E.cross)E.podium=base;
 if(shop&&w>=3.85)shopFront(f,lot,w,base,r);
 else if(primary&&w>=3.7&&h>4.5)residence(f,lot,w,base,r);
 else if(!E.podium)for(let j=0;j<cols;j++){
    const u=(j+.5-cols/2)*unit;const pl=f.at(u);
    const mid=lotHeight(pl[0],pl[2])-lot.y;
    if(base-mid>2.42)sash(f,u,mid+1.56,.049,rowW*.8,1.25,edgeTrim,windows+j);
 }
 if(stories===0){cornice(f,h,w,trim);return true;}
 for(let j=0;j<cols;j++){
    let x=(j+.5-cols/2)*unit;
    for(let k=0;k<stories;k++){
       const y=base+storyH*k;
       wallFace(f,x,y+storyH/2,.001,unit,storyH+.005,wallColor,wallFamily,[.99,1,.87,.86]);
       if(!bays){
          const win=modern?(r()>.84?12:choose(r,[10,11,13])):(r()>.62?Math.floor(r()*10):windows);
          const mid=y+storyH*.504;
          f.face(x,mid-.04,.015,rowW+.15,rowH+.19,shade(wallColor,.48));
          if(k<(primary?5:2))sash(f,x,mid,.029,rowW,rowH,edgeTrim,win+j+k*7,modern?2:0);
          else f.face(x,mid,.029,rowW,rowH,WHITE,'win'+win);
          if(primary||k<2||h>23){
             f.box(x,mid-rowH/2-.046,.061,rowW+.19,.131,.215,edgeTrim,'blank',false);
             if(commercial&&!modern&&k<3)f.box(x,mid+rowH/2+.051,.069,rowW+.21,.128,.26,edgeTrim,'blank',false);
          }
       }
    }
    if(commercial&&primary&&j>0){
       f.box(x-unit*.5,(top+base)*.5,.044,.189,top-base,.18,blend(wallColor,trim,.18),'blank',false);
    }
 }
 // Russian Hill bays with actual angled flanks. Recesses between them hold narrow sash windows.
 if(bays){
    const pairs=clamp(Math.round(w/4.18),1,6),step=w/pairs;
    for(let k=0;k<pairs;k++){
      const u=(k+.5-pairs/2)*step;
      bayWindow(f,u,base,top-base,Math.min(3.46,step*.812),stories,wallColor,trim,r,windows);
    }
 }
 if(modern)for(let j=0;j<stories;j++){
   const y=base+j*storyH;
   f.box(0,y,.237,w+.12,.25,.67,trim,'blank',false);
   f.face(0,y+.55,.465,w,.67,'#687678');
   f.face(0,y+.91,.478,w,.054,deepIron);
 }
 if(!modern)cornice(f,base-.048,w,edgeTrim,.36);
 const historic=group==='shop'||group==='hill'&&h<20;
 cornice(f,top+.19,w,trim,.44,primary&&historic?1:0);
 if(!modern)f.box(0,top-.33,.107,w+.08,.1,.26,edgeTrim,'blank',false);
 if(primary&&!modern&&w>6.1&&stories>=2&&!bays&&s<1530&&r()<.54)fireEscape(f,-w*.16,storyH,stories,base);
 if(!shop&&primary&&group==='home'&&w>4.6&&w<11&&r()>.38){
   const brow=f.child(0,h+.02,.009);
   const y=r()*.74+.62;
   b.tri(brow.at(-w*.45,0),brow.at(w*.45,0),brow.at(0,y),tint);
   for(let k of [-1,1])brow.rod([k*w*.46,0,.08],[0,y+.05,.08],.112,trim,4);
 }
 return true;
}
function frontMeshes(){
 for(const group of frontCache.values()){
    sector(group,city,162);mountWalls(group);
    if(group.aprons)sector(group.aprons,city,167,wallFinishes.get('concrete').material,false,true,'Garage aprons');
    if(group.rooms)sector(group.rooms,city,172,roomGlass,false,true);
    if(group.fascias)sector(group.fascias,city,173,fasciaSkin,false,true);
 }
 frontCache.clear();
}
