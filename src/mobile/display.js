// The highest detail runs from just behind the start to one block past
// the last passenger mark. Further buildings are inexpensive silhouettes.
function clearStreet(){
 roadside.traverse(o=>{if(o.geometry)o.geometry.dispose();});
 for(const m of temporary)m.dispose();
 roadside.clear();
 bands.length=screenSigns.length=temporary.length=movements.length=humans.length=0;
 deck=currentStop=activeStreet=null;lastStreet='';
}
function zoneMark(station,width,drop){
 const b=new Batch();
 const piece=(s,x,h)=>offsetPoint(s,x,h);
 function band(a,d,w,h,col){
    const count=Math.ceil((d-a)/.5);
    for(let i=0;i<count;i++){
       const lo=station+mix(a,d,i/count),hi=station+mix(a,d,(i+1)/count);
       b.quad(piece(lo,-w,h),piece(lo,w,h),piece(hi,w,h),piece(hi,-w,h),col);
    }
 }
 if(drop){
    band(-.33,.33,2.052,.066,'#f4502b');
    band(-.389,-.326,2.047,.072,'#ffdf86');
    band(.326,.389,2.047,.072,'#ffdf86');
 }else{
    band(-width,-width+.168,1.864,.073,'#74ffb7');
    band(width-.168,width,1.864,.073,'#74ffb7');
    band(-.205,.205,1.916,.085,'#fffbcb');
    for(let j=-width;j<=width-.001;j+=.5){
       for(let q of [-1,1]){
          const x=q*1.7;
          b.quad(piece(station+j,x,.069),piece(station+j,x+.129*q,.069),piece(station+j+.5,x+.129*q,.069),piece(station+j+.5,x,.069),'#8ad9ab');
          if(j%1===0){
             routeFrame(b,station+j,x-q*.173,.081).top(0,0,0,.446,.094,'#f8ffe4');
          }
       }
    }
 }
 const g=new THREE.Group();roadside.add(g);
 b.mesh(g,metalWhite,false,false);
 if(!drop){
    const haze=new Batch();
    for(let j=-width;j<width-.01;j+=.5)haze.quad(piece(station+j,-1.735,.055),piece(station+j,1.735,.055),
       piece(station+j+.5,1.735,.055),piece(station+j+.5,-1.735,.055),'#46f498');
    const mat=new THREE.MeshBasicMaterial({transparent:true,forceSinglePass:true,opacity:.441,depthWrite:false,vertexColors:true,side:THREE.DoubleSide});
    temporary.push(mat);haze.mesh(g,mat,false,false);
 }
 const board=new StreetBatch(),off=widths(station)[1]+.44;
 const panel=routeFrame(board,station,off,.164);
 panel.rod([0,0,0],[0,2.657,0],.058,'#453c36',5,.04);
 panel.face(0,2.287,.077,drop?1.68:1.22,.533,WHITE,drop?'call1':'call0');
 board.deliver(roadside);
 return g;
}
function setLineWeather(){
 scene.fog=weather==='fog'?new THREE.FogExp2('#bfcbcf',.0152):new THREE.FogExp2('#dfc2aa',.00255);
 const u=backdrop.material.uniforms;
 u.cool.value=weather==='fog'?1:0;
 u.bay.value=!turning&&L.start>=ST.Filbert?1:0;
}
async function prepareRoute(){
 const id=turning?'TURN':L.id;
 if(!textured){tilePainter();skyForPhone();}
 setLineWeather();
 // A replay of the same road incident can still have a different seed.
 // The closures which animate it must always point to this run's events.
 if(id===lastStreet&&id!=='L6'&&id!=='TURN'&&id!=='DAILY')return;
 clearStreet();
 if(turning)buildTable();
 else{
    const start=Math.floor((L.start-29)/72)*72;
    const limit=L.stops.at(-1).s+83;
    const far=Math.min(ST.Beach,limit+(L.id==='L4'||L.id==='DAILY'?342:weather==='fog'?56:167));
    const length=Math.ceil((far-start)/72);
    for(let i=0;i<length;i++){
       makeStretch(start+i*72,start+(i+1)*72,limit);
       if(i%3===1)await buildProgress(14+65*(i+1)/length);
    }
    for(const st of L.stops)screenSigns.push(zoneMark(st.s,L.tolerance,false));
    for(const id of L.letgo)zoneMark(LETGO[id].s,0,true);
    installLife(L.start,limit);
 }
 lastStreet=id;
}
const markerVec=new THREE.Vector3();
function boardPosition(){
 if(!S||S.done||!L?.stops.length||turning)return null;
 const {stop,station,d,red,road}=drivePhase();
 const firstDrop=red<52&&red>1.66;
 const s=firstDrop?S.s+red:road?road.s:station;
 const visible=firstDrop||road?.calledAt!=null||!road&&stop&&d<74;
 if(!visible||s-S.s<2||S.finishAt||S.state==='boarding'&&S.stopIdx)return null;
 markerVec.fromArray(offsetPoint(s,0,.23)).project(lens);
 if(markerVec.z<0||markerVec.z>1)return null;
 const y=(1-markerVec.y)*.5;
 if(y<.23||y>.841||Math.abs(markerVec.x)>.75)return null;
 const text=firstDrop?'LET GO':road?road.kind==='signal'?'LIGHT':road.kind==='truck'?'TRUCK':'STOP':'STOP';
 return {x:(markerVec.x+1)*.5,y,text,d:s-S.s,urgent:!!road||firstDrop};
}
let heroLens=false;
function setPocketEye(){
 if(turning){
    const short=lens.aspect<1;
    // The 10.8 m rim needs a little clear paving on both sides, even
    // with the URL bar collapsed. Leave room above it for the rail sign.
    const distance=short?20.65/lens.aspect:23.8;
    lens.position.set(distance*.31,distance*.719,distance*.63);
    const lower=short?0:1.26;
    lens.lookAt(0,lower,0);
    deck.rotation.y=turning.angle;
 }else{
    const t=S.t,s=S.s;
    // Aim a little into the bend without taking the eye off the front rail.
    // A long vertical bracket steadies the horizon as the rear truck reaches
    // the top of Lombard. A shorter horizontal one follows the Jackson arc.
    // On a tall phone, looking straight through the near truck during
    // the right angle turn fills the screen with a wall. Lead the bend
    // with the eye and stay with the inside rail until Jackson opens up.
    const bend=smooth((s-ST.Jackson+19)/13)*(1-smooth((s-ST.Jackson+2)/16));
    const base=P(s-1.45),forward=P(s+5.35+6.7*bend),far=P(s+16),behind=P(s-8);
    const speed=clamp(Math.abs(S.v)/VC),tilt=Math.atan((far.y-behind.y)/24);
    const angle=Math.atan2(base.x-forward.x,base.z-forward.z);
    const r=smooth((s-ST.Lombard+40)/55)*(1-smooth((s-ST.Chestnut+29)/32));
    const h=base.y+2.573+.007*speed*Math.sin(t*8.222);
    const pitch=clamp(tilt*.505-.076,-.157,.056)-.115*bend;
    lensYaw=angle-.013*r;
    lens.position.set(base.x,h,base.z);
    lens.rotation.set(pitch+clamp(S.aS,-2,2)*.006,lensYaw,speed*.00132*Math.sin(t*7.227),'YXZ');
    if(heroLens){
       lens.position.fromArray(offsetPoint(ST.Lombard+12,.85,4.18));
       lens.rotation.set(-.088,P(ST.Lombard+12).th-.031,0,'YXZ');
    }
    for(const section of bands)section.slab.visible=section.s2>=s-31&&section.s1<s+(S.wet?152:548);
    screenSigns.forEach((sign,i)=>sign.visible=S.stopIdx===i&&!S.done);
 }
 const u=backdrop.material.uniforms;
 u.slope.value=lens.rotation.x;
 const f=Math.tan(lens.fov*PI/360);
 u.tv.value.set(f*lens.aspect,f);
}
function streetFrame(){
 if(!renderer||viewLost||!lastStreet||!(S||turning))return;
 const start=performance.now();
 for(const move of movements)move(S?.t??turning.time);
 setPocketEye();renderer.render(scene,lens);
 const info=renderer.info,work=performance.now()-start;
 phonePerf.worst=Math.max(phonePerf.worst,work);
 phonePerf.cpu+=work;phonePerf.frames++;
 phonePerf.triangles=window.__tris=info.render.triangles;
 phonePerf.draws=info.render.calls;phonePerf.textureCount=info.memory.textures;
}
