// Optional offline lighting on stationary wharf meshes. Keep the original
// materials on partial transfers and validate all counts before modifying RGB.
const dockOcclusion=reliefLibrary.docklight=reliefSheet(110874);
const saltPaint=reliefLibrary.salt=reliefSheet(22821);
saltPaint.image.data.fill(255);
saltPaint.colorSpace=THREE.SRGBColorSpace;
harbourMat.map=saltPaint;
harbourMat.needsUpdate=true;
const wharfParts=[pier,...mooredDraws];
let tideBaked=false;
function finishQuays(bytes){
 const header=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const n=wharfParts.reduce((v,m)=>v+m.geometry.attributes.position.count,0);
 if(bytes.length<n+64||n!==header.getUint32(0,true)||wharfParts.length!==header.getUint32(4,true)
    ||wharfParts.some((m,i)=>header.getUint32(8+i*4,true)!==m.geometry.attributes.position.count))
    throw Error('Invalid wharf lighting revision');
 if(tideBaked)return;
 let k=64;
 for(const obj of wharfParts){
    const geo=obj.geometry,{position:p,color:c,normal:n}=geo.attributes;
    const ship=obj===pier||obj.name==='Museum ferry';
    const a=(ship?marina.ferry[2]:-.88);
    const co=Math.cos(a),si=Math.sin(a);
    const uv=new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){
       const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
       const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
       const plane=ny>.79;
       // Deck seams run fore to aft. Vertical faces show fine drainage
       // streaks and the waterline has a darker oxidised band.
       const u=plane?x*si+z*co:nx>nz?z:x;
       const v=plane?x*co-z*si:y;
       uv[2*i]=u/(plane?6.6:5.94);
       uv[2*i+1]=v/(plane?5.1:6.48);
       const splash=1.-clamp((y-.167)/.864);
       const light=bytes[k++]/255;
       const scale=(.226+.884*light)*(1-.52*splash);
       c.setXYZ(i,c.getX(i)*scale*(.978+.052*light-.203*splash),c.getY(i)*scale,
          c.getZ(i)*scale*(1.042+.062*(1-light)+.152*splash));
    }
    c.needsUpdate=true;
    geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
 }
 tideBaked=true;
}
// Glazing reflects the same sky as the cab. The exposed panes sit inside
// the jambs, separate from the stained timber and the shaded cabin colour.
const portlights=polishedPanes.mesh(bayGroup,new THREE.MeshStandardMaterial({
    vertexColors:true,side:THREE.DoubleSide,fog:false,roughness:.258,metalness:.527,envMapIntensity:1.12
}),false,false);
portlights.name='Ferry and marina · glazing';
const cableStays=wireGeometry(mooringLines);
const fineRigging=new THREE.LineSegments(cableStays,new THREE.LineBasicMaterial({
    color:'#524539',transparent:true,depthWrite:false,opacity:.49,fog:false
}));
fineRigging.name='Basin · stays';
bayGroup.add(fineRigging);
