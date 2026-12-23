// The outer road texture already contains the terrain, buildings and their
// projected occlusion. Only the surface of the buildings needs this layer.
// A fixed city shadow map beneath the moving, fine VSM/PCF camera.
// Light-space basis and extent are also read by scripts/sunmap.mjs.
// Every texel stores the four nearest elevations on a 1.2 x 1.05 m grid.
const cityLight=(()=>{
 const beam=skyU.sun.value.clone().multiplyScalar(400);
 beam.y+=42;beam.normalize();
 const across=new THREE.Vector3(-beam.z,0,beam.x).normalize();
 const high=across.clone().cross(beam);
 const centre=new THREE.Vector2(-1220,-1280);
 const scale=new THREE.Vector2(1/1.2,1/1.05);
 const size=new THREE.Vector2(3584,1792);
 const tex=reliefLibrary.sunmap=reliefSheet(2283);
 tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
 tex.image.data.fill(0);tex.generateMipmaps=false;
 tex.minFilter=tex.magFilter=THREE.NearestFilter;
 return {across,high,centre,scale,size,tex};
})();
function extendLight(m){
 const old=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.onBeforeCompile=function(shader,renderer){
    old.call(this,shader,renderer);
    const {tex,across,high,centre,scale,size}=cityLight;
    Object.assign(shader.uniforms,{cityDepth:{value:tex},sunWest:{value:across},sunHigh:{value:high},
       sunZero:{value:centre},sunScale:{value:scale},sunSize:{value:size},sunMist:skyU.grey});
    const point='varying vec3 projectedTown;\n';
    shader.vertexShader=point+shader.vertexShader.replace('#include <project_vertex>',`
       #include <project_vertex>
       projectedTown=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz+cameraPosition;`);
    shader.fragmentShader=point+`
      uniform sampler2D cityDepth;
      uniform vec3 sunWest,sunHigh;
      uniform vec2 sunZero,sunScale,sunSize;
      uniform float sunMist;
      vec3 acrossTown(vec3 point){
         vec2 st=(vec2(dot(point,sunWest),dot(point,sunHigh))-sunZero)*sunScale-.5;
         vec2 uv=(floor(st)+.5)/sunSize;
         vec4 h=texture2D(cityDepth,uv)*318.75;
         vec4 cover=smoothstep(vec4(1.45),vec4(3.21),h-point.y);
         vec2 taps=mix(cover.xz,cover.yw,fract(st.x));
         float edge=clamp(min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y))*71.,0.,1.);
         float mask=mix(taps.x,taps.y,fract(st.y))*edge*(1.-sunMist);
         float blend=smoothstep(32.,85.,distance(cameraPosition,point));
         return mix(vec3(1.),vec3(.31,.404,.569),mask*blend);
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
       outgoingLight*=acrossTown(projectedTown);
       #include <opaque_fragment>`);
 };
 m.customProgramCacheKey=()=>key+':district shading';
}
for(const material of [worldMaterial,curtainMaterial])extendLight(material);
