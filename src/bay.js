// San Francisco Bay. All shore, relief, and building data are embedded at build time.
const beach=P(ST.Beach),hydeX=beach.x;
const bayGroup=new THREE.Group();scene.add(bayGroup);
const distantMat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true,fog:false,toneMapped:false});
const islandMat=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:true,fog:false});
const harbourMat=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:true,fog:false});
for(const mat of [islandMat,harbourMat,curtainMaterial]){
 mat.fog=true;
 mat.onBeforeCompile=shader=>{
  shader.uniforms.fromDisplay=radianceFactor;
  shader.fragmentShader=radianceShader+shader.fragmentShader.replace('#include <fog_fragment>',`
   #ifdef USE_FOG
    float veil=.044+.19*(1.-exp(-.00053*vFogDepth));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,swatch(vec3(.69,.76,.80)),veil);
   #endif
  `);
 };
}
// RGBA from the projected harbour mesh. Red stores sun and contact
// occlusion, green the upper envelope, blue and alpha two levels of
// reflected light. The empty sheet keeps the offline sea independent.
const berthLight=reliefLibrary.basin=reliefSheet(90741);
berthLight.image.data.fill(0);
berthLight.wrapS=berthLight.wrapT=THREE.ClampToEdgeWrapping;
const seaUniforms={...skyU,berthLight:{value:berthLight}};
const sea=new THREE.Mesh(new THREE.PlaneGeometry(40000,40000),new THREE.ShaderMaterial({
 uniforms:seaUniforms,fog:false,
 vertexShader:`varying vec3 wp;
 void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:atmosphereNoise+`
 varying vec3 wp;
 uniform sampler2D berthLight;
 uniform sampler2D easternChart;
 void main(){
   vec3 v=wp-cameraPosition;
   float dist=length(v);
   vec3 d=normalize(v);
   vec2 p=wp.xz;
   float drift=clock*.072;
   vec2 lane=vec2(.985*p.x+.162*p.y,.985*p.y-.162*p.x);
   float depth=fBm(lane*vec2(.0032,.0071)+drift*.021);
   float channel=smoothstep(280.,5240.,dist);
   vec2 swell=lane+vec2(17.,43.)*(depth-.5);
   float wind=value(swell*vec2(.024,.061)-vec2(drift*.21,.07*drift));
   float gust=fBm(swell*vec2(.0067,.021)-vec2(.17*drift,.04*drift));
   // Ripples in the near water resolve at their own wavelength. Fade
   // into an angular spectrum before they go subpixel. Whitecaps follow
   // the gusts, not a regular arrangement of bright dots on the surface.
   vec2 ray=vec2(d.x-.39*d.z,d.y+.036*d.x);
   vec2 twisted=lane+vec2(wind-.5,depth-.5)*vec2(4.87,13.68);
   vec2 warp=vec2(.0041*(gust-.5),.00079*(depth-.5));
   float nearWave=value(twisted*vec2(.819,1.563)+vec2(drift,.67*drift));
   float farWave=value((ray+warp)*vec2(432.,2087.)+vec2(.19,-.58)*clock);
   float ruffle=value((ray-warp)*vec2(1307.,4382.)+vec2(-.16,.31)*clock);
   float ripple=value(twisted*vec2(1.593,5.324)+vec2(-.25,.49)*clock);
   float offshore=smoothstep(116.,1218.,dist);
   float wave=mix(nearWave,farWave,offshore);
   float capillary=value(twisted*vec2(4.44,11.62)+vec2(.55,-.29)*clock);
   float shortWave=.463*wave+.537*mix(.661*ripple+.339*capillary,ruffle,offshore);
   float chop=(shortWave-.5)*(.65+.68*gust);
   float light=max(0.,dot(d.xz,normalize(sun.xz)));
   float path=pow(light,17.);
   float flash=pow(light,54.);
   float slope=clamp(.34+chop*.51+.36*gust+.088+.26*(depth-.5)+.17*(wind-.5),0.,1.);
   // Aquatic Park is sheltered. Offshore, wind lanes alternate dark
   // reflections of the headlands with the pale sky between them.
   float ocean=clamp(.12+.11*gust+.97*channel+.215*(depth-.5),0.,1.);
   vec3 water=mix(vec3(.108,.306,.324),vec3(.124,.221,.331),ocean);
   float skyReturn=.104+.334*slope+.062*channel;
   water=mix(water,vec3(.555,.659,.694),skyReturn);
   water+=vec3(.12,.109,.098)*(.21*(wind-.5)+.64*chop+.22*(depth-.5));
   water=mix(water,vec3(.964,.757,.523),path*(.219+.332*slope));
   float glint=smoothstep(.677,.961,shortWave+.19*(wind-.5)+.134*(gust-.5)+.119*flash);
   water+=vec3(1.,.896,.73)*glint*(.087+.058*path+.346*flash)*(1.-channel*.55);
   float land=smoothstep(2900.,11600.,dist);
   water=mix(water,vec3(.839,.754,.685),land*.54);
   // The chart shares a texture with the islands, not the scale of its RGB channels.
   vec2 crossing=(p+vec2(-1200.,5312.)+vec2(chop,wind-.5)*16.)/vec2(7936.,6656.);
   if(min(crossing.x,crossing.y)>0. && max(crossing.x,crossing.y)<1.){
      float occlusion=textureLod(easternChart,crossing,.51).a;
      water=mix(water,vec3(.098,.149,.226),occlusion*(.686+.22*gust));
   }
   // At the foot of the island the eastern face catches light. Broken
   // reflections follow the direction from the observer to the shore.
   float flight=(p.y+4823.)/max(.05,-d.z);
   float along=p.x+flight*d.x+597.+chop*103.;
   float height=-d.y*flight+21.*chop+11.*(wind-.5);
   float fall=1.-smoothstep(91.,222.,abs(along));
   float lee=(1.-smoothstep(6.,51.,height))*smoothstep(-62.,20.,flight)*(1.-smoothstep(480.,1620.,flight));
   water=mix(water,vec3(.086,.136,.157),lee*fall*(.316+.237*gust));
   // March a reflected view ray through a few deck heights. The
   // rough water blurs the image more as the ray travels up the hull.
   vec2 berth=(p+vec2(1320.,3220.))/vec2(1080.,560.);
   if(min(berth.x,berth.y)>0. && max(berth.x,berth.y)<1.){
      float lod=smoothstep(110.,1170.,dist)*2.44;
      float shadow=textureLod(berthLight,berth,lod).r;
      water=mix(water,vec3(.033,.116,.125),shadow*(.76+.136*gust));
      vec2 jitter=vec2(ripple-.5,wave-.5)+vec2(capillary-.5,shortWave-.5)*.316;
      vec2 reflectedRay=d.xz/max(.087,-d.y+.052*chop);
      float visibility=1.;
      for(int i=0;i<6;i++){
         float u=float(i);
         float high=.93+1.49*u+.353*u*u;
         vec2 pos=p+reflectedRay*high+jitter*(1.26+high*.391);
         vec4 lookup=textureLod(berthLight,(pos+vec2(1320.,3220.))/vec2(1080.,560.),lod+.861+.19*u);
         float cover=smoothstep(high*.46,high*1.168,lookup.g*51.);
         float paint=mix(lookup.b,lookup.a,smoothstep(2.81,8.65,high))*(.216+.784*smoothstep(.8,4.9,high));
         vec3 face=mix(vec3(.074,.125,.136),vec3(.89,.804,.653),paint);
         float strength=cover*visibility*max(.16,.637-.023*high+.27*chop);
         water=mix(water,face,strength);
         visibility*=1.-.932*cover;
      }
   }
   gl_FragColor=vec4(swatch(mix(water,vec3(.77,.824,.83),grey*(1.-exp(-dist*.022)))+.0036*speck()),1.);
 }`
}));
sea.rotation.x=-PI/2;sea.position.set(-731,0,-2650);bayGroup.add(sea);
function demAt([x0,z0,step,w,h,Y],x,z){
 const u=clamp((x-x0)/step,0,w-1.001),v=clamp((z-z0)/step,0,h-1.001);
 const i=u|0,j=v|0,k=i+j*w;
 return mix(mix(Y[k],Y[k+1],u-i),mix(Y[k+w],Y[k+w+1],u-i),v-j);
}
function headlands(){
 const [far,marin,cityRelief]=BAYDATA.areas;
 const r=rand(1807);
 for(const [index,data] of [far,marin,cityRelief].entries()){
    if(index===1)continue;// The denser northern sheet is built in headlands.js.
    const [x0,z0,step,w,h,Y]=data;
    const b=new Batch();
    const pts=Y.map((y,i)=>{
       const x=x0+i%w*step,z=z0+(i/w|0)*step;
       const d=Math.hypot(x-hydeX,z-beach.z);
       if(index===2&&x>-1020&&x<284&&z>-2760)y-=11.6;
       return [x,y<2?-6:y-.8,z];
    });
    function triangle(p,q,v){
       const c=pts[p],a=pts[q],e=pts[v];const cx=(a[0]+c[0]+e[0])/3,cz=(a[2]+c[2]+e[2])/3;
       const y=Math.max(c[1],a[1],e[1]),dist=Math.hypot(cx+736,cz+2330);
       if(y<0)return;
       // Leave the full central city to its own 8 m registered mesh.
       // Clear the small, previously clipped islands and coarse East Bay.
       if(cx>3025&&cx<5090&&cz>-5080&&cz<-1685)return;
       if(cx>5300&&cz>-17700)return;
       if(index===2&&cx<-1190&&cz>-1900&&cz<270)return;
       if(index===2&&cx>-1190&&cx<1960&&cz>-2880&&cz<270)return;
       if(index===0&&cx>-8460&&cx<2612&&cz>-11120&&cz<-3840)return;
       if(cx>-7960&&cx<-1190&&cz<-1910&&cz>-3880)return;
       if(index!==2&&cx>-1000&&cx<-200&&cz<-4460&&cz>-5210)return;
       const norm=faceNormal(c,a,e);
       const bright=clamp((-norm[0]*.86+norm[1]*.22-norm[2]*.35)*1.5+.1);
       const t=clamp((dist-3700)/12000);
       const base=index===2?blend('#525e60','#b9a26f',bright):blend('#566683','#a68675',bright);
       const shade=blend(base,'#f9cdad',.1+.64*t+Math.max(0,1-y/87)*.04);
       b.tri(c,a,e,shade);
    }
    for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){
      const k=i+j*w;triangle(k+w,k+w+1,k+1);triangle(k+w,k+1,k);
    }
    // Average incident light at each mountain vertex. Keep a hint of rock texture.
    const cache=new Map();
    for(let i=0;i<b.p.length;i+=3){
        const key=b.p[i]+b.p[i+2]*100000;
        let light=cache.get(key);
        if(!light)cache.set(key,light=[0,0,0,0]);
        light[3]++;for(let j=0;j<3;j++)light[j]+=b.c[i+j];
    }
    for(let i=0;i<b.p.length;i+=3){
        const light=cache.get(b.p[i]+b.p[i+2]*100000),gain=.981+.035*r();
        for(let j=0;j<3;j++)b.c[i+j]=gain*mix(b.c[i+j],light[j]/light[3],.92);
    }
    b.mesh(bayGroup,distantMat,false,false);
 }
}
headlands();
let menuTide=0;
function updateBay(t,hidden=false,fr=null){
 skyU.clock.value=t;
 bayGroup.visible=weather!=='fog'&&!hidden;
 if(bayGroup.visible)updateHarbour(t,fr);
}
// The near ridges are visible through gaps in the street. This small, static canopy is
// separate from the detailed street trees, which only need to be drawn inside the city.
