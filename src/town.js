// Far streets visible through gaps in the lots. The ground and roofs use
// the same survey basis. The road labels and individual stones belong to
// the near curb layer and never have to repeat at a distance.
const townSheet=reliefLibrary.town=reliefSheet(51733);
townSheet.wrapS=townSheet.wrapT=THREE.ClampToEdgeWrapping;
townSheet.colorSpace=THREE.SRGBColorSpace;
townSheet.anisotropy=4;
for(let i=0;i<townSheet.image.data.length;i+=4){
 const data=townSheet.image.data,k=data[i]*.251+32;
 data.set([k+.5,k-1,k+2,255],i);
}
const townGrid=readHeights(BAYDATA.town.bed);
const districtSkin=softenDistant(new THREE.MeshBasicMaterial({map:townSheet,side:THREE.DoubleSide,vertexColors:true}));
const streetsBeyond=[];
function districtTexture(x,z,s){
 const [X,Z,k,w,h]=townGrid;
 const u=(x-X+.125*k)/(k*w),v=(z-Z+.125*k)/(k*h);
 return [u,v+s/(k*h),u+s/(k*w),v];
}
function surfaceBeyond(){
 contourHills(townGrid,districtSkin,streetsBeyond,'Outer city',64,64);
 for(const mesh of streetsBeyond)distantCity.add(mesh);
}
