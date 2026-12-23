// Share survey coordinates and the static geometry kit with desktop. No
// shadow maps, post-processing buffers, streamed models or WebGPU device.
const scene=new THREE.Scene(),lens=new THREE.PerspectiveCamera(58,1,.24,705);
const phonePerf={draws:0,triangles:0,scale:0,textureCount:0,frames:0,sizes:[],worst:0,cpu:0};
const observed={walking:0,moving:0};
let renderer=null,pavement=null,viewLost=false,lensYaw=0;
let phoneDpr=1.78,skipped=0,failedFrames=0,smoothFrames=0;
const images={};
function pocketSheet(Atlas){return new Atlas(1536,1536,64);}
function imgFor(name){
 const img=images[name]=new Image();
 img.draggable=false;img.src=plates[name];
 return img.decode().catch(()=>new Promise((ok,bad)=>{
   if(img.complete){img.naturalWidth?ok():bad(Error('Could not prepare '+name));return;}
   img.onload=ok;img.onerror=bad;
 }));
}
function applyTier(){
 if(!renderer||viewLost)return;
 const w=Math.max(1,pavement.clientWidth),h=Math.max(1,pavement.clientHeight);
 // WebKit can present a cleared surface when the drawing buffer changes
 // size between two bells. Allocate only on a real layout change. A smaller
 // viewport in the top-left of that surface shades fewer pixels on slow
 // frames. The cab window clips the unused region, which is behind the HUD.
 const ceiling=Math.min(devicePixelRatio||1,1.78,Math.sqrt(840000/(w*h)));
 const fullW=Math.round(w*ceiling),fullH=Math.round(h*ceiling);
 const ratio=Math.min(ceiling,phoneDpr),a=Math.round(w*ratio),b=Math.round(h*ratio);
 if(pavement.width!==fullW||pavement.height!==fullH)renderer.setSize(fullW,fullH,false);
 renderer.setViewport(0,fullH-b,a,b);
 pavement.style.transformOrigin='top left';
 pavement.style.transform=a===fullW&&b===fullH?'none':'scale('+fullW/a+','+fullH/b+')';
 phonePerf.scale=+ratio.toFixed(3);phonePerf.sizes=[a,b];phonePerf.surface=[fullW,fullH];
 lens.aspect=w/h;
 lens.fov=turning?36:clamp(40+18*(1.24-lens.aspect),39,67);
 lens.updateProjectionMatrix();
}
function watchGrade(sec){
 if(!renderer||viewLost||sec<=0||sec>.35)return;
 if(sec>.043){
    failedFrames+=sec>.125?12:sec>.078?4:1;smoothFrames=0;
 }else if(sec<.024){
    smoothFrames++;failedFrames=Math.max(0,failedFrames-2);
 }
 // Edges of the UI are always drawn in native CSS pixels. Only the
 // street's backbuffer can step down while approaching busy intersections.
 if(failedFrames>=35&&phoneDpr>1){
    phoneDpr=Math.max(1,phoneDpr-.26);failedFrames=smoothFrames=0;applyTier();
 }else if(smoothFrames>=350&&phoneDpr<1.78){
    phoneDpr=Math.min(1.78,phoneDpr+.17);failedFrames=smoothFrames=0;applyTier();
 }
}
// Three installs a disposal callback per geometry and texture for each
// context. If the first callback survives a restore, WebKit will try to
// delete obsolete buffers the next time the rider changes streets. Release
// those registrations while the old context is still lost. Three retains
// the CPU data and uploads it again on the first frame after restoration.
function forgetGlResources(){
 const meshes=new Set(),surfaces=new Set(),maps=new Set();
 scene.traverse(obj=>{
    if(obj.geometry)meshes.add(obj.geometry);
    if(obj.material)surfaces.add(obj.material);
 });
 for(const shape of meshes)shape.dispose();
 for(const paint of surfaces){
    if(paint.map)maps.add(paint.map);
    if(paint.uniforms?.photo?.value)maps.add(paint.uniforms.photo.value);
    paint.dispose();
 }
 for(const map of maps)map.dispose();
}
function openStreet(){
 const canvas=pavement=document.getElementById('p-street');
 const attrs={antialias:false,preserveDrawingBuffer:false,alpha:false,depth:true,
   stencil:false,premultipliedAlpha:true,powerPreference:'low-power'};
 const gl=canvas.getContext('webgl2',attrs);
 if(!gl)return false;
 renderer=new THREE.WebGLRenderer({...attrs,canvas,context:gl});
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();viewLost=true;graphicsPause();forgetGlResources();
 });
 canvas.addEventListener('webglcontextrestored',()=>{
    viewLost=false;applyTier();requestAnimationFrame(graphicsBack);
 });
 applyTier();
 return true;
}
