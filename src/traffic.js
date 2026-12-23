// Small pools for visible pedestrians and traffic. Empty downtown in class 1.
// Draw parked cars and amber cabs in instances, with a separate contact pass.
const roadPopulation=group(scene);
const carStyles=[[0,0],[0,1],[2,2],[0,3],[2,4],[2,5],[1,6],[0,7],[2,8],[0,9],[3,10],[2,11]];
function vehiclePool(geo,mat,cast=true,count=52){
 const m=new THREE.InstancedMesh(geo,mat,count);
 m.count=0;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 m.frustumCulled=false;m.castShadow=cast;m.receiveShadow=cast;
 roadPopulation.add(m);return m;
}
// Unit tyres use one shared mesh for every car and both sides. A five-ring
// tyre and a raised alloy rim hide the hub behind the spokes at grazing angles.
function roadTyre(){
 const b=new Batch(),f=new Frame(b,[0,0,0]);
 const n=32,rubber='#17151a',wall='#211e22';
 const section=[[-.329,.871,.69],[-.262,.984,.76],[-.221,1,1],
    [.223,1,1],[.302,.963,.94],[.344,.876,.91],[.35,.828,.852],[.353,.803,1.385],[.351,.783,.872],
    [.341,.695,.81],[.316,.635,.71],[.296,.574,.89]];
 const point=(x,d,t)=>[x,d*Math.cos(t),d*Math.sin(t)];
 const tone=color3(wall);
 for(let i=0;i<section.length;i++){
    const [x,r,c]=section[i],a=section[Math.max(0,i-1)],z=section[Math.min(i+1,section.length-1)];
    const u=z[0]-a[0],v=z[1]-a[1],len=Math.hypot(u,v);
    for(let k=0;k<n;k++){
       const t=TAU*k/n;
       const normal=[-v/len,u*Math.cos(t)/len,u*Math.sin(t)/len];
       b.vertex(point(x,r,t),normal,tone,.025,.975,c);
       if(i){
          const e=i*n+k,j=i*n+(k+1)%n;
          b.i.push(e-n,j-n,j,e-n,j,e);
       }
    }
 }
 const disk=(r,x,colour,id)=>{
    const s=b.p.length/3;
    b.vertex([x,0,0],[1,0,0],color3(colour),id,.975);
    for(let i=0;i<n;i++){
       b.vertex(point(x,r,TAU*i/n),[1,0,0],color3(colour),id,.975);
       b.i.push(s,s+1+i,s+1+(i+1)%n);
    }
 };
 disk(.656,.274,rubber,.025);disk(.492,.279,'#777674',alloy);
 disk(.317,.283,'#36373a',.025);
 const chrome=[alloy,.975,alloy,.975];
 for(let i=0;i<n;i++){
    const t=i*TAU/n,d=(i+1)*TAU/n;
    b.quad(point(.33,.687,t),point(.33,.687,d),point(.337,.666,d),point(.337,.666,t),'#899299',chrome);
    b.quad(point(.337,.672,t),point(.337,.672,d),point(.343,.597,d),point(.343,.597,t),'#bdc4c7',chrome);
    b.quad(point(.343,.597,t),point(.343,.597,d),point(.28,.574,d),point(.28,.574,t),'#797b82',chrome);
 }
 for(let i=0;i<5;i++){
    const t=TAU*i/5;
    for(let sign of [-1,1]){
       const a=point(.36,.121,t),d=point(.341,.624,t+sign*.117);
       const c=point(.32,.621,t+sign*.212);
       const e=point(.337,.167,t+sign*.381);
       const q=[a,d,c,e];
       if(sign<0)q.reverse();
       b.quad(...q,sign===1?'#cbd2d8':'#a9adb1',chrome);
       const sink=p=>[p[0]-.052,p[1],p[2]];
       for(const [p,z] of [[a,d],[c,e]])b.quad(p,sink(p),sink(z),z,'#555965',chrome);
    }
 }
 disk(.172,.367,'#6c6b72',alloy);disk(.094,.372,'#303038',.025);
 for(let i=0;i<5;i++){
    const [,y,z]=point(.38,.138,i*TAU/5+.34);
    f.rod([.366,y,z],[.39,y,z],.026,'#afbcc4',6,.018,true);
 }
 return b.geometry();
}
const laneWheel=new THREE.Matrix4(),laneScale=new THREE.Vector3();
const fleetTyres=vehiclePool(roadTyre(),vehiclePaint,true,4*52);
function rollTyres(r,pose,matrix){
 const style=carStyles[r.id][0],axle=halfAxleSpacing(style);
 const radius=style===3?.363:style===2?.347:.312;
 const span=style===3?.963:style===2?.943:.884;
 // The cross traffic's position is lateral to the track. Its forward
 // vector runs opposite to the lane's sign. Never integrate frame time.
 const angle=r.kind==='park'?r.s*.471:-pose.x*r.sign/radius;
 for(let q of [-1,1])for(let a of [-1,1]){
    laneWheel.makeRotationX(angle+a*.536);
    laneWheel.scale(laneScale.set(radius*q,radius,radius*q));
    laneWheel.setPosition(q*(span-.055),radius-.011,a*axle);
    fleetTyres.setMatrixAt(fleetTyres.count++,laneWheel.premultiply(matrix));
 }
}

