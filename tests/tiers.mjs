// Reconstruct the axes from the painted faces in the real mounted map
// geometry. Check each portion of a multi-tile wall, including the final
// partial columns and floors at the corner of a property.
import {stage} from './stage.mjs';
import {strict as assert} from 'node:assert';
const {blockLots,districtGrid,lotEdge,ART,sectors,worldMaterial}=stage('districtGrid,lotEdge,worldMaterial');
const coords=Array.from({length:6},(_,k)=>ART.boxes['far'+k]);
assert(coords.every(t=>t?.length===4));
const classes=new Array(6).fill(0);
const sizes=[Infinity,0];
let flats=0,matches=0,panels=0,used=0,floorCount=0,compressed=0;
for(const lot of blockLots){
 if([288388246,262741028,262741037].includes(lot.id)||lot.h<4)continue;
 const base=Math.min(4.25,lot.h*.46,lot.h-2.45);
 const height=lot.h-base;
 const {n,rise}=districtGrid(lot,12,base);
 if(lot.floorN>1&&height/(lot.floorN-1)>=2.39&&height/(lot.floorN-1)<=4.65){
    assert.equal(n,lot.floorN-1);
    matches++;
 }
 assert(n>=1&&Math.abs(n*rise-height)<.000001);
 if(height>2.45)assert(rise>=2.38&&rise<4.87,'storey '+rise+' m');
 const old=height/(4*Math.max(1,Math.round((lot.floorN-1)/4)));
 if(old<2.32)compressed++;
 flats++;
}
for(const {mesh}of sectors){
   if(mesh.material!==worldMaterial||mesh.userData.photoRadius!==2770)continue;
   const {position:p,uv}=mesh.geometry.attributes;
   const index=mesh.geometry.index;
   for(let k=0;k<index.count;k+=3){
      const a=index.getX(k),b=index.getX(k+1),c=index.getX(k+2);
      const u=uv.getX(a),v=uv.getY(a);
      const code=coords.findIndex(t=>u>=t[0]-.00001&&u<=t[2]+.00001&&v>=t[1]-.00001&&v<=t[3]+.00001);
      if(code<0)continue;
      const [L,B,R,T]=coords[code];
      if(Math.abs(uv.getX(c)-uv.getX(b))>.00001)continue;
      classes[code]++;panels++;
      const count=(uv.getY(c)-v)*4/(T-B);
      const width=(uv.getX(b)-u)*4/(R-L);
      assert(count>.98&&width>.98&&count<4.012&&width<4.012);
      assert(Math.abs(count-Math.round(count))<.002&&Math.abs(width-Math.round(width))<.002);
      assert(uv.getX(c)<=R+.00001&&uv.getY(c)<=T+.00001);
      if(Math.round(width)<4||Math.round(count)<4)used++;
      const H=(p.getY(c)-p.getY(b))/Math.round(count);
      if(H<2.39)assert(H>1.965&&Math.round(count)===1,'vertical compression: '+H);
      else{
         sizes[0]=Math.min(sizes[0],H);
         sizes[1]=Math.max(sizes[1],H);
      }
      floorCount+=Math.round(count)*Math.round(width);
   }
}
console.log(flats,'mapped lots,',matches,'usable reported counts retained,',compressed,'lots affected by vertical compression in previous atlas');
console.log(classes,'panels per style,',used,'cropped parts in',panels,'panels,',floorCount,'openings. Heights',sizes.map(s=>s.toFixed(2)));
assert(matches>1100&&Math.min(...classes)>70&&used>4000&&panels>16000&&sizes[1]<4.87);
