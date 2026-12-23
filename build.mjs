import {phoneSource} from './scripts/mobile-source.mjs';
import {assemble} from './scripts/assemble-assets.mjs';
const delivery=assemble();
import { build } from 'esbuild';
import { gzipSync } from 'node:zlib';
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync } from 'node:fs';
const read = path => readFileSync(path,'utf8');
// Keep both local-file startup and phone startup independent of HTTP content
// negotiation. A phone expands only the shared route, never the city backdrop.
function packed(name){
 const bytes=gzipSync(readFileSync('data/'+name+'.json'),{level:9});
 return 'unpackSurvey("'+bytes.toString('base64')+'")';
}
const sections = 'route lessons forces service daily road advice view geometry kit transfer lighting environment topography roadArt surface walls rain curbs town cut broadway streets tables facadeArt stores rooms bayfront frontage garage stoops crossFront chestnut roofs victoria tiers blocks backdrop towers landmarks bay rock headlands west pacific pioneer boulevard avenueTraffic harbour docks pier gate estuary tides bark leaf vegetation wharfGarden wills sterling-survey sterling parks trolley lids beacons furniture finish sunmap coachwork car controls fleet tailor rigging passengers cast-contact actor-light cast driver motorcars trafficRoutes traffic sidewalk motorists obstacles interruptions audio signals recording adhesion session grades checkpoints rules step printing clipboard report turn-motion turn menu input instruments studio optics render api load'.split(' ');
// These are safe yield points before the event handlers and frame loop.
const loadingStops={
 view:[3,'Opening the cable barn…'],streets:[9,'Laying the Powell Street rails…'],
 blocks:[21,'Opening the shops on Powell…'],estuary:[30,'Lighting the bay…'],
 parks:[36,'Planting the trees on Hyde…'],car:[39,'Preparing Car 27 for service…']
};
const gameSource=sections.map(name=>{
 const stop=loadingStops[name];
 const pause=stop?'\nawait departStage('+JSON.stringify(stop[0])+','+JSON.stringify(stop[1])+');\n':'';
 return read('src/'+name+'.js')+pause;
}).join('\n');
// The first decision precedes the asset queue, WebGPU adapter and scene.
const source = `
import * as THREE from 'three';
import {requestDevice} from './src/device.mjs';
import {openDepot} from './src/asset-service.mjs';
import {deliveryQueue,decodeAhead,departStage} from './src/departure.mjs';
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js';
import {gunzipSync} from 'three/addons/libs/fflate.module.js';
function unpackSurvey(base64) {
 const binary=atob(base64),n=binary.length,bytes=new Uint8Array(n);
 for(let i=0;i<n;i++)bytes[i]=binary.charCodeAt(i);
 return JSON.parse(new TextDecoder().decode(gunzipSync(bytes)));
}
const MAP=${packed('city')};
${phoneSource()}
function desktopSchool(){
 const FLEET=${JSON.stringify(delivery.catalog)};
 const delivery=deliveryQueue(FLEET),constructionStart=performance.now();
 async function enterSchool(selectedDevice){
   const FRONTS=${packed('fronts')},WALKS=${packed('walks')};
   const FAR_ROOFS=${packed('backdrop')},BAYDATA=${packed('bay')};
   ${gameSource}
 }
 requestDevice().then(enterSchool).catch(error=>{delivery.dispose();stationProblem(error);});
}
${read('src/mobile/select.js')}
`;
const result=await build({stdin:{contents:source,resolveDir:process.cwd(),sourcefile:'grip-school.js'},bundle:true,write:false,minify:true,format:'iife',target:'es2021',legalComments:'none'});
const fontCSS=[['notes','Conductor Notes'],['sign','Hyde Slab']].map(([id,name])=>`@font-face{font-family:"${name}";font-weight:400;font-style:normal;font-display:swap;src:url(data:font/woff2;base64,${readFileSync('data/'+id+'.woff2').toString('base64')}) format('woff2')}`).join('');
// Yield the first paint to the lightweight station sign before building meshes.
// A machine without WebGL2 should see a useful explanation on that same sign.
const startup=code=>`(()=>{
 let touchedEarly=false;
 function firstFinger(){touchedEarly=true;}
 window.addEventListener('touchstart',firstFinger,{once:true,capture:true,passive:true});
 setTimeout(()=>{
 window.removeEventListener('touchstart',firstFinger,true);
 function stationProblem(error){
   const notice=document.getElementById('loading');
   notice.textContent=/webgl|graphics context/i.test(String(error))?
   'Grip School needs WebGPU or WebGL 2. Enable hardware acceleration or try another browser.':
   'The street could not be built. Reload this page to try again.';
   console.error(error);
 }
 try{${code}}catch(error){stationProblem(error);}
},36);})();`;
const html=read('src/shell.html').replace('<style>',()=>'<style>'+fontCSS).replace('</style>',()=>read('src/dispatch.css')+read('src/mobile/phone.css')+'</style>').replace('</head>', '<link rel="icon" href="data:,"></head>').replace('<!--game-->',()=> '<!--\n'+read('data/THREE-LICENSE.txt')+'\n'+read('data/notices.txt')+'\n-->\n<script>'+startup(result.outputFiles[0].text).replace(/<\/script/ig,'<\\/script')+'</script>');
const bytes=Buffer.byteLength(html);
if(bytes+delivery.bytes>150e6) throw Error('Delivery exceeds the desktop budget.');
mkdirSync('web',{recursive:true});
writeFileSync('web/.next',html);renameSync('web/.next','web/index.html');
delivery.retire();
console.log('Local assets · '+delivery.bytes.toLocaleString('en')+' bytes');
console.log('web/index.html · '+bytes.toLocaleString('en')+' bytes');