trafficPaint();
const windshields=[];
const movingAutos=carStyles.map(([style,tint])=>{
 const glass=new Batch(),m=vehiclePool(motorBody(style,tint,glass),vehiclePaint);
 const pane=vehiclePool(glass.geometry(),windscreenMaterial,false);
 pane.instanceMatrix=m.instanceMatrix;
 windshields.push(pane);
 return m;
});
// The same glass fits an empty parked cabin. Share the positions and UV
// buffers across both draws, but use the stationary instance transform.
const parkedGlass=[];
const roadAutos=carStyles.map(([style,tint],id)=>{
 const m=vehiclePool(motorBody(style,tint,null,true),vehiclePaint);
 const pane=vehiclePool(windshields[id].geometry,windscreenMaterial,false);
 pane.instanceMatrix=m.instanceMatrix;
 parkedGlass.push(pane);
 return m;
});
// A dense contact immediately beneath each tread fades into the broader
// shade under the floor. Each instance uses its own front and rear axles.
const tyreWash=chassisWash.clone();
tyreWash.map=canvasTex(256,384,(g,w,h)=>{
 g.drawImage(chassisWash.map.image,0,0,w,h);
 const fill=g.createRadialGradient(0,0,0,0,0,1);
 for(const [at,col]of [[0,'#110d18fc'],[.34,'#110d18de'],[.64,'#110d1852'],[1,'#110d1800']])fill.addColorStop(at,col);
 for(const side of [-1,1])for(const end of [-1,1]){
    g.save();
    g.translate(w*(.5+side*.829/4.17),h*(.5+end*1.365/7.96));
    g.scale(w*.284/4.17,h*.421/7.96);
    g.fillStyle=fill;g.fillRect(-1,-1,2,2);g.restore();
 }
});
const vehicleShades=vehiclePool(new THREE.PlaneGeometry(4.17,7.96).rotateX(-PI/2),tyreWash,false);
const pedestrianShades=vehiclePool(new THREE.PlaneGeometry(.872,1.076).rotateX(-PI/2),contactMaterial,false);
const roadDraws=roadAutos.concat(movingAutos,windshields,parkedGlass,fleetTyres,vehicleShades,pedestrianShades),actorPool=[];
const roadDummy=new THREE.Object3D();roadDummy.rotation.order='YXZ';
let lifeSeed=28504,planOfDay=trafficRoutes(lifeSeed);
const observed={riders:0,walking:0,traffic:0,moving:0};
function carPlace(r,front,t,times,pose=null){
 const tr=pose??(r.z!=null?boreTraffic(r,t,lifeSeed):autoTransform(r,front,t,times));
 if(!tr)return;
 const {pos,pitch,yaw}=tr;
 const draw=(r.kind==='park'?roadAutos:movingAutos)[r.id],a=roadDummy;
 a.position.fromArray(pos);a.rotation.set(pitch,yaw,0,'YXZ');a.updateMatrix();
 draw.setMatrixAt(draw.count++,a.matrix);
 rollTyres(r,tr,a.matrix);
 (r.kind==='park'?parkedGlass:windshields)[r.id].count=draw.count;
 a.position.y+=.029;a.updateMatrix();
 const style=carStyles[r.id][0],tread=(style===3?.963:style===2?.943:.884)-.055;
 laneWheel.copy(a.matrix).scale(laneScale.set(tread/.829,1,halfAxleSpacing(style)/1.365));
 vehicleShades.setMatrixAt(vehicleShades.count++,laneWheel);
 observed.traffic++;
 if(r.kind!=='park')observed.moving++;
}
function placePedestrian(row,t,near,index){
 const {a,b,id,side,rate,offset,phase,stand}=row;
 let actor=actorPool[index];
 if(!actor){actor=newActor(roadPopulation,id,true);actorPool.push(actor);}
 const changed=actor.id!==id;
 if(changed)dress(actor,id);
 const travel=b-a;
 let station=row.s,yaw=side*-PI*.5+Math.cos(phase)*.89,weight=0;
 if(!stand){
    const u=(t*rate+travel*phase/PI)%(2*travel);
    station=a+Math.min(u,2*travel-u);
    const turn=Math.min(Math.min(u,travel*2-u),Math.abs(u-travel));
    weight=smooth(turn/.59);
    yaw=side*(PI*.5+Math.sign(travel-u)*PI*.5*weight);
 }else if(travel>0)station=a+.28*travel;
 const pos=offsetPoint(station,widths(station)[side>0?1:0]+offset,.168);
 const p=P(station),fig=actor.mesh;
 actor.footway=actor.footway||{};
 Object.assign(actor.footway,{style:row.profile,phase,weight,heading:p.th,rise:p.g,station,rate});
 fig.visible=true;fig.position.fromArray(pos);fig.rotation.y=p.th+yaw;
 fig.castShadow=Math.abs(row.s-near)<36;
 if(changed||actor.row!==row||Math.abs(t-(actor.lastDraw??-1))>(Math.abs(row.s-near)<28?.014:.071)){
    const thinking=row.id%3===0;
    const hold=stand?(thinking?[[-.038,1.138,.26],[.039,1.126,.245]]:[[.085,1.057,.132],[.152,.983,.131]]):[];
    pose(actor,{t,walk:stand?0:1,stride:t*rate*5.193+phase,glance:.32*Math.cos(t*.72+phase),nod:stand&&thinking?.28:.023,hold});
    actor.lastDraw=t;actor.row=row;
 }
 roadDummy.position.fromArray(pos);roadDummy.position.y+=.032;
 roadDummy.rotation.set(Math.atan(p.g),p.th,0,'YXZ');roadDummy.updateMatrix();
 pedestrianShades.setMatrixAt(pedestrianShades.count++,roadDummy.matrix);
}
function streetLife(front,t,tier=4,seed=28504,times=null,events=null){
 if(lifeSeed!==seed){planOfDay=trafficRoutes(seed);lifeSeed=seed;}
 const cfg=lifeLevels[tier];
 for(let m of roadDraws)m.count=0;
 for(const a of actorPool)if(a.phone)a.phone.visible=false;
 observed.traffic=observed.moving=observed.walking=0;
 observed.riders=occupants[L?.id]??5;
 if(tier>=3&&Math.abs(front-ST.Broadway)<117)
    for(const row of tunnelLanes)if(row.tier<=tier)carPlace(row,front,t,times);
 for(const row of planOfDay.autos){
    if(row.s<front-40||row.s>front+149)continue;
    // Keep the other California track open across the whole street.
    // Pedestrian crossings hold their side traffic until the car passes.
    const site=row.kind!=='park'&&events?.find(e=>ST[e.name]===row.s&&
       ['signal','crossing','santa','crowd','scooter'].includes(e.kind));
    if(site?.kind==='crossing'||site&&site.kind!=='signal'&&row.kind==='cross')continue;
    const signal=site?.kind==='signal'?site:null;
    if(signal){
       // The existing queue supplies the crossing car. Don't also run
       // the generic distant traffic or send anyone against a one-way.
       if(row.kind==='cross'||crossSide[signal.name]&&row.sign!==signal.side)continue;
       if(row.kind==='wait'&&row.sign===signal.side||row.level<=cfg.wait){
          const transform=autoTransform(row,front,t,times,signal);
          if(transform)carPlace(row,front,t,times,transform);
       }
       continue;
    }
    if(row.level>cfg[row.kind==='tail'?'wait':row.kind])continue;
    // Reserve the curb cut beside each obstruction so neither a delivery
    // nor a pedestrian has to move through a parked car to clear the line.
    if(row.kind==='park'&&row.sign===1&&events?.some(e=>e.kind!=='signal'&&
       row.s>e.s-4.6&&row.s<e.s+(e.kind==='truck'?17.91:e.kind==='robotaxi'?16.58:5.2)))continue;
    carPlace(row,front,t,times);
 }
 for(const kind of ['walkers','corners']){
   const intensity=kind==='walkers'?cfg.walk:cfg.corner;
   for(const row of planOfDay[kind]){
     if(row.level>intensity||row.s<front-32||row.s>front+97)continue;
     placePedestrian(row,t,front,observed.walking++);
   }
 }
 gather(front,t,tier);
 updateObstructions(events,front,t);
 for(let i=observed.walking;i<actorPool.length;i++)actorPool[i].mesh.visible=false;
 for(let m of roadDraws){
   m.visible=m.count>0;if(m.count>0&&m.material!==windscreenMaterial)m.instanceMatrix.needsUpdate=true;
 }
}

