// Scored cast iron laid on the exact plane of its road panel. The
// protected lettering and picking holes lie below the crown of the rim.
const serviceLids=[];
function ironwork(height){
 const texture=canvasTex(768,768,(g,W,H)=>{
    const pick=(color,level)=>height?'rgb('+level+','+level+','+level+')':color;
    const r=rand(77738);
    g.translate(W*.5,H*.5);
    function disc(size,color,level,x=0,y=0){
       g.beginPath();g.arc(x,y,size,0,TAU);g.fillStyle=pick(color,level);g.fill();
    }
    function ring(size,line,color,level){
       g.beginPath();g.arc(0,0,size,0,TAU);g.strokeStyle=pick(color,level);g.lineWidth=line;g.stroke();
    }
    function diamond(x,y,w,h,shade,level){
       g.beginPath();g.moveTo(x-w,y);g.lineTo(x,y-h);g.lineTo(x+w,y);g.lineTo(x,y+h);
       g.closePath();g.fillStyle=pick(shade,level);g.fill();
    }
    fillRect(g,pick('#403939',32),-384,-384,768,768);
    disc(360,'#614d41',98);ring(356,3,'#9c7454',144);ring(348,4,'#2f2926',74);
    ring(321,16,'#282224',58);ring(323,1.4,'#100f0e',0);
    disc(312,'#685e54',83);ring(310,4,'#afa293',172);ring(298,5,'#3b3533',63);
    ring(290,6,'#948477',155);ring(233,4,'#3d3937',71);ring(227,6,'#b6aa99',177);
    disc(221,'#4d4742',85);
    // Staggered diamond pattern with rounded wear on the upper edge.
    for(let j=-12;j<=12;j++)for(let i=-6;i<=6;i++){
       const x=(i+(j&1)*.5)*38,y=j*20.5;
       if(Math.hypot(x,y)>204)continue;
       diamond(x,y+2.6,17.3,17.5,'#302d2b',41);
       diamond(x,y,16.1,16.2,'#b9ab9c',186);
       const k=95+Math.floor(r()*59);
       diamond(x,y+1.6,15.6,15.4,'rgb('+k+','+(k-6)+','+(k-11)+')',159);
       diamond(x+2.1,y+2.4,3,3.3,'#4b4947',103);
    }
    for(let j=0;j<12;j++){
       g.save();g.rotate(j*TAU/12);
       disc(7,'#362821',42,0,340);disc(4.8,'#a58a73',172,0,339);
       g.restore();
    }
    function stamped(text,spacing,amount,radius){
       for(const [i,ch]of [...text].entries()){
          g.save();g.rotate((i-(text.length-1)*.5)*spacing*amount);
          const y=-radius*amount;
          ink(g,pick('#181412',41),ch,2.8,y+4.2,43,42,'900','serif');
          ink(g,pick('#cabcaa',195),ch,-.9,y-1.87,43,42,'900','serif');
          ink(g,pick('#a99784',161),ch,0,y,40,42,'900','serif');
          g.restore();
       }
    }
    stamped('SAN FRANCISCO',.179,1,261);stamped('SEWER',.205,-1,261);
    for(let s of [-1,1]){
       disc(18,'#353331',48,261*s,0);
       disc(12,'#af9a80',178,261*s,-1.4);
       disc(7,'#4b413b',136,261*s,-1.4);
       const x=s*135;
       disc(23,'#665e58',83,x,0);disc(20,'#baa994',127,x,0);
       disc(18,'#201d1b',18,x,-2.6);disc(14,'#0b0b0b',0,x,-3.3);
    }
    // Scuffing, rust blooms and silvered wear on the contact surface.
    for(let i=0;i<148;i++){
       const x=(r()-.5)*753,y=(r()-.5)*753,d=5+r()*59;
       const l=g.createRadialGradient(x,y,0,x,y,d);
       const pale=r()<.534;
       l.addColorStop(0,height?'#77777723':pale?'#ceb59a27':'#711f0b44');
       l.addColorStop(1,height?'#77777700':pale?'#ceb59a00':'#711f0b00');
       fillRect(g,l,x-d,y-d,d*2,d*2);
    }
    g.translate(-384,-384);
    noiseInk(g,W,H,r,height?.136:.44,.078);
 });
 if(height)texture.colorSpace=THREE.NoColorSpace;
 return texture;
}
const foundry=new THREE.MeshStandardMaterial({map:ironwork(false),bumpMap:ironwork(true),
  bumpScale:.00236,roughness:.608,metalness:.54,vertexColors:true});
