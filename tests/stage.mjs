// Real route and geometry, no GPU. For repeatable clearance and placement tests.
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const sectionNames=read('build.mjs').match(/const sections = '([^']+)'/)[1].split(' ');
const drawCalls=new Proxy(function(){return drawCalls},{get:(_,k)=>k==='measureText'?s=>({width:s.length*10}):drawCalls,set:()=>true});
const doc={createElement(){return {width:0,height:0,getContext:()=>drawCalls}}};
const source='const FRONTS='+read('data/fronts.json')+';const WALKS='+read('data/walks.json')+';const FAR_ROOFS='+read('data/backdrop.json')+';'+sectionNames.slice(0,sectionNames.indexOf('audio')).concat('printing').filter(n=>!['view'].includes(n)).map(n=>read('src/'+n+'.js')).join('\n');
export function stage(exports=''){
  const scene=new THREE.Scene();
  const data=Function('THREE','document','scene','MAP','const camera=new THREE.PerspectiveCamera(),L=null;const BAYDATA='+read('data/bay.json')+';'+source+`
  return {P,ST,NODES,NOROPE,TERMINAL,ART,blockLots,sectors,cullCity,offsetPoint,widths,fixturePoints,trunks,fixtureClear,routeFrame,scene,${exports}};
  `)(THREE,doc,scene,JSON.parse(read('data/city.json')));
  return data;
}
