// Three's current WebGPU renderer consumes shader nodes. The following
// materials share the stationing, albedos, weather and surf clock with GL.
import {WebGPURenderer,MeshSSSNodeMaterial,MeshBasicNodeMaterial,MeshStandardNodeMaterial,
   MeshLambertNodeMaterial,SpriteNodeMaterial,Sprite,Float32BufferAttribute,DoubleSide,BackSide,
   AdditiveBlending,PostProcessing,Vector3,Vector2,Matrix4} from 'three/webgpu';
import {Fn,If,diffuseColor,equirectUV,vec2,vec3,vec4,float,texture,uniform,positionWorld,positionView,
   positionGeometry,normalWorld,normalView,normalWorldGeometry,normalViewGeometry,cameraViewMatrix,cameraPosition,uv,screenUV,
   min,max,abs,pow,exp,sin,cos,fwidth,step,smoothstep,fract,floor,normalize,dot,reflect,
   mix,clamp,pass,output,velocity,mrt,attribute,instancedBufferAttribute,renderOutput,screenSize} from 'three/tsl';
import {ao} from 'three/addons/tsl/display/GTAONode.js';
import {traa} from 'three/addons/tsl/display/TRAANode.js';
import {bloom} from 'three/addons/tsl/display/BloomNode.js';
import {dof} from 'three/addons/tsl/display/DepthOfFieldNode.js';

