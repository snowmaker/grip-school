// 1000 Chestnut is a full-height landmark in the view from Lombard.
// The wing on Hyde steps back twice. The two windows meeting at its
// south-east corner share a sill and the same shade on the inside.
function chestnutTower(lot){
 const trim='#d4d4c8',shadeLine='#807e70',stone='#acaa94';
 const b=new Batch(),glass=new Batch(),r=rand(lot.id);
 const courses=lot.floorN-1,skirt=5.72,pitch=(lot.h-.21-skirt)/courses;
 b.roof(lot.points,lot.top-.03,'#8d8a7d');
 // Widths measured in metres from the left jamb of the local wall.
 // Keep the smaller service and stair openings between the main lights.
 const plan={
   0:[[.1,2.78],[5.6,.93],[9.21,2.13]],
   1:[[.07,2.16],[3.45,1.12]],
   2:[[.63,2.32],[5.09,1.22],[9.18,2.23],[13.99,2.81]],
   3:[[.08,2.87],[3.39,2.31],[6.83,2.38],[10.41,2.24],[13.25,2.87]],
   4:[[.1,2.81],[3.48,1.92],[7.1,1.22],[12.31,.93],[14.43,2.33]],
   5:[[1.01,1.47]],
   6:[[.49,2.41],[3.31,2.36]],
   8:[[.071,2.73],[5.02,1.07]],
   9:[[.83,1.15],[2.96,2.09],[9.77,2.24],[13.06,1.04],[17.38,2.75]],
   11:[[.08,2.71],[3.64,1.03]]
 };
 function windowWall(f,x,y,w,h,k,doors=false){
    const a=w*.5,d=h*.5,z=doors?-.186:-.087;
    // Pale anodized aluminium. A sloped sill catches the sun while
    // the bevels of the jambs face the glass.
    const steel=doors?'#beab80':'#b6bcb4';
    const x0=x-a,x1=x+a,y0=y-d,y1=y+d;
    const edge=doors?.065:.042;
    b.quad(f.at(x0,y0),f.at(x0,y0,z),f.at(x0,y1,z),f.at(x0,y1),shadeLine,'blank',[1,.66,.54,.87]);
    b.quad(f.at(x1,y0,z),f.at(x1,y0),f.at(x1,y1),f.at(x1,y1,z),shadeLine,'blank',[.61,1,.87,.5]);
    f.top(x,y1,z*.5,w,-z,'#736e64');
    f.top(x,y0,z*.5,w,-z,'#d2cabb');
    f.box(x,y0,.024,w+.046,.045,.096,trim,'blank',false);
    for(let s of [-1,1]){
       f.face(x+s*(a-.5*edge),y,z+.013,edge,h,steel);
       f.face(x,y+s*(d-.5*edge),z+.015,w,edge,steel);
    }
    const u=(k&3),v=(k>>>2)&3;
    const left=x0+edge-.003,right=x1-edge+.003;
    // A private room behind the surround with varied sun blinds.
    glass.quad(f.at(left,y0+edge-.003,z),f.at(right,y0+edge-.003,z),
       f.at(right,y1-edge+.003,z),f.at(left,y1-edge+.003,z),WHITE,
       [(u+.004)/4,(v+.004)/8,(u+.996)/4,(v+.996)/8],null,[-f.rz,0,f.rx]);
    if(doors){
       f.face(x,y1-.5,z+.028,w,.065,steel);
       f.face(x,y0+.137,z+.038,w,.17,'#a79879');
       f.box(x-.045,y,z+.049,.079,h,.071,steel,'blank',false);
       for(const s of [-1,1]){
          const at=x-.045+.105*s;
          b.rod(f.at(at,y-.38,z+.147),f.at(at,y+.13,z+.147),.019,'#e2bd69',8);
          for(const y0 of [y-.33,y+.08])b.rod(f.at(at,y0,z+.136),f.at(at,y0,z+.033),.016,'#ad8755',6);
       }
       return;
    }
    if(w>1.4){
       const parts=w>=2.48?[.24,.76]:[.55];
       for(const u of parts){
          const x=x0+w*u;
          f.face(x+.014,y,z+.008,.072,h-.045,'#505958');
          f.face(x,y,z+.035,.046,h-.035,steel);
       }
       // The lower casement swings independently of the upper picture pane.
       const u=parts[0];
       f.face(x0+w*u*.5,y0+.589,z+.031,w*u,.045,steel);
       if(parts.length>1)f.face(x1-w*u*.5,y0+.589,z+.031,w*u,.045,steel);
       if(w>2.48&&(k===5||k===7||k===9))f.face(x,y1-.205,z+.019,w*.48,.315,'#c9c0a8');
    }else{
       f.face(x,y1-.438,z+.023,w,.039,steel);
       if(k%5===2)f.face(x,y+.03,z+.011,w-.11,h-.183,'#9aa5a2');
    }
 }
 function lobby(f,w,side){
    // Slip the vestibule under the cantilever, resting the canopy on
    // ashlar piers. The floor runs level even as the street drops away.
    const height=skirt-.288;
    const x0=-w/2,x1=w/2;
    const floor=2.329;
    const enter=side===9,end=enter?x1-5.36:x0+4.68;
    const key=enter?-.93:-1.11;
    const start=enter?end:x0,finish=enter?x1:end;
    const span=finish-start,middle=(start+finish)*.5;
    const left=enter?x0:end,right=enter?end:x1;
    const origin=enter?end+.27:end-.26;
    // Let the two glass lines meet inside the outer column. Without
    // this return the dark backing of the east wall crosses the door.
    const setback=enter?.052:1.312;
    const clear=span-setback,centre=middle+(enter?-1:1)*setback/2;
    const face=f.child(centre,0,key);
    // Natural shadow beneath the projecting upper wall.
    wallFace(f,(left+right)/2,(height-7)/2,.001,right-left,height+7,stone,'limestone',[.68,.68,.58,.58]);
    const eave=f.child(0,0,.006);
    eave.box(0,skirt-.147,-.503,w,.302,1.188,trim);
    f.top(middle,floor-.026,-.764,span,1.68,'#a49e8f','blank',[.88,.88,.36,.36]);
    wallFace(f,middle,(floor-7)/2,.022,span,floor+7,'#8b8072','limestone');
    f.box(middle,floor-.123,.037,span,.18,.144,'#a0998b','blank',false);
    f.top(middle,height,-.77,span,1.67,'#7e7869');
    f.face(centre,height-.177,key,clear,.38,'#443929');
    face.face(0,3.816,-.342,clear,3.38,'#756854');
    face.face(0,2.388,-.03,clear,.138,'#605444');
    // Close the side reveals behind the stone piers.
    for(const side of [-1,1])face.child(side*clear/2,0,-.21,-side*PI/2).face(0,3.84,0,.55,3.17,'#72665c');
    const posts=[origin];
    if(enter)posts.push(x1-.352);
    for(const x of posts){
       const g=f.child(x,0,-.305);
       g.box(0,(height-2)/2,0,.437,height+2,.589,'#827665');
       for(let j=-1;j<=8;j++){
          const base=floor+(height-floor)*j/9;
          const h=(height-floor)/9-.014;
          g.box(0,base+h*.5,0,.467,h,.614,blend('#a19278','#c1b798',r()),'limestone');
       }
       f.face(x,5.194,.013,.462,.162,'#81725c');
    }
    const port=enter?2.21:1.19;
    for(const t of [-1,1]){
       const sideW=(clear-port)/2;
       const x=t*(clear+port)*.25;
       windowWall(face,x,3.765,sideW,2.85,1);
       f.face(x+centre,3.765,key-.055,.05,2.83,'#d9ceaa');
    }
    windowWall(face,0,3.765,port,2.85,0,enter);
    for(let j=-1;j<=1;j++)f.box(middle+j*1.05,5.382,-.477,.189,.028,.168,'#fff1bc');
    if(enter){
       // A flush call box, canopy strip and recessed transom.
       f.box(origin,3.602,.062,.19,.336,.051,'#342f2b');
       for(let j=0;j<4;j++)f.face(origin,3.683-.04*j,.096,.124,.018,'#c5b899');
       f.face(middle,5.608,.097,span-.18,.032,'#988979');
       // The sill is level. Two honed stone treads return below it to
       // follow the falling footway without tilting the door or its frame.
       for(let step=0;step<3;step++){
          const reach=.234+step*.296,top=floor-.022-step*.142;
          f.box(middle,top-.47,reach-.147,3.53,.94,.309,'#877f70','limestone');
          f.box(middle,top-.018,reach-.129,3.58,.046,.372,'#d1c8b7','blank',false);
          f.face(middle,top-.031,reach+.061,3.51,.023,'#807973');
       }
       for(const side of [-1,1]){
          const x=middle+side*1.63;
          const a=f.at(x,floor+.817,-.331),d=f.at(x,floor+.817,.091),e=f.at(x,floor+.54,.748);
          for(const z of [-.31,.699]){
             const y=z<0?floor+.817:floor+.552;
             b.rod(f.at(x,y-.866,z),f.at(x,y,z),.023,'#554b3a',9);
          }
          b.rod(a,d,.026,'#b79555',9,.026,true);b.rod(d,e,.026,'#ba9e6b',9,.026,true);
       }
       // Cast-metal house numbers stand out from the recessed transom.
       f.box(middle,5.531,.12,1.317,.318,.065,'#3a3932','blank',false);
       const number=f.child(middle,5.53,.163);
       number.box(-.34,0,0,.029,.203,.026,'#eddab1');
       number.box(-.368,.077,0,.057,.028,.026,'#dfbf7d');
       for(let n=0;n<3;n++){
          const p=i=>number.at(-.138+.238*n+.078*Math.cos(i*PI/8),.095*Math.sin(i*PI/8),0);
          for(let i=0;i<16;i++)b.rod(p(i),p(i+1),.013,'#ead5a7',6);
       }
       const shutter=f.child(-2.52,0,.068);
       garageDoor(shutter,5.46,5.12,'#c4b99f',10,trim);
       f.face(-8.21,4.536,.032,1.678,.586,'#3d3c38');
       for(let j=0;j<8;j++)f.face(-8.21,4.296+j*.067,.053,1.66,.026,'#8c8a7f');
    }
 }
 for(let i=0;i<lot.points.length;i++){
    const {w,f}=lotEdge(lot,i,b);
    const lights=plan[i]||[],edge=w*.5;
    const main=i===8||i===9;
    if(main)lobby(f,w,i);
    else{
       wallFace(f,0,(skirt-8)/2,0,w,skirt+8,stone,'limestone',[.58,.58,.76,.76]);
       f.box(0,skirt-.114,-.097,w,.228,.343,trim,'blank',false);
       if(i===4){
         garageDoor(f.child(w*.24,0,.055),4.009,.572,'#bfb4a2',5,trim);
         for(let j=0;j<3;j++)sash(f,-w*.31+4.52*j,3.51,.035,2.37,1.708,'#7a7a6f',4+j);
         sash(f,1.02,-.624,.046,2.26,1.232,'#74776e',11);
         f.box(0,1.39,.016,w,.193,.178,'#a99b84','blank',false);
         for(const u of [-7.51,-2.98,1.539,6.331]){
            const endsAt=u===1.539?1.286:-5.755;
            f.box(u,(5.496+endsAt)*.5,-.074,.304,5.496-endsAt,.288,'#aca290','limestone',false);
         }
       }
       if(i===6)for(let j=0;j<2;j++)sash(f,(j-.5)*2.918,3.47,.036,2.242,1.93,trim,5+j);
    }
    const joint='#c8c2b3';
    for(let j=0;j<courses;j++){
       const y=skirt+j*pitch;
       let from=-edge;
       for(const [x,span]of lights){
          const u=x-edge;
          const wrap=span>2.56,service=span<1.23;
          const sill=service?1.03:wrap?.291:.634,head=pitch-.23;
          const tone=blend('#dedacf','#faf7ee',.37+.109*r());
          if(u-from>.001)wallFace(f,(from+u)*.5,y+pitch*.5,0,u-from,pitch,tone,'stucco');
          wallFace(f,u+span*.5,y+sill*.5,0,span,sill,tone,'stucco');
          wallFace(f,u+span*.5,y+(head+pitch)*.5,0,span,pitch-head,tone,'stucco',[.8,.8,.97,.97]);
          windowWall(f,u+span*.5,y+(sill+head)*.5,span,head-sill,wrap?(j*13+3)%16:Math.floor(r()*16));
          from=u+span;
       }
       if(edge-from>.001)wallFace(f,(from+edge)*.5,y+pitch*.5,0,edge-from,pitch,'#ece7dc','stucco');
       f.face(0,y+.034,.034,w,.037,joint);
    }
    if(i===9||i===4){
       const axis=i===9?-3.266:-3.49;
       f.face(axis+.036,(skirt+lot.h)/2,.005,.342,lot.h-skirt,'#b5afa4');
       f.box(axis,(skirt+lot.h)/2,.066,.231,lot.h-skirt,.267,trim,'blank',false);
    }
    f.box(0,lot.h-.113,-.023,w+.012,.226,.184,'#d3cfc3','blank',false);
    f.box(0,lot.h-.007,-.037,w+.015,.029,.225,'#f0ebe2','blank',false);
 }
 const tag='Chestnut 1000';
 for(const [key,g]of b.facades)sector(g,city,423,wallFinishes.get(key).material,true,true,tag);
 if(b.aprons)sector(b.aprons,city,423,wallFinishes.get('concrete').material,false,true,'Garage aprons');
 sector(b.rooms,city,423,roomGlass,false,true,tag);
 sector(b,city,423,worldMaterial,true,true,tag);
 sector(glass,city,423,roomGlass,false,true,tag);
}

