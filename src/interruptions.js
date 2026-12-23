// Service-only pieces are built at first sight and reused across runs.
// No mesh advances its own clock. A photograph or a reverse seek is evaluated
// with exactly the same event, station, heading and recorded time as the ride.
const serviceProps=new Map();
function hideServiceProps(){
 for(const rig of serviceProps.values())rig.root.visible=false;
}
function roadPart(parent,draw,material=worldMaterial,shadow=true){
 const b=new Batch(),f=new Frame(b,[0,0,0]);
 draw(f,b);
 return b.mesh(parent,material,shadow,shadow);
}
function routeLettering(parent,x,y,z,w,h,width,height,draw){
 const map=canvasTex(width,height,draw);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map}));
 m.position.set(x,y,z);
 parent.add(m);
 return m;
}
function amberHalos(parent,points,width){
 const halos=group(parent);
 const material=new THREE.MeshBasicMaterial({color:'#ffa727',fog:false,map:signalGlass,
    depthWrite:false,transparent:true,toneMapped:false,blending:THREE.AdditiveBlending});
 const pane=new THREE.PlaneGeometry(width,width);
 for(const p of points){
    const m=new THREE.Mesh(pane,material);halos.add(m);
    m.position.fromArray(p);
 }
 return halos;
}
function autoKit(root){
 const shell='#fffdf6',glass='#182737',metal='#36404b';
 // Add housings to the station wagon. Only the small amber indicators
 // light up, never the painted body, scanner cover or silhouette.
 roadPart(root,f=>{
    function pod(x,y,z,r,h){
       const tube=(lo,hi,a,b,c)=>f.rod([x,y+lo*h,z],[x,y+hi*h,z],r*a,c,24,r*b,true);
       tube(0,.24,.83,1,shell);
       tube(.24,.71,.973,.973,glass);
       tube(.31,.36,.984,.984,'#628399');
       tube(.62,.68,.981,.981,'#364d5d');
       tube(.71,.88,1,1,shell);
       tube(.88,1,1,.66,shell);
       for(let i=-2;i<=2;i++){
          const n=Math.sin(i*.51),m=Math.cos(i*.51);
          f.rod([x+r*n*.93,y+h*.484,z+r*m*.93],[x+r*n,y+h*.484,z+r*m],.096*r,'#0f141d',10,.087*r,true);
       }
    }
    pod(0,1.703,-.19,.392,.28);
    pod(0,1.971,-.19,.202,.212);
    for(const q of [-1,1]){
       f.box(q*.49,1.727,-.207,.102,.109,1.24,metal);
       pod(q*.598,1.731,.196,.104,.141);
       pod(q*.92,.938,1.192,.101,.166);
       f.box(q*.64,.756,2.26,.251,.053,.065,'#b36a29');
       f.box(q*.944,.877,.12,.016,.06,1.64,'#62adab');
       f.box(q*.935,.588,.12,.019,.017,1.64,'#dee4df');
       f.box(q*.658,.917,2.106,.117,.061,.055,glass);
    }
    f.box(0,.611,2.317,.161,.055,.068,glass);
 });
 const cone=roadPart(root,f=>{
    f.box(.055,1.016,1.676,.444,.042,.444,'#39373b');
    f.box(.055,1.043,1.676,.402,.025,.402,'#e5440d');
    const band=(u,v,tint)=>f.rod([.055,1.05+u*.64,1.676],[.055,1.05+v*.64,1.676],.18-u*.14,tint,22,.18-v*.14,true);
    band(0,.24,'#ff4b08');band(.24,.412,shell);band(.412,.637,'#ff4b08');band(.637,.783,shell);band(.783,1,'#ff4b08');
    f.rod([.055,1.69,1.676],[.055,1.695,1.676],.031,'#6e210d',12,.031,true);
 });
 const glow=group(root),lights=[];
 roadPart(glow,f=>{
    for(const q of [-1,1]){
       f.box(q*.64,.756,2.327,.243,.053,.018,WHITE);
       f.box(q*.975,.88,.612,.053,.038,.097,WHITE);
       lights.push([q*.66,.757,2.352]);
    }
 },new THREE.MeshBasicMaterial({color:'#ffca42',toneMapped:false}),false);
 amberHalos(glow,lights,.818);
 return (e,t)=>{
    const {advance,x,yaw}=taxiPath(e,t);
    // Nose towards Powell. Reverse clear of the running line and into
    // the open curb cut. Use the empty interior and the normal tyre wash.
    const station=e.s+2.347+advance,r=P(station),pos=offsetPoint(station,x,.02);
    const facing=r.th+yaw,pitch=Math.atan(r.g)*Math.cos(yaw);
    root.position.fromArray(pos);
    root.rotation.set(pitch,facing,0,'YXZ');
    cone.visible=e.cone;glow.visible=roadView(e,t).flash;
    carPlace({kind:'park',id:2,sign:-1,s:e.s-advance/(.471*.347)},0,t,null,
       {pos,yaw:facing,pitch,x});
 };
}
function yieldStand(parent){
 const stand=group(parent);
 roadPart(stand,f=>{
    f.box(0,.071,0,.39,.142,.394,'#4a4a43');
    f.rod([0,.096,-.049],[0,2.59,-.049],.049,'#626462',12);
    f.box(0,1.94,0,1.05,.67,.081,'#292728');
    for(const q of [-1,1]){
       f.rod([q*.244,2.48,-.082],[q*.244,2.48,.04],.186,'#26292c',20,.186,true);
       f.rod([q*.244,2.48,.04],[q*.244,2.48,.052],.143,'#a85114',20,.143,true);
       f.box(q*.244,2.646,.054,.362,.035,.23,'#363236');
    }
 });
 routeLettering(stand,0,1.94,.043,1.033,.656,384,240,(g,w,h)=>{
    fillRect(g,'#ffc536',0,0,w,h);
    g.lineWidth=8;g.strokeStyle='#231f1b';g.strokeRect(8,8,w-16,h-16);
    ink(g,'#581612','YIELD',w/2,84,111,w-38,'900');
    fillRect(g,'#251d20',20,151,w-40,67);
    ink(g,'#ffe8af','CABLE CAR',w/2,187,50,w-56);
 });
 const lenses=[-1,1].map(q=>{
    const lens=group(stand);
    roadPart(lens,f=>f.rod([q*.244,2.48,.053],[q*.244,2.48,.075],.134,WHITE,20,.124,true),
       new THREE.MeshBasicMaterial({color:'#ffcc34',toneMapped:false,fog:false}),false);
    amberHalos(lens,[[q*.244,2.48,.082]],.98);
    return lens;
 });
 // A distinct amber stop stripe lands on either side of the running
 // rails and slot. The red LET GO lettering beyond remains visible.
 roadPart(stand,f=>{
    for(const q of [-1,1])for(const [l,r] of [[.076,.476],[.626,1.605]]){
       f.top(-3.28+q*(l+r)*.5,.027,0,r-l,.288,'#ffbe44');
       f.top(-3.28+q*(l+r)*.5,.027,.251,r-l,.058,'#fff5df');
    }
 },worldMaterial,false);
 return (e,t)=>{
    stand.visible=t>=e.seenAt&&!(t>=e.doneAt);
    stand.position.fromArray(offsetPoint(e.s,3.28,.008));
    stand.rotation.y=P(e.s).th;
    lenses[0].visible=roadView(e,t).flash;lenses[1].visible=!lenses[0].visible;
 };
}