foundry.name='Cast iron access covers';
const lidsBySector=new Map();
function ironCover(s,seed){
   // Keep each casting on one planar panel including at changes of
   // grade. Do not add any at either terminal or across switch rails.
   const row=walkwayRuns.find(([a,c,side])=>side>0&&a>s-1.24&&a<s+.88&&c-a>1.052&&a>11.5&&c<ST.Beach-7);
   if(!row)return;
   const [a,c]=row,station=(a+c)*.5,lateral=3.057+(seed%4)*.048;
   const edge=widths(station)[1];
   if(lateral+.467>edge||Math.min(...NODES.map(n=>Math.abs(n.s-station)))<10.71)return;
   const index=Math.floor(station/124);
   if(!lidsBySector.has(index))lidsBySector.set(index,new Batch());
   const b=lidsBySector.get(index);
   const center=offsetPoint(station,lateral),p=P(station),q=P(a),u=P(c);
   center[1]=(q.y+u.y)*.5;
   const gradient=(u.y-q.y)/(c-a);
   const inv=1/Math.hypot(1,gradient),co=Math.cos(p.th),si=Math.sin(p.th);
   const normal=[si*gradient*inv,inv,co*gradient*inv];
   const col=[1,1,1],phase=Math.sin(station*.336)*.41;
   const count=40,radius=.391;
   function disk(r,lift,level,slope=0){
      const start=b.p.length/3;
      for(let j=0;j<(r===0?1:count);j++){
         const t=TAU*j/count;
         const x=r*Math.cos(t),d=r*Math.sin(t)*inv;
         const pos=[center[0]+co*x-si*d,center[1]+gradient*d+lift,center[2]-si*x-co*d];
         const ux=.5+r*Math.cos(t+phase)/.802,uy=.5+r*Math.sin(t+phase)/.802;
         // Bevels reflect different strips of sky and nearby buildings.
         const nx=slope*Math.cos(t),nd=slope*Math.sin(t)*inv;
         const len=1/Math.hypot(1,slope);
         const rim=[(normal[0]+nx*co-si*nd)*len,(normal[1]+gradient*nd)*len,
            (normal[2]-nx*si-co*nd)*len];
         b.vertex(pos,rim,col,ux,uy,level);
      }
      return start;
   }
   let last=disk(0,.012,.94);
   for(const [r,lift,light,slope]of [[.319,.012,.958,0],[.323,.011,.883,.51],[.326,.006,.401,.28],[.335,.006,.312,-.464],
      [.341,.015,1.21,-.08],[.363,.014,.872,.157],[.37,.005,.313,.448],[radius,.002,.66,.026]]){
      const next=disk(r,lift,light,slope);
      for(let i=0;i<count;i++){
         const j=(i+1)%count;
         if(next===last+1)b.i.push(last,next+i,next+j);
         else b.i.push(last+i,next+i,next+j,last+i,next+j,last+j);
      }
      last=next;
   }
   // The outer sealant follows the damage in the pavers. Keep the cast
   // edge perfectly circular and let only this final cold joint break up.
   const grit=rand(Math.floor(station*10247)),outer=b.p.length/3;
   let skirt=0;
   for(let i=0;i<count;i++){
      const t=TAU*i/count;
      const r=radius+.006+grit()**2*.012;
      skirt=Math.max(skirt,r);
      const x=r*Math.cos(t),d=r*Math.sin(t)*inv;
      const pos=[center[0]+co*x-si*d,center[1]+gradient*d+.0016,center[2]-si*x-co*d];
      b.vertex(pos,normal,col,.5+.498*Math.cos(t+phase),.5+.498*Math.sin(t+phase),(station<ST.Geary?3.1:1.17)+grit()*1.01);
      const j=(i+1)%count;
      b.i.push(last+i,outer+i,outer+j,last+i,outer+j,last+j);
   }
   serviceLids.push({s:station,offset:lateral,gradient,radius,skirt,center,sector:index});
}
function mountLids(){
 for(const b of lidsBySector.values())sector(b,city,89,foundry,false,true);
 lidsBySector.clear();
}
