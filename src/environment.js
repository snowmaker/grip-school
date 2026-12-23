// High dynamic range light probe for the open car. The upper hemisphere sees
// the warm sun, cool clear sky and a few filaments of fog. Around the horizon
// the windows, shadowed shop bays and sky gaps break up broad metal highlights.
// Feed the renderer linear radiance. Three convolves the resulting map for each
// surface roughness and caches it, so a moving car never pays for a cube pass.
const radianceMaps=new Map();
function streetRadiance(marine){
 const w=512,h=w/2,px=new Uint16Array(w*h*4),half=THREE.DataUtils.toHalfFloat;
 const r=rand(21731),sun=skyU.sun.value;
 const walls=Array.from({length:31},()=>({top:.135+.59*r(),sash:.011+.021*r(),sun:.2+r()*.52,color:r()}));
 for(let x=0;x<w;x++){
   const az=((x+.5)/w-.5)*TAU,vx=Math.cos(az),vz=Math.sin(az);
   const tile=(x+.5)*walls.length/w,wall=walls[Math.floor(tile)],u=tile%1;
   const opening=Math.abs(vx)<.259||u<.039;
   const upright=(u*3)%1;
   for(let y=0;y<h;y++){
     const lat=((y+.5)/h-.5)*PI,up=Math.sin(lat),level=Math.cos(lat);
     const dot=Math.max(0,level*(vx*sun.x+vz*sun.z)+up*sun.y);
     const horizon=1-smooth((up-.03)/.65);
     const cloud=.6+.25*Math.sin(vz*10+up*13)+.15*Math.cos(vx*16-up*9);
     const solar=marine?0:Math.pow(dot,12)*1.58+Math.pow(dot,211)*3.1+Math.pow(dot,3300)*59;
     let red=.215+.99*horizon+solar,green=.469+.555*horizon+solar*.711,blue=.96-.212*horizon+solar*.395;
     if(marine){red=.668+.28*horizon;green=.787+.22*horizon;blue=.837+.237*horizon;}
     if(up<-.12){
        const band=Math.exp(-Math.pow(Math.abs(vx)*17-5.4,2));
        const stone=.085+.086*(1+up)+band*.062+cloud*.068;
        red=stone;green=stone*.853;blue=stone*.758;
     }else if(!opening&&up<wall.top){
        const sill=((up+.15)/(wall.sash*4.3))%1;
        const glass=upright>.24&&upright<.827&&sill>.232&&sill<.87;
        const lit=(!marine&&vx>0&&vz>-.65?1.07:.31)*wall.sun;
        const shop=up<.067;
        const glow=glass&&shop&&wall.color>.65;
        const c=glass?.165+cloud*.243:(.2+wall.color*.411+lit)*(shop?.255:1);
        red=glow?2.98:c*(glass?.769:1.03);
        green=glow?1.762:c*(glass?.916:.896);
        blue=glow?.694:c*(glass?1.12:.757);
     }
     const offset=(y*w+x)*4;
     px[offset]=half(red);px[offset+1]=half(green);px[offset+2]=half(blue);px[offset+3]=half(1);
   }
 }
 const map=new THREE.DataTexture(px,w,h,THREE.RGBAFormat,THREE.HalfFloatType);
 map.name=marine?'Fog over Hyde':'Powell Street at sunset';
 map.mapping=THREE.EquirectangularReflectionMapping;
 map.colorSpace=THREE.LinearSRGBColorSpace;
 map.minFilter=map.magFilter=THREE.LinearFilter;
 map.needsUpdate=true;
 return map;
}
function setRadiance(w){
 if(typeof renderer==='undefined'||!renderer.isWebGLRenderer&&!renderer.isWebGPURenderer)return;
 // Half-float render targets are used internally by PMREM.
 if(!renderer.isWebGPURenderer&&!renderer.extensions.has('EXT_color_buffer_float')&&!renderer.extensions.has('EXT_color_buffer_half_float'))return;
 if(!radianceMaps.has(w))radianceMaps.set(w,streetRadiance(w==='fog'));
 scene.environment=radianceMaps.get(w);
 scene.environmentIntensity=w==='fog'?.64:.8;
}
