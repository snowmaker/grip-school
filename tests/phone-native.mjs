// Offscreen art diagnostics like tests/native.mjs. No browser or mocked playthrough.
import {mkdirSync,writeFileSync} from 'node:fs';
import {createCanvas,ImageData} from '@napi-rs/canvas';
import {roadRenderer} from './phone-graphics.mjs';
const width=+(process.env.W||548),height=+(process.env.H||834);
const {gl,m}=await roadRenderer(width,height);
const dir='work/mobile/'+(process.env.NATIVE||'native');
mkdirSync(dir,{recursive:true});
const choose=process.argv.slice(2);
const states=[
 ['L4','cab',m.ST.Lombard-56],['L4','approach',m.ST.Lombard-12],
 ['L4','hero',m.ST.Lombard+10],['L4','down',m.ST.Lombard+42],
 ['L4','stop',m.ST.Chestnut-8],
 ['L1','market',8],['L2','hill',m.ST.Bush+11],['L2','cross',m.ST.California-34],
 ...(process.env.CORNER?[-15,-10,-7,-4,-1,2,6,10].map((offset,i)=>['L3','turn'+i,m.ST.Jackson+offset]):[]),
 ['L3','bend',m.ST.Jackson-4],['L3','dip',m.ST.Mason-25],['L3','taylor',m.ST.Taylor-13],
 ['L5','fog',m.ST.Vallejo-38],['L6','light',m.ST.Geary-20],['L6','truck',m.ST.Post-31],['L6','tourist',m.ST.Post-25,1],
 ['TURN','table',1.12]
];
let key='';
for(const [id,label,value,seed=0] of states){
 if(choose.length&&!choose.includes(label))continue;
 if(id+seed!==key){
    const before=performance.now();
    m.startPocket(id,seed);m.applyTier();await m.prepareRoute();
    console.log('Prepared',id,(performance.now()-before).toFixed(0)+' ms');
    key=id+seed;
 }
 if(id==='L6'){
    Object.assign(m.events[0],{seenAt:0,yellowAt:1,redAt:3,greenAt:20,calledAt:1});
    m.t=4.5;
 }
 m.update(value);m.frame();
 const out=new Uint8ClampedArray(width*height*4);
 gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,out);
 const buf=createCanvas(width,height);
 buf.getContext('2d').putImageData(new ImageData(out,width,height),0,0);
 const canvas=createCanvas(width,height),p=canvas.getContext('2d');
 p.translate(0,height);p.scale(1,-1);p.drawImage(buf,0,0);
 if(!process.env.CLEAR&&id!=='TURN'){
    p.resetTransform();const w=width*(width<height?2.42:1.41);p.drawImage(m.images.arch,(width-w)/2,0,w,height);
 }
 writeFileSync(dir+'/'+label+'.jpg',canvas.toBuffer('image/jpeg',95));
 const err=gl.getError();
 console.log(id,label,m.phonePerf.triangles,m.phonePerf.draws,err);
 if(err)throw Error('GL '+err);
}
gl.close();