// Waiting passengers stand behind the turntable guard and away from the approach.
const phoneMesh=(()=>{
 const b=new Batch(),f=new Frame(b,[0,0,0]);
 f.box(0,1.498,.261,.18,.084,.016,'#1d232b');
 f.face(0,1.496,.271,.166,.074,'#2e353b');
 f.face(0,1.497,.252,.164,.071,[.41,.53,.61]);
 for(let x of [.045,.066])f.rod([x,1.515,.272],[x,1.515,.277],.009,'#849596',6,.008,true);
 return b.geometry();
})();
const plazaLine=[
 [5.91,-.79,9],[6.785,-.88,11],[7.591,-1.113,15],
 [-5.621,1.76,7],[8.304,-.788,4],[-6.934,.48,13],[-7.71,.566,20],
 [8.972,-1.096,3],[-6.71,2.056,6],[5.404,2.383,8],[9.88,-.764,16],
 [-7.402,2.348,17],[6.185,1.761,19],[-8.533,.91,5],[9.11,.638,14]
];
function gather(front,time,tier){
 const s=front<100?0:MAP.turn;
 if(Math.abs(front-s)>99||tier<2)return;
 const available=[0,0,2,3,5,7,11,15][tier],f=routeFrame(null,s);
 for(let j=0;j<available;j++){
    const [x,z,id]=plazaLine[j],idx=observed.walking++;
    let a=actorPool[idx];
    if(!a){a=newActor(roadPopulation,id,true);actorPool.push(a);}
    const fig=a.mesh;fig.visible=true;fig.castShadow=true;
    if(a.id!==id)dress(a,id);
    const pos=f.at(x,.069,z);
    a.footway=a.footway||{};
    Object.assign(a.footway,{style:j*7+3,phase:j*2.132,weight:0,heading:P(s).th,rise:0,station:s,rate:1});
    fig.position.fromArray(pos);fig.rotation.y=P(s).th+Math.atan2(-x,-z)+.24*Math.sin(j*.66);
    actorPool[idx].row=null;
    const camera=j%4===1;
    if(camera){
       if(!a.phone){a.phone=new THREE.Mesh(phoneMesh,worldMaterial);fig.add(a.phone);}
       a.phone.visible=true;
    }
    pose(a,{t:time,glance:clamp((s-front)*.013,-.417,.417)*Math.sign(x)+.434*Math.sin(time*.629+j*2.132),twist:.151*Math.cos(time*.51+j*1.76),stance:.107+.049*Math.sin(j*1.166),list:.049*Math.sin(time+1.137*j),
       hold:camera?[[-.091,1.501,.257],[.091,1.501,.257]]:[[.012,1.023,.215],[.089,1.097,.203]]});
    roadDummy.position.fromArray(pos);roadDummy.rotation.set(0,0,0);roadDummy.updateMatrix();
    pedestrianShades.setMatrixAt(pedestrianShades.count++,roadDummy.matrix);
 }
}
