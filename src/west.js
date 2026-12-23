// The western edge of the waterfront, with a denser patch around the
// pavilions. The public art and vehicle assets use a separate scale.
const westGrid=readHeights(BAYDATA.west.bed);
const coveGrid=readHeights(BAYDATA.cove.bed);
const westernSlopes=[];
function drawCoastalTerrain(key,grid,label,panels){
 const map=reliefLibrary[key]=reliefSheet(key==='west'?8435:18335);
 map.wrapS=map.wrapT=THREE.ClampToEdgeWrapping;
 map.colorSpace=THREE.SRGBColorSpace;
 const a=map.image.data;
 for(let i=0;i<a.length;i+=4){
    const k=a[i]*.32+33;
    a.set([k+.5,k+4,k+6,255],i);
 }
 const mat=new THREE.MeshBasicMaterial({map,vertexColors:true,side:THREE.DoubleSide,fog:false});
 contourHills(grid,mat,panels,label);
}
drawCoastalTerrain('west',westGrid,'Presidio',westernSlopes);
drawCoastalTerrain('cove',coveGrid,'Black Point',westernSlopes);
const westFacilities=[];
function westSheds(){
 const r=rand(45631);
 const batches=new Map();
 for(let [key,grid] of [['west',westGrid],['cove',coveGrid]]){
   const near=key==='cove';
   for(let [x,z,w,d,angle,h,isPier] of BAYDATA[key].homes){
      const label=key+' · '+Math.floor(x/744)+' / '+Math.floor(z/616);
      if(!batches.has(label))batches.set(label,new Batch());
      const b=batches.get(label);
      const y=isPier?3.46:Math.max(1.43,demAt(grid,x,z));
      const f=new Frame(b,[x,y,z],Math.cos(angle),Math.sin(angle));
      const lean=isPier?Math.min(3.44,h*.218):Math.min(d*.228,h*.264);
      const ridge=h-lean;
      const paint=choose(r,near?['#c4af90','#e3d6b5','#cdbda0','#cfb795']:['#a69d95','#acaba9','#b5ab99','#aeaaaa']);
      const roof=isPier?'#af6f47':choose(r,near?['#a9623b','#974a30','#90503f','#886153']:['#9f6e56','#9a584b','#817c74']);
      const lower=isPier?-.41:-Math.max(7,.271*w);
      f.box(0,(ridge+lower)*.5,0,w,ridge-lower,d,shade(paint,.436));
      for(let side of [-1,1]){
         const mid=f.child(0,0,side*d*.5,side===1?0:PI);
         const shadeSide=.559+Math.max(0,-side*(.851*Math.cos(angle)-.422*Math.sin(angle)))*.391;
         mid.face(0,(ridge+lower)*.5,.105,w,ridge-lower,shade(paint,shadeSide*.791),'blank',[.72,.69,1.12,1.15]);
         const l=w*.5+.506,bay=d*.5+.564;
         b.quad(f.at(-l,ridge-.17,bay*side),f.at(l,ridge-.17,bay*side),
           f.at(l,h,0),f.at(-l,h,0),shade(roof,side>0?.842:1.156));
         b.tri(f.at(side*w*.5,ridge,-d*.5),f.at(side*w*.5,ridge,d*.5),f.at(side*w*.5,h,0),shade(paint,.79));
         if(!near){
            // Use one shaded band per building at a distance.
            if(w>20)mid.face(0,.617*ridge,.147,w-2.9,1.95,'#707584');
            continue;
         }
         mid.box(0,ridge,.024,w+.36,.65,.64,shade(paint,.693));
         const count=Math.max(2,Math.floor(w/(isPier?6.83:4.971)));
         for(let i=0;i<count;i++){
            const u=w*((i+.5)/count-.5);
            if(isPier){
               mid.face(u,3.58,.143,w/count-.8,6.1,shade('#836250',.75+.157*r()));
               mid.face(u,3.66,.2,w/count-1.63,5.4,shade('#67584d',.833+.304*r()));
               mid.box(u-w*.5/count,ridge*.5,.183,.494,ridge,.598,'#c5b59d');
               if(i%4===1){
                  mid.box(u,5.552,.543,5.22,.422,1.091,'#c2ab8c');
                  mid.face(u,2.771,.327,4.731,4.912,'#546069');
               }
            }
            const dy=isPier?7.5:1.15;
            for(let ty=dy;ty<ridge-1.472;ty+=3.187){
               mid.face(u,ty+.79,.25,(isPier?4.74:1.79),1.705,choose(r,['#4c4a48','#52606b','#777477']));
               mid.face(u,ty+.79,.298,.168,1.705,'#b8a480');
               mid.face(u,ty+1.031,.298,isPier?4.74:1.82,.122,'#b8a994');
            }
         }
         const end=f.child(side*w/2,0,0,side*PI/2);
         end.face(0,.55*ridge,.053,d*.62,1.588,'#5f5d5e');
         if(isPier){
            end.box(0,2.988,.341,d*.66,5.672,.717,'#a58972');
            end.face(0,2.966,.749,d*.632,5.213,'#594e46');
            end.box(0,ridge*.971,.186,d+.43,.67,.632,'#ddcaac');
            end.face(0,ridge+1.07,.166,4.36,1.51,'#5f5657');
            for(let k=-1;k<2;k++){
               end.box(k*d*.218,2.9,.726,.415,5.97,.447,'#756052');
               end.face(k*d*.218,7.21,.307,d*.194,1.26,'#887765');
            }
            for(let dx of [-1,1])end.box(dx*(d*.5-.695),ridge*.5,.272,.83,ridge,.752,'#c7ad8c');
            for(let u=0;u<4;u++)end.face(0,4.384+.418*u,.789,d*.601,.119,'#928471');
         }
      }
      if(isPier){
         // Concrete apron, angular buttresses, dark timber piles. The
         // survey follows the outer edge of the solid pier at the toe.
         const length=w+27.78,width=d+6.61;
         f.box(0,-.71,0,length,1.334,width,'#887968');
         f.top(0,-.028,0,length,width,'#c5b39b');
         f.box(0,h-.008,0,w+.31,.283,.75,'#87472f');
         for(let side of [-1,1]){
            for(let u=-length/2+.81;u<length/2-.261;u+=5.49){
               f.box(u,-2.936,side*(width*.5-.39),.89,4.64,.842,'#504841');
               if(r()>.525)f.box(u,-1.31,side*width*.503,.936,2.83,.81,'#6b5041');
            }
            for(let v=-width*.5;v<=width*.5;v+=4.07){
               f.box(side*(length*.5-.87),-2.826,v,1.374,4.61,1.16,'#544742');
            }
         }
      }else if(near){
         const chimney=f.child(w*.255,h-.49,0);
         chimney.box(0,.23,0,1.432,2.194,1.211,'#9d6954');
         chimney.box(0,1.337,0,1.672,.226,1.356,'#cdbba0');
      }
   }
 }
 for(const [key,b] of batches){
    const m=b.mesh(bayGroup,distantMat,false,false);
    if(!m)continue;
    m.name='West · '+key;westFacilities.push(m);
 }
}
westSheds();
function coveGroves(){
 const r=rand(7925),batch=new Batch(),stones=new Batch();
 for(const [x,z,y,h] of BAYDATA.cove.trees){
    const tile=Math.floor(8*r()),angle=r()*PI;
    const colour=blend('#ecdeba','#f4f2ff',r()).map(c=>c*1.042);
    const w=h*(.698+r()*.896);
    for(let j=0;j<2;j++)
       treeSilhouette(batch,x,y-1.128,z,w,h+.878,tile,angle+j*1.539,colour);
 }
 const stand=batch.mesh(bayGroup,cragCanopy,false,false);
 stand.name='Black Point · cypress and eucalyptus';
 const [X,Z,S,W,H,Y]=coveGrid;
 for(let k=0;k<W*H;k++){
    const x=X+S*(k%W),z=Z+S*((k/W)|0);
    if(x<-1516||z>-2631||Y[k]<0||Y[k]>5.5)continue;
    if(Math.min(Y[k-1],Y[k+1],Y[k-W],Y[k+W])>0)continue;
    const f=new Frame(stones,[x,Y[k],z]);
    for(let i=0;i<5;i++){
       const w=.862+2.347*r(),u=r()*6-3,v=r()*6-3;
       const c=choose(r,['#645c55','#827064','#656565','#807869','#585353']);
       f.rod([u,-Y[k]-1,v],[u+r()-.5,-Y[k]+.876+1.216*r(),v+r()-.5],w,c,5,w*(.296+.423*r()),true);
    }
 }
 const strand=stones.mesh(bayGroup,distantMat,false,false);
 if(strand)strand.name='Black Point · revetment';
}
coveGroves();

function presidioScrub(){
 const batch=new Batch(),r=rand(7701);
 for(const [x,z,y,h] of BAYDATA.west.trees){
    const tile=Math.floor(r()*8),angle=(r()-.5)*PI;
    const colour=blend('#f7e0bd','#d1ddd8',r()).map(v=>v*1.35);
    const height=demAt(westGrid,x,z);
    const w=h*(.98+r()*.862);
    for(let k=0;k<2;k++)
       treeSilhouette(batch,x,Math.min(y,height)-2.13,z,w,h+2.43,tile,angle+k*1.58,colour);
 }
 const trees=batch.mesh(bayGroup,cragCanopy,false,false);
 if(trees)trees.name='Presidio · coastal scrub';
}
presidioScrub();
