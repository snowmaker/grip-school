import {modules,phoneModules} from '../scripts/mobile-source.mjs';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {localContext} from './native-gl.mjs';
import {createCanvas,loadImage} from '@napi-rs/canvas';
export async function roadRenderer(width=548,height=834,{cssW=width,cssH=height,dpr=1}={}){
const pavement={width,height,clientWidth:cssW,clientHeight:cssH,style:{},addEventListener(){},setAttribute(){},removeEventListener(){}};
const gl=localContext(pavement,width,height);
pavement.getContext=()=>gl;
const doc={createElement:key=>createCanvas(128,128),getElementById:()=>pavement};
const window={document:doc,localStorage:{getItem(){return null;},setItem(){}}};
const MAP=JSON.parse(readFileSync('data/city.json'));
const code=modules([...phoneModules,'geometry','mobile/lens','kit','topography','mobile/atlas','mobile/blocks',
    'mobile/line','mobile/rolling','mobile/table','mobile/display']);
const m=Function('MAP','THREE','window','document','devicePixelRatio',`"use strict";
 function haptic(){} function bell(){} function onReceipt(){} function buildProgress(){}
 function ui(){return {classList:{add(){},remove(){}}}}
 ${code}
 return {images,openStreet,forgetGlResources,scene,rides,get r(){return renderer},ST,P,phonePerf,applyTier,watchGrade,startPocket,prepareRoute,streetFrame,update(n){
    if(turning)turning.angle=n;else{S.s=n;S.stopIdx=Math.max(0,L.stops.findIndex(s=>s.s>n));S.state="running";}
 },get events(){return S?.events},set t(t){S.t=t},frame(){streetFrame()},get aim(){return boardPosition()}};
`)(MAP,THREE,window,doc,dpr);
for(const name of ['bay','people','arch']){
 const img=await loadImage('data/mobile/'+name+'.webp');
 const c=createCanvas(img.width,img.height);
 c.getContext('2d').drawImage(img,0,0);m.images[name]=c;
}
m.openStreet();
return {gl,m};
}
