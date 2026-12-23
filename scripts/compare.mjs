// Present two original captures at a common scale for the progress notes.
import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas';
import {writeFileSync} from 'node:fs';
const [before,after,file,caption='Car 27',label='Current build']=process.argv.slice(2);
if(!file)throw Error('Use node scripts/compare.mjs first.jpg second.jpg pair.jpg [subject] [edition]');
const sources=await Promise.all([before,after].map(f=>loadImage(f)));
const w=Math.min(1440,...sources.map(i=>i.width)),h=Math.round(w*9/16),gap=Math.round(w*.008);
const c=createCanvas(2*w+gap,h+Math.round(.055*w)),g=c.getContext('2d');
g.fillStyle='#0d2628';g.fillRect(0,0,c.width,c.height);
const labels=['First edition',label];
for(const [i,pic] of sources.entries()){
 const x=i*(w+gap);
 g.drawImage(pic,x,0,w,h);
 g.fillStyle='#e7bb72';g.font='bold '+Math.round(.018*w)+'px sans-serif';g.textBaseline='middle';
 g.fillText(labels[i].toUpperCase(),x+.02*w,h+.027*w);
 g.fillStyle='#f5e7cc';g.textAlign='right';
 g.font='italic '+Math.round(.021*w)+'px serif';g.fillText(caption,x+w-.02*w,h+.027*w);g.textAlign='left';
}
writeFileSync(file,c.toBuffer('image/jpeg',95));
