// Survey envelopes fill the remaining depth beyond the mapped block of each cross street.
// These meshes have no collision or shadow pass. The close buildings always use the
// actual footprint and the detailed frontage layer.
const distantCity=new THREE.Group();
scene.add(distantCity);
// The distant office towers use their own tighter window spacing.
ART.add('highrise',2,4,(g,w,h)=>{
 const r=rand(784195),nx=11,ny=17;
 const dx=w/nx,dy=h/ny;
 fillRect(g,'#e5e0d7',0,0,w,h);
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    const x=i*dx,y=j*dy;
    const open=r()>.92;
    const pane=open?'#f4d5a6':r()>.25?'#556479':'#415668';
    fillRect(g,fade(g,x,y,x+2,y+dy,'#2e3e58',pane,open?'#d6af66':'#8e999d'),x+1.75,y+2.2,dx-3.5,dy-6);
    if(r()>.64)fillRect(g,'#a9a59c',x+1.75,y+2.2,dx-3.5,r()*dy*.58);
    fillRect(g,'#292f4299',x+.7,y+dy-3.6,dx-1.4,2.45);
    fillRect(g,'#fff5e6',x,y,.97,dy);
    if(j%4===0)fillRect(g,'#f9e3c7',x,y,dx,2.3);
 }
});
// The DataSF roof rings keep the angle of Columbus Avenue and the
// diagonal Market Street grid without overlapping the measured near lots.
const districtBlocks=[];
function backdrop(){
 const cells=new Map(),r=rand(10377),detail=rand(45103);
 const omit=new Set(BAYDATA.core.omit);
 for(let [index,row] of FAR_ROOFS.entries()){
    if(omit.has(index))continue;
    const [x,z,w,d,h,outline,grade]=row;
    if(x>280&&x<770&&z>-2180&&z<-1690)continue;
    const ix=Math.floor(x/293)*100+Math.floor(z/253);
    if(!cells.has(ix))cells.set(ix,new Batch());
    const b=cells.get(ix);
    const y=(x>=-1020&&x<380&&z>=-2760&&z<240)?dem(x,z):grade*.1;
    const plan=unpack(outline,2).map(([a,c])=>[x+a,z+c]);
    const tint=choose(r,BLOCK_PALETTE.hill);
    const roof=choose(r,['#716e7a','#b7b0a5','#986b53','#9d8681','#817e7a','#786f6c','#958078']);
    const ledge=shade(blend(tint,'#b8b5af',.337),.725);
    const tall=h>41;
    const tile=tall?'highrise':'far'+Math.floor(r()*4);
    const top=y+h;
    b.roof(plan,top,shade(roof,.82));
    const pitched=x< -864&&z<-763&&z>-2627&&h<17.2&&w>4.9&&d>4.9&&
       fittedRidge({points:plan,centroid:[x,z],tint,top,id:index+6839,h,s:2240,d:287},b,'town');
    if(w>6.85&&d>6.85&&h>5&&detail()<.428&&!pitched){
       const f=new Frame(b,[x,top,z]);
       const t=1.21+detail()*1.647;
       const breadth=Math.min(w*.273,1.469+h*.097),depth=Math.min(2.697+h*.065,d*.239);
       f.box(0,t*.5,0,breadth,t,depth,shade(tint,.61),'blank',false);
       f.top(0,t+.12,0,breadth+.39,depth+.35,ledge);
    }
    const floors=Math.max(1,Math.round(h/(tall?3.58:3.216)));
    const down=Math.max(1,Math.ceil(floors/(tall?17:5)));
    const unit=floors/down,rows=tall?17:4;
    const rise=(h+Math.min(6,h*.31))/down;
    const uv=ART.boxes[tile],v0=mix(uv[3],uv[1],Math.min(1,Math.ceil(unit*1.16)/rows));
    const target=top-.34-rise*down;
    const foundation=y-Math.max(8,Math.min(29,Math.max(w,d)*.246));
    for(let j=0;j<plan.length;j++){
       const [x0,z0]=plan[j],[x1,z1]=plan[(j+1)%plan.length];
       const dx=x1-x0,dz=z1-z0,span=Math.hypot(dx,dz);
       if(span<.4)continue;
       const f=new Frame(b,[(x0+x1)*.5,0,(z0+z1)*.5],dx/span,dz/span);
       if(span<2.35){
          f.face(0,(top+foundation)*.5,0,span,top-foundation,shade(tint,.741));continue;
       }
       const n=Math.max(1,Math.ceil(span/(tall?42:21.8)));
       const width=span/n;
       const u1=mix(uv[0],uv[2],Math.min(1,Math.max(1,Math.round(width/(tall?2.83:3.59)))/(tall?11:4)));
       const coords=[uv[0],v0,u1,uv[3]],value=shade(tint,.52);
       f.face(0,(foundation+target)*.5,0,span,target-foundation+.018,value);
       for(let k=0;k<n;k++)for(let level=0;level<down;level++){
          const lo=mix(.377,.817,level/down),hi=mix(.438,.919,(level+1)/down);
          f.face((k+.5)*width-span*.5,target+(level+.5)*rise,0,width,rise+.001,tint,coords,[lo,lo,hi,hi]);
       }
       f.face(0,top-.139,0,span,.426,ledge,'blank',[.44,.44,.991,.991]);
       if(tall||span>11.19){
          f.top(0,top+.084,-.086,span,.586,ledge);
          if(tall)f.face(0,top-.703,.11,span,.596,'#514f53');
       }
    }
 }
 for(const [key,b]of cells){
    const mesh=sector(b,distantCity,1250,worldMaterial,false,false);
    if(mesh){
       mesh.userData.photoRadius=2840;
       mesh.name='Surveyed roofs · '+key;districtBlocks.push(mesh);
    }
 }
}
backdrop();
// Carry the view between the measured blocks east to the Financial District.
// At this distance the rails, medians and street trees resolve as narrow bands.
function californiaEast(){
 const b=new Batch(),f=routeFrame(b,ST.California),r=rand(88641);
 const start=widths(ST.California)[1]+39*4.8-.20;
 const y=t=>{
   const [x,,z]=f.at(t,0,0);
   return mix(lotHeight(x,z),demAt(BAYDATA.areas[2],x,z)+.93,smooth((t-start)/92))-f.origin[1];
 };
 for(let i=0;i<61;i++){
   const a=start+17.3*i,c=a+17.3,lo=y(a),hi=y(c);
   function lay(q,w,h,col){
      const p=q-w/2,v=q+w/2;
      b.quad(f.at(a,lo+h,v),f.at(c,hi+h,v),f.at(c,hi+h,p),f.at(a,lo+h,p),col);
   }
   lay(0,15.8,-.008,'#787677');
   if(i%8===5)lay(0,42,.025,'#878581');
   for(let q of [-1,1]){
      lay(q*1.65,1.55,.069,'#696465');
      for(let rail of [-.535,.535])lay(q*1.65+rail,.102,.09,'#cabca3');
      if(i%8===5)continue;
      lay(q*10.32,4.84,.17,'#c2beb3');
      lay(q*7.961,.203,.203,'#d3c8b7');
      if(i%2===0){
        const g=f.child(a,lo,q*8.75);
        g.rod([0,0,0],[0,8.3,0],.146,iron,4,.118);
        g.rod([0,8.3,0],[0,8.4,-q*2.2],.114,iron,4,.219);
      }else{
        const g=f.child(a,lo,q*9.24);
        g.rod([0,0,0],[0,5.74,0],.201,'#574235',4);
        const tone=choose(r,['#66744d','#617142','#557059','#587549']),h=5.12+r()*2.06;
        g.rod([0,h-2,0],[0,h,0],1.15,tone,6,2.26);
        g.rod([0,h,0],[.43,h+2.31,0],2.26,tone,6,.725,true);
      }
   }
 }
 sector(b,distantCity,810,worldMaterial,false,false);
}
californiaEast();
