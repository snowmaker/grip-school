// A second, finer DEM replaces the painted wash between the Gate and
// Point Blunt. Keep open water out of the index buffers and cull each
// hillside independently when the driver turns to look up the line.
function readHeights([x,z,s,w,h,payload]){
 const word=atob(payload);
 const y=new Float32Array(w*h).fill(-4);
 let slot=0;
 for(let j=0;j<word.length;j+=2){
    const code=(word.charCodeAt(j)|word.charCodeAt(j+1)<<8)<<16>>16;
    if(code<0)slot-=code;else y[slot++]=.5*code-4;
 }
 return [x,z,s,w,h,y];
}
const northGrid=readHeights(BAYDATA.marin.bed);
const hillside=reliefLibrary.marin=reliefSheet(78119);
hillside.wrapS=hillside.wrapT=THREE.ClampToEdgeWrapping;
hillside.colorSpace=THREE.SRGBColorSpace;
for(let i=0;i<hillside.image.data.length;i+=4){
 const a=hillside.image.data,k=a[i]*.342+45;
 a.set([k,k+7,k+17,255],i);
}
const ridgeMaterial=new THREE.MeshBasicMaterial({map:hillside,vertexColors:true,side:THREE.DoubleSide,fog:false});
const northSegments=[];
function contourHills(grid=northGrid,mat=ridgeMaterial,segments=northSegments,name="Marin",chunkW=144,chunkH=96){
 const [x0,z0,S,W,H,y]=grid;
 const index=new Int32Array(W*H);
 for(let j0=0;j0<H;j0+=chunkH)for(let i0=0;i0<W;i0+=chunkW){
    const pos=[],st=[],tri=[],colour=[];
    const endI=Math.min(W-1,i0+chunkW),endJ=Math.min(H-1,j0+chunkH);
    // Each strip shares the final row with the next one.
    for(let j=j0;j<=endJ;j++)index.fill(-1,j*W+i0,j*W+endI+1);
    function vertex(k){
       if(index[k]>=0)return index[k];
       const i=k%W,j=(k/W)|0;
       index[k]=pos.length/3;
       pos.push(x0+i*S,y[k],z0+j*S);
       st.push((i+.125)/W,(j+.125)/H);
       const delta=y[k+W]-y[k-W]||0,bright=clamp(.5+.015*delta);
       const level=.854+bright*.261;
       colour.push(level,level,.087+level*.929);
       return index[k];
    }
    for(let j=j0;j<endJ;j++)for(let i=i0;i<endI;i++){
       const a=j*W+i,b=a+1,c=b+W,d=a+W;
       if(Math.max(y[a],y[b],y[c],y[d])<-.07)continue;
       if(Math.abs(y[a]-y[c])<Math.abs(y[b]-y[d]))
         tri.push(vertex(a),vertex(d),vertex(c),vertex(c),vertex(b),vertex(a));
       else tri.push(vertex(a),vertex(d),vertex(b),vertex(d),vertex(c),vertex(b));
    }
    // Close the north and west cuts where the coarse outer ranges
    // meet this mesh, including the inlet north of Belvedere.
    function skirt(k,l){
       if(y[k]<=0&&y[l]<=0)return;
       const a=vertex(k),b=vertex(l),c=pos.length/3;
       for(const m of [a,b]){
          pos.push(pos[3*m],-12,pos[3*m+2]);
          st.push(st[2*m],st[2*m+1]);
          colour.push(.924,.928,.954);
       }
       tri.push(a,b,c+1,c+1,c,a);
    }
    if(i0===0)for(let j=j0;j<endJ;j++)skirt(j*W,j*W+W);
    if(j0===0)for(let i=i0;i<endI;i++)skirt(i,i+1);
    if(grid!==northGrid){
       if(endI===W-1)for(let j=j0;j<endJ;j++)skirt(j*W+endI,j*W+W+endI);
       if(endJ===H-1)for(let i=i0;i<endI;i++)skirt(endJ*W+i,endJ*W+i+1);
    }
    if(!tri.length)continue;
    const geom=new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geom.setAttribute('uv',new THREE.Float32BufferAttribute(st,2));
    geom.setAttribute('color',new THREE.Float32BufferAttribute(colour,3));
    geom.setIndex(tri);geom.computeVertexNormals();
    const range=new THREE.Mesh(geom,mat);
    range.name=name+' · '+i0+' / '+j0;
    bayGroup.add(range);segments.push(range);
 }
}
function hillVillage(){
 const b=new Batch(),r=rand(561201);
 for(const [x,z,w,d,angle,h] of BAYDATA.marin.buildings){
    const y=demAt(northGrid,x,z);
    if(y<-.5)continue;
    const f=new Frame(b,[x,y,z],Math.cos(angle),Math.sin(angle));
    f.box(0,h/2-3,0,w,h+6,d,choose(r,['#adabaa','#a4a2a8','#afa9a0','#b8b1a7']));
    const tint=choose(r,['#967d6d','#807973','#898790','#877e7c']);
    const g=h+1.54;
    for(const side of [-1,1]){
       b.quad(f.at(-w*.52,h,d*.52*side),f.at(w*.52,h,d*.52*side),
          f.at(w*.52,g,0),f.at(-w*.52,g,0),tint);
       for(let u=-w*.5+3;u<w*.5-1;u+=5.29)
          f.face(u,h*.58,side*(d*.5+.18),1.96,2.97,'#656976');
    }
 }
 const village=b.mesh(bayGroup,distantMat,false,false);
 village.name='Angel Island · perimeter';
}
contourHills();hillVillage();