// The second tall apartment block on Chestnut is visible behind the
// lower houses. Its sun decks are recessed between concrete blades.
function chestnutWest(lot,b){
 const seeded=rand(lot.id),tone='#e4dfd3',cap='#f6f1e3',shadow='#726f6a';
 const rise=(lot.h-4.2)/(lot.floorN-1);
 b.roof(lot.points,lot.top,'#898784');
 for(let i=0;i<4;i++){
    const {f,w}=lotEdge(lot,i,b);
    const blank=i===3||i===1;
    f.face(0,-2.91,0,w,13.82,'#aa9c8b','limestone');
    f.face(0,lot.h-.13,.044,w,.28,tone);
    if(blank){
       // A blank shear wall between the two vertical banks of terraces.
       f.face(0,lot.h*.5,0,w-8.34,lot.h,tone,'stuccoBands');
       for(const side of [-1,1]){
          const u=side*(w*.5-2.10);
          f.box(u-side*2,lot.h*.5,-.104,.22,lot.h,.378,cap,'blank',false);
          f.box(u+side*1.996,lot.h*.5,-.181,.163,lot.h,.529,cap,'blank',false);
          for(let j=0;j<lot.floorN-1;j++){
             const y=4+rise*j;
             f.face(u,y+rise*.5,-.326,4.19,rise,shade('#c7c9c7',.5),'win10',[.75,.75,.46,.46]);
             f.box(u,y,-.037,4.21,.216,.781,tone,'blank',false);
             f.face(u,y+.559,.242,4.012,.781,blend(shadow,'#abb5ad',seeded()*.75));
             f.face(u,y+1.007,.254,4.046,.055,cap);
          }
       }
    }else{
       f.face(0,(lot.h+4)*.5,0,w,lot.h-4,tone,'stuccoBands');
       for(let j=0;j<lot.floorN-1;j++){
          const y=4+rise*j;
          for(const [x,width] of [[-16.81,1.41],[-14.29,2.64],[-9.52,1.59],[-7.23,1.59],[-3.42,2.53],[3.38,2.53],[7.44,1.59],[10.22,1.59],[14.41,2.64],[16.94,1.41]]){
             const u=i===2?x:-x;
             const tint=blend('#bcc3c0','#fcf5ec',seeded());
             f.face(u,y+1.742,.061,width,1.796,tint,width>2?'win10':seeded()>.5?'win3':'win8');
             f.face(u,y+.782,.079,width+.18,.102,shade(tone,.669));
          }
          f.face(0,y+.023,.042,w,.069,'#c5c0b6');
       }
       for(const x of [-11.98,0,11.98])f.box(x,lot.h*.5,.024,.226,lot.h,.409,cap,'blank',false);
    }
 }
}
