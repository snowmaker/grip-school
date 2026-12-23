// Downsample the in-engine title views and fixed window trim exactly once.
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {mkdirSync,writeFileSync} from 'node:fs';
mkdirSync('data/mobile',{recursive:true});
for(const [key,width,q] of [['hill',1024,83],['wide',1536,81],['arch',1512,83],['bay',1968,86]]) {
 const photo=await loadImage('work/mobile/plates/'+key+'.png');
 const dest=createCanvas(width,Math.round(width*photo.height/photo.width)),ctx=dest.getContext('2d');
 ctx.imageSmoothingQuality='high';
 ctx.drawImage(photo,0,0,dest.width,dest.height);
 const bytes=dest.toBuffer('image/webp',q);
 writeFileSync('data/mobile/'+key+'.webp',bytes);
 console.log(key,dest.width,dest.height,bytes.length);
}
