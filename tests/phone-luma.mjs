import {createCanvas,loadImage} from '@napi-rs/canvas';
import {strict as assert} from 'node:assert';
// Restrict the check to the glass so an intact HUD cannot hide a
// cleared WebGL drawing surface in a screenshot.
export async function streetSample(file,viewport){
 const img=typeof file==='string'?await loadImage(file):file,w=img.width,h=img.height;
 if(viewport)assert(Math.abs(viewport[0]-w)<=1&&Math.abs(viewport[1]-h)<=1);
 const c=createCanvas(52,44).getContext('2d');
 c.drawImage(img,.33*w,.34*h,.34*w,.215*h,0,0,52,44);
 const pixels=c.getImageData(0,0,52,44).data;
 let dark=0,sum=0,sq=0,n=0;
 for(let j=0;j<pixels.length;j+=4){
    const y=.299*pixels[j]+.587*pixels[j+1]+.114*pixels[j+2];
    sum+=y;sq+=y*y;n++;if(y<10)dark++;
 }
 const brightness=Math.round(sum/n),contrast=Math.round(Math.sqrt(Math.max(0,sq/n-(sum/n)**2)));
 assert(brightness>25&&contrast>7&&dark/n<.58,file+' blank street');
 return {brightness,contrast};
}