// Double-ended California Street stock. The open platforms flank a
// glazed saloon. Draw the length across Powell, on the near transverse rails.
function californiaStock(root){
 const car=group(root),sign=yieldStand(root);
 const body='#852225',edging='#e5b14c',iron='#211e23',light='#fff0c4',peacock='#2e5969',wood='#9a542e';
 roadPart(car,f=>{
    f.box(0,.416,0,8.97,.182,1.821,iron);
    f.box(0,.576,0,9.328,.174,2.139,peacock);
    f.box(0,.688,0,9.419,.061,2.19,wood);
    f.box(0,1.176,0,4.383,.952,2.02,body);
    f.box(0,1.661,0,4.469,.079,2.116,edging);
    f.box(0,1.736,0,4.482,.084,2.155,wood);
    f.box(0,2.514,0,4.368,.099,1.992,'#a96c39');
    f.box(0,2.713,0,9.238,.12,1.994,light);
    const sill=2.804;
    // Three stepped eaves and a short glazed clerestory.
    for(const [y,w,d,col] of [[0,9.72,2.451,wood],[.08,9.811,2.481,light],[.155,9.745,2.424,'#523b32'],[.227,9.529,2.085,'#695c4e']])
       f.box(0,sill+y,0,w,.087,d,col);
    f.box(0,3.154,0,6.221,.25,1.208,peacock);
    f.box(0,3.31,0,6.564,.061,1.333,light);
    f.box(0,3.375,0,6.602,.082,1.446,'#5c4132');
    f.box(0,3.456,0,6.417,.08,1.21,'#776858');
    for(const q of [-1,1]){
       f.box(q*4.47,.193,0,.61,.062,2.04,'#373130');
       for(let k=-4;k<=4;k++)f.box(q*4.742,.279,k*.211,.048,.189,.038,iron);
       f.box(q*4.562,.95,0,.097,.48,1.933,body);
       f.box(q*4.588,1.229,0,.118,.074,2.001,edging);
       f.rod([q*4.6,1.025,0],[q*4.714,1.025,0],.18,'#cca04b',18,.171,true);
       f.rod([q*4.715,1.025,0],[q*4.732,1.025,0],.146,[1.35,1.214,.866],18,.139,true);
       f.box(q*3.034,1.527,0,1.582,.174,.071,wood);
       for(let j=0;j<4;j++)f.box(q*3.034,1.179+j*.094,0,1.582,.081,.072,wood);
       for(const side of [-1,1]){
          f.box(q*3.28,.367,side*.99,2.724,.074,.39,peacock);
          f.box(q*3.28,.397,side*1.185,2.724,.043,.032,edging);
          f.box(q*2.992,.9,side*.187,1.601,.347,.36,'#632822');
          f.box(q*2.992,1.095,side*.276,1.698,.055,.477,wood);
          for(const x of [2.131,3.727,4.532]){
             f.rod([x*q,.647,side*.951],[x*q,2.719,side*.951],.039,edging,10);
             for(const y of [.839,1.239,2.596])f.rod([x*q,y-.045,side*.951],[x*q,y+.045,side*.951],.054,'#805b33',8);
          }
       }
       for(let k=-4;k<=4;k++){
          const x=k*.525;
          f.box(x,2.193,1.013*q,.069,.989,.086,wood);
          f.box(x,2.213,1.048*q,.027,.98,.025,light);
          if(k===4)continue;
          const u=x+.2625;
          f.box(u,1.205,1.026*q,.465,.729,.039,'#611e22');
          f.box(u,1.205,1.053*q,.423,.668,.024,body);
          f.box(u,2.38,.972*q,.448,.117,.025,'#94a1a1');
          for(const half of [-1,1])f.box(u+.216*half,1.205,1.073*q,.009,.641,.012,edging);
          for(const h of [.877,1.532])f.box(u,h,1.073*q,.443,.012,.012,edging);
       }
       f.box(0,.782,1.041*q,4.379,.035,.049,edging);
       f.box(0,2.609,1.052*q,4.405,.115,.054,light);
       f.box(0,2.94,q*1.23,8.921,.151,.043,body);
       for(const x of [-3.052,0,3.052])f.box(x,2.87,q*1.268,2.931,.014,.022,edging);
       for(const x of [-2.89,-1.96,1.96,2.89]){
          f.rod([x,.336,0],[x,.336,q*.707],.318,iron,24,.318,true);
          f.rod([x,.336,q*.708],[x,.336,q*.756],.26,'#554b47',20,.203,true);
          f.rod([x,.336,q*.757],[x,.336,q*.773],.097,'#1e1b1a',14,.097,true);
       }
       for(const x of [-2.43,2.43]){
          f.box(x,.418,q*.798,1.454,.223,.14,iron);
          for(let k=-4;k<=4;k++)f.box(x+.089*k,.368,q*.891,.041,.149,.063,'#5f5147');
       }
    }
 });
 roadPart(car,f=>{
    for(const q of [-1,1])f.face(0,2.151,.997*q,4.194,.746,'#586572');
 },new THREE.MeshPhongMaterial({color:'#6f8799',shininess:36,opacity:.28,transparent:true,depthWrite:false,side:THREE.DoubleSide}),false);
 for(const q of [1,-1]){
    const board=routeLettering(car,0,3.163,.611*q,6.188,.427,1536,80,(c,w,h)=>{
       fillRect(c,'#1e3940',0,0,w,h);
       for(let x=0;x<w;x+=65)fillRect(c,'#614840',x,5,5,h-10);
       fillRect(c,'#702022',195,0,1146,h);
       c.strokeStyle='#f0bf68';c.lineWidth=4;c.strokeRect(202,3,1132,h-6);
       ink(c,'#fff4ce','CALIFORNIA  ST.',w/2,43,68,1052,'900',GOTHIC);
    });
    if(q<0)board.rotation.y=PI;
    const scroll=routeLettering(car,0,1.22,q*1.097,2.21,.474,512,112,(c,w,h)=>{
       fillRect(c,'#792527',0,0,w,h);
       c.lineWidth=4;c.strokeStyle='#e1ae57';c.strokeRect(3,3,w-6,h-6);
       ink(c,'#ffebae','VAN  NESS  AVE',w/2,61,56,463,'bold',SLAB);
    });
    if(q<0)scroll.rotation.y=PI;
 }
 const shade=new THREE.Mesh(new THREE.PlaneGeometry(10.88,3.376).rotateX(-PI/2),chassisWash);
 shade.position.y=.044;car.add(shade);
 const crew=[];
 function passenger(id,x,y,z,sit,yaw){
    const a=newActor(car,id,true);
    a.mesh.position.set(x,y,z);a.mesh.rotation.y=yaw;
    crew.push({a,sit});
 }
 for(const q of [-1,1]){
    passenger(7+q*2,2.625*q,.508,.421,1,0);
    passenger(16-q*2,3.244*q,.523,.421,1,0);
    passenger(q>0?0:14,4.087*q,.717,.106,0,q*1.33);
 }
 for(const j of [-1.44,-.56,.384,1.256])passenger(Math.round(11+4*j),j,.734,-.328,0,.4+j*.2);
 const frame=routeFrame(null,ST.California);
 const y0=frame.origin[1],w=widths(ST.California);
 function elevation(x){
    const at=x<0?w[0]+.2:w[1]-.2;
    if(Math.abs(x)<=Math.abs(at))return y0;
    const step=Math.sign(x)*crossingStep;
    const d=(x-at)/step,whole=Math.floor(d);
    const y=k=>k===0?y0:crossLevel(ST.California,frame,at+step*k);
    return mix(y(whole),y(whole+1),d-whole);
 }
 return (e,t)=>{
    sign(e,t);
    // Wait short until Powell yields, cross at running speed and
    // continue down the cross street. A violation holds the other car.
    const u=smooth((t-e.seenAt)/8.6);
    const advance=t>=e.moveAt?4.12*(t-e.moveAt)**2/(t-e.moveAt+.65):0;
    const x=-22+15.31*u+advance;
    car.visible=x<51;
    if(!car.visible)return;
    const left=elevation(x-2.426),right=elevation(x+2.426);
    car.position.fromArray(frame.at(x,(left+right)*.5-y0,1.65));
    car.rotation.set(0,P(ST.California).th,Math.atan2(right-left,4.852),'YXZ');
    for(const {a,sit} of crew)pose(a,{t,seat:sit,glance:.24*Math.sin(t*.88+a.id)});
 };
}

