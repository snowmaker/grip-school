// The optical effects are confined to the 3D canvas. Signals, timetable,
// instruments and grades always use the unfiltered device-pixel overlay.
const graphicsModes=['auto','high','fast'];
const classicHDR=()=>renderer.isWebGLRenderer&&(renderer.extensions.has('EXT_color_buffer_float')||
 renderer.extensions.has('EXT_color_buffer_half_float'));
let hasHDR=classicHDR();
const qualityQuery=typeof window.location?.search==='string'&&new URLSearchParams(window.location.search).get('quality');
if(qualityQuery&&graphicsModes.includes(qualityQuery))options.graphics=qualityQuery;
if(!graphicsModes.includes(options.graphics))options.graphics='auto';
let optics=null,historyCut=1;
let lightStyle='';
function setupExposure(){
 const rich=!!(renderer.isWebGPURenderer||hasHDR)&&options.graphics!=='fast'&&!perf.postFailure;
 if(carriage)for(const p of carriage.panes){
    p.material.opacity=p.transmission*(rich?.41:1);
    p.material.forceSinglePass=rich;
 }
 const style=(rich?'soft':'pcf')+(options.graphics==='high'?' sharp':'');
 if(lightStyle===style)return;
 lightStyle=style;
 const shadow=sun.shadow,span=rich?65:80;
 const res=rich&&options.graphics==='high'?3072:sunSize;
 if(shadow.map&&!webEngine){
    shadow.dispose();
    shadow.map=null;shadow.mapPass=null;
 }
 renderer.shadowMap.type=rich?THREE.VSMShadowMap:THREE.PCFSoftShadowMap;
 shadow.mapSize.set(res,res);
 // The VSM moments use half floats in Three's render targets. Keep
 // the 410 m light-to-street plane in the lower half of the range.
 // At the old 0.61 depth, adjacent stored means were 21 cm apart.
 Object.assign(shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:271,far:613});
 if(webEngine)shadow.camera.coordinateSystem=THREE.WebGPUCoordinateSystem;
 shadow.camera.updateProjectionMatrix();
 // The WebGPU VSM passes store two half-float moments. Offset along
 // the world normal on angled panels to avoid quantized self-shadowing.
 // Keep the same frustum so roofs beyond the camera can still cast.
 const halfMoments=rich&&renderer.isWebGPURenderer;
 shadow.bias=halfMoments?-.000305:rich?-.000161:-.00026;
 shadow.normalBias=halfMoments?.092:rich?.025:.062;
 shadow.radius=rich?2.85*res/2048:2;
 shadow.blurSamples=rich?6:4;
 perf.shadows=rich?'VSM':'PCF';perf.shadowSize=res;
 shadow.needsUpdate=true;sceneDirty=true;
}
function selectQuality(mode){
 if(!graphicsModes.includes(mode))return options.graphics;
 options.graphics=mode;storeLocal('grip_options',options);
 quality=0;settle=.72;badSpan=goodSpan=0;historyCut++;
 if(optics){optics.dispose();optics=null;}
 resize();redraw();
 return mode;
}
const opticalVertex=`
varying vec2 screenUV;
void main(){
 screenUV=position.xy*.5+.5;
 gl_Position=vec4(position.xy,0.,1.);
}`;
const opticalCommon=`
varying vec2 screenUV;
uniform sampler2D plate,depthMap;
uniform vec2 pixel;
uniform mat4 invProj;
uniform float rotationSeed;
float linearDepth(vec2 uv){
 float z=texture2D(depthMap,uv).r*2.-1.;
 return 1./max(.000033,z*invProj[2].w+invProj[3].w);
}
vec3 atPoint(vec2 uv,float distanceToEye){
 return (invProj*vec4(uv*2.-1.,0.,1.)).xyz*distanceToEye;
}
vec3 eyePoint(vec2 uv){
 return atPoint(uv,linearDepth(uv));
}
vec3 normalAt(vec2 uv,vec3 p){
 vec3 a=eyePoint(uv+vec2(pixel.x,0.))-p;
 vec3 b=p-eyePoint(uv-vec2(pixel.x,0.));
 vec3 c=eyePoint(uv+vec2(0.,pixel.y))-p;
 vec3 d=p-eyePoint(uv-vec2(0.,pixel.y));
 vec3 n=cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d);
 return n*inversesqrt(max(1.e-23,dot(n,n)));
}
float grain(vec2 pc){
 return fract(52.982*fract(dot(pc,vec2(.06711056,.00583715))));
}
float plateLuma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
`;
// Integrate visibility on three azimuth slices. The two horizons start on
// the local surface tangent, so sloping streets don't shadow themselves.
// Work at half resolution, reconstructing in the final pass with depth weights.
const groundTruthFragment=opticalCommon+`
uniform float aoPixelHeight;
float horizon(vec3 p,vec3 v,vec2 uv,float before,float radius){
 if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return before;
 vec2 q=(floor(uv/pixel)+.5)*pixel;
 vec3 d=eyePoint(q)-p;
 float d2=dot(d,d);
 float cosine=dot(v,d)*inversesqrt(max(d2,.00000001));
 float gain=1.-smoothstep(.05,1.,d2/(radius*radius));
 return before+gain*max(0.,cosine-before-.036);
}
float visible(vec2 uv,float distanceToEye){
 if(distanceToEye>89.)return 1.;
 vec3 p=atPoint(uv,distanceToEye),v=normalize(-p),N=normalAt(uv,p);
 float angle=(grain(gl_FragCoord.xy)+rotationSeed)*1.04719755;
 float radius=min(.91,.205+.071*distanceToEye);
 float extent=min(.125/pixel.y,max(3.2,radius*aoPixelHeight/distanceToEye));
 float variation=grain(gl_FragCoord.yx+13.1);
 float integral=0.;
 for(int i=0;i<3;i++){
    vec2 dir=vec2(cos(angle),sin(angle));
    vec3 crossAxis=normalize(cross(vec3(dir,0.),v)),axis=cross(crossAxis,v);
    vec3 inPlane=N-crossAxis*dot(N,crossAxis);
    inPlane*=inversesqrt(max(.0001,dot(inPlane,inPlane)));
    float sn=dot(inPlane,axis),cn=max(0.,dot(inPlane,v));
    float zero=dot(v,cross(inPlane,crossAxis));
    vec2 h=vec2(zero,-zero);
    for(int k=0;k<4;k++){
       float r=(float(k)+.30+.56*variation)*.25;
       vec2 off=(1.+extent*r*r)*dir*pixel;
       h.x=horizon(p,v,uv+off,h.x,radius);
       h.y=horizon(p,v,uv-off,h.y,radius);
    }
    h=clamp(h,-.99999,.99999);
    vec2 sinus=sqrt(1.-h*h);
    vec2 sector=acos(h)-sinus*h;
    integral+=.5*(sn*(sector.y-sector.x)+cn*dot(sinus,sinus));
    angle+=1.04719755;
 }
 float occ=pow(clamp(integral/3.,.065,1.),1.18);
 return mix(.18+.82*occ,1.,smoothstep(42.,89.,distanceToEye));
}
void main(){
 vec2 uv=(floor(screenUV/pixel)+.5)*pixel;
 float d=linearDepth(uv);
 gl_FragColor=vec4(visible(uv,d),min(512.,d),0.,1.);
}
`;
// Extract soft highlights in linear light. Average a neighbourhood with
// reduced weight for subpixel glints from the brass and the distant rails.
const glareFragment=opticalCommon+`
vec3 localPeak(vec2 uv){
 vec3 c=clamp(texture2D(plate,uv).rgb,0.,15.);
 float x=plateLuma(c);
 return c*(smoothstep(.52,1.72,x)/max(1.,.38*x));
}
void main(){
 vec2 v=screenUV;
 vec3 flare=localPeak(v)*.26;
 flare+=.135*(localPeak(v+pixel*vec2(-1.,-1.))+localPeak(v+pixel*vec2(1.,-1.))
             +localPeak(v+pixel*vec2(-1.,1.))+localPeak(v+pixel*vec2(1.,1.)));
 flare+=.05*(localPeak(v+pixel*vec2(-2.,0.))+localPeak(v+pixel*vec2(2.,0.))
             +localPeak(v+pixel*vec2(0.,-2.))+localPeak(v+pixel*vec2(0.,2.)));
 gl_FragColor=vec4(flare,1.);
}`;
const spreadFragment=`
varying vec2 screenUV;
uniform sampler2D glow;
uniform vec2 stride;
void main(){
 vec3 c=texture2D(glow,screenUV).rgb*.22;
 c+=.244*(texture2D(glow,screenUV+stride*1.364).rgb+texture2D(glow,screenUV-stride*1.364).rgb);
 c+=.119*(texture2D(glow,screenUV+stride*3.34).rgb+texture2D(glow,screenUV-stride*3.34).rgb);
 c+=.027*(texture2D(glow,screenUV+stride*5.285).rgb+texture2D(glow,screenUV-stride*5.285).rgb);
 gl_FragColor=vec4(c,1.);
}`;
// Depth-aware upsampling keeps the contact on the plank or paving, without
// drawing a large dark halo around the foreground passengers.
const combineFragment=opticalCommon+`
uniform sampler2D occ,glow,previous;
uniform mat4 prevProjView;
uniform vec2 sampleGrid,trackJitter;
uniform float temporal,photoFocus,cabCamera;
float shadow(vec2 uv,float depth){
 if(depth>89.)return 1.;
 vec2 p=uv*sampleGrid-.5;
 vec2 grid=floor(p+.5),delta=p-grid;
 float n=0.,weight=0.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 x=vec2(float(i),float(j));
    vec2 v=texture2D(occ,(grid+.5+x)/sampleGrid).rg;
    vec2 dr=delta-x;
    float error=(depth-v.g)/(.017+depth*.016);
    float w=exp2(-1.073*dot(dr,dr)-1.417*error*error);
    n+=w*v.r;weight+=w;
 }
 return (n+.038)/(weight+.038);
}
vec3 sharp(vec2 uv){
 return min(max(texture2D(plate,uv).rgb,0.),vec3(16.));
}
uniform mat4 projectionOfStreet;
uniform float wet;
vec2 reflectToView(vec3 p){
 vec4 ref=projectionOfStreet*vec4(p,1.);
 return ref.xy*(.5/max(.0001,ref.w))+.5;
}
// Trace only the reflective part of the road. Ray length is measured in
// metres, following the *local* normal so a level crossing can reflect a
// house on a different grade. Retain the sky probe when objects leave view.
vec3 rainReflection(vec3 local,vec2 uv,float depth,float amount){
 if(wet<.5||amount<.025||depth>78.)return local;
 vec3 point=atPoint(uv,depth),N=normalAt(uv,point);
 vec3 toward=normalize(point),dir=reflect(toward,N);
 if(dot(dir,N)<.045)return local;
 float grainX=grain(floor(gl_FragCoord.xy*.37))-.5;
 dir.xy+=vec2(.006*grainX,.009*(grain(gl_FragCoord.yx)-.5))*(1.-amount);
 vec3 source=point+N*(.018+.0015*depth);
 float stride=.093+.006*depth;
 float t=.031+.39*stride;
 float prior=t;
 for(int i=0;i<22;i++){
    prior=t;t+=stride;stride*=1.252;
    vec3 p=source+t*dir;
    if(p.z>-.14||t>50.)break;
    vec2 st=reflectToView(p);
    if(max(abs(st.x-.5),abs(st.y-.5))>=.499)break;
    float behind=-p.z-linearDepth(st);
    if(behind<.001)continue;
    if(behind>stride*1.27+.57)break;
    float bottom=prior,top=t;
    for(int k=0;k<5;k++){
       float m=.5*(bottom+top);
       vec3 v=source+dir*m;
       if(-v.z>linearDepth(reflectToView(v)))top=m;
       else bottom=m;
    }
    vec3 hit=source+top*dir;
    vec2 hitUV=reflectToView(hit);
    float difference=abs(hit.z+linearDepth(hitUV));
    float coverage=1.-smoothstep(.055,.39+.015*t,difference);
    float edge=max(abs(hitUV.x-.5),abs(hitUV.y-.5));
    coverage*=(1.-smoothstep(.414,.5,edge))*(1.-smoothstep(36.,76.,depth));
    vec4 sampleAtHit=texture2D(plate,hitUV);
    if(sampleAtHit.a>1.87)break;
    vec2 blur=pixel*min(2.25,.43+.131*top)*(1.2-.8*amount);
    vec3 reflectance=sampleAtHit.rgb*.39+.205*(sharp(hitUV+blur)+sharp(hitUV-blur))
        +.10*(sharp(hitUV+vec2(blur.x,-blur.y))+sharp(hitUV+vec2(-blur.x,blur.y)));
    float weight=coverage*min(.82,.91*amount);
    return mix(local,min(reflectance,vec3(2.5))*vec3(.92,.98,1.01),weight);
 }
 return local;
}
// A restrained circle of confusion for the dedicated photo lenses only.
// Reject samples that would carry a bright near edge into the background.
vec3 lens(vec3 c,vec2 uv,float depth){
 if(photoFocus==0.)return c;
 float defocus=clamp((abs(1.-photoFocus/max(.1,depth))-.19)*1.05,0.,1.);
 if(defocus<.096)return c;
 vec2 r=pixel*defocus*min(4.3,.0041/pixel.y);
 vec3 total=c;
 float k=1.;
 for(int j=0;j<11;j++){
    float x=float(j);
    vec2 pt=uv+r*sqrt((x+.45)/11.)*vec2(cos(x*2.39996),sin(x*2.39996));
    float w=smoothstep(.65,.9,linearDepth(pt)/max(depth,.001));
    total+=sharp(pt)*w;k+=w;
 }
 return total/k;
}
void main(){
 vec2 uv=screenUV;
 vec4 center=texture2D(plate,uv);
 float depth=linearDepth(uv);
 float ao=shadow(uv,depth);
 vec3 glowLight=texture2D(glow,uv).rgb;
 vec3 c=clamp(center.rgb,0.,16.);
 vec3 dx=vec3(pixel.x,0.,0.),dy=vec3(0.,pixel.y,0.);
 vec3 a=sharp(uv-dx.xy),b=sharp(uv+dx.xy),d=sharp(uv-dy.xy),e=sharp(uv+dy.xy);
 vec3 low=min(c,min(min(a,b),min(d,e))),high=max(c,max(max(a,b),max(d,e)));
 vec3 addLight=glowLight*vec3(.071,.064,.057);
 vec3 shade=mix(vec3(ao),vec3(1.),.13*smoothstep(.41,1.67,plateLuma(c)));
 vec3 refl=rainReflection(c,uv,depth,center.a-2.);
 vec3 delta=refl-c;
 low+=min(delta,vec3(0.));high+=max(delta,vec3(0.));
 c=lens(refl,uv,depth)*shade+addLight;
 low=low*shade+addLight;high=high*shade+addLight;
 // Camera reprojection for the buildings. The rigid cab has a different
 // frame of reference. Reject mismatched depth or changes of silhouette.
 if(temporal>0.){
    vec4 old=prevProjView*vec4(atPoint(uv,depth),1.);
    vec2 address=old.xy/max(.0001,old.w)*.5+.5;
    float cabin=cabCamera*(1.-smoothstep(3.45,5.4,depth));
    address=mix(address,uv+trackJitter,cabin);
    vec2 safe=abs(address-.5);
    if(max(safe.x,safe.y)<.498&&old.w>0.){
       vec4 history=texture2D(previous,address);
       float z=mix(old.w,depth,cabin);
       float mismatch=abs(history.a-min(20000.,z))/max(1.,z);
       float lock=temporal*(1.-smoothstep(.004,.042,mismatch));
       vec3 wiggle=.026*(high-low)+.002;
       c=mix(c,clamp(history.rgb,low-wiggle,high+wiggle),lock);
    }
 }
 gl_FragColor=vec4(max(c,0.),min(20000.,depth));
}`;
// A small subpixel resolve also works on the first frame after a cut. Only
// the colour plate is antialiased. Text and the stop ruler stay sharp.
const developFragment=`
varying vec2 screenUV;
uniform sampler2D negative;
uniform vec2 pixel;
uniform float spatial;
float amount(vec3 c){
 float l=dot(c,vec3(.21,.715,.075));
 return sqrt(max(0.,l)/(1.+l));
}
void main(){
 vec2 p=screenUV;
 vec3 c=texture2D(negative,p).rgb;
 float v=amount(c);
 float a=amount(texture2D(negative,p+pixel*vec2(-1.,-1.)).rgb);
 float b=amount(texture2D(negative,p+pixel*vec2(1.,-1.)).rgb);
 float d=amount(texture2D(negative,p+pixel*vec2(-1.,1.)).rgb);
 float e=amount(texture2D(negative,p+pixel*vec2(1.,1.)).rgb);
 float lo=min(v,min(min(a,b),min(d,e)));
 float hi=max(v,max(max(a,b),max(d,e)));
 if(hi-lo>max(.036,.135*hi)){
   vec2 dir=vec2(a+b-d-e,b+e-a-d);
   dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+.036*(a+b+d+e)+.009),-5.,5.)*pixel;
   vec3 core=(texture2D(negative,p-dir*.1667).rgb+texture2D(negative,p+dir*.1667).rgb)*.5;
   vec3 wide=core*.5+.25*(texture2D(negative,p-dir*.5).rgb+texture2D(negative,p+dir*.5).rgb);
   float mag=amount(wide);
   c=mix(c,mag<lo||mag>hi?core:wide,spatial);
 }
 // Slightly cool the shade. Preserve golden highlights on timber and hair.
 c*=mix(vec3(.944,.985,1.053),vec3(1.023,1.004,.971),smoothstep(.18,.749,v));
 vec2 r=p*2.-1.;
 c*=1.-.13*pow(dot(r,r)*.5,1.65);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 float dust=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 gl_FragColor.rgb+=.0033*(dust-.5);
}`;
function classicLens(){
 const tex=(filter=THREE.LinearFilter,depth=false,narrow=false)=>{
    const buffer=new THREE.WebGLRenderTarget(1,1,{
       type:THREE.HalfFloatType,format:narrow?THREE.RGFormat:THREE.RGBAFormat,
       minFilter:filter,magFilter:filter,depthBuffer:depth,generateMipmaps:false});
    if(depth)buffer.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
    return buffer;
 };
 const plate=tex(THREE.LinearFilter,true),contact=tex(THREE.NearestFilter,false,true);
 if(options.graphics==='high'){
    const gl=renderer.getContext();
    const formats=gl.getInternalformatParameter?.(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES);
    if(formats?.includes(4))plate.samples=4;
 }
 perf.samples=plate.samples;
 const glowA=tex(),glowB=tex(),layers=[tex(),tex()];
 const flat=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const quad=new THREE.Mesh(geometry,null);quad.frustumCulled=false;
 const bind=value=>({value});
 const px=new THREE.Vector2(),grid=new THREE.Vector2(),stride=new THREE.Vector2(),track=new THREE.Vector2();
 const previousMatrix=new THREE.Matrix4(),relative=new THREE.Matrix4();
 const shared={
    plate:bind(plate.texture),depthMap:bind(plate.depthTexture),pixel:bind(px),
    projectionOfStreet:bind(camera.projectionMatrix),wet:bind(0),
    invProj:bind(camera.projectionMatrixInverse),prevProjView:bind(relative),
    rotationSeed:bind(0),aoPixelHeight:bind(0),occ:bind(contact.texture),glow:bind(glowA.texture),
    sampleGrid:bind(grid),stride:bind(stride),trackJitter:bind(track),temporal:bind(0),
    previous:bind(layers[0].texture),negative:bind(layers[1].texture),spatial:bind(1),
    photoFocus:bind(0),cabCamera:bind(0)
 };
 const pass=(name,fragmentShader,finish=false)=>new THREE.ShaderMaterial({
    name,uniforms:shared,vertexShader:opticalVertex,fragmentShader,depthWrite:false,
    depthTest:false,blending:THREE.NoBlending,toneMapped:finish
 });
 const shadows=pass('Grip • horizon occlusion',groundTruthFragment);
 const extract=pass('Grip • highlights',glareFragment);
 const spread=pass('Grip • bloom',spreadFragment);
 const resolve=pass('Grip • temporal resolve',combineFragment);
 const print=pass('Grip • film',developFragment,true);
 const screen=(material,target)=>{
   quad.material=material;renderer.setRenderTarget(target);
   renderer.render(quad,flat);
 };
 const projection=new THREE.Matrix4();
 let layer=0,currentCut=-1,samples=0,lastX=0,lastY=0,lastStation=0,viewID='';
 const sequence=[[0,-.16667],[-.25,.16667],[.25,-.38889],[-.375,-.05556],[.125,.27778],[-.125,-.27778],[.375,.05556],[-.4375,.38889]];
 const draw=(now,mode,s)=>{
    const w=renderer.domElement.width,h=renderer.domElement.height;
    const key=[mode,tripod?.name||'',L?.id||'',weather,w,h,quality,carriage?.lod].join('/');
    const jump=key!==viewID||currentCut!==historyCut||Math.abs(s-lastStation)>.92||now-lastPaint>190;
    const inMotion=mode==='drive'||mode==='turn'||mode==='film'||mode==='home';
    if(jump||!inMotion)samples=0;
    currentCut=historyCut;viewID=key;lastStation=s;
    const [jx,jy]=samples?sequence[(samples-1)%8]:[0,0];
    const contactStep=quality>1&&mode==='drive'?3:2;
    if(plate.width!==w||plate.height!==h||jump){
       for(const item of [plate,...layers])item.setSize(w,h);
       contact.setSize(Math.ceil(w/contactStep),Math.ceil(h/contactStep));
       for(const item of [glowA,glowB])item.setSize(Math.ceil(w/4),Math.ceil(h/4));
       px.set(1/w,1/h);grid.set(contact.width,contact.height);
    }
    const wasAuto=renderer.info.autoReset;
    renderer.info.autoReset=true;
    projection.copy(camera.projectionMatrix);
    try{
       camera.projectionMatrix.elements[8]+=2*jx/w;
       camera.projectionMatrix.elements[9]+=2*jy/h;
       camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
       radianceFactor.value=.6/renderer.toneMappingExposure;
       renderer.setRenderTarget(plate);
       renderer.render(scene,camera);
       renderer.info.autoReset=false;
       perf.mainTriangles=renderer.info.render.triangles;
       perf.mainCalls=renderer.info.render.calls;
       const proj=camera.projectionMatrix;
       relative.multiplyMatrices(previousMatrix,camera.matrixWorld);
       previousMatrix.multiplyMatrices(proj,camera.matrixWorldInverse);
       track.set((jx-lastX)/w,(jy-lastY)/h);
       lastX=jx;lastY=jy;
       shared.wet.value=weather==='fog'?1:0;
       shared.temporal.value=samples?Math.min(.873,samples/(samples+1)):0;
       shared.cabCamera.value=tripod?0:1;
       shared.spatial.value=samples<2?.95:.42;
       shared.rotationSeed.value=(samples*.6180339)%1;
       shared.aoPixelHeight.value=.5*h*proj.elements[5];
       shared.photoFocus.value=studio?({'crew':2.32,front:8.35,bench:1.785,driver:2.87,
          'driver-hands':.729,'wheel-pedal':.94,curb:2.95,wheels:2.13})[studio.track]||0:0;
       screen(shadows,contact);
       screen(extract,glowA);
       shared.glow.value=glowA.texture;stride.set(.96/glowA.width,0);
       screen(spread,glowB);
       shared.glow.value=glowB.texture;stride.set(0,.96/glowB.height);
       screen(spread,glowA);
       shared.glow.value=glowA.texture;
       shared.previous.value=layers[1-layer].texture;
       screen(resolve,layers[layer]);
       shared.negative.value=layers[layer].texture;
       screen(print,null);
       layer=1-layer;
       perf.temporal=Math.min(8,++samples);perf.focus=shared.photoFocus.value;
       perf.post='HDR · GTAO · TAA · bloom'+(shared.wet.value?' · SSR':'');
    }finally{
       radianceFactor.value=0;
       camera.projectionMatrix.copy(projection);
       camera.projectionMatrixInverse.copy(projection).invert();
       renderer.setRenderTarget(null);
       renderer.info.autoReset=wasAuto;
    }
 };
 return {draw,dispose(){
    for(const item of [plate,contact,glowA,glowB,...layers,shadows,extract,spread,resolve,print,geometry])item.dispose();
 }};
}
function photograph(now,mode,s){
 perf.graphics=options.graphics;
 if(webEngine){
    perf.backend='WebGPU';
    try{
       const modern=webEngine.render ||= webEngine.attach(renderer,{
          scene,camera,sky,skyU,sea,roomGlass,windshield:windscreenMaterial,wakes:wakeMaterial,
          road:dampPaving,groundSheet,repairs,leaves:leafMaterial,worldPaint:worldMaterial,island:islandMat,
          cityLight,curtainMaterial,wharf:harbourMat,lampPos,lampAim,glints,tiles:ART.boxes,steel:steelMaterial
       });
       modern.draw({spray:lightSpray,now,mode,s,perf,weather,studio,
          post:options.graphics,cut:historyCut,tripod:!!tripod});
       return;
    }catch(e){
       restoreWebGL(e?.message||e);
       setupExposure();
    }
 }
 perf.backend='WebGL2';
 if(hasHDR&&options.graphics!=='fast'&&!perf.postFailure){
    try{
       if(!optics)optics=classicLens();
       // The driver may reject a shader without raising a JS exception.
       // Let Three finish the pass, then retry this frame directly.
       const original=renderer.debug.onShaderError;
       renderer.debug.onShaderError=(gl,program,vs,fs)=>{
          perf.postFailure=gl.getShaderInfoLog(fs)||gl.getShaderInfoLog(vs)||gl.getProgramInfoLog(program)||'Shader error';
       };
       try{optics.draw(now,mode,s);}finally{renderer.debug.onShaderError=original;}
       if(perf.postFailure)throw Error(perf.postFailure);
       return;
    }catch(e){
       console.warn('Reverting to direct rendering',e);
       perf.postFailure=e.message;optics?.dispose();optics=null;
       renderer.shadowMap.needsUpdate=true;
    }
 }
 perf.temporal=0;perf.focus=0;perf.post='Direct';perf.samples=0;
 renderer.render(scene,camera);
 perf.mainTriangles=renderer.info.render.triangles;perf.mainCalls=renderer.info.render.calls;
}
