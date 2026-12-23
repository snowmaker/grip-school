// The classic and node renderers share the world, input and simulation.
// A device loss can change the canvas without discarding a run or its tape.
const root=document.getElementById('game');
const ui=id=>root.querySelector('#'+id);
let webEngine=typeof selectedDevice!=='undefined'?selectedDevice:null;
const classicRenderer=()=>new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
function tuneRenderer(target){
 target.shadowMap.enabled=true;target.shadowMap.type=THREE.PCFSoftShadowMap;
 target.toneMapping=THREE.ACESFilmicToneMapping;target.toneMappingExposure=1.05;
 target.outputColorSpace=THREE.SRGBColorSpace;
 return target;
}
let renderer=tuneRenderer(webEngine?.renderer||classicRenderer());
ui('view').appendChild(renderer.domElement);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(66,16/9,.09,30000);
if(webEngine){
 camera.coordinateSystem=THREE.WebGPUCoordinateSystem;
 camera.updateProjectionMatrix();
}

// The gallery and CPU tests also assemble this section on its own.
const openingDepot=typeof decodeAhead==='function'?decodeAhead(openDepot,renderer,FLEET,delivery):null;
