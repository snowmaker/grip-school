import {packaged} from './packaged.mjs';
// Deterministic CPU check of the actual module order, DOM wiring and canvas
// painters. Three.js constructs real geometry, but no WebGL context is opened.
// Browser tests and screenshots through one-browser.sh cover the GPU and CSS.
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js';
import {parseHTML} from 'linkedom';
import * as three from 'three';
import {createCanvas,GlobalFonts} from '@napi-rs/canvas';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const text=p=>readFileSync(p,'utf8');
for(let id of ['notes','sign']){
 try{GlobalFonts.registerFromPath('work/'+id+'.ttf',id==='notes'?'Conductor Notes':'Hyde Slab');}catch{}
}
export function localGame({engine=null,context=null,sections=null,replace={},expose='',store=new Map,width=1192,height=703,html=text('src/shell.html')}={}){
 const {window,document}=parseHTML(html);
 const element=document.createElement.bind(document);
 const ctx=new WeakMap();
 const define=(obj,name,desc)=>Object.defineProperty(obj,name,{configurable:true,...desc});
 for(const c of document.querySelectorAll('canvas')){
    const canvas=createCanvas(400,140);ctx.set(c,canvas);
    for(let key of ['width','height'])define(c,key,{get:()=>canvas[key],set:v=>{canvas[key]=Math.round(v)||1;}});
    c.getContext=type=>canvas.getContext(type);
 }
 document.createElement=(tag,...args)=>tag==='canvas'?createCanvas(128,128):element(tag,...args);
 const box=window.HTMLElement.prototype;
 define(box,'offsetParent',{get:()=>document.body});
 define(box,'clientWidth',{get(){return this.id==='under'?280:width;}});
 define(box,'clientHeight',{get(){return this.id==='under'?124:this.id==='profile'?72:height;}});
 const perf={now:()=>time};
 let time=0,pending=[],scheduled=[];
 const raf=cb=>pending.push(cb);
 function tick(dt=1/60){
    time+=dt*1000;
    const jobs=pending;pending=[];
    const due=scheduled.filter(q=>q.at<=time);scheduled=scheduled.filter(q=>q.at>time);
    for(let q of due)q.fn();jobs.forEach(job=>job(time));
 }
 const storage={getItem:key=>store.get(key)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 class RenderingStub{
    constructor(){this.domElement=element('canvas');this.info={render:{triangles:0,calls:0}};this.shadowMap={};}
    getPixelRatio(){return 1;}
    setPixelRatio(){} setSize(){}setClearColor(){}
    render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld();}
 }
 class Native extends three.WebGLRenderer{
    constructor(args){
      const canvas=element('canvas');canvas.width=width;canvas.height=height;
      const gl=context(canvas,width,height);canvas.getContext=()=>gl;
      super({...args,canvas,context:gl,antialias:false});
    }
 }
 const mocks={selectedDevice:engine,cloneRig,THREE:{...(engine?.Three??three),WebGLRenderer:context?Native:RenderingStub},document,window,performance:perf,
    innerWidth:width,innerHeight:height,localStorage:storage,devicePixelRatio:1,
    requestAnimationFrame:raf,addEventListener:window.addEventListener.bind(window),
    ResizeObserver:class{observe(){}},matchMedia:()=>({matches:false}),navigator:{language:'en-US'},
    setTimeout:(fn,ms)=>{const job={fn,at:time+ms};scheduled.push(job);return job;},
    clearTimeout:job=>{scheduled=scheduled.filter(q=>q!==job);},
    MAP:JSON.parse(text('data/city.json')),BAYDATA:JSON.parse(text('data/bay.json')),WALKS:JSON.parse(text('data/walks.json')),
    FRONTS:JSON.parse(text('data/fronts.json')),FAR_ROOFS:JSON.parse(text('data/backdrop.json'))};
 const names=sections||text('build.mjs').match(/const sections = '([^']+)'/)[1].split(' ');
 const source=names.map(n=>text(replace[n]||'src/'+n+'.js')).join('\n');
 window.matchMedia=mocks.matchMedia;
 const glue=Function(...Object.keys(mocks),'"use strict";\n'+source+'\nreturn {scene,camera,ART,car,body,tripod,renderer,installSurface:typeof installSurface==="function"?installSurface:null,'+expose+'};')(...Object.values(mocks));
 if((engine||context)&&glue.installSurface&&!process.env.STANDBY){
    for(const e of JSON.parse(text('data/fleet.json')).surfaces||[]){
       const source=gunzipSync(readFileSync(packaged(e.path)));
       glue.installSurface(e,new Uint8Array(source.buffer,source.byteOffset,source.byteLength));
    }
 }
 function key(k,down=true){const e=new window.Event(down?'keydown':'keyup',{cancelable:true});e.key=k;window.dispatchEvent(e);}
 return {setSize:(w,h)=>{width=w;height=h;},G:window.__grip,window,document,tick,store,glue,key,canvas:id=>ctx.get(document.getElementById(id))};
}
