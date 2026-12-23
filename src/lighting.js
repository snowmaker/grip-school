// Golden-hour atmosphere. Sky/water shaders use display colours; the opaque scene
// runs through the renderer's tone mapper before the distance scattering is added.
const turbulence=(()=>{
 const r=rand(776512),data=new Uint8Array(256*256*4);
 for(let i=0;i<data.length;i++)data[i]=Math.floor(r()*256);
 const tx=new THREE.DataTexture(data,256,256);
 tx.wrapS=tx.wrapT=THREE.RepeatWrapping;
 tx.minFilter=THREE.LinearMipmapLinearFilter;tx.magFilter=THREE.LinearFilter;
 tx.generateMipmaps=true;tx.needsUpdate=true;return tx;
})();
const skyU={fromDisplay:radianceFactor,sun:{value:new THREE.Vector3(-.422,.326,-.851).normalize()},clock:{value:0},grey:{value:0},noiseMap:{value:turbulence}};
const atmosphereNoise=radianceShader+`
uniform sampler2D noiseMap;
uniform vec3 sun;
uniform float grey,clock;
float value(vec2 p){
 vec2 f=fract(p);
 f=f*f*(3.0-2.0*f);
 return texture2D(noiseMap,(floor(p)+f+.5)/256.).r;
}
float fBm(vec2 p){
 return .48*value(p)+.27*value(p*2.13-3.0)+.16*value(p*4.79+1.0)+.09*value(p*9.54);
}
vec3 mistColour(vec3 d){
 // Thick fog has no sunlit cloud plane at the horizon. Use the whole
 // direction so the down-slope view has as much variation as the sky.
 vec2 p=vec2(d.x*.87-d.z*.614,d.y*1.72+d.z*.204);
 float m=fBm(p*4.43+vec2(clock*.0082,.243));
 float h=smoothstep(-.086,.774,d.y);
 return mix(vec3(.81,.845,.854),vec3(.537,.608,.657),h)+(.041+.043*h)*(m-.5);
}
float speck(){return fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;}
`;
const sky=new THREE.Mesh(new THREE.SphereGeometry(23000,36,22),new THREE.ShaderMaterial({
 side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
 vertexShader:`varying vec3 eyeDir;
 void main(){eyeDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:atmosphereNoise+`
 varying vec3 eyeDir;
 void main(){
   vec3 d=normalize(eyeDir);float h=max(0.,d.y),glow=clamp(dot(d,sun),0.,1.);
   if(grey>.5){gl_FragColor=vec4(swatch(mistColour(d)+speck()*.003),1.);return;}
   vec3 low=vec3(1.,.797,.553),mid=vec3(.52,.743,.835),zen=vec3(.11,.357,.595);
   vec3 sky=mix(low,mid,smoothstep(.005,.235,h));
   sky=mix(sky,zen,pow(smoothstep(.19,1.,h),.51));
   sky+=vec3(.043,.018,.0)*exp(-pow(abs(h-.066)*13.,2.));
   sky=mix(sky,vec3(1.,.86,.648),.78*pow(glow,5.));
   vec2 uv=d.xz/(h+.036);
   float noise=fBm(uv*1.95+vec2(clock*.004,37.));
   float cloud=smoothstep(.45,.74,noise)*smoothstep(.006,.063,h);
   vec3 edges=mix(vec3(1.,.747,.575),vec3(1.,.955,.838),clamp(h*3.+glow*.5,0.,1.));
   sky=mix(sky,edges,cloud*.79);
   float mist=fBm(uv*.67+vec2(clock*.005,8.));
   float band=smoothstep(.30,.72,mist)*(1.-smoothstep(.048,.21,h))*.38;
   sky=mix(sky,vec3(1.,.928,.805),band);
   sky+=vec3(1.,.61,.24)*(.12*pow(glow,18.)+.45*pow(glow,148.)+1.1*pow(glow,950.));
   sky=mix(sky,vec3(1.,1.,.95),smoothstep(.99989,.99996,glow));
   gl_FragColor=vec4(swatch(sky+speck()*.004),1.);
 }`
}));
sky.renderOrder=2000;
scene.add(sky);
const hemi=new THREE.HemisphereLight('#c1dcff','#deb99c',1.8);scene.add(hemi);
const sun=new THREE.DirectionalLight('#ffd392',3.65);
sun.castShadow=true;const sunSize=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches?1024:2048;
sun.shadow.mapSize.set(sunSize,sunSize);
Object.assign(sun.shadow.camera,{left:-80,right:80,top:80,bottom:-80,near:10,far:900});
sun.shadow.bias=-.000117;sun.shadow.normalBias=.067;sun.shadow.radius=2;
scene.add(sun);scene.add(sun.target);
const fillSun=new THREE.DirectionalLight('#ffe9c9',.41);
fillSun.position.set(.45,.4,.37);scene.add(fillSun);
const WEATHER={
 golden:{fog:'#e3cbb4',dens:.000123,sun:4.34,hemi:1.68,exp:1.18,mu:.25,label:'Golden hour'},
 fog:{fog:'#cfd8d8',dens:.0128,sun:.35,hemi:1.98,exp:1.005,mu:.09,label:'Fog · wet rails'}
};
let weather='golden';
function setWeather(w){
 if(typeof redraw==="function")redraw();
 weather=w;const W=WEATHER[w];setRadiance(w);
 skyU.grey.value=w==='fog'?1:0;
 scene.fog=new THREE.FogExp2(W.fog,W.dens);
 sun.intensity=W.sun;hemi.intensity=W.hemi;renderer.toneMappingExposure=W.exp;
 fillSun.intensity=w==='fog'?.12:.41;
 sun.color.set(w==='fog'?'#eef6fa':'#ffcc88');
 hemi.color.set(w==='fog'?'#e2eff5':'#c1dcff');
 hemi.groundColor.set(w==='fog'?'#a3a4ac':'#eaae8d');
 root.querySelectorAll('[data-weather]').forEach(b=>b.classList.toggle('on',b.dataset.weather===w));
}
function softenDistant(mat){
 mat.onBeforeCompile=shader=>{
   // Use the same sky sample at the end of the fog as the dome behind
   // it. Rivets and paving may leave the draw list without a skyline seam.
   shader.uniforms.fromDisplay=radianceFactor;shader.uniforms.clock=skyU.clock;shader.uniforms.noiseMap=skyU.noiseMap;
   const ray='varying vec3 mistRay;\n';
   shader.vertexShader=ray+shader.vertexShader.replace('#include <fog_vertex>',`
    #include <fog_vertex>
    mistRay=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;
   `);
   shader.fragmentShader=ray+atmosphereNoise+shader.fragmentShader.replace('#include <fog_fragment>',`
   #ifdef USE_FOG
     float range=max(0.,vFogDepth-8.);
     float mist=.172*(1.0-exp(-range*.00248))+.238*(1.-exp(-range*.00027));
     vec3 throughAir=mix(vec3(.758,.732,.719),vec3(.698,.765,.82),.74*smoothstep(96.,1020.,range));
     float bank=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
     if(fogDensity>.001){
        float drift=.91+.09*sin(vFogDepth*.102);
        mist=1.-pow(max(.0001,1.-bank),1.48*drift);
       throughAir=vec3(.792,.837,.859);
       if(vFogDepth>78.){
          throughAir=mix(throughAir,mistColour(normalize(mistRay)),smoothstep(78.,153.,vFogDepth));
       }
     }
     gl_FragColor.rgb=mix(gl_FragColor.rgb,swatch(throughAir),mist);
   #endif
   `);
 };
 mat.customProgramCacheKey=()=> 'city air';
 return mat;
}
softenDistant(worldMaterial);
