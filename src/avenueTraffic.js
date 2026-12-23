// Perspective traffic west of Larkin. The road is made of adjoining
// surveys rather than a single height field. Index the final triangles
// before placing the cars. Use their highest intersection at overlaps.
const westernLanes=new Map();
function indexAvenue(bands){
 for(const mesh of bands){
    const {position:p}=mesh.geometry.attributes,I=mesh.geometry.index.array;
    for(let j=0;j<I.length;j+=3){
       const a=I[j],b=I[j+1],c=I[j+2];
       const x=-p.getX(a),y=p.getY(a),z=p.getZ(a);
       const u=-p.getX(b)-x,v=p.getZ(b)-z,w=-p.getX(c)-x,k=p.getZ(c)-z;
       const det=u*k-w*v;
       if(Math.abs(det)<.001)continue;
       const min=Math.floor((x+Math.min(0,u,w))/16),max=Math.floor((x+Math.max(0,u,w))/16);
       const row={x,y,z,ax:k/det,az:-w/det,bx:-v/det,bz:u/det,
              d:p.getY(b)-y,e:p.getY(c)-y};
       for(let i=min;i<=max;i++){
          if(!westernLanes.has(i))westernLanes.set(i,[]);
          westernLanes.get(i).push(row);
       }
    }
 }
}
indexAvenue(broadwaySurvey.bands);
function boulevardLevel(t,z){
 let y=-Infinity;
 const list=westernLanes.get(Math.floor(t/16));
 if(list)for(const row of list){
    const dx=t-row.x,dz=z-row.z;
    const a=dx*row.ax+dz*row.az;
    if(a<-.0001||a>1.0001)continue;
    const b=dx*row.bx+dz*row.bz;
    if(b<-.0001||a+b>1.0001)continue;
    y=Math.max(y,row.y+a*row.d+b*row.e);
 }
 return y;
}
// The eight-metre survey has an artificial skirt at either edge. Left
// uncorrected, the westbound lanes fall through it by more than 11 m.
// Fit a continuous crown over the unmodified survey at 2 m intervals.
// Propagate the maximum permissible grade in both directions. The
// feathered shoulders outside the lanes return to the adjoining land.
function gradeBroadway(){
 const first=Math.floor(avenueStart/2)*2,last=Math.ceil(avenueEnd/2)*2;
 const offsets=[-13.61,-10.72,-8.24,-5.14,-2.49,0,2.49,5.14,8.24,10.72,13.61];
 const runs=[],rowHeight=(a,z)=>boulevardLevel(a,avenueAxis(a)+z);
 for(let t=first;t<=last;t+=2){
    const row=offsets.map(z=>rowHeight(t,z));
    // Never pull the sampled outer pavements up past their grade.
    for(let j=0;j<row.length;j++)if(!Number.isFinite(row[j]))
       row[j]=rowHeight(clamp(t,first+2,last-4),offsets[j]);
    if(!row.every(Number.isFinite))throw Error('Incomplete terrain below Broadway at '+t);
    runs.push(row);
 }
 // Two one-dimensional distance transforms solve the upper envelope.
 const n=offsets.length;
 const maxGrade=(index)=>{
    const s=first+index*2;
    const nearest=Math.abs((s-1028)-147*Math.round((s-1028)/147));
    return .016+.167*smooth((nearest-6.72)/13);
 };
 for(let i=1;i<runs.length;i++){
    const rise=2*maxGrade(i);
    for(let j=0;j<n;j++)runs[i][j]=Math.max(runs[i][j],runs[i-1][j]-rise);
 }
 for(let i=runs.length-2;i>=0;i--){
    const rise=2*maxGrade(i+1);
    for(let j=0;j<n;j++)runs[i][j]=Math.max(runs[i][j],runs[i+1][j]-rise);
 }
 for(const h of runs){
    for(let j=1;j<n;j++)h[j]=Math.max(h[j],h[j-1]-.032*(offsets[j]-offsets[j-1]));
    for(let j=n-2;j>=0;j--)h[j]=Math.max(h[j],h[j+1]-.032*(offsets[j+1]-offsets[j]));
 }
 const roll=(i,j)=>{
    const h=k=>runs[clamp(k,0,runs.length-1)][j];
    const average=(h(i-2)+4*h(i-1)+6*h(i)+4*h(i+1)+h(i+2))/16;
    return Math.max(h(i),average)+.084+.054*(1-Math.abs(offsets[j])/14);
 };
 const ink=broadwaySurvey.ink;
 const face=new Batch();
 for(let k=0;k<runs.length-1;k+=180){
    const shape=new Batch();
    for(let i=k;i<=Math.min(k+180,runs.length-1);i++){
       const t=first+2*i;
       for(let j=0;j<n;j++){
          const X=-t,Z=avenueAxis(t)+offsets[j],Y=roll(i,j),v=shape.count;
          const shade=1-.119*smooth((Math.abs(offsets[j])-9.29)/2);
          shape.vertex([X,Y,Z],UP,[shade,shade,shade],.5+offsets[j]/avenueWidth,1-(t-avenueStart)/(avenueEnd-avenueStart));
          if(i>k&&j)shape.i.push(v-n-1,v-1,v,v,v-n,v-n-1);
          if(i>0&&(!j||j===n-1)){
             const A=[X+2,roll(i-1,j),avenueAxis(t-2)+offsets[j]],B=[X,Y,Z];
             face.quad(A,B,[X,Y-9.6,Z],[X+2,A[1]-9.6,A[2]],'#a69686','blank',[1,.942,.418,.391]);
          }
       }
    }
    const m=sector(shape,pacificGroup,3390,ink,false,false);
    m.name='Broadway pavement · '+k;
    m.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(shape.u,2));
    broadwayStrip.push(m);
 }
 const edge=sector(face,pacificGroup,2940,worldMaterial,false,false);
 edge.name='Broadway retaining walls';
 westernLanes.clear();
 for(const g of broadwaySurvey.bands)g.geometry.dispose();
 broadwaySurvey.bands.length=0;
 indexAvenue(broadwayStrip);
}
gradeBroadway();
const fleetWest=[],parkedAvenue=[],boulevardMoves=[];
function districtAuto(col,profile){
 const b=new Batch(),f=new Frame(b,[0,0,0]);
 const truck=profile===2,estate=profile===1;
 const end=truck?2.591:estate?2.315:2.153;
 const top=truck?2.147:estate?1.663:1.412;
 const glass='#3a4956',trim='#282737',shadow='#222331';
 const belt=truck?1.007:.857,edge=truck?.913:.867;
 const nose=truck?1.571:1.246,tail=truck?-2.516:estate?-1.995:-1.523;
 const leading=nose-(truck?.402:.639),rear=tail+(truck?.082:estate?.336:.662);
 // One continuous body and a rolled top edge. Both the windscreen
 // and rear light follow the slope of the roof.
 f.top(0,.077,0,1.975,end*2.083,shadow);
 f.box(0,.216,0,edge*1.896,.321,end*1.761,trim,'blank',false);
 f.box(0,(belt+.235)*.5,0,edge*2,belt-.235,end*2,col,'blank',false);
 const w=edge-(truck?.089:.153);
 f.top(0,top, (leading+rear)/2,w*2.017,leading-rear+.136,blend(col,'#c3c9c7',.24));
 for(let sign of [-1,1]){
    const z=sign>0?nose:tail,t=sign>0?leading:rear;
    const paint=truck&&sign<0?col:glass;
    b.quad(f.at(-edge,belt,z),f.at(edge,belt,z),f.at(w,top,t),f.at(-w,top,t),
       paint,'blank',[.518,.468,1.061,1.157]);
    b.quad(f.at(sign*edge,belt,tail),f.at(sign*edge,belt,nose),
       f.at(sign*w,top,leading),f.at(sign*w,top,rear),truck?col:glass,'blank',[.37,.42,.882,.917]);
    const endLight=sign>0?[1.597,1.374,.943]:[.89,.041,.022];
    for(let q of [-1,1]){
       f.face(q*(edge-.257),belt-.113,sign*(end+.02),.462,.152,endLight);
       const u=sign*1.401;
       b.quad(f.at(q*(edge+.008),.066,u-.27),f.at(q*(edge+.008),.066,u+.27),
              f.at(q*(edge+.008),.519,u+.194),f.at(q*(edge+.008),.519,u-.194),trim);
    }
    f.face(0,.391,sign*(end+.021),1.183,.244,shadow);
    f.face(0,.434,sign*(end+.039),.399,.134,'#dedacb');
 }
 return b.geometry();
}
function makeDistantTraffic(){
 const colours=['#e9dfd7','#444952','#a14134','#dad5c6','#536779','#8e9087','#fbf3e6','#6c8483','#c8aa61'];
 for(let i=0;i<colours.length;i++){
    const profile=[0,1,0,2,0,1,0,1,0][i];
    const geo=districtAuto(colours[i],profile);
    const cars=new THREE.InstancedMesh(geo,worldMaterial,128);
    cars.count=0;cars.visible=false;cars.frustumCulled=false;
    cars.name='Broadway street traffic '+i;
    cars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    pacificGroup.add(cars);fleetWest.push(cars);
 }
 const r=rand(261553);
 for(const [t,offset] of westernPark){
    if(t>2089)continue;
    const row={id:Math.floor(r()*9),offset,q:-Math.sign(offset),t};
    const pose=westLanePose(row,t);
    if(!pose)continue;
    row.matrix=pose.matrix.clone();row.center=pose.position.clone();
    parkedAvenue.push(row);
 }
 for(const sign of [-1,1])for(let lane=0;lane<2;lane++){
    const n=lane?10:8;
    const interval=1472/n;
    for(let i=0;i<n;i++){
       const speed=(lane?7.826:9.132)+(sign<0?.311:0);
       boulevardMoves.push({
          id:Math.floor(r()*9),q:sign,offset:-sign*(lane?5.28:2.336),
          phase:interval*(i+r()*.617),speed
       });
    }
 }
}
// Height and attitude at the two axle centres. The first block has
// a slight curve where the divider meets the end of the trench.
const avenueCar=new THREE.Object3D(),avenueBound=new THREE.Sphere(new THREE.Vector3(),3.17);
avenueCar.rotation.order='YXZ';
function westLanePose(row,t){
 const span=1.298,off=row.offset,q=row.q;
 const y=offset=>boulevardLevel(t+offset,avenueAxis(t+offset)+off);
 const a=y(-span),b=y(span);
 if(!Number.isFinite(a+b)||Math.abs(a-b)>.861)return;
 avenueCar.position.set(-t,(a+b)*.5+.019,avenueAxis(t)+off);
 const dy=(b-a)/(span*2);
 const dx=(avenueAxis(t+span)-avenueAxis(t-span))/(2*span);
 avenueCar.rotation.set(-q*Math.atan(dy),-q*PI*.5+Math.atan(dx),0,'YXZ');
 avenueCar.updateMatrix();
 return avenueCar;
}
makeDistantTraffic();
function animateAvenue(t,eye,view,show){
 for(const m of fleetWest)m.count=0;
 if(show&&eye.x<-348&&Math.abs(eye.z+1425)<1450){
    const store=(r,p,m)=>{
       if(p.distanceToSquared(eye)>1850*1850)return;
       avenueBound.center.copy(p);
       if(!view||view.intersectsSphere(avenueBound)){
          const draw=fleetWest[r.id];draw.setMatrixAt(draw.count++,m);
       }
    };
    for(const row of parkedAvenue)store(row,row.center,row.matrix);
    for(const row of boulevardMoves){
       const u=(((t*row.speed+row.phase)%1472)+1472)%1472;
       const at=926.2+(row.q>0?u:1472-u);
       const v=westLanePose(row,at);
       if(!v)continue;
       const size=smooth((u-1.33)/8.32)*smooth((1470-u)/24);
       if(size<.01)continue;
       v.matrix.scale(v.scale.setScalar(size));v.scale.setScalar(1);
       store(row,v.position,v.matrix);
    }
 }
 for(const m of fleetWest){
    m.visible=m.count>0;
    if(m.visible)m.instanceMatrix.needsUpdate=true;
 }
}
