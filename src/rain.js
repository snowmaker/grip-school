// The pavement is the main road mesh, using the same atlas in either weather.
// Break the image of the grey sky up into dark wet grit and shallow puddles.
// Only the closest six lamp sources are needed for specular streaks.
const glows=[],glints=Array.from({length:6},()=>new THREE.Vector4(0,-2000,0,0));
const lampPos=new THREE.Vector3(),lampAim=new THREE.Vector3();
const dampPaving=new THREE.MeshStandardMaterial({map:ART.map,vertexColors:true,roughness:.87,
    side:THREE.DoubleSide,shadowSide:THREE.DoubleSide});
dampPaving.customProgramCacheKey=()=> 'street surface';
dampPaving.onBeforeCompile=shader=>{
 worldMaterial.onBeforeCompile(shader);
 shader.uniforms.repairAtlas={value:repairs};
 shader.uniforms.roadRelief={value:groundSheet};
 const rect=tile=>({value:new THREE.Vector4(...ART.boxes[tile])});
 Object.assign(shader.uniforms,{pavement:rect('road'),ballast:rect('track'),bricks:rect('brickpath'),wetDay:skyU.grey,roughNoise:skyU.noiseMap,glints:{value:glints},lampPos:{value:lampPos},lampAim:{value:lampAim}});
 shader.vertexShader='attribute vec4 paveCourse;varying vec4 roadUV;varying vec3 streetPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 roadUV=paveCourse;
 streetPoint=(modelMatrix*vec4(position,1.)).xyz;`);
 shader.fragmentShader=`
 varying vec3 streetPoint;
 varying vec4 roadUV;
 uniform sampler2D roughNoise,roadRelief,repairAtlas;
 uniform float wetDay;
 uniform vec4 glints[6];
 uniform vec3 lampAim,lampPos;
 uniform vec4 pavement,ballast,bricks;
 bool insideTile(vec2 uv,vec4 r){return all(greaterThanEqual(uv,r.xy-.00001))&&all(lessThanEqual(uv,r.zw+.00001));}
 `+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec2 rq=streetPoint.xz;
 vec4 chips=texture2D(roadRelief,rq/7.68);
 vec2 crossGrain=mat2(.664,-.748,.748,.664)*rq/13.69;
 float weathering=texture2D(roadRelief,crossGrain).b;
 float roadMix=insideTile(vMapUv,pavement)?1.:insideTile(vMapUv,ballast)?.734:insideTile(vMapUv,bricks)?.315:.156;
 vec4 mend=texture2D(repairAtlas,roadUV.xy);
 float asphalt=insideTile(vMapUv,pavement)?1.:insideTile(vMapUv,ballast)?.38:insideTile(vMapUv,bricks)?.31:0.;
 float repair=(mend.b-.50196)*asphalt;
 float polish=(.50196-mend.a)*asphalt;
 // Depressions in the road bed hold water. Small changes in the
 // aggregate height expose coarse islands, even inside a wheel rut.
 float water=0.,pebble=.5,trail=.5;
 if(wetDay>.5&&vFogDepth<132.){
   vec2 q=streetPoint.xz;
   pebble=texture2D(roughNoise,q*.132).x;
   vec2 wash=mat2(.893,-.45,.45,.893)*q;
   float stains=fBm(wash*vec2(.75,1.22)+.23652*pebble);
   float basin=value(q*vec2(.661,.364)+vec2(.37,-2.61));
   trail=value(q*vec2(3.71,.534)+8.);
   float skim=texture2D(roughNoise,q*vec2(.043,.019)).y;
   float level=.497*stains+.189*trail+.19*basin+.078*pebble+.046*skim;
   float film=level+polish*.362+(.805-chips.a)*.293+(.502-chips.b)*.354;
   water=smoothstep(.496,.629,film);
 }
 float tone=max(.198,1.+(chips.b-.518)*2.121+(weathering-.518)*1.037);
 tone*=clamp(1.+repair*2.282,.253,1.46);
 // The open-car probe sees bright sky over the body. The road lies
 // under the shadow of buildings on both sides, with a warmer return
 // from the masonry. Keep the grazing highlight on new bitumen.
 diffuseColor.rgb*=mix(1.,tone,roadMix)*mix(vec3(1.),vec3(.884,.791,.713),roadMix);
 `).replace('#include <aomap_fragment>',`
 #include <aomap_fragment>
 float canyon=.55-.087*roadMix+wetDay*.117;
 reflectedLight.indirectDiffuse*=canyon;
 #if defined(USE_ENVMAP)
    reflectedLight.indirectSpecular*=computeSpecularOcclusion(saturate(dot(geometryNormal,geometryViewDir)),canyon,material.roughness);
 #endif
 `).replace('#include <roughnessmap_fragment>',`
 #include <roughnessmap_fragment>
 roughnessFactor=mix(.87,clamp((chips.a-polish)*(1.-wetDay*(.17+.558*water)),.18,1.),roadMix);
 `).replace('#include <normal_fragment_maps>',`
 #include <normal_fragment_maps>
 vec2 slope=(chips.rg-vec2(.50196))*(1.52-1.32*wetDay*water)*roadMix;
 vec2 ridge=(mend.rg-.50196)*asphalt;
 slope+=vec2(roadUV.z*ridge.x-roadUV.w*ridge.y,-roadUV.w*ridge.x-roadUV.z*ridge.y)*(1.5-1.13*wetDay*water);
 normal=normalize(normal+(viewMatrix*vec4(slope.x,0.,slope.y,0.)).xyz);
 `).replace('#include <colorspace_fragment>',`
 #include <colorspace_fragment>
 if(wetDay>.5&&vFogDepth<132.){
   vec2 q=streetPoint.xz;
   bool surface=insideTile(vMapUv,pavement)||insideTile(vMapUv,ballast);
   vec3 N=normalize(cross(dFdx(streetPoint),dFdy(streetPoint)));
   if(N.y<0.)N=-N;
   vec3 d=normalize(streetPoint-cameraPosition);
   float front=clamp(-dot(N,d),0.,1.);
   vec3 R=reflect(d,N);
   R.xz+=vec2(pebble-.5,trail-.5)*.041;
   R=normalize(R);
   bool hdr=fromDisplay>0.;
   vec3 tint=gl_FragColor.rgb*(hdr?vec3(.524,.592,.639):vec3(.63,.70,.76));
   float skyline=1.-smoothstep(.15,.33,abs(R.x)*abs(R.z));
   float glaze=(1.-front)*( .019+.371*water )*(.28+.72*skyline)*(hdr?.74:1.);
   vec3 col=mix(tint,swatch(vec3(.766,.823,.851)),glaze);
   for(int i=0;i<6;i++){
      vec3 ray=glints[i].xyz-streetPoint;
      float d2=dot(ray,ray);
      if(d2<2500.){
         float fill=max(0.,dot(normalize(ray),R));
         float stroke=pow(fill,133.)*.63+pow(fill,22.)*.188;
         vec3 bulb=glints[i].w>0.?vec3(1.,.686,.302):vec3(.044,.231,.187);
         col+=bulb*stroke*max(0.,glints[i].y-streetPoint.y)*.045*(.32+water);
      }
   }
   vec3 beam=streetPoint-lampPos;
   float d0=dot(lampAim,beam),rad=length(beam-lampAim*d0);
   float across=1.-smoothstep(.15,.58+max(.02,d0)*.28,rad);
   col+=vec3(.21,.161,.09)*across*max(0.,1.-d0/25.)*smoothstep(0.,2.,d0);
   // The stone pavement and crosswalk paint stay easy to read.
   float whiteness=max(gl_FragColor.g,gl_FragColor.r);
   float ink=smoothstep(hdr?.284:.675,hdr?.63:.84,whiteness)*.48;
   // Keep the recessed slot dark while the two steel edges glint.
   ink=max(ink,(1.-smoothstep(hdr?.008:.145,hdr?.047:.237,whiteness))*.769);
   if(!surface)col=mix(gl_FragColor.rgb*vec3(.74,.79,.82),col,insideTile(vMapUv,bricks)?.42:.10);
   gl_FragColor.rgb=mix(col,gl_FragColor.rgb,ink);
   // Encode the wet road only, in the unused alpha of the float plate.
   // Signs, skin, windows and the white stop paint must not become mirrors.
   if(surface&&hdr&&N.y>.82){
      float fresnel=.12+.79*pow(1.-front,1.87);
      gl_FragColor.a=2.+fresnel*(.016+.98*water)*(1.-ink);
   }
 }`);
};
function lightPool(pos,kind){
 glows.push({pos,kind});
}
function atmospherePoints(){
 const geo=new THREE.BufferGeometry(),locations=[],kinds=[];
 for(const {pos,kind}of glows){locations.push(...pos);kinds.push(kind);}
 geo.setAttribute('position',new THREE.Float32BufferAttribute(locations,3));
 geo.setAttribute('bulb',new THREE.Float32BufferAttribute(kinds,1));
 const program=new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
   uniforms:{viewPixels:{value:640}},
   vertexShader:`
   uniform float viewPixels;
   attribute float bulb;
   varying float intensity;
   varying float kind;
   void main(){
     vec4 mv=modelViewMatrix*vec4(position,1.);
     kind=bulb;float z=max(-mv.z,.2);
     intensity=(1.-smoothstep(42.,119.,z))*smoothstep(.45,4.,z);
     mv.z+=.32;
     gl_Position=projectionMatrix*mv;
     gl_PointSize=clamp((bulb<0.?1.67:3.95)*viewPixels/z,0.,235.);
   }`,
   fragmentShader:`
   varying float intensity;
   varying float kind;
   void main(){
     float rr=dot(gl_PointCoord-.5,gl_PointCoord-.5);
     float halo=.19*exp(-rr*21.)+.47*exp(-rr*170.)+.86*exp(-rr*1090.);
     vec3 tint=kind<0.?vec3(.04,.81,.51):vec3(1.,.745,.392);
     gl_FragColor=vec4(tint,halo*intensity);
   }`
 });
 const mesh=new THREE.Points(geo,program);
 mesh.frustumCulled=false;mesh.renderOrder=48;mesh.visible=false;scene.add(mesh);return mesh;
}
function wetRail(m){
 m.onBeforeCompile=shader=>{
   shader.uniforms.wetDay=skyU.grey;shader.uniforms.fromDisplay=radianceFactor;
   shader.fragmentShader=radianceShader+'uniform float wetDay;\n'+shader.fragmentShader.replace('#include <colorspace_fragment>',`
   #include <colorspace_fragment>
   // When the head is narrower than a pixel, fade its reflection
   // before a whole bright sample can blink across the dark paving.
   float footprint=smoothstep(.133,.632,fwidth(vMapUv.x));
   float coverage=max(footprint,smoothstep(10.,46.,length(vViewPosition)));
   gl_FragColor.rgb=mix(gl_FragColor.rgb,swatch(vec3(.363,.384,.406)),.821*coverage);
   if(wetDay>.5){
      float glint=1.-smoothstep(.115,.51,abs(dot(normal,normalize(vViewPosition))));
      vec3 ceiling=swatch(vec3(.52,.546,.552)+.164*glint);
      gl_FragColor.rgb=mix(min(gl_FragColor.rgb,ceiling),swatch(vec3(.493,.527,.533)),.09+.113*glint);
   }`);
 };
 m.customProgramCacheKey=()=> 'wet nickel';
}
// Sand is matte. An opaque, stippled core actually covers the polished
// rail head, so a reflected lamp cannot shine through it. An irregular
// fringe of loose grains catches on the check rail and wet asphalt.
const gritSteps=200;
function sandTrail(){
 const map=canvasTex(96,512,(c,w,h)=>{
   const rng=rand(280219);
   for(let i=0;i<7850;i++){
      const y=rng()*h,t=y*TAU/h;
      const drift=.032*Math.cos(4*t)+.025*Math.sin(7*t);
      const x=w*(.48+drift+(rng()-.5)*(.265+.641*rng()**4));
      if(rng()<.19+.16*Math.sin(3*t)+.094*Math.cos(14*t))continue;
      c.fillStyle=['#694d37','#f0ca95','#eed4aa','#fff7d7','#a77b55','#d09e64'][i%6];
      const d=1.15+3.57*rng();c.fillRect(x,y,d,d*(.65+1.02*rng()));
   }
 });
 map.wrapT=THREE.RepeatWrapping;map.anisotropy=8;
 const geometry=new THREE.BufferGeometry(),coords=[],indices=[];
 for(let i=0;i<=gritSteps;i++){
    for(const side of [0,1]){
       const v=i/13.4+side*.515;
       coords.push(0,v,1,v);
       const a=i*4+2*side;
       if(i)indices.push(a-4,a-3,a,a-3,a+1,a);
    }
 }
 const attr=new THREE.BufferAttribute(new Float32Array((gritSteps+1)*12),3).setUsage(THREE.DynamicDrawUsage);
 geometry.setAttribute('position',attr);
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(coords,2));geometry.setIndex(indices);
 const mat=new THREE.MeshStandardMaterial({map,roughness:1,metalness:0,alphaTest:.45,side:THREE.DoubleSide,
   color:0xede9e5,emissive:0x251c12,polygonOffset:true,polygonOffsetFactor:-.25,polygonOffsetUnits:-1});
 const cut=new THREE.Mesh(geometry,mat);cut.frustumCulled=false;cut.receiveShadow=true;
 cut.name='Dry rail heads';cut.visible=false;scene.add(cut);
 return cut;
}
function layTrail(mesh,at){
 const g=mesh.geometry,attr=g.attributes.position;
 for(let i=0;i<=gritSteps;i++){
    const s=at-.74+i*SAND_RUN/gritSteps,p=P(s);
    const cs=Math.cos(p.th),sn=Math.sin(p.th);
    // Inner 54 mm is the crown of the street rail, 27 mm above paving.
    for(let k=0;k<4;k++){
       const x=(k<2?-1:1)*.535+(k%2?.098:-.098);
       attr.setXYZ(4*i+k,p.x+x*cs,p.y+.036,p.z-x*sn);
    }
 }
 attr.needsUpdate=true;g.computeVertexNormals();
}
function sandOutlets(){
 const b=new Batch();
 for(const side of [-1,1]){
    const x=.535*side;
    b.rod([x,.604,-3.25],[x,.293,-3.404],.034,'#634732',12,.036,true);
    b.rod([x,.362,-3.37],[x,.321,-3.39],.054,'#aa7641',8,.054,true);
    b.rod([x,.298,-3.4],[x,.241,-3.44],.036,'#b57e41',12,.066,true);
    b.rod([x,.243,-3.439],[x,.226,-3.45],.069,'#d5a05b',12,.069,true);
    b.rod([x,.228,-3.449],[x,.223,-3.452],.056,'#311d12',12,.056,true);
 }
 return b.mesh(car,worldMaterial,false,true);
}
function sandJet(){
 // Tiny tumbling chips, drawn as one batch instead of driver-dependent
 // point sprites. The seed fixes every path for a seek in either direction.
 const rng=rand(65921),count=1760,items=[],rgb=[];
 for(let i=0;i<count;i++){
    const c=new THREE.Color([0xe8ac5d,0xf4cb8f,0xffedba,0xc7904a,0x9e6838][i%5]);
    items.push([rng(),rng(),rng(),rng()]);
    for(let n=0;n<3;n++)rgb.push(c.r,c.g,c.b);
 }
 const g=new THREE.BufferGeometry(),attr=new THREE.BufferAttribute(new Float32Array(count*9),3);
 g.setAttribute('position',attr.setUsage(THREE.DynamicDrawUsage));
 g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
 const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true}));
 mesh.name='Twin sand pipes';mesh.frustumCulled=false;scene.add(mesh);
 return {mesh,items,attr};
}
function blowSand({mesh,items,attr},front,age,at){
 const stream=clamp(age*9)*clamp((1.82-age)*2.35),s=front-.74;
 const p=P(s);mesh.position.set(p.x,p.y,p.z);mesh.rotation.set(Math.atan(p.g),p.th,0,'YXZ');
 const sweep=clamp((age-.035)*1.44),head=Math.min(at+SAND_RUN-front,12*sweep);
 for(let i=0;i<items.length;i++){
    const [a,b,c,d]=items[i],side=i%2?1:-1;
    const u=(age*(1.72+b*1.85)+a)%1;
    let z,x,h,size;
    if(i<1040){
       // Gravity-fed stream and the splash as grains hit each rail.
       const f=2*u;
       z=f<1?-.158*f:-.158-(c-.54)*(f-1)*.56;
       x=side*.535+(b-.5)*(f<1?.047+.112*f:.09+.33*(f-1));
       h=.046+(f<1?.177*(1-f*f):.399*d*(f-1)*(2-f));
       size=(.0015+.0042*d)*stream;
    }else{
       // The short spray over the gleaming treads is the cab cue.
       const spread=u*(1-u)*4;
       z=-.74-Math.max(.05,head-(a*.72+u*.28)*3.46);
       x=side*.535+(b-.5)*(.15+.48*spread);
       h=.047+(.032+.41*c*c)*spread;
       size=(.004+.024*d)*spread*stream;
    }
    const k=i*3,tilt=Math.sin(d*TAU+age*20)*size;
    attr.setXYZ(k,x-size,h-tilt,z);
    attr.setXYZ(k+1,x+size,h+tilt,z+tilt);
    attr.setXYZ(k+2,x+tilt,h+1.4*size,z-size);
 }
 attr.needsUpdate=true;
}
let lightSpray=null,sandMarks=null,sandPipes=null,nozzles=null,lastDeposit=-1;
function railWeather(front){
 const damp=weather==='fog';
 if(!lightSpray&&damp)lightSpray=atmospherePoints();
 if(lightSpray)lightSpray.visible=damp;
 if(damp){
    lightSpray.material.uniforms.viewPixels.value=renderer.domElement.height/(2*Math.tan(camera.fov*PI/360));
    lampPos.fromArray(offsetPoint(front));lampPos.y+=1.148;
    lampAim.fromArray(offsetPoint(front+13)).sub(lampPos).normalize();
    const nearby=[];
    for(const source of glows){
       const p=source.pos;
       const d=(p[0]-lampPos.x)**2+(p[2]-lampPos.z)**2;
       if(d<65**2)nearby.push({d,source});
    }
    nearby.sort((a,b)=>a.d-b.d);
    for(let i=0;i<glints.length;i++){
       const g=nearby[i]?.source;
       if(g)glints[i].set(...g.pos,g.kind);else glints[i].set(0,-2000,0,0);
    }
 }
 const equipped=L?.id==='L5'&&!turning;
 if(equipped&&!nozzles)nozzles=sandOutlets();
 if(nozzles)nozzles.visible=equipped;
 const n=S?.sandHistory?.findLastIndex((at,i)=>(S.sandTimes?.[i]??-1)<=S.t&&at<=front+.04&&at>front-67)??-1;
 if(n<0){
   if(sandMarks)sandMarks.visible=false;
   if(sandPipes)sandPipes.mesh.visible=false;
   lastDeposit=-1;return;
 }
 const deposit=S.sandHistory[n],age=S.t-(S.sandTimes?.[n]??S.t-4);
 if(!sandMarks)sandMarks=sandTrail();
 if(lastDeposit!==deposit){lastDeposit=deposit;layTrail(sandMarks,deposit);}
 sandMarks.visible=true;
 // Reveal the strip from the outlets to just beyond the nearest visible
 // sleepers, then move that leading edge with the car until the dose ends.
 const reach=front-deposit+12.8*clamp((age-.035)*1.44);
 sandMarks.geometry.setDrawRange(0,Math.ceil(gritSteps*clamp(reach/SAND_RUN))*12);
 if(age>=0&&age<1.82){
    if(!sandPipes)sandPipes=sandJet();
    sandPipes.mesh.visible=true;blowSand(sandPipes,front,age,deposit);
 }else if(sandPipes)sandPipes.mesh.visible=false;
}
