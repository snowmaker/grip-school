// West of the Broadway cut, traffic rises to Polk and crosses Van Ness.
// Project the lane paint on the actual terrain triangles, including the
// overlap between the fine city survey and the coarser western survey.
const broadwayStrip=[],westernPark=[];
const broadwaySurvey={ink:null,bands:[]};
const avenueStart=921.4,avenueEnd=2651,avenueWidth=28;
function avenueAxis(t){
 return -1425.2+clamp((1028-t)/147)*2.6+Math.max(0,t-1028)*.00173;
}
function broadwayWest(){
 const base=canvasTex(160,4096,(g,w,h)=>{
    const r=rand(8901),W=avenueWidth,D=avenueEnd-avenueStart;
    g.save();g.scale(w/W,h/D);g.translate(W/2,-avenueStart);
    function rect(x,y,dx,dy,ink){fillRect(g,ink,x,y,dx,dy)}
    rect(-13.6,avenueStart+.5,27.2,D-1,'#666366');
    const crossings=[1028,1175,1321,1468,1614,1761,1908,2054,2201,2348,2494,2641];
    const paint='#d3cdbd';
    let start=avenueStart+.71;
    for(let j=0;j<crossings.length;j++){
       const stop=crossings[j],end=stop-(j===1?13.7:7.85);
       const asphalt=choose(r,['#5d5c60','#676469','#626063','#6c6767']);
       rect(-10.36,start,20.72,end-start,asphalt);
       const center=j===0?1.17:.203;
       for(const side of [-1,1]){
          const kerb=side===1?9.87:-13.6;
          rect(kerb,start,3.73,end-start,'#a9a39b');
          rect(9.87*side-.26,start,.531,end-start,'#77706a');
          rect(10.22*side-.14,start,.29,end-start,'#cdc2b0');
          rect(6.91*side-.13,start,.252,end-start,paint);
          for(let k=start;k<end-4;k+=9.12)rect(side*3.64-.148,k,.296,3.71,paint);
          for(let t=start+5.3;t<end-6.35;t+=6.4){
             if(r()<.253)continue;
             const c=choose(r,['#e3dbcd','#574c4b','#834e47','#b5b6b0','#696c6e','#cdc9bf','#52555b']);
             const x=side*8.288-1.064;
             westernPark.push([t+2.431,side*8.288]);
             rect(x-.45,t-.2,2.77,5.348,'#292d3293');rect(x,t,2.14,4.935,c);
             rect(x+.12,t+1,1.897,.83,'#393d43');rect(x+.12,t+3.69,1.897,.59,'#40434b');
          }
          const X=side===1?.07:-9.34;
          for(let k=0;k<11;k++){
             rect(X+k*.876,end-3.21,.474,2.92,paint);
             if(j)rect(X+k*.876,start+.21,.474,2.92,paint);
          }
       }
       // The avenue opens into a planted divider on the first block.
       rect(-center,start+3.7,2*center,end-start-7.4,'#c7b79a');
       if(!j)rect(-.778,start+4.3,1.556,end-start-8.6,'#6c754a');
       start=stop+(j===1?13.7:7.875);
    }
    readAvenues((x,z,h)=>{
       const t=-x,k=sidewalkTree(x,z)-avenueAxis(t);
       if(t<avenueStart||t>avenueEnd||Math.abs(k)>13)return;
       const d=h*.376;
       g.beginPath();g.ellipse(k+1.78,t-3.85,d,d*1.634,.476,0,TAU);
       g.fillStyle='#23263561';g.fill();
       g.beginPath();g.ellipse(k,t,1.15,1.43,0,0,TAU);g.fillStyle='#483d3469';g.fill();
    });
    g.restore();
 });
 const ink=softenDistant(new THREE.MeshBasicMaterial({map:base,vertexColors:true,
     side:THREE.DoubleSide,alphaTest:.391,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 ink.name='Broadway west · lane markings and divider';
 const cells=new Map();
 const roadbeds=[...pacificGround,...streetsBeyond,...sectors.filter(s=>s.mesh.material===districtSkin).map(s=>s.mesh)];
 for(const m of roadbeds){
    const g=m.geometry;
    if(!g.boundingBox)g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    if(max.x< -avenueEnd||min.x> -avenueStart||min.z> -1402||max.z< -1447)continue;
    const p=g.attributes.position,I=g.index.array;
    for(let i=0;i<I.length;i+=3){
       const a=I[i],b=I[i+1],c=I[i+2];
       const X=[p.getX(a),p.getX(b),p.getX(c)],Z=[p.getZ(a),p.getZ(b),p.getZ(c)];
       if(Math.min(...Z)>-1401||Math.max(...Z)<-1448||Math.min(...X)>-avenueStart||Math.max(...X)<-avenueEnd)continue;
       const id=Math.floor(-X[0]/447);
       if(!cells.has(id))cells.set(id,new Batch());
       const group=cells.get(id),n=group.count;
       for(const v of [a,b,c]){
          const x=p.getX(v),z=p.getZ(v),t=-x;
          group.vertex([x,p.getY(v)+.055,z],[0,1,0],[1,1,1],.5+(z-avenueAxis(t))/avenueWidth,1-(t-avenueStart)/(avenueEnd-avenueStart));
       }
       group.i.push(n,n+1,n+2);
    }
 }
 broadwaySurvey.ink=ink;
 for(const shape of cells.values())broadwaySurvey.bands.push({geometry:shape.geometry()});
}
broadwayWest();
