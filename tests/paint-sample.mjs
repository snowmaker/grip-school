// Averages can hide opposing colour casts. Measure warm pixels in each
// projected body box and check the hue of blue and green paint separately.
import {createCanvas,loadImage} from '@napi-rs/canvas';
const color=([r,g,b])=>{
 const max=Math.max(r,g,b),min=Math.min(r,g,b),c=max-min;
 const hue=c?((max===r?(g-b)/c:max===g?(b-r)/c+2:(r-g)/c+4)*60+360)%360:0;
 return {r,g,b,c,hue};
};
const delta=(a,b)=>Math.abs((540+a-b)%360-180);
export async function measurePaint(buffer,cars,visibleOnly=false){
 const image=await loadImage(buffer),g=createCanvas(image.width,image.height).getContext('2d');
 g.drawImage(image,0,0);
 const out=[];
 for(const car of cars){
    if(car.distance<80)continue;
    const paint=color(Buffer.from(car.paint.slice(1),'hex'));
    if(paint.c>32&&delta(paint.hue,20)<52)continue; // Actual red and yellow vehicles
    const [a,b,c,d]=car.box,w=c-a,h=d-b;
    // Use the middle of the screen-facing outline. Avoid the pavement
    // at tyre level but keep both sides and the roof where the bug shows.
    const x=Math.round(a+.09*w),y=Math.round(b+.09*h);
    const width=Math.round(w*.82),height=Math.round(h*.73);
    if(width<4||height<4||x<0||y<0||x+width>image.width||y+height>image.height)continue;
    // On Hyde the nearer vans can cover almost all of a parked car.
    // Also sample the exposed part of each silhouette. Vehicles level
    // with the seat can straddle the lens and project behind the viewer.
    const near=visibleOnly?cars.filter(o=>o.distance>15&&o.distance<car.distance):null;
    const pixels=g.getImageData(x,y,width,height).data;
    let warm=0,cool=0,n=0,r=0,green=0,blue=0;
    for(let i=0;i<pixels.length;i+=4){
       if(near){
          const u=x+(i/4%width)+.5,v=y+Math.floor(i/4/width)+.5;
          if(near.some(({box:[l,t,r,b]})=>u>l&&u<r&&v>t&&v<b))continue;
       }
       const p=color(pixels.subarray(i,i+3));
       if(p.c>=20&&delta(p.hue,13)<36&&p.r>p.b+16)warm++;
       if(p.c>=8&&delta(p.hue,paint.hue)<64)cool++;
       r+=p.r;green+=p.g;blue+=p.b;n++;
    }
    if(n<7)continue;
    const mean=color([r/n,green/n,blue/n]);
    const round=Math.round;
    out.push({id:car.id,paint:car.paint,d:round(car.distance),samples:n,
      chip:round(paint.hue),hue:round(mean.hue),difference:round(delta(paint.hue,mean.hue)),chroma:round(mean.c),
      warmPixels:warm,matchingPixels:cool,warm:+(warm/n).toFixed(3),matching:+(cool/n).toFixed(3),tint:round(mean.r-mean.b)});
 }
 return out.sort((a,b)=>a.d-b.d);
}

// Near-white paint has no stable hue. Include it in warm-pixel coverage,
// but only compare the angle of saturated green, blue and slate finishes.
export function paintStats(samples){
 const cool=samples.filter(row=>row.chip>=150&&row.chip<=230);
 // Report both pixel coverage and per-car values. Nine pixels of paint
 // behind a van have very different uncertainty from a whole visible body.
 const sum=(rows,select)=>rows.reduce((total,row)=>total+select(row),0);
 const round=v=>Math.round(1000*v)/1000;
 const mean=(rows,key)=>round(sum(rows,p=>p[key])/rows.length);
 const pixels=sum(samples,r=>r.samples),tintedPixels=sum(cool,r=>r.samples);
 return {bodies:samples.length,tinted:cool.length,far:cool.filter(row=>row.d>=125).length,pixels,tintedPixels,
   warm:round(sum(samples,r=>r.warmPixels)/pixels),
   hueError:round(sum(cool,r=>r.difference*r.samples)/tintedPixels),
   matching:round(sum(cool,r=>r.matchingPixels)/tintedPixels),
   perCar:{warm:mean(samples,'warm'),hueError:mean(cool,'difference'),matching:mean(cool,'matching')}};
}
