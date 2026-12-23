// One repeating sheet encodes two slopes, aggregate brightness and
// roughness, all linear. Keep the texture object stable across renderers.
// A small deterministic tile covers offline play and corrupt deliveries.
function reliefSheet(seed){
 const random=rand(seed),w=64,data=new Uint8Array(w*w*4);
 for(let i=0;i<data.length;i+=4){
    data[i]=104+random()*48;
    data[i+1]=104+random()*48;
    data[i+2]=92+random()*80;
    data[i+3]=180+random()*42;
 }
 const tex=new THREE.DataTexture(data,w,w);
 tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.generateMipmaps=true;
 tex.anisotropy=4;tex.needsUpdate=true;
 return tex;
}
const groundSheet=reliefSheet(1209);
const barkColour=reliefSheet(472),barkNormal=reliefSheet(472);
barkColour.colorSpace=THREE.SRGBColorSpace;
function mapBark(data,width,height){
 const rgb=new Uint8Array(data.length),normal=new Uint8Array(data.length);
 for(let i=0;i<data.length;i+=4){
    const c=data[i+2]*.757+42,lichen=data[i+3]*.00296;
    rgb[i]=mix(c,161,lichen);rgb[i+1]=mix(.837*c+4,164,lichen);
    rgb[i+2]=mix(.718*c+7,134,lichen);rgb[i+3]=255;
    normal[i]=data[i];normal[i+1]=data[i+1];normal[i+2]=248;normal[i+3]=255;
 }
 barkColour.image={data:rgb,width,height};barkNormal.image={data:normal,width,height};
 barkColour.needsUpdate=barkNormal.needsUpdate=true;
}
mapBark(barkColour.image.data,64,64);
const treeSkin=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,map:barkColour,
    normalMap:barkNormal,normalScale:new THREE.Vector2(.826,.918),roughness:.917,shadowSide:THREE.DoubleSide});
const timberColour=reliefSheet(475),timberNormal=reliefSheet(475);
timberColour.colorSpace=THREE.SRGBColorSpace;
function mapTimber(data,width,height){
 const rgb=new Uint8Array(data.length),normal=new Uint8Array(data.length);
 for(let i=0;i<data.length;i+=4){
    const c=data[i+2]*.877+12,patina=data[i+3]/255;
    rgb[i]=c+16-11*patina;rgb[i+1]=c*.764+14*patina+2;
    rgb[i+2]=c*.594+27*patina;rgb[i+3]=255;
    normal[i]=data[i];normal[i+1]=data[i+1];normal[i+2]=251;normal[i+3]=255;
 }
 timberColour.image={data:rgb,width,height};timberNormal.image={data:normal,width,height};
 timberColour.needsUpdate=timberNormal.needsUpdate=true;
}
mapTimber(timberColour.image.data,64,64);
const boardFinish=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,map:timberColour,
   normalMap:timberNormal,normalScale:new THREE.Vector2(1.136,1.324),roughness:.796});
const repairs=reliefSheet(46);
repairs.image.data.fill(128);
const reliefLibrary={asphalt:groundSheet,repairs,bark:barkColour,timber:timberColour};
function installSurface(entry,bytes){
 const {id,width,height}=entry,tex=reliefLibrary[id];
 if(!tex?.isDataTexture||width<=0||height<=0||width>4096||height>4096||
    !(bytes instanceof Uint8Array)||bytes.length!==width*height*4)throw Error('Invalid relief map '+id);
 if(id==='docklight')finishQuays(bytes);
 if(id==='bark')mapBark(bytes,width,height);
 else if(id==='timber')mapTimber(bytes,width,height);
 else if(id==='curtain')fitCurtain(bytes,width,height);
 else if(wallFinishes.has(id))mapWall(id,bytes,width,height);
 else{
    tex.image={width,height,data:bytes};
    tex.needsUpdate=true;
 }
 if(!fleetInfo.surfaces.includes(id))fleetInfo.surfaces.push(id);
}
