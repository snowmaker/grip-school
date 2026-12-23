// Bring a brick course around a corner without scaling it to the face.
// A dedicated UV attribute can cross many repeats, independent of the
// non-repeating signage atlas. One batch per local material and block.
const wallFinishes=new Map();
function mapWall(type,data,width,height){
 const {map,normal}=wallFinishes.get(type);
 const rgb=new Uint8ClampedArray(data.length),bump=new Uint8ClampedArray(data.length);
 const brick=type==='redbrick',blocks=type==='ashlar';
 for(let i=0;i<data.length;i+=4){
    const x=data[i]-127.5,y=data[i+1]-127.5;
    const wet=data[i+3]/255,L=data[i+2];
    const c=brick?L*1.145:blocks?L*1.058:L*1.045;
    rgb[i]=mix(c,brick?213:195,wet);
    rgb[i+1]=mix(c*(brick?.739:1),brick?211:181,wet);
    rgb[i+2]=mix(c*(brick?.588:blocks?.97:.995),brick?203:160,wet);rgb[i+3]=255;
    bump[i]=data[i];bump[i+1]=data[i+1];bump[i+2]=127.5+Math.sqrt(Math.max(0,16256.25-x*x-y*y));bump[i+3]=255;
 }
 map.image={data:new Uint8Array(rgb.buffer),width,height};
 normal.image={data:new Uint8Array(bump.buffer),width,height};
 map.needsUpdate=normal.needsUpdate=true;
}
for(const [type,w,h,amplitude,roughness]of [
 ['redbrick',3.52,3.2,.95,.865],['ashlar',3.52,3.2,.86,.832],
 ['concrete',4.65,3.84,1.185,.88],['plaster',2.56,2.56,1.11,.925],['siding',3.584,2.86,1.04,.695]
]){
 const map=reliefSheet(713),normal=reliefSheet(814);
 map.colorSpace=THREE.SRGBColorSpace;
 const material=new THREE.MeshStandardMaterial({map,normalMap:normal,roughness,
    normalScale:new THREE.Vector2(amplitude,amplitude),vertexColors:true,side:THREE.DoubleSide,shadowSide:THREE.DoubleSide});
 material.name='Facade '+type;
 wallFinishes.set(type,{material,map,normal,w,h});
 reliefLibrary[type]=map;
 const fallback=map.image.data;
 for(let i=0;i<fallback.length;i+=4){
    fallback[i+2]=Math.min(250,170+(fallback[i+2]>>1));fallback[i+3]=0;
 }
 mapWall(type,fallback,64,64);
}
class Cladding extends Batch {
 geometry(){
   const g=super.geometry();
   g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));
   return g;
 }
}
const materialsByFamily={masonry:'redbrick',stucco:'plaster',limestone:'ashlar',clapboard:'siding'};
function wallLayer(batch,kind){
 const layers=batch.facades??=new Map();
 if(!layers.has(kind))layers.set(kind,new Cladding());
 return layers.get(kind);
}
function wallFace(f,u,y,z,width,height,paint,key='stucco',shadeCorners=null){
 const type=materialsByFamily[key];
 if(!type)return f.face(u,y,z,width,height,paint,key,shadeCorners);
 const {w,h}=wallFinishes.get(type);
 const b=wallLayer(f.b,type);
 const frontLeft=f.at(u-width*.5,y-height*.5,z),frontRight=f.at(u+width*.5,y-height*.5,z);
 const hash=(frontLeft[0]*f.rx+frontLeft[2]*f.rz)/w;
 const x=hash-Math.floor(hash),base=frontLeft[1]/h,v=base-Math.floor(base);
 const uv=[x,v,x+width/w,v+height/h];
 const col=type==='redbrick'?blend(paint,'#f6d3b6',.58):shade(paint,type==='siding'?1.041:1.007);
 b.quad(frontLeft,frontRight,f.at(u+width*.5,y+height*.5,z),f.at(u-width*.5,y+height*.5,z),
    col,uv,shadeCorners,[-f.rz,0,f.rx]);
}
function supportStone(f,x,front,back,base,top,paint){
 const b=wallLayer(f.b,'plaster');
 const side=Math.sign(x);
 const u=side>0?front:back,v=side>0?back:front,light=.59+.337*(top-base);
 
 b.quad(f.at(x,base,u),f.at(x,base,v),f.at(x,top,v),f.at(x,top,u),paint,
    [-u*side/2.56,base/2.56,-v*side/2.56,top/2.56],[.59,.59,light,light],[side*f.rx,0,side*f.rz]);
}
function mountWalls(batch){
 for(const [key,b]of batch.facades||[]){
    const layer=wallFinishes.get(key);
    sector(b,city,169,layer.material,true,true);
 }
}
