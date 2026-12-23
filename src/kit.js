// Small reusable static geometry kit. One draw per material and visible street section.
// Pictures are painted straight onto a canvas atlas on startup, including their padding.
const PI=Math.PI,TAU=2*PI;
function choose(r,options){return options[Math.floor(r()*options.length)]}
function rngRange(r,lo,hi){return lo+r()*(hi-lo)}
function traceLine(ctx,col,x,y,x1,y1,w=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x1,y1);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();}
function fillRect(g,col,x,y,w,h){g.fillStyle=col;g.fillRect(x,y,w,h);}
function fade(g,x1,y1,x2,y2,...cols){let a=g.createLinearGradient(x1,y1,x2,y2); cols.forEach((v,i)=>a.addColorStop(i/(cols.length-1),v));return a;}
function ink(g,col,text,x,y,size,maxW,style='bold',family='sans-serif',align='center'){
 g.fillStyle=col;g.font=style+' '+size+'px '+family;g.textAlign=align;g.textBaseline='middle';g.fillText(text,x,y,maxW);
}
function noiseInk(g,w,h,r,alpha=.09,amount=.045){
 for(let i=0;i<w*h*amount;i++) {
    g.globalAlpha=alpha*r();g.fillStyle=r()<.5?'#301e23':'#fffadc';
    g.fillRect(r()*w,r()*h,1+2*r(),1+2*r());
 }
 g.globalAlpha=1;
}
function outline(g,col,x,y,w,h,line=1){g.lineWidth=line;g.strokeStyle=col;g.strokeRect(x,y,w,h)}
class Atlas {
 constructor(w=2048,h=2048,unit=128){
    this.w=w;this.h=h;this.unit=unit;
    const canvas=this.canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    this.ctx=canvas.getContext('2d',{alpha:false});this.ctx.fillStyle='#fbfcfa';this.ctx.fillRect(0,0,w,h);
    this.boxes={};this.cells=new Uint8Array((w/unit)*(h/unit));
    this.map=new THREE.CanvasTexture(canvas);
    this.map.colorSpace=THREE.SRGBColorSpace;this.map.anisotropy=4;
    this.add('blank',1,1,(g,w,h)=>fillRect(g,'white',0,0,w,h));
 }
 add(key,W,H,paint){
    const cols=this.w/this.unit;
    let i=0;
    outer:for(i=0;i<this.cells.length;i++){
       if(i%cols+W>cols||i+cols*(H-1)+W>this.cells.length)continue;
       for(let j=0;j<H;j++)for(let k=0;k<W;k++)if(this.cells[i+j*cols+k])continue outer;
       break;
    }
    if(i===this.cells.length)throw Error('Full atlas at '+key);
    for(let j=0;j<H;j++)for(let k=0;k<W;k++)this.cells[i+j*cols+k]=1;
    const x=(i%cols)*this.unit,y=Math.floor(i/cols)*this.unit,w=W*this.unit,h=H*this.unit;
    const pad=5;
    const g=this.ctx;
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
    g.translate(x+pad,y+pad);g.scale((w-2*pad)/w,(h-2*pad)/h);
    paint(g,w,h);g.restore();
    // Replicate the borders so mipmaps don't pull in bright colours from adjacent signs.
    const c=this.canvas;
    g.drawImage(c,x+pad,y+pad,w-2*pad,1,x+pad,y,w-2*pad,pad);
    g.drawImage(c,x+pad,y+h-pad-1,w-2*pad,1,x+pad,y+h-pad,w-2*pad,pad);
    g.drawImage(c,x+pad,y,1,h,x,y,pad,h);
    g.drawImage(c,x+w-pad-1,y,1,h,x+w-pad,y,pad,h);
    this.boxes[key]=[(x+pad+.5)/this.w,1-(y+h-pad-.5)/this.h,(x+w-pad-.5)/this.w,1-(y+pad+.5)/this.h];
    this.map.needsUpdate=true;
    return key;
 }
}
const ART=typeof pocketSheet==='function'?pocketSheet(Atlas):new Atlas(2048,3072);
const worldMaterial=new THREE.MeshLambertMaterial({vertexColors:true,map:ART.map,side:THREE.DoubleSide});
worldMaterial.shadowSide=THREE.DoubleSide;
const baseColor=new THREE.Color(),colorCache=new Map();
function color3(code){
 if(typeof code!=='string'&&typeof code!=='number')return code;
 if(!colorCache.has(code)){
   baseColor.set(code);colorCache.set(code,[baseColor.r,baseColor.g,baseColor.b]);
 }
 return colorCache.get(code);
}
function shade(code,mul=1){
 const c=color3(code);
 return [c[0]*mul,c[1]*mul,c[2]*mul];
}
function blend(a,b,t){a=color3(a);b=color3(b);return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];}
function faceNormal(a,b,c){
 const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
 const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u,k=1/(Math.hypot(nx,ny,nz)||1);
 return [nx*k,ny*k,nz*k];
}
const WHITE='#ffffff';
const UP=[0,1,0];
// All static sector data has a plain float3 position attribute. Compute
// its bounds in two linear traversals, reusing the same box for frustum
// tests. Dynamic parts keep their original Three.js update behaviour.
function measureBatch(g){
 const p=g.attributes.position.array;
 let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
 for(let j=0;j<p.length;j+=3){
    const x=p[j],y=p[j+1],z=p[j+2];
    x0=Math.min(x0,x);y0=Math.min(y0,y);z0=Math.min(z0,z);
    x1=Math.max(x1,x);y1=Math.max(y1,y);z1=Math.max(z1,z);
 }
 const box=new THREE.Box3(new THREE.Vector3(x0,y0,z0),new THREE.Vector3(x1,y1,z1));
 const centre=box.getCenter(new THREE.Vector3());
 let r2=0;
 for(let j=0;j<p.length;j+=3){
    const x=centre.x-p[j],y=centre.y-p[j+1],z=centre.z-p[j+2];
    r2=Math.max(r2,x*x+y*y+z*z);
 }
 g.boundingSphere=new THREE.Sphere(centre,Math.sqrt(r2));
 return box;
}
class Batch {
 constructor(atlas=ART){
   this.a=atlas;this.i=[];this.count=0;this.capacity=0;
   this.xyz=this.norm=this.rgb=this.tex=this.bounds=null;
   this.positions=this.normals=this.colors=this.texels=null;
 }
 // Store the surveyed doubles until all shared seams and normals have
 // been edited. Only the final GPU buffer reduces them to float precision.
 reserve(){
   const n=this.capacity=this.capacity?this.capacity*2:128;
   const grow=(a,k)=>{
      const b=new Float64Array(n*k);
      if(a)b.set(a);
      return b;
   };
   this.xyz=grow(this.xyz,3);this.norm=grow(this.norm,3);
   this.rgb=grow(this.rgb,3);this.tex=grow(this.tex,2);
 }
 // Editing an already drawn vertex is used for bark, street repairs and
 // soft normals. Avoid allocating a view during every quad insertion.
 get p(){
   const n=this.count*3;
   if(this.positions?.length!==n)this.positions=n?this.xyz.subarray(0,n):[];
   return this.positions;
 }
 get c(){
   const n=this.count*3;
   if(this.colors?.length!==n)this.colors=n?this.rgb.subarray(0,n):[];
   return this.colors;
 }
 get u(){
   const n=this.count*2;
   if(this.texels?.length!==n)this.texels=n?this.tex.subarray(0,n):[];
   return this.texels;
 }
 get n(){
   const n=this.count*3;
   if(this.normals?.length!==n)this.normals=n?this.norm.subarray(0,n):[];
   return this.normals;
 }
 vertex(p,n,c,u,v,light=1){
   if(this.count>=this.capacity)this.reserve();
   const i=this.count++,k=i*3,t=i*2;
   const P=this.xyz,N=this.norm,C=this.rgb,U=this.tex;
   P[k]=p[0];P[k+1]=p[1];P[k+2]=p[2];
   N[k]=n[0];N[k+1]=n[1];N[k+2]=n[2];
   C[k]=c[0]*light;C[k+1]=c[1]*light;C[k+2]=c[2]*light;
   U[t]=u;U[t+1]=v;
 }
 quad(a,b,c,d,col=WHITE,tile='blank',sh=null,n=null){
   const i=this.count,k=color3(col);
   const uv=tile==='blank'?[.025,.975,.025,.975]:(typeof tile==='string'?this.a.boxes[tile]:tile);
   if(!uv)throw Error('Missing atlas cell '+tile);
   n=n||faceNormal(a,b,c);
   this.vertex(a,n,k,uv[0],uv[1],sh?sh[0]:1);
   this.vertex(b,n,k,uv[2],uv[1],sh?sh[1]:1);
   this.vertex(c,n,k,uv[2],uv[3],sh?sh[2]:1);
   this.vertex(d,n,k,uv[0],uv[3],sh?sh[3]:1);
   this.i.push(i,i+1,i+2,i,i+2,i+3);
 }
 tri(a,b,c,col=WHITE,sh=null,n=null){
   const i=this.count,k=color3(col);n=n||faceNormal(a,b,c);
   this.vertex(a,n,k,.025,.975,sh?sh[0]:1);
   this.vertex(b,n,k,.025,.975,sh?sh[1]:1);
   this.vertex(c,n,k,.025,.975,sh?sh[2]:1);this.i.push(i,i+1,i+2);
 }
 roof(xz,y,col){
   const pts=xz.map(([x,z])=>new THREE.Vector2(x,z));
   const tris=THREE.ShapeUtils.triangulateShape(pts,[]);
   const point=i=>[pts[i].x,y,pts[i].y];
   for(const [a,b,c]of tris)this.tri(point(a),point(c),point(b),col,null,UP);
 }
 // Cylinder or tapered rod between any two world points.
 rod(a,b,r,col,n=6,r2=r,caps=false){
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],len=Math.hypot(x,y,z)||1,h=Math.hypot(x,z);
   const ax=h?-z/h:1,az=h?x/h:0,bx=y*az/len,by=(z*ax-x*az)/len,bz=-y*ax/len;
   let lastA,lastB;
   for(let j=0;j<=n;j++){
     const co=Math.cos(TAU*j/n),si=Math.sin(TAU*j/n),u=ax*co+bx*si,v=by*si,w=az*co+bz*si;
     const pa=[a[0]+u*r,a[1]+v*r,a[2]+w*r],pb=[b[0]+u*r2,b[1]+v*r2,b[2]+w*r2];
     if(j){
       this.quad(lastA,pa,pb,lastB,col);
       if(caps){this.tri(lastB,pb,b,col);this.tri(a,pa,lastA,col);}
     }
     lastA=pa;lastB=pb;
   }
 }
 geometry(){
    const g=new THREE.BufferGeometry(),points=this.count;
    const modern=typeof renderer!=='undefined'&&renderer.isWebGPURenderer;
    const C=this.rgb,N=this.norm,U=this.tex;
    const uv=new Uint16Array(2*points);
    for(let j=0;j<uv.length;j++)uv[j]=Math.round(clamp(U[j])*65535);
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    if(modern){
       // WebGPU vertex buffer strides must be multiples of four. RGB
       // can exceed one in sunlit areas. Preserve these highlights.
       const xyz=new Int8Array(points*4);
       for(let j=0,k=0;k<xyz.length;j+=3,k+=4){
          xyz[k]=Math.round(clamp(N[j],-1,1)*127);
          xyz[k+1]=Math.round(clamp(N[j+1],-1,1)*127);
          xyz[k+2]=Math.round(clamp(N[j+2],-1,1)*127);
       }
       g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
       g.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(xyz,4),3,0,true));
    }else{
       const co=new Uint16Array(3*points),n=new Int8Array(3*points);
       const half=THREE.DataUtils.toHalfFloat;
       for(let j=0;j<n.length;j++){
          co[j]=half(C[j]);
          n[j]=Math.round(clamp(N[j],-1,1)*127);
       }
       g.setAttribute('color',new THREE.Float16BufferAttribute(co,3));
       g.setAttribute('normal',new THREE.BufferAttribute(n,3,true));
    }
    g.setAttribute('uv',new THREE.BufferAttribute(uv,2,true));
    if(points<65535)g.setIndex(new THREE.Uint16BufferAttribute(this.i,1));
    else g.setIndex(this.i);
    this.bounds=measureBatch(g);return g;
 }
 mesh(parent,mat=worldMaterial,cast=true,receive=true){
    if(!this.i.length)return null;
    const mesh=new THREE.Mesh(this.geometry(),mat);mesh.castShadow=cast;mesh.receiveShadow=receive;
    if(parent)parent.add(mesh);
    return mesh;
 }
}
// A small local coordinate frame. Positive Z faces the street, X grows right as seen from there.
class Frame {
 constructor(batch,pos,rx=1,rz=0){this.b=batch;this.origin=pos;this.rx=rx;this.rz=rz;}
 at(x=0,y=0,z=0){return [this.origin[0]+this.rx*x-this.rz*z,this.origin[1]+y,this.origin[2]+this.rz*x+this.rx*z];}
 child(x,y,z,th=0){
   const c=Math.cos(th),s=Math.sin(th);
   return new Frame(this.b,this.at(x,y,z),this.rx*c+this.rz*s,this.rz*c-this.rx*s);
 }
 face(x,y,z,w,h,col=WHITE,tile='blank',sh=null){
   const lx=x-w*.5,hx=x+w*.5,ly=y-h*.5,hy=y+h*.5;
   this.b.quad(this.at(lx,ly,z),this.at(hx,ly,z),this.at(hx,hy,z),this.at(lx,hy,z),col,tile,sh);
 }
 top(x,y,z,w,d,col=WHITE,tile='blank',sh=null){
   const a=x-w*.5,b=x+w*.5,c=z-d*.5,e=z+d*.5;
   this.b.quad(this.at(a,y,e),this.at(b,y,e),this.at(b,y,c),this.at(a,y,c),col,tile,sh,UP);
 }
 box(x,y,z,w,h,d,col,tile='blank',closed=true){
   const l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2,j=z-d/2,f=z+d/2;
   const a=this.at(l,b,f),p=this.at(r,b,f),c=this.at(r,t,f),e=this.at(l,t,f),o=this.at(l,b,j),m=this.at(r,b,j),g=this.at(r,t,j),k=this.at(l,t,j);
   const batch=this.b;
   const wrap=batch.a.wrapWood&&typeof tile==='string'&&tile.startsWith('wood');
   const side=wrap?'wood2':'blank',end=wrap?tile:'blank',cover=wrap&&d>w?'wood0':side;
   batch.quad(a,p,c,e,col,tile);batch.quad(e,c,g,k,col,cover,null,UP);
   batch.quad(p,m,g,c,col,side);batch.quad(o,a,e,k,col,side);
   if(closed){batch.quad(m,o,k,g,col,end);batch.quad(o,m,p,a,col,cover);}
 }
 rod(a,b,r,col,n=6,r2=r,caps=false){this.b.rod(this.at(...a),this.at(...b),r,col,n,r2,caps);}
}
function routeFrame(b,s,o=0,h=0,rotation=0){
 const th=P(s).th+rotation;
 return new Frame(b,offsetPoint(s,o,h),Math.cos(th),-Math.sin(th));
}
const city=new THREE.Group();scene.add(city);
const sectors=[];
function sector(batch,parent,dist=450,mat=worldMaterial,cast=true,receive=true,prop=null){
 const mesh=batch.mesh(parent,mat,cast,receive);
 if(!mesh)return;
 if(prop)mesh.userData.prop=prop;
 // Sector vertices already use absolute survey coordinates. Their matrix is
 // identity for life. Animated turntables and rolling stock use separate roots.
 mesh.matrixAutoUpdate=false;mesh.matrixWorldAutoUpdate=false;
 mesh.geometry.boundingBox=batch.bounds;
 const {center,radius}=mesh.geometry.boundingSphere;
 sectors.push({mesh,x:center.x,z:center.z,r2:(Math.min(160,radius)+dist)**2});return mesh;
}
const cityView=new THREE.Frustum(),clipView=new THREE.Matrix4();
function cullCity(pos,eye=null,shadow=null,fog=false,highView=false){
 if(eye){
    cityView.setFromProjectionMatrix(clipView.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse),eye.coordinateSystem);
    if(fog){
       // The fog shader has reached its final colour by 189 m of view
       // depth. Leave the camera projection unchanged for the cloud dome.
       const e=eye.matrixWorldInverse.elements;
       cityView.planes[4].setComponents(e[2],e[6],e[10],e[14]+189);
    }
 }
 for(const {mesh,x,z,r2}of sectors){
    const extended=highView&&mesh.userData.photoRadius;
    const near=!mesh.userData.inactive&&(x-pos.x)**2+(z-pos.z)**2<(extended?extended*extended:r2);
    const box=mesh.geometry.boundingBox;
    mesh.visible=near&&(!eye||cityView.intersectsBox(box)||
       (mesh.castShadow&&(!shadow||shadow.intersectsBox(box))));
 }
 return cityView;
}
