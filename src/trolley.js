// Cross-street trolley pairs are barely half a pixel thick in the cab. Use
// a view-normal ribbon and integrate the round wire over a soft pixel. The
// area under the profile falls with distance, avoiding either broken dashes
// or a constant, screen-sized black line across the whole skyline.
const trolleyBays=[];
function wireMaterial(){
 const size=128,bytes=new Uint8Array(4*size*size);
 for(let row=0;row<size;row++){
   const part=row/size,r=part/(1-part);
   for(let x=0;x<size;x++){
      const d=(x/(size-1)*2-1)*(r+1);
      const dist=Math.abs(2*x-size+1)*(r+1)/(size-1);
      const ink=smooth((r-dist+1)*.5)-smooth((-r-dist+1)*.5);
      const k=4*(row*size+x),shine=14*smooth((d+1)/(r+.35));
      bytes[k]=8+shine;bytes[k+1]=7+shine*.938;bytes[k+2]=6+shine*.83;
      bytes[k+3]=Math.round(255*ink);
   }
 }
 const tex=new THREE.DataTexture(bytes,size,size);
 tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.needsUpdate=true;
 const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide,depthWrite:false});
 mat.forceSinglePass=true;
 return mat;
}
const wireSkin=wireMaterial();
function overhead(s,b){
 const f=routeFrame(b,s),brackets=routeFrame(fixtures(s).post,s);
 const split=s===ST.Broadway;
 const near=split?4.657:6.69,far=split?-10.69:-6.69,centre=(near+far)*.5,side=(near-far)*.5;
 const points=[],index=[],box=new THREE.Box3();
 function span(a,c,r,sag,n){
    const base=points.length;
    for(let j=0;j<=n;j++){
       const t=j/n;
       const v=new THREE.Vector3(mix(a[0],c[0],t),mix(a[1],c[1],t)-sag*4*t*(1-t),mix(a[2],c[2],t));
       const axis=new THREE.Vector3(c[0]-a[0],c[1]-a[1]+sag*4*(2*t-1),c[2]-a[2]).normalize();
       box.expandByPoint(v);points.push({v,axis,r});
       const i=(j+base)*2;
       if(j)index.push(i-2,i-1,i,i,i-1,i+1);
    }
 }
 const cross=[-79,-46,-14.67,14.13,46,79];
 const z1=split?2.75:2.48;
 const height=x=>{
    const [u,,v]=f.at(x);
    return lotHeight(u,v)-f.origin[1];
 };
 let prev;
 for(let x of cross){
    const y=height(x),h=y+7.87;
    for(const q of [-1,1]){
       const at=brackets.at(x,0,centre+side*q);
       const foot=lotHeight(at[0],at[2])-brackets.origin[1];
       const p=brackets.child(x,foot+.152,centre+side*q);
       const length=h-foot-.152;
       p.rod([0,-.19,0],[0,length+.18,0],.119,'#616866',8,.073,true);
       p.rod([0,-.12,0],[0,.46,0],.164,'#444d4d',8,.126,true);
       p.rod([0,length-.081,0],[0,length+.079,0],.108,'#394345',8,.108,true);
       p.rod([0,length,0],[0,length-.07,-q*.435],.026,'#4a4743',7);
       p.rod([0,length-.026,-q*.149],[0,length-.064,-q*.368],.063,'#a59577',6,.058,true);
    }
    span(f.at(x,h,far),f.at(x,h,near),.013,.312,12);
    const wires=[];
    for(let q of [-1,1]){
       const z=centre+q*z1;
       const tie=h-.312*(1-((z-centre)/side)**2);
       const top=tie-.786;
       const yoke=f.child(x,top,z);
       yoke.rod([0,.82,0],[0,.124,0],.018,'#574f48',5);
       yoke.rod([0,.11,-.412],[0,.11,.412],.032,'#585650',6,.032,true);
       yoke.rod([0,.568,0],[0,.193,0],.064,'#424e50',8,.055,true);
       for(const k of [-1,1]){
          const offset=k*.326;
          yoke.rod([0,0,offset],[0,.118,offset],.022,'#b1aaa1',6);
          yoke.box(0,.029,offset,.208,.062,.075,'#51443d');
          wires.push(f.at(x,top,z+offset));
       }
    }
    if(prev){
       for(let i=0;i<4;i++)span(prev[i],wires[i],.018,.324,14);
    }
    prev=wires;
 }
 const geo=new THREE.BufferGeometry();
 const pos=new THREE.BufferAttribute(new Float32Array(points.length*6),3).setUsage(THREE.DynamicDrawUsage);
 const uv=new THREE.BufferAttribute(new Float32Array(points.length*4),2).setUsage(THREE.DynamicDrawUsage);
 const normal=new THREE.BufferAttribute(new Float32Array(points.length*6),3).setUsage(THREE.DynamicDrawUsage);
 geo.setAttribute('position',pos);geo.setAttribute('uv',uv);geo.setAttribute('normal',normal);geo.setIndex(index);
 geo.boundingBox=box.expandByScalar(.92);geo.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
 const mesh=new THREE.Mesh(geo,wireSkin);
 mesh.name='Trolley crossing at '+s;mesh.matrixAutoUpdate=false;city.add(mesh);
 trolleyBays.push({mesh,points,s,pos,uv,box,normal});
}
const alongWire=new THREE.Vector3(),toEyeWire=new THREE.Vector3();
function alignWires(eye,viewPos,frustum,H){
 const e=eye.matrixWorldInverse.elements;
 const pixel=2/(Math.max(2,H)*eye.projectionMatrix.elements[5]);
 const d=.5/128;
 for(const {mesh,points,pos,uv,box,normal}of trolleyBays){
    mesh.visible=box.distanceToPoint(viewPos)<280&&frustum.intersectsBox(box);
    if(!mesh.visible)continue;
    let i=0;
    for(const {v,axis,r}of points){
       const depth=-(v.x*e[2]+v.y*e[6]+v.z*e[10]+e[14]);
       const half=r+Math.max(.04,depth)*pixel*.894;
       const row=Math.min(1-d,d+r/half);
       toEyeWire.subVectors(viewPos,v);
       alongWire.crossVectors(toEyeWire,axis).setLength(half);
       pos.setXYZ(i,v.x-alongWire.x,v.y-alongWire.y,v.z-alongWire.z);
       pos.setXYZ(i+1,v.x+alongWire.x,v.y+alongWire.y,v.z+alongWire.z);
       // The normal attachment for ambient occlusion also sees unlit meshes.
       // Match the winding of the ribbon, then let double-sided shading
       // point the visible side at the lens.
       const n=toEyeWire.crossVectors(alongWire,axis).normalize();
       normal.setXYZ(i,n.x,n.y,n.z);normal.setXYZ(i+1,n.x,n.y,n.z);
       uv.setXY(i,d,row);uv.setXY(i+1,1-d,row);i+=2;
    }
    pos.needsUpdate=uv.needsUpdate=normal.needsUpdate=true;
 }
}
