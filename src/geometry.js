// HELPERS
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
function rand(seed){let x=seed|0||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return((x>>>0)%100000)/100000;};}
const R = rand(9157);
function ribbon(sA,sB,off0,off1,dy,mat,step=2){
  const pts=[],idx=[],uv=[]; let k=0;
  for(let s=sA;s<=sB+0.001;s+=step){const p=P(s),rx=Math.cos(p.th),rz=-Math.sin(p.th);
    pts.push(p.x+rx*off0,p.y+dy,p.z+rz*off0, p.x+rx*off1,p.y+dy,p.z+rz*off1); uv.push(0,s/8,1,s/8);
    if(k>0){const a=(k-1)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);} k++;}
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat); m.receiveShadow=true; return m;
}
function placeOnPath(obj,s,off,dy=0,yawExtra=0){const p=P(s);obj.position.set(p.x+Math.cos(p.th)*off,p.y+dy,p.z-Math.sin(p.th)*off);obj.rotation.set(0,p.th+yawExtra,0);return obj;}