import {ssr} from 'three/addons/tsl/display/SSRNode.js';
import {fxaa} from 'three/addons/tsl/display/FXAANode.js';
// The direct-light nodes read the source material. Supply the parameters
// on that object so newly streamed actors and shared rigs agree on them.
const backscatter={
 thicknessColorNode:diffuseColor.rgb.mul(vec3(1,.37,.201)),
 thicknessPowerNode:float(3.56),thicknessDistortionNode:float(.326),
 thicknessScaleNode:float(1),thicknessAttenuationNode:float(.042),
 thicknessAmbientNode:float(0)
};
export async function createEngine(){
 const renderer=new WebGPURenderer({antialias:false,alpha:false,powerPreference:'high-performance'});
 await renderer.init();
 if(!renderer.backend.isWebGPUBackend){renderer.dispose();return null;}
 const skins=new Set();
 renderer.library.addMaterial(MeshSSSNodeMaterial,'PassengerSkin');
 return {renderer,attach:attachGPU,
    // A photo is drawn synchronously in a click, outside the regular
    // Three r180 animation loop. Advance the same node clock as a normal
    // frame so the scene pass sees a camera switch or seek immediately.
    beginPhoto(){
       const clock=renderer._nodes.nodeFrame;
       clock.update();renderer.info.frame=clock.frameId;
    },
    skin(m){m.type='PassengerSkin';Object.assign(m,backscatter);skins.add(m);},
    restoreSkin(){
       for(const m of skins){
          m.type='MeshPhysicalMaterial';
          for(const key in backscatter)delete m[key];
       }
       skins.clear();
    }
 };
}
export function attachGPU(renderer,world){
 const {scene,camera,sky,skyU,sea,windshield,wakes,road,leaves,worldPaint,island,wharf}=world;
 const clock=uniform(0),grey=uniform(0),sun=uniform(skyU.sun.value),exposure=uniform(.5);
 const surfaces=new Map(),changed=[];
 const noiseMap=skyU.noiseMap.value,basinTexture=sea.material.uniforms.berthLight.value;
 const sample=p=>texture(noiseMap,p).r;
 const h=Fn(([p])=>{
   const r=fract(p);
   const bump=r.mul(r).mul(r.mul(-2).add(3));
   return sample(floor(p).add(bump).add(.5).div(256));
 });
 const octaves=Fn(([p])=>h(p).mul(.48).add(h(p.mul(2.13).sub(3)).mul(.27))
   .add(h(p.mul(4.79).add(1)).mul(.16)).add(h(p.mul(9.54)).mul(.09)));
 // Recover the radiance of the painted sky and glass from the fitted
 // shoulder curve. The rest of the world is lit in linear units directly.
 const swatch=Fn(([c])=>{
    const x=pow(clamp(c,.001,.975),2.2);
    const a=x.mul(-.983729).add(1),b=x.mul(-.432951).add(.0245786);
    return b.mul(b).add(a.mul(4).mul(x.mul(.238081).add(.000090537))).sqrt()
       .sub(b).div(a.mul(2)).mul(exposure);
 });
 const mist=Fn(([d])=>{
    const p=vec2(d.x.mul(.87).sub(d.z.mul(.614)),d.y.mul(1.72).add(d.z.mul(.204)));
    const grain=octaves(p.mul(4.43).add(vec2(clock.mul(.0082),.243)));
    const amount=smoothstep(-.086,.774,d.y);
    return mix(vec3(.81,.845,.854),vec3(.537,.608,.657),amount)
       .add(grain.sub(.5).mul(amount.mul(.043).add(.041)));
 });
 const dome=Fn(()=>{
    const d=normalize(positionWorld.sub(cameraPosition));
    const y=max(0,d.y),p=d.xz.div(y.add(.036));
    const glow=clamp(dot(d,sun),0,1);
    const yellow=vec3(1,.797,.553),blue=vec3(.52,.743,.835);
    const c=mix(yellow,blue,smoothstep(.005,.235,y)).toVar();
    c.assign(mix(c,vec3(.11,.357,.595),pow(smoothstep(.19,1,y),.51)));
    c.addAssign(vec3(.043,.018,0).mul(exp(pow(abs(y.sub(.066)).mul(13),2).negate())));
    c.assign(mix(c,vec3(1,.86,.648),pow(glow,5).mul(.78)));
    const pattern=octaves(p.mul(1.95).add(vec2(clock.mul(.004),37)));
    const mass=smoothstep(.45,.74,pattern).mul(smoothstep(.006,.063,y));
    const edge=mix(vec3(1,.747,.575),vec3(1,.955,.838),clamp(y.mul(3).add(glow.mul(.5)),0,1));
    c.assign(mix(c,edge,mass.mul(.79)));
    const line=octaves(p.mul(.67).add(vec2(clock.mul(.005),8)));
    c.assign(mix(c,vec3(1,.928,.805),smoothstep(.3,.72,line).mul(smoothstep(.048,.21,y).oneMinus()).mul(.38)));
    c.addAssign(vec3(1,.61,.24).mul(pow(glow,18).mul(.12).add(pow(glow,148).mul(.45)).add(pow(glow,950).mul(1.1))));
    c.assign(mix(c,vec3(1,1,.95),smoothstep(.99989,.99996,glow)));
    return swatch(mix(c,mist(d),grey));
 });
 const makeBasic=(color,extra={})=>{
    const m=new MeshBasicNodeMaterial({fog:false,...extra});
    m.colorNode=color;
    return m;
 };
 surfaces.set(sky.material,makeBasic(dome(),{depthWrite:false,side:BackSide}));
 const easternChart=sea.material.uniforms.easternChart.value;
 const water=Fn(()=>{
    const v=positionWorld.sub(cameraPosition);
    const d=normalize(v),dist=v.length(),p=positionWorld.xz;
    const drift=clock.mul(.072);
    const lane=vec2(p.x.mul(.985).add(p.y.mul(.162)),p.y.mul(.985).sub(p.x.mul(.162)));
    const depth=octaves(lane.mul(vec2(.0032,.0071)).add(drift.mul(.021)));
    const channel=smoothstep(280,5240,dist);
    const swell=lane.add(vec2(17,43).mul(depth.sub(.5)));
    const wind=h(swell.mul(vec2(.024,.061)).sub(vec2(.21,.07).mul(drift)));
    const gust=octaves(swell.mul(vec2(.0067,.021)).sub(vec2(.17,.04).mul(drift)));
    const ray=vec2(d.x.sub(d.z.mul(.39)),d.y.add(d.x.mul(.036)));
    const warp=vec2(gust.sub(.5).mul(.0041),depth.sub(.5).mul(.00079));
    const twisted=lane.add(vec2(wind.sub(.5),depth.sub(.5)).mul(vec2(4.87,13.68)));
    const nearWave=h(twisted.mul(vec2(.819,1.563)).add(vec2(1,.67).mul(drift)));
    const farWave=h(ray.add(warp).mul(vec2(432,2087)).add(vec2(.19,-.58).mul(clock)));
    const ruffle=h(ray.sub(warp).mul(vec2(1307,4382)).add(vec2(-.16,.31).mul(clock)));
    const ripple=h(twisted.mul(vec2(1.593,5.324)).add(vec2(-.25,.49).mul(clock)));
    const offshore=smoothstep(116,1218,dist);
    const wave=mix(nearWave,farWave,offshore);
    const capillary=h(twisted.mul(vec2(4.44,11.62)).add(vec2(.55,-.29).mul(clock)));
    const shortWave=mix(wave,mix(mix(ripple,capillary,.339),ruffle,offshore),.537);
    const chop=shortWave.sub(.5).mul(gust.mul(.68).add(.65));
    const light=max(0,dot(d.xz,normalize(sun.xz)));
    const path=pow(light,17),flash=pow(light,54);
    const slope=clamp(chop.mul(.51).add(.428).add(gust.mul(.36)).add(depth.sub(.5).mul(.26)).add(wind.sub(.5).mul(.17)),0,1);
    const ocean=clamp(gust.mul(.11).add(.12).add(channel.mul(.97)).add(depth.sub(.5).mul(.215)),0,1);
    const bay=mix(vec3(.108,.306,.324),vec3(.124,.221,.331),ocean).toVar();
    const skyReturn=slope.mul(.334).add(.104).add(channel.mul(.062));
    bay.assign(mix(bay,vec3(.555,.659,.694),skyReturn));
    bay.addAssign(vec3(.12,.109,.098).mul(wind.sub(.5).mul(.21).add(chop.mul(.64)).add(depth.sub(.5).mul(.22))));
    bay.assign(mix(bay,vec3(.964,.757,.523),path.mul(slope.mul(.332).add(.219))));
    const glint=smoothstep(.677,.961,shortWave.add(wind.sub(.5).mul(.19)).add(gust.sub(.5).mul(.134)).add(flash.mul(.119)));
    bay.addAssign(vec3(1,.896,.73).mul(glint).mul(path.mul(.058).add(.087).add(flash.mul(.346))).mul(channel.mul(.55).oneMinus()));
    bay.assign(mix(bay,vec3(.839,.754,.685),smoothstep(2900,11600,dist).mul(.54)));
    const crossing=p.add(vec2(-1200,5312)).add(vec2(chop,wind.sub(.5)).mul(16)).div(vec2(7936,6656));
    If(min(crossing.x,crossing.y).greaterThan(0).and(max(crossing.x,crossing.y).lessThan(1)),()=>{
       const occlusion=texture(easternChart,crossing).level(.51).a;
       bay.assign(mix(bay,vec3(.098,.149,.226),occlusion.mul(gust.mul(.22).add(.686))));
    });
    const flight=p.y.add(4823).div(max(.05,d.z.negate()));
    const along=p.x.add(flight.mul(d.x)).add(597).add(chop.mul(103));
    const height=d.y.negate().mul(flight).add(chop.mul(21)).add(wind.sub(.5).mul(11));
    const fall=smoothstep(91,222,abs(along)).oneMinus();
    const lee=smoothstep(6,51,height).oneMinus().mul(smoothstep(-62,20,flight)).mul(smoothstep(480,1620,flight).oneMinus());
    bay.assign(mix(bay,vec3(.086,.136,.157),lee.mul(fall).mul(gust.mul(.237).add(.316))));
    const coast=basinTexture;
    const project=point=>point.add(vec2(1320,3220)).div(vec2(1080,560));
    const berth=project(p);
    If(min(berth.x,berth.y).greaterThan(0).and(max(berth.x,berth.y).lessThan(1)),()=>{
       const lod=smoothstep(110,1170,dist).mul(2.44);
       const shade=texture(coast,berth).level(lod).r;
       bay.assign(mix(bay,vec3(.033,.116,.125),shade.mul(gust.mul(.136).add(.76))));
       const jitter=vec2(ripple.sub(.5),wave.sub(.5)).add(vec2(capillary.sub(.5),shortWave.sub(.5)).mul(.316));
       const cast=d.xz.div(max(.087,d.y.negate().add(chop.mul(.052))));
       const visibility=float(1).toVar();
       for(let i=0;i<6;i++){
          const high=.93+1.49*i+.353*i*i;
          const pos=p.add(cast.mul(high)).add(jitter.mul(1.26+high*.391));
          const lookup=texture(coast,project(pos)).level(lod.add(.861+.19*i)).toVar();
          const cover=smoothstep(high*.46,high*1.168,lookup.g.mul(51)).toVar();
          const paint=mix(lookup.b,lookup.a,smoothstep(2.81,8.65,float(high)))
             .mul(smoothstep(.8,4.9,float(high)).mul(.784).add(.216));
          const face=mix(vec3(.074,.125,.136),vec3(.89,.804,.653),paint);
          const strength=cover.mul(visibility).mul(max(.16,chop.mul(.27).add(.637-.023*high)));
          bay.assign(mix(bay,face,strength));
          visibility.mulAssign(cover.mul(.932).oneMinus());
       }
    });
    return swatch(mix(bay,vec3(.77,.824,.83),grey.mul(exp(dist.mul(-.022)).oneMinus())));
 });
 surfaces.set(sea.material,makeBasic(water()));
 const surf=Fn(()=>{
    const boat=positionGeometry.xz.div(66);
    const fromBow=boat.y.add(.483),age=clamp(fromBow.mul(.276),0,1);
    const chop=h(positionWorld.xz.mul(.349).add(clock.mul(vec2(.67,.161))));
    const roll=h(positionWorld.xz.mul(.086).add(clock.mul(vec2(.084,.26))));
    const noise=mix(roll,chop,.37);
    const x=abs(boat.x.add(age.mul(.049).mul(roll.sub(.5))));
    const arc=fromBow.mul(.199).add(smoothstep(0,.33,fromBow).mul(.063));
    const feather=age.mul(.043).add(.019);
    const crest=smoothstep(.014,feather.add(.039),abs(x.sub(arc).add(feather.mul(noise.sub(.41))))).oneMinus();
    const streak=smoothstep(.021,.053,abs(x.sub(arc.mul(.63)))).oneMinus().mul(.42);
    const trail=smoothstep(.036,age.mul(.112).add(.121),x).oneMinus().mul(smoothstep(.75,1,fromBow));
    const foam=crest.add(streak).add(trail).mul(smoothstep(.18,.74,noise).mul(.76).add(.097))
       .mul(smoothstep(-.012,.18,fromBow)).mul(smoothstep(.52,3.68,fromBow).oneMinus());
    const dark=smoothstep(.61,1.34,boat.mul(vec2(5.09,1.69)).length().add(chop.sub(.5).mul(.29))).oneMinus();
    const stern=smoothstep(.104,.192,abs(boat.x)).oneMinus().mul(smoothstep(.38,.57,boat.y)).mul(smoothstep(.57,1.12,boat.y).oneMinus());
    const wash=min(.86,foam.add(stern.mul(chop.mul(.37).add(.11)))).mul(.672);
    const tint=mix(vec3(.297,.411,.464),vec3(.834,.811,.751),chop);
    const hull=mix(vec3(.046,.114,.174),vec3(.052,.254,.307),noise);
    return vec4(swatch(mix(tint,hull,dark)),mix(wash,.689,dark));
 });
 surfaces.set(wakes,makeBasic(surf(),{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 const pane=Fn(()=>{
    const sight=positionWorld.sub(cameraPosition);
    const v=normalize(sight),nn=normalize(normalWorld),r=reflect(v,nn);
    const low=pow(abs(dot(nn,v)).oneMinus(),3);
    const roof=fract(sin(floor(r.x.mul(.66).add(r.z).mul(8.21))).mul(165.72)).mul(.35);
    const horizon=smoothstep(roof.sub(.095),roof.add(.04),r.y);
    const tint=mix(vec3(.029,.048,.078),vec3(.188,.282,.367),horizon).toVar();
    const flare=pow(max(dot(r,sun),0),42).mul(grey.oneMinus());
    tint.addAssign(vec3(.709,.495,.269).mul(flare));
    const edge=fract(r.x.add(r.z.mul(.4)).mul(9.664));
    tint.addAssign(smoothstep(.015,.097,abs(edge.sub(.36))).oneMinus().mul(horizon.oneMinus()).mul(.079));
    const front=texture(windshield.uniforms.shopProbe.value,equirectUV(r)).rgb;
    tint.addAssign(front.mul(vec3(.243,.278,.293)).mul(float(1).sub(grey.mul(.53))));
    const strip=min(uv(),uv().oneMinus());
    const seal=smoothstep(.026,.074,min(strip.x,strip.y)).oneMinus();
    const crown=smoothstep(.67,1,uv().y);
    tint.mulAssign(float(.88).sub(crown.mul(.47)));
    tint.assign(mix(tint,vec3(.041,.051,.079),seal));
    const alpha=low.mul(.263).add(.496).add(horizon.mul(.115)).add(crown.mul(.184)).add(seal.mul(.336));
    const misty=grey.mul(exp(dot(sight,sight).mul(-.00024)).oneMinus());
    return vec4(swatch(mix(tint,vec3(.792,.837,.859),misty)),min(.941,alpha));
 });
 surfaces.set(windshield,makeBasic(pane(),{transparent:true,depthWrite:false}));
 const {roomGlass}=world;
 const sashSurface=new MeshStandardNodeMaterial({color:roomGlass.color,metalness:roomGlass.metalness,roughness:roomGlass.roughness});
 sashSurface.emissiveNode=Fn(()=>{
    const boxUV=uv().mul(vec2(4,8)),tile=floor(boxUV),q=fract(boxUV);
    const shop=step(4,tile.y);
    const N=normalWorldGeometry,ray=normalize(positionWorld.sub(cameraPosition));
    const head=max(.064,dot(ray,N).negate());
    const d=vec2(dot(ray,vec3(N.z,0,N.x.negate())).mul(1.26),ray.y).mul(.915).div(head).mul(shop.mul(.64).oneMinus());
    const offset=mix(q.mul(.684).add(.158),q.mul(.876).add(.062),shop);
    const end=mix(offset,offset.oneMinus(),step(vec2(0),d)).div(max(abs(d),vec2(.0001)));
    const depth=min(1,min(end.x,end.y));
    const scaleRoom=vec2(.125);
    const hit=clamp(offset.add(d.mul(depth)),.018,.982);
    const paint=texture(roomGlass.emissiveMap,tile.add(hit).mul(scaleRoom)).rgb;
    const drapeID=fract(tile.add(vec2(3,1)).add(tile.yx.mul(2)).mul(.25)).mul(4);
    const nearUV=clamp(q.add(d.mul(shop.mul(.164).add(.034))),.026,.974);
    const drape=texture(roomGlass.emissiveMap,mix(drapeID,tile,shop).add(nearUV).mul(scaleRoom).add(vec2(.5,0)));
    const cornerLight=smoothstep(.013,.155,min(min(q.x,q.x.oneMinus()),min(q.y,q.y.oneMinus())));
    const sidePaint=mix(vec3(.034,.041,.059),vec3(.132,.084,.048),step(.5,tile.x).oneMinus());
    const inside=mix(sidePaint.mul(depth.mul(.48).add(.52)).add(paint.mul(.105)),paint,smoothstep(.74,1,depth));
    const opposite=positionWorld.add(ray.mul(float(17.4).div(head)));
    const pane=abs(fract(vec2(dot(opposite,vec3(N.z,0,N.x.negate())).div(2.765),opposite.y.div(3.329))).sub(.5));
    const lit=smoothstep(.207,.387,max(pane.x,pane.y));
    const level=smoothstep(.421,.491,pane.y).mul(.4);
    const weight=smoothstep(17,64,positionView.length()).oneMinus().mul(smoothstep(.16,.6,head));
    const sheen=mix(vec3(.019,.028,.043),vec3(.062,.064,.071),mix(.31,lit.add(level),weight));
    return mix(inside.mul(shop.mul(.216).add(.681)),drape.rgb.mul(shop.mul(.435).add(.456)),drape.a)
        .mul(cornerLight.mul(.478).add(.522))
       .mul(mix(smoothstep(.10,.78,head).mul(.724).add(.276),smoothstep(.04,.69,head).mul(.59).add(.41),shop))
       .add(sheen.mul(shop.mul(.204).add(.321)).mul(cornerLight.mul(.53).add(.47)));
 })();
 surfaces.set(roomGlass,sashSurface);
 // Keep the same fog cutoff and cooler distance on the three streets.
 const lampPos=uniform(world.lampPos),lampAim=uniform(world.lampAim);
 const contains=tile=>{
    const [u,v,x,y]=world.tiles[tile],t=uv();
    const inner=min(min(t.x.sub(u),float(x).sub(t.x)),min(t.y.sub(v),float(y).sub(t.y)));
    return inner.greaterThan(-.00001).select(float(1),float(0));
 };
 // The near map moves with the car. The static survey keeps the
 // light behind the cab and right down to the last waterfront house.
 const {across,high,centre,scale,size,tex}=world.cityLight;
 const acrossTown=Fn(()=>{
    const p=positionWorld;
    const uv=vec2(dot(p,vec3(across.x,across.y,across.z)),
       dot(p,vec3(high.x,high.y,high.z))).sub(vec2(centre.x,centre.y))
       .mul(vec2(scale.x,scale.y)).sub(.5);
    const st=floor(uv).add(.5).div(vec2(size.x,size.y));
    const range=texture(tex,st).level(0).mul(318.75).sub(p.y);
    const cover=smoothstep(vec4(1.45),vec4(3.21),range);
    const taps=mix(cover.xz,cover.yw,fract(uv.x));
    const edge=clamp(min(min(st.x,st.y),min(st.x.oneMinus(),st.y.oneMinus())).mul(71),0,1);
    const density=mix(taps.x,taps.y,fract(uv.y)).mul(edge).mul(grey.oneMinus());
    const fall=smoothstep(32,85,positionView.length());
    return mix(vec3(1),vec3(.31,.404,.569),density.mul(fall));
 });
 const streetPaint=(m,kind)=>{
    const Paint=kind==='wet'||kind==='glass'?MeshStandardNodeMaterial:MeshLambertNodeMaterial;
    const mat=new Paint({
       side:m.side,map:m.map,vertexColors:m.vertexColors,alphaTest:m.alphaTest,
       fog:false,depthWrite:m.depthWrite,transparent:m.transparent
    });
    mat.shadowSide=m.shadowSide;
    if(kind==='glass'){
       mat.roughnessMap=m.roughnessMap;mat.metalnessMap=m.metalnessMap;
       mat.roughness=m.roughness;mat.metalness=m.metalness;mat.envMapIntensity=m.envMapIntensity;
    }
    const view=normalize(positionWorld.sub(cameraPosition));
    const p=positionWorld.xz,chips=texture(world.groundSheet,p.div(7.68));
    let rain;
    if(kind==='wet'){
       const crossGrain=vec2(p.x.mul(.664).add(p.y.mul(.748)),p.y.mul(.664).sub(p.x.mul(.748))).div(13.69);
       const weathering=texture(world.groundSheet,crossGrain).b;
       const dose=max(.156,max(contains('road'),max(contains('track').mul(.734),contains('brickpath').mul(.315))));
       const course=attribute('paveCourse','vec4');
       const mend=texture(world.repairs,course.xy);
       const outer=max(contains('road'),max(contains('track').mul(.38),contains('brickpath').mul(.31)));
       const repair=mend.b.sub(.50196).mul(outer),polish=float(.50196).sub(mend.a).mul(outer);
       const tint=max(.198,chips.b.sub(.518).mul(2.121).add(weathering.sub(.518).mul(1.037)).add(1))
          .mul(clamp(repair.mul(2.282).add(1),.253,1.46));
       const cast=mix(vec3(1),vec3(.884,.791,.713),dose);
       mat.colorNode=texture(m.map,uv()).rgb.mul(mix(1,tint,dose)).mul(cast);
       mat.aoNode=float(.55).sub(dose.mul(.087)).add(grey.mul(.117));
       const pebble=texture(noiseMap,p.mul(.132)).x;
       const q=vec2(p.x.mul(.893).add(p.y.mul(.45)),p.y.mul(.893).sub(p.x.mul(.45)));
       const stain=octaves(q.mul(vec2(.75,1.22)).add(pebble.mul(.23652)));
       const trail=h(p.mul(vec2(3.71,.534)).add(8));
       const basin=h(p.mul(vec2(.661,.364)).add(vec2(.37,-2.61)));
       const skim=texture(noiseMap,p.mul(vec2(.043,.019))).g;
       const level=stain.mul(.497).add(trail.mul(.189)).add(basin.mul(.19)).add(pebble.mul(.078)).add(skim.mul(.046));
       const film=level.add(polish.mul(.362)).add(float(.805).sub(chips.a).mul(.293)).add(float(.502).sub(chips.b).mul(.354));
       rain=smoothstep(.496,.629,film);
       mat.roughnessNode=mix(.87,clamp(chips.a.sub(polish).mul(grey.mul(rain.mul(.558).add(.17)).oneMinus()),.18,1),dose);
       const ridge=mend.rg.sub(.50196).mul(outer);
       const cut=vec2(course.z.mul(ridge.x).sub(course.w.mul(ridge.y)),
          course.w.mul(ridge.x).add(course.z.mul(ridge.y)).negate());
       const slope=chips.rg.sub(.50196).mul(float(1.52).sub(grey.mul(1.32).mul(rain))).mul(dose)
          .add(cut.mul(float(1.5).sub(grey.mul(1.13).mul(rain))));
       mat.normalNode=normalize(normalViewGeometry.add(cameraViewMatrix.mul(vec4(slope.x,0,slope.y,0)).xyz));
    }
    if(kind==='leaf'){
       mat.normalNode=normalize(normalViewGeometry.add(cameraViewMatrix.mul(vec4(0,.119,0,0)).xyz));
       const angle=pow(max(0,dot(view,sun)),4);
       mat.emissiveNode=texture(m.map,uv()).rgb.mul(vec3(.754,.468,.201).mul(angle).mul(.393).mul(grey.oneMinus()).add(.076));
    }
    mat.outputNode=Fn(()=>{
       const dist=positionView.z.negate();
       const surface=output.rgb.toVar(),alpha=output.a.toVar();
       if(kind==='city'||kind==='glass'||kind==='wet')surface.mulAssign(acrossTown());
       if(kind==='rock'||kind==='glass'){
          const haze=exp(dist.mul(-.00053)).oneMinus().mul(.19).add(.044);
          return vec4(mix(surface,swatch(vec3(.69,.76,.8)),haze),alpha);
       }
       if(kind==='wet'){
          const mask=max(contains('road'),contains('track'));
          const angle=clamp(dot(normalWorldGeometry,view).negate(),0,1).oneMinus();
          const gaze=reflect(view,normalWorldGeometry);
          const skyGap=smoothstep(.15,.33,abs(gaze.x).mul(abs(gaze.z))).oneMinus();
          const tint=surface.mul(vec3(.524,.592,.639));
          const light=angle.mul(rain.mul(.371).add(.019)).mul(skyGap.mul(.72).add(.28)).mul(.74);
          const spec=mix(tint,swatch(vec3(.766,.823,.851)),light).toVar();
          const beam=positionWorld.sub(lampPos),along=dot(lampAim,beam);
          const fall=beam.sub(lampAim.mul(along)).length();
          spec.addAssign(vec3(.21,.161,.09).mul(smoothstep(.15,max(.02,along).mul(.28).add(.58),fall).oneMinus())
             .mul(max(0,along.div(25).oneMinus())).mul(smoothstep(0,2,along)));
          const value=max(surface.g,surface.r);
          const sign=max(smoothstep(.284,.63,value).mul(.48),smoothstep(.008,.047,value).oneMinus().mul(.769));
          const reflectance=pow(angle,1.87).mul(.79).add(.12).mul(rain.mul(.98).add(.016)).mul(sign.oneMinus());
          const dose=grey.mul(smoothstep(78,132,dist).oneMinus()).mul(smoothstep(.82,.94,normalWorldGeometry.y));
          const soak=mix(surface.mul(vec3(.74,.79,.82)),spec,max(mask,contains('brickpath').mul(.32).add(.1)));
          surface.assign(mix(surface,soak,sign.oneMinus().mul(dose)));
          alpha.assign(dose.mul(mask).mul(reflectance).add(1));
       }
       const range=max(0,dist.sub(8));
       const far=mix(vec3(.758,.732,.719),vec3(.698,.765,.82),smoothstep(96,1020,range).mul(.74));
       const haze=exp(range.mul(-.00248)).oneMinus().mul(.172).add(exp(range.mul(-.00027)).oneMinus().mul(.238));
       const drift=sin(dist.mul(.102)).mul(.09).add(.91);
       const bank=exp(dist.mul(dist).mul(-.0002424832).mul(drift)).oneMinus();
       const air=mix(vec3(.792,.837,.859),mist(view),smoothstep(78,153,dist));
       const veil=mix(far,air,grey);
       return vec4(mix(surface,swatch(veil),mix(haze,bank,grey)),alpha);
    })();
    surfaces.set(m,mat);
 };
 const {side,roughness,metalness,emissive,vertexColors}=world.steel;
 const nickel=new MeshStandardNodeMaterial({side,roughness,metalness,emissive,vertexColors,
    map:world.steel.map,roughnessMap:world.steel.roughnessMap,metalnessMap:world.steel.metalnessMap});
 nickel.outputNode=Fn(()=>{
    const dist=positionView.length();
    const coverage=max(smoothstep(.133,.632,fwidth(uv().x)),smoothstep(10,46,dist));
    const cool=vec3(.108,.122,.137);
    const tint=mix(output.rgb,cool,coverage.mul(.821));
    const glint=smoothstep(.115,.51,abs(dot(normalView,normalize(positionView)))).oneMinus();
    const cap=swatch(vec3(.52,.546,.552).add(glint.mul(.164)));
    const wet=mix(min(tint,cap),swatch(vec3(.493,.527,.533)),glint.mul(.113).add(.09));
    return vec4(mix(tint,wet,grey),1);
 })();
 surfaces.set(world.steel,nickel);
 streetPaint(road,'wet');streetPaint(leaves,'leaf');
 streetPaint(world.curtainMaterial,'glass');streetPaint(worldPaint,'city');streetPaint(wharf,'rock');streetPaint(island,'rock');
 scene.traverse(o=>{
    // Three can reuse a skinning pipeline across actors. Allocate a
    // private history for every skeleton, including hidden pedestrians.
    if(o.isSkinnedMesh)o.skeleton.previousBoneMatrices??=o.skeleton.boneMatrices.slice();
    const swap=surfaces.get(o.material);
    if(!swap)return;
    changed.push([o,o.material]);o.material=swap;
 });
 let lamps=null,original=null;
 function installBulbs(points){
    if(lamps||!points)return;
    const pos=points.geometry.getAttribute('position'),kind=points.geometry.getAttribute('bulb');
    const lamp=new SpriteNodeMaterial({transparent:true,depthWrite:false,fog:false,blending:AdditiveBlending});
    const red=instancedBufferAttribute(kind.array,'float').greaterThan(0);
    lamp.positionNode=instancedBufferAttribute(pos.array,'vec3');
    lamp.colorNode=red.select(vec3(1,.66,.264),vec3(.03,.81,.42));
    const delta=uv().sub(.5),rr=dot(delta,delta);
    const halo=exp(rr.mul(-21)).mul(.19).add(exp(rr.mul(-170)).mul(.47)).add(exp(rr.mul(-1090)).mul(.86));
    lamp.opacityNode=halo.mul(smoothstep(42,119,positionView.z.negate()).oneMinus());
    lamp.scaleNode=red.select(vec2(3.95),vec2(1.67));
    lamps=new Sprite(lamp);lamps.count=pos.count;lamps.frustumCulled=false;lamps.renderOrder=48;
    // Sprites are unlit. The shared normal target still needs a unit
    // normal on each corner of the billboard.
    lamps.geometry.setAttribute('normal',new Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],3));
    original=points;scene.add(lamps);
 }

 // Use signed view-space normals, alongside the road's specular mask,
 // in a single half-float target. Velocity includes skinning and the
 // moving grip; it is not inferred from the camera alone.
 function makePost(high){
    const scenePass=pass(scene,camera);
    // In r180 the previous position for an instanced mesh is its raw
    // vertex at the origin of the map. On Hyde that reprojects the whole
    // row of parked cars into the red timber inside the cab. Reproject
    // each placed point with both camera poses. Our instance slots are
    // recycled as the cab moves, so slot indices are not stable identities.
    const here=uniform(new Matrix4()),prior=uniform(new Matrix4());
    const projectMotion=Fn(builder=>{
       if(!builder.object.isInstancedMesh)return velocity;
       const worldPoint=vec4(positionWorld,1);
       const a=here.mul(worldPoint),b=prior.mul(worldPoint);
       return a.xy.div(a.w).sub(b.xy.div(b.w));
    })();
    scenePass.setMRT(mrt({output,normal:vec4(normalView,clamp(output.a.sub(1),0,1)),velocity:projectMotion}));
    const plate=scenePass.getTextureNode('output'),n=scenePass.getTextureNode('normal');
    const z=scenePass.getTextureNode('depth'),motion=scenePass.getTextureNode('velocity');
    const occlusion=ao(z,n,camera);
    occlusion.resolutionScale=high?.65:.5;
    occlusion.radius.value=.423;occlusion.thickness.value=.35;
    occlusion.scale.value=1.16;occlusion.samples.value=high?16:12;
    const tint=occlusion.getTextureNode().r.mul(.47).add(.53);
    const warm=bloom(plate,.056,.38,1.27);

    const shine=ssr(plate,z,n,n.a,null,camera);
    shine.resolutionScale=high?.88:.62;
    shine.opacity.value=.95;shine.maxDistance.value=26;shine.thickness.value=.276;
    shine.quality.value=high?.47:.3;shine.blurQuality.value=1;
    const reflected=shine.getTextureNode();

    const blend=uniform(0),focus=uniform(1),focusWidth=uniform(.93),assemblies=new Map();
    let last='',samples=0,stamp=-1e5,station=-1e5;
    function acquire(wet,action){
       const key=(wet?'rain':'sun')+action;
       if(!assemblies.has(key)){
          const print=new PostProcessing(renderer);

          let effect;
          if(action==='motion')effect=traa(plate,z,motion,camera);
          else if(action==='study')effect=dof(plate,scenePass.getViewZNode('depth'),focus,focusWidth,1.02);
          // A cut cannot use a previous exposure. Sample the pixel on
          // either side of thin wires and bright running rails to reduce
          // their initial shimmer. The temporal result takes over in motion.
          let resolved=effect?effect.rgb:plate.rgb;
          if(action==='motion'){
             const d=vec2(.53).div(screenSize);
             const pair=plate.sample(uv().add(d)).rgb.add(plate.sample(uv().sub(d)).rgb);
             const e=vec2(d.x,d.y.negate());
             const cross=pair.add(plate.sample(uv().add(e)).rgb).add(plate.sample(uv().sub(e)).rgb).mul(.25);
             const first=mix(plate.rgb,cross,.57);
             resolved=mix(first,effect.rgb,blend);
          }
          const lit=resolved.mul(tint).add(warm.rgb);
          const polished=mix(lit,reflected.rgb,reflected.a.mul(smoothstep(.001,.11,n.a)));
          const finished=vec4(wet?polished:lit,1);
          if(action==='motion'){
             print.outputNode=finished;
          }else{
             // FXAA estimates edge contrast in display space.
             print.outputColorTransform=false;
             print.outputNode=fxaa(renderOutput(finished,renderer.toneMapping,renderer.outputColorSpace));
          }
          assemblies.set(key,{print,effect});
       }
       return assemblies.get(key);
    }
    const draw=({mode,now,s,cut,weather,studio,tripod,perf})=>{
       const travel=mode==='drive'&&!tripod||mode==='turn'||mode==='film';
       const subject=studio?({crew:2.32,front:8.35,bench:1.785,driver:2.87,'driver-hands':.729,'wheel-pedal':.94,curb:2.95,wheels:2.13})[studio.track]||0:0;
       const action=subject?'study':travel?'motion':'still',wet=weather==='fog';
       const {print,effect}=acquire(wet,action);
       const key=[mode,cut,weather,renderer.domElement.width,renderer.domElement.height].join('|');
       if(last!==key||!travel||now-stamp>210||Math.abs(s-station)>.92){
          // Reject old colours in the final blend. Shrinking the live
          // resolve texture here invalidates WebGPU's binding for the
          // next submission when a shot is saved between frames.
          samples=0;
       }
       // Read the lens before TRAA jitters the projection for this frame.
       prior.value.copy(here.value);
       here.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
       if(!samples)prior.value.copy(here.value);
       last=key;station=s;stamp=now;focus.value=subject||1;
       // The front lens looks back from the street. Keep the full width
       // of the grille, roof and driver within the depth of field.
       focusWidth.value=studio?.track==='front'?5.7:.93;
       // A 95% carry across a new cut leaves an outline of the former
       // shot. Favour the current exposure while the history converges.
       blend.value=action==='motion'?Math.min(.78,Math.max(0,samples-1)/(samples+2.0)):1;
       print.render();
       perf.post='HDR · GTAO · '+(action==='motion'?'TRAA':subject?'DoF':'FXAA')+' · bloom'+(wet?' · SSR':'');
       perf.samples=0;perf.temporal=Math.min(8,++samples);perf.focus=subject;
    };
    const dispose=()=>{
       for(const {print,effect} of assemblies.values()){print.dispose();effect?.dispose();}
       for(const node of [occlusion,warm,shine,scenePass])node.dispose();
    };
    return {high,draw,dispose};
 }
 // Report the visible scene independently of post-processing and the
 // shadow-map camera. Renderer.info also includes its nested depth passes.
 const stats=renderer.info.render;
 let startT=0,startC=0,shadowT=0,shadowC=0,mainT=0,mainC=0;
 const oldStart=scene.onBeforeRender,oldEnd=scene.onAfterRender;
 scene.onBeforeRender=(r,world,view,target)=>{
    oldStart.call(scene,r,world,view,target);
    if(view===camera){
       startT=stats.triangles;startC=stats.drawCalls;shadowT=shadowC=0;
    }else{
       shadowT-=stats.triangles;shadowC-=stats.drawCalls;
    }
 };
 scene.onAfterRender=(r,world,view,target)=>{
    if(view===camera){
       mainT=stats.triangles-startT-shadowT;mainC=stats.drawCalls-startC-shadowC;
    }else{
       shadowT+=stats.triangles;shadowC+=stats.drawCalls;
    }
    oldEnd.call(scene,r,world,view,target);
 };
 let post=null;
 const dispose=()=>{
    scene.onBeforeRender=oldStart;scene.onAfterRender=oldEnd;
    if(lamps)scene.remove(lamps);
    if(original)original.visible=grey.value>.5;
    for(const [o,m] of changed)o.material=m;
    surfaces.forEach(m=>m.dispose());
    lamps?.material.dispose();post?.dispose();
 };
 renderer.info.autoReset=false;
 const draw=(state)=>{
    const {spray,perf}=state;
    renderer.info.reset();
    clock.value=skyU.clock.value;grey.value=skyU.grey.value;
    exposure.value=.60/renderer.toneMappingExposure;
    installBulbs(spray);
    if(lamps){
       lamps.visible=!!spray&&grey.value>.5;
       original.visible=false;
    }
    const high=state.post==='high';
    if(post&&(post.high!==high||state.post==='fast')){post.dispose();post=null;}
    if(state.post==='fast'){
       renderer.render(scene,camera);
       perf.post='Direct';perf.samples=0;perf.temporal=0;perf.focus=0;
    }else{
       if(!post)post=makePost(high);
       post.draw(state);
    }
    perf.mainTriangles=mainT||stats.triangles;
    perf.mainCalls=mainC||stats.drawCalls;
 };
 return {draw,dispose};
}
