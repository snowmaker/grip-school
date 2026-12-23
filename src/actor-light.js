// Keep the supplied character maps, including cavity tint, hand occlusion,
// metal details in the conductor's uniform and the hair anisotropy extension.
// Only adjust how those maps respond to the high dynamic range street light.
const cabinFinishes=new WeakMap();
function actorFinish(material,lod){
 const key=material.name;
 if(key==='Crystal'){
    material.depthWrite=false;
    return material;
 }
 if(lod>=2||!material.isMeshStandardMaterial||!['Skin','Cloth'].includes(key))return material;
 let m=cabinFinishes.get(material);
 if(m)return m;
 m=new THREE.MeshPhysicalMaterial();
 THREE.MeshStandardMaterial.prototype.copy.call(m,material);
 m.defines.PHYSICAL='';
 cabinFinishes.set(material,m);
 if(key==='Skin'){
    m.ior=1.389;m.specularIntensity=.799;
    m.roughness=Math.min(1,m.roughness*1.081);
    if(m.normalMap)m.normalScale.multiplyScalar(1.16);
    // Use the same view-dependent scattering approximation on both APIs.
    // The incoming light has already passed through the shadow map. Preserve
    // the pigmentation and baked occlusion in the original diffuse sample.
    m.customProgramCacheKey=()=>'skin-light-v1';
    m.onBeforeCompile=shader=>{
       const core=THREE.ShaderChunk.lights_physical_pars_fragment;
       const direct='vec3 irradiance = dotNL * directLight.color;';
       const fragment=core.replace(direct,direct+`
        vec3 through = normalize(directLight.direction + geometryNormal*.326);
        float back = pow(saturate(dot(geometryViewDir,-through)),3.56);
        reflectedLight.directDiffuse += directLight.color * material.diffuseColor *
            vec3(1.,.37,.201) * (.042*back);`);
       shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_pars_fragment>',fragment);
    };
    if(typeof webEngine!=='undefined'&&webEngine)webEngine.skin?.(m);
 }else{
    m.ior=1.353;m.specularIntensity=.671;
    // The cloth map shares metallic equipment on Lou. Keep the painted
    // material response there and use a drier finish on the unmasked coats.
    if(!m.roughnessMap){
       m.roughness=Math.min(.935,m.roughness*1.203+.079);
       if(m.normalMap)m.normalScale.multiplyScalar(1.25);
       m.sheen=.157;m.sheenRoughness=.937;m.sheenColor.set('#9e9384');
    }
 }
 return m;
}