function serviceEncounter(e,t){
 let rig=serviceProps.get(e.kind);
 if(!rig){
    const make={robotaxi:autoKit,crossing:californiaStock,scooter:scooterRider,santa:parade,crowd:parade}[e.kind];
    const root=group(roadPopulation);
    root.name=roadTitle[e.kind];
    rig={root,draw:make(root,e.kind)};
    serviceProps.set(e.kind,rig);
 }
 rig.root.visible=true;
 rig.draw(e,t);
}

function streetShadow(position,heading,pitch=0){
 roadDummy.position.copy(position);roadDummy.position.y+=.028;
 roadDummy.rotation.set(pitch,heading,0,'YXZ');
 roadDummy.updateMatrix();
 pedestrianShades.setMatrixAt(pedestrianShades.count++,roadDummy.matrix);
}
function scooterRider(root){
 const powder='#75ed99',carbon='#20252a',aluminium='#cbc7be';
 roadPart(root,f=>{
    for(const d of [-1,1]){
       const axle=(l,w,r,c)=>f.rod([l,.122,d*.475],[w,.122,d*.475],r,c,20,r,true);
       axle(-.038,.038,.122,carbon);axle(-.042,.042,.084,'#52575a');
       axle(-.047,.047,.06,powder);axle(-.05,.05,.043,'#282a30');
       for(const q of [-1,1])
          f.rod([q*.057,.128,d*.476],[q*.057,.135,d*.351],.023,'#343638',8);
    }
    f.box(0,.117,0,.18,.078,.766,carbon);
    f.top(0,.158,0,.15,.742,'#45484b');
    for(const q of [-1,1])f.box(q*.089,.117,0,.012,.039,.732,powder);
    f.rod([0,.12,.467],[0,1.246,.34],.038,powder,10);
    f.rod([0,1.088,.358],[0,1.24,.34],.04,carbon,10);
    f.rod([-.303,1.227,.34],[.303,1.227,.34],.018,aluminium,8);
    for(const q of [-1,1])f.rod([q*.139,1.227,.34],[q*.309,1.227,.34],.025,carbon,9,.025,true);
    f.box(0,1.24,.342,.135,.09,.083,carbon);
    f.face(0,1.242,.385,.092,.051,WHITE);
    f.box(0,.201,-.449,.083,.039,.058,'#e3451d');
 });
 const actor=newActor(root,5);
 actor.mesh.scale.setScalar(1);
 actor.mesh.position.set(0,.156,-.117);
 const helmet=group(actor.joints[HEAD]);
 roadPart(helmet,f=>{
    for(const [a,b,u,v,col] of [[.14,.164,.156,.16,carbon],[.164,.254,.16,.143,'#eeeecc'],
       [.254,.302,.143,.079,'#e8eadd'],[.302,.318,.079,.014,'#9eaaa5']]){
       f.rod([0,a,-.014],[0,b,-.014],u,col,16,v,true);
    }
    f.box(0,.163,.132,.212,.031,.096,carbon);
    for(const q of [-1,1]){
       f.rod([.122*q,.147,0],[.069*q,-.012,.057],.01,carbon,5);
       f.box(.144*q,.195,0,.022,.028,.082,'#187f5f');
    }
 });
 return (e,t)=>{
    const x=crossingPath(e,t),u=smooth((t-e.seenAt)/1.74),leave=t>=e.moveAt?smooth((t-e.moveAt)/1.21):0;
    const station=e.s+.327,face=P(station).th-e.side*(PI*.49-.297*u*(1-leave));
    root.position.fromArray(offsetPoint(station,x,.017));
    root.rotation.y=face;
    const parked=u*(1-leave);
    const foot=[[-.038-parked*.193,.078-parked*.148,-.072-parked*.115],[.041,.078,.227]];
    // Both hands stay on the physical handlebars. A foot comes off the
    // deck at rest, and the rider looks over at the cab before leaving.
    pose(actor,{t,lean:.161-.139*parked,nod:-.05,glance:e.side*.855*parked,
       foot,hold:[[-.221,1.073,.458],[.221,1.073,.458]],drop:.114+.014*parked});
    streetShadow(root.position,face);
 };
}
function parade(root,kind){
 // Times to the centre of the rail pair, pace, lane through the zebra
 // and adult height. The last person waves the driver on before leaving.
 const lines=[[8.3,1.29,.39,1.036],[9.24,1.22,1.34,.958],[10.34,1.17,.31,.987],
   [6.38,1.28,.44,1.003],[7.46,1.11,1.51,1.067],[5.63,1.15,1.07,.963],[5.05,1.34,.239,1.023]];
 const cast=lines.map((row,k)=>{
    const a=newActor(root,kind==='santa'?40+k:[20,21,9,13,14,4,17][k],true);
    a.mesh.scale.setScalar(row[3]);
    return a;
 });
 return (e,t)=>{
    const elapsed=t>=e.calledAt?t-e.calledAt:0;
    const phase=t>=e.moveAt?(t-e.moveAt)/e.duration:0;
    const curbs=widths(e.s);
    for(const [k,a] of cast.entries()){
       const [mid,rate,lane]=lines[k],waving=k===0;
       const source=curbs[e.side>0?1:0]+e.side*(.65+.33*(k%3));
       const far=curbs[e.side>0?0:1]-e.side*(.42+.53*(k%3));
       const cross=e.side*rate*(mid-elapsed);
       const s=e.s+lane;
       const advance=Math.max(0,(elapsed-mid)*rate-Math.abs(far));
       const until=(cross-source)*e.side;
       const turn=smooth((advance+.42)/1.18);
       let x=waving?crossingPath(e,t):clamp(cross,Math.min(source,far),Math.max(source,far));
       // If the car stopped very early the remaining walkers still cross
       // with the last to leave, always clear of the rails on two bells.
       if(!waving&&phase>0)x=mix(x,far,smooth((phase-.33)/.62));
       const atCurb=smooth((Math.abs(x)-Math.abs(curbs[x<0?0:1])+.076)/.313);
       const path=s-(waving?clamp(phase-1,0,2.7)*3:Math.min(10,advance));
       const yaw=P(path).th-e.side*PI/2;
       const wait=waving?smooth((elapsed-5.22)/1.3)*(1-smooth(phase*6)):0;
       const stride=(t-e.seenAt)*(7.331+rate*1.63)+k*2.11;
       const greet=wait>.32?[-.408+.143*Math.sin(t*6.29),1.816,.137]:null;
       const arm=k===3&&elapsed>2&&advance===0?[.306,1.491+.243*Math.cos(t*5),.187]:null;
       const speed=waving?clamp(elapsed*1.4)*(1-wait):1-smooth((until+.18)/.72);
       const swing=waving?wait*1.41+smooth((phase-1)*3)*1.52:turn*1.58+.177*Math.sin(elapsed*1.3+k);
       a.mesh.position.fromArray(offsetPoint(path,x,.018+.148*atCurb));
       a.mesh.rotation.y=yaw+e.side*swing;
       pose(a,{t,stride,walk:speed,lean:.036+.024*Math.cos(k),
          nod:.074*Math.cos(t*3+k),glance:e.side*(wait*.216+.39*Math.sin(t*.94+k)),
          hold:[greet,arm]});
       streetShadow(a.mesh.position,yaw);
    }
 };
}
function wavingRider(e,t){
 if(t>=e.doneAt)return;
 const moving=t>=e.moveAt,age=moving?t-e.moveAt:t-e.seenAt;
 const u=moving?clamp(age/e.duration):0,step=smooth((u-.826)/.174);
 const walk=clamp(u/.93);
 // An eased step at each end, with a constant-speed middle section.
 const distance=walk<.15?walk*walk/.255:walk>.85?1-(1-walk)**2/.255:(walk-.075)/.85;
 const wave=1-smooth(u/.146);
 const towards=(e.boardS??e.s)-1.462;
 const dir=towards>e.s?-1:1;
 const yaw=mix(-.38,dir>0?-.074:-PI+.074,smooth(u/.163));
 const pose={actor:'maya',s:mix(e.s,towards,distance),x:1.579-.33*smooth(u),
    yaw:mix(yaw,-PI*.5,smooth((u-.747)/.186)),wave,age,
    walk:smooth(u/.114)*(1-step),showPhone:0,lift:step*.365};
 positionWalker(e,pose,t);
}
