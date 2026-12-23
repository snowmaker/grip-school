// Fairways are parallel to the local X axis. Outbound boats keep a wide
// berth around the island, the breakwater, and the yachts under sail.
const fairways=[
 // first x, z, hull length, signed speed, distance between departures, number
 [-491,-3990,54,6.21,1350,4],
 [-1510,-3693,68,-5.64,1580,3],
 [-1110,-4271,46,4.92,1790,3],
 [-113,-5429,49,-6.58,2670,2]
];
const ships=[],sails=[],fleetDraws=[];
const fleetSphere=new THREE.Sphere();
function hullPool(geometry,material,n,name){
 const draw=new THREE.InstancedMesh(geometry,material,n);
 draw.name=name;draw.frustumCulled=false;draw.count=0;
 draw.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 fleetDraws.push(draw);bayGroup.add(draw);
 return draw;
}
function submitVessel(draw,boat,fr,r){
 fleetSphere.center.copy(boat.position);fleetSphere.radius=r;
 if(fr&&!fr.intersectsSphere(fleetSphere))return;
 boat.updateMatrix();draw.setMatrixAt(draw.count++,boat.matrix);
}
const wakeGeometry=new THREE.PlaneGeometry(116,282).rotateX(-PI/2).translate(0,.192,78);
const wakeMaterial=new THREE.ShaderMaterial({
 uniforms:skyU,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
 vertexShader:`varying vec2 boat,seaPoint;
 void main(){
   vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
   boat=position.xz/66.;
   seaPoint=world.xz;
   gl_Position=projectionMatrix*viewMatrix*world;
 }`,
 fragmentShader:atmosphereNoise+`
 varying vec2 boat,seaPoint;
 void main(){
   float fromBow=boat.y+.483;
   float age=clamp(fromBow*.276,0.,1.);
   float chop=value(seaPoint*.349+vec2(clock*.67,.161*clock));
   float roll=value(seaPoint*.086+vec2(clock*.084,.26*clock));
   float noise=.37*chop+.63*roll;
   float x=abs(boat.x+.049*age*(roll-.5));
   float r=.199*fromBow+.063*smoothstep(.0,.33,fromBow);
   float feather=.019+.043*age;
   float crest=1.-smoothstep(.014,feather+.039,abs(x-r+feather*(noise-.41)));
   float second=(1.-smoothstep(.021,.053,abs(x-r*.63)))*.42;
   float trail=(1.-smoothstep(.036,.121+.112*age,x))*smoothstep(.75,1.,fromBow);
   float alpha=(crest+second+trail)*(.097+.76*smoothstep(.18,.74,noise));
   alpha*=smoothstep(-.012,.18,fromBow)*(1.-smoothstep(.52,3.68,fromBow));
   float foot=length(vec2(boat.x*5.09,boat.y*1.69));
   float dark=1.-smoothstep(.61,1.34,foot+.29*(chop-.5));
   float stern=(1.-smoothstep(.104,.192,abs(boat.x)))*smoothstep(.38,.57,boat.y)*(1.-smoothstep(.57,1.12,boat.y));
   vec3 foam=mix(vec3(.297,.411,.464),vec3(.834,.811,.751),chop);
   alpha=min(.86,alpha+stern*(.11+.37*chop));
   vec3 hull=mix(vec3(.046,.114,.174),vec3(.052,.254,.307),noise);
   gl_FragColor=vec4(swatch(mix(foam,hull,dark)),mix(.672*alpha,.689,dark));
 }`
});
function addFleet(hull,ferry,r,blue,white){
 const foam=hullPool(wakeGeometry,wakeMaterial,12,'Prop wash');
 const livery=['#9f392e','#2b6b86','#855941','#c65a38'];
 for(let [j,[x,z,len,speed,interval,count]] of fairways.entries()){
   const b=new Batch(),g=new Frame(b,[0,0,0]);
   ferry(g,66,livery[j],j);
   const draw=hullPool(b.geometry(),harbourMat,count,'Bay ferry');
   for(let i=0;i<count;i++){
      const boat=new THREE.Object3D(),wake=new THREE.Object3D();
      boat.rotation.order='YXZ';
      boat.scale.setScalar(len/66);wake.scale.setScalar(len/66);
      boat.rotation.y=wake.rotation.y=-Math.sign(speed)*PI/2;
      ships.push({boat,wake,draw,foam,x:x+i*interval,z,speed,span:interval*count,phase:i*2.38+j*.82,len});
   }
 }
 const lanes=[-3168,-3204,-3236,-3267,-3301,-3338,-3376,-3419,-3477,-3519,-3557,-3593,
    -3770,-3807,-3845,-3885,-3925,-4059,-4094,-4138,-4172,-4204,-4331,-4368,-4392,-4430,-4472,-4512];
 const sloops=[];
 const initial=lanes.map((_,i)=>({i,x:rngRange(r,-3300,570),z:-rngRange(r,3170,4450),a:.43+.46*r(),angle:r()})).sort((a,b)=>b.z-a.z);
 // White sails have a bent foot and camber. The mainsail and jib are on
 // different planes, with the clews carried away from the centreline.
 for(const [j,{i,x,a,angle}]of initial.entries()){
   const red=i%8===0?1:0;
   if(!sloops[red]){
      const b=new Batch(),g=new Frame(b,[0,0,0]);
      hull(g,2.1,9,1.48,blue);
      g.box(0,1.65,0,3.21,1.23,7,white);
      g.rod([0,1,0],[0,24,0],.162,white,4);
      g.rod([0,23,0],[0,1,-8],.12,blue,3);
      g.rod([0,21,0],[0,1,8],.10,blue,3);
      g.rod([0,3,.2],[2,3.9,8.8],.134,blue,4);
      for(let [p0,p1,p2,camber,color] of [
         [[0,3,.33],[0,22,.33],[2,4,9],1.11,white],
         [[0,2,-8],[0,19,-.42],[-.31,3,-1.4],.639,i%8===0?'#c55637':'#e5eddf']
      ]){
         const center=p0.map((v,k)=>(v+p1[k]+p2[k])/3+(k===0?camber:0));
         b.tri(p0,p1,center,shade(color,.79));b.tri(p1,p2,center,color);b.tri(p2,p0,center,shade(color,.93));
      }
      sloops[red]=hullPool(b.geometry(),harbourMat,lanes.length,'Sloop');
   }
   const boat=new THREE.Object3D(),speed=(i%3?1:-1)*(1.06+angle*1.724);
   boat.rotation.order='YXZ';boat.scale.setScalar(a);
   sails.push({boat,draw:sloops[red],x:i===4?-617:x,z:lanes[j],speed,span:4530,phase:i*2.514,angle});
 }
 updateHarbour(0);
}
function courseX(row,t){
 const d=(row.x+3290+row.speed*t)%row.span;
 return (d<0?d+row.span:d)-3290;
}
function updateHarbour(t,fr=null){
 for(const draw of fleetDraws)draw.count=0;
 for(const row of ships){
    const {boat,wake,z,phase}=row;
    const x=courseX(row,t);
    boat.position.set(x,.103*Math.sin(1.27*t+phase),z);
    boat.rotation.z=.013*Math.sin(1.44*t+phase);
    boat.rotation.x=.004*Math.sin(1.21*t+phase);
    wake.position.set(x,0,z);
    submitVessel(row.draw,boat,fr,row.len*.62);
    submitVessel(row.foam,wake,fr,row.len*3.6);
 }
 for(const row of sails){
    const {boat,speed,phase,z,angle}=row,u=t*.932+phase;
    boat.position.set(courseX(row,t),.212*Math.cos(u),z);
    boat.rotation.y=-Math.sign(speed)*PI/2+(angle-.5)*.296+.069*Math.sin(.139*t+phase);
    boat.rotation.x=.026*Math.cos(u);
    boat.rotation.z=.098+.064*Math.sin(u*.716);
    submitVessel(row.draw,boat,fr,26);
 }
 for(const draw of fleetDraws){
   draw.visible=draw.count>0;
   if(draw.visible)draw.instanceMatrix.needsUpdate=true;
 }
}
