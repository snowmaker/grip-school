// Pairs of unaltered driving screenshots for the lesson review.
// Use source width and keep text large enough on a narrow chat attachment.
import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas';
import {writeFileSync} from 'node:fs';
const [set='76a',dest=set]=process.argv.slice(2);
const root='shots/'+set+'/',out='shots/'+dest+'/';
GlobalFonts.registerFromPath('data/sign.woff2','Hyde Slab');
const rows=set.startsWith('80')?[
 ['beach',
    ['beach-brake','4','Hyde & Beach','Slowing off the rope','41 m ahead'],
    ['beach-landing','4','The turntable','Stopped on the table','0.0 mph']],
 ['sand',
    ['sand-call','5','Hyde Street','Press X before braking','25 m ahead'],
    ['sand-grade','5','Broadway','Sanded rails at the stop','0.0 mph']]
]:[
 ['ellis-powell',
    ['ellis-zone','1','Ellis Street','Stopping zone','±3.7 m'],
    ['loose-climb','2','Powell Street','A loose grip on the climb','17% uphill']],
 ['mason-taylor',
    ['mason-drive','3','Jackson & Mason','The stop sign over the dip','40 m ahead'],
    ['taylor-arrival','3','Taylor Street','The last stop','0.0 mph']],
 ['hyde-beach',
    ['descent','4','Hyde Street','The rope holds the car back','21% downhill'],
    ['beach-clear','4','Beach Street','Clear to the turntable','Jaws open']]
];
for(const [key,one,two]of rows){
   const plates=await Promise.all([one,two].map(([name])=>loadImage(root+name+'.jpg')));
   const W=plates[0].width,H=plates[0].height,scale=W/1180;
   const pad=Math.round(18*scale),bar=Math.round(84*scale);
   const canvas=createCanvas(W+2*pad,H*2+bar*2+pad*2);
   const c=canvas.getContext('2d');
   c.fillStyle='#102622';c.fillRect(0,0,canvas.width,canvas.height);
   [one,two].forEach(([,n,street,caption,fact],i)=>{
      const top=i*(H+bar+pad);
      c.drawImage(plates[i],pad,top+bar,W,H);
      c.save();c.translate(pad,top);c.scale(scale,scale);
      c.lineWidth=1.5;c.strokeStyle='#d8b170';c.fillStyle='#872a20';
      c.beginPath();c.arc(31,43,23,0,Math.PI*2);c.fill();c.stroke();
      c.fillStyle='#f8e8cc';c.textBaseline='middle';c.textAlign='center';c.font='29px "Hyde Slab", serif';
      c.fillText(n,31,44);
      c.textAlign='left';c.font='31px "Hyde Slab", serif';
      c.fillText(street.toUpperCase(),77,43,338);
      c.fillStyle='#dfb978';
      c.fillRect(439,28,1,31);
      c.fillStyle='#f7efd9';c.font='italic 28px serif';c.fillText(caption,470,43,439);
      c.textAlign='right';c.font='bold 21px sans-serif';c.fillStyle='#e9c482';
      c.fillText(fact.toUpperCase(),1167,44,230);
      c.restore();
   });
   writeFileSync(out+key+'.jpg',canvas.toBuffer('image/jpeg',95));
}
