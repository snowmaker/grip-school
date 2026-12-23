// Granite on the road edge is set slightly higher than the concrete.
// The old white border and separate floating red paint both obscured
// the drain. Give the gutter, the worn lip and the drain a common grade.
const streetDrains=[];
const redKerbs=NODES.filter(n=>!['Market','Jackson','Hyde'].includes(n.name)).flatMap(n=>{
 const start=n.name==='Broadway'?10:n.name==='California'?8.48:6.25;
 return [[n.s-start-5.838,n.s-start],[n.s+start,n.s+start+5.838]];
});
function stoneAtlas(){
 const r=rand(43087);
 for(let name of ['graniteFace','channel']){
    ART.add(name,1,2,(g,w,h)=>{
       const drainage=name==='channel';
       fillRect(g,drainage?'#827873':'#dfdcd5',0,0,w,h);
       for(let i=0;i<3052;i++){
          const x=r()*w,y=r()*h;
          g.globalAlpha=r()*.29;
          fillRect(g,choose(r,['#26272b','#614039','#fff6d7','#f7eee4']),x,y,.71+r()*3.8,.74+r()*1.77);
       }
       g.globalAlpha=1;
       if(drainage){
          for(let i=0;i<286;i++){
             const x=Math.sqrt(r())*w;
             const y=r()*h;
             const d=1+.83*r();
             g.beginPath();g.ellipse(x,y,d*1.39,d*.67,r()*PI,0,TAU);
             g.fillStyle=choose(r,['#b69976','#5a3926','#534537','#77726a']);g.fill();
          }
          fillRect(g,fade(g,0,0,w,0,'#433c3654','#fafac01a','#492b1966','#171517cc'),0,0,w,h);
       }else{
          for(let a of [0,h-4]){
             fillRect(g,'#39312ab1',0,a,w,3.31);
             fillRect(g,'#d2c5aa87',0,a,w,1.32);
          }
          for(let j=0;j<10;j++){
            const u=r()*w,y=r()*h,k=r()*17+3;
            const A=g.createRadialGradient(u,y,0,u,y,k);
            A.addColorStop(0,'#382a2142');A.addColorStop(1,'#3f392c00');
            fillRect(g,A,u-k,y-k,2*k,2*k);
          }
       }
    });
 }
}
stoneAtlas();
const walkwayRuns=[];
function gradedWalk(b,a,c,side,from,to,extent){
 const along=(a+c)*.5;
 const red=redKerbs.some(([x,y])=>along>x&&along<y);
 const pt=(t,o,h)=>offsetPoint(mix(a,c,t),mix(from,to,t)+side*o,h);
 const granite=streetUV('graniteFace',a,c);
 const paint=red?((Math.floor(along/course)&1)?'#bd5240':'#c55543'):'#d8d0bc';
 const front=red?'#bd5141':side>0?'#c5bba9':'#b5a99f';
 const darker=red?'#bb4e3d':'#afa192';
 const band=(l,L,r,R,col,shade,tile=granite)=>{
    const A=pt(0,l,L),B=pt(0,r,R),C=pt(1,r,R),D=pt(1,l,L);
    b.quad(A,B,C,D,col,tile,shade);
 };
 band(-.386,.005,-.03,.007,WHITE,[.991,.74,.74,.991],streetUV('channel',a,c));
 band(-.031,.006,.001,.016,'#655143',[.611,.291,.394,.688]);
 band(0,-.013,0,.069,darker,[.279,.635,.612,.282]);
 band(0,.069,.004,.153,front,[.645,.91,.994,.632]);
 band(.004,.153,.026,.175,paint,[.91,1.105,1.16,.958]);
 band(.026,.175,.213,.176,paint,[1.041,.953,.951,1.042]);
 band(.213,.176,.229,.166,'#71665a',[1,.634,.634,1]);
 band(.226,.158,.242,.166,'#8f8678',[.711,.964,.973,.762]);
 const roadbed=wallLayer(b,'concrete');
 const uv0=a/3.84,uv1=c/3.84;
 const base=Math.floor(uv0);
 const tone=along<ST.Geary?'#c6b69c':'#bcb3a5';
 // The height never changes under an actor's planted shoe. Let the
 // joints and the brushwork of the relief catch the raking sun.
 const row=[.238,.476,1.534,2.67,extent];
 for(let j=1;j<row.length;j++){
    const near=row[j-1],far=row[j];
    const weights=[.72,.987,.954,.92,.592],l=weights[j-1],r=weights[j];
    const uv=[(near-.238)/(extent-.238),uv0-base,(far-.238)/(extent-.238),uv1-base];
    const A=pt(0,near,.166),B=pt(0,far,.166),C=pt(1,far,.166),D=pt(1,near,.166);
    if(side===1)roadbed.quad(A,B,C,D,tone,uv,[l,r,r,l]);
    else roadbed.quad(B,A,D,C,tone,[uv[2],uv[1],uv[0],uv[3]],[r,l,l,r]);
 }
 walkwayRuns.push([a,c,side,from,to,extent]);
 // The Hyde bridge ends at the guardrail. Behind all other pavements
 // the backfill continues to the shop wall.
 if(along<ST.Broadway-20.46||along>ST.Broadway-8)
     band(extent,.144,9,.144,'#a59b90',null,'blank');
 if(a>ST.Geary&&a<ST.Beach&&c-a>.965&&Math.floor(a/29)!==Math.floor(c/29)){
    const center=along;
    const drain=(q,o,h)=>{
       const t=.5+q/(c-a);
       // Match the exact chord in this road mesh. The surveyed
       // profile may change gradient between these two stations.
       const A=pt(0,o,h),C=pt(1,o,h);
       return [mix(A[0],C[0],t),mix(A[1],C[1],t),mix(A[2],C[2],t)];
    };
    // The frame and every individual bar are rotated with the street.
    const rect=(q0,q1,l,r,h,col,sh)=>{
       b.quad(drain(q0,l,h),drain(q0,r,h),drain(q1,r,h),drain(q1,l,h),col,'blank',sh);
    };
    rect(-.396,.396,-.482,-.051,.011,'#3c3534');
    rect(-.373,.373,-.459,-.071,.012,'#191919');
    for(let x of [-.47,-.269,-.083]){
       rect(-.382,.382,x-.012,x+.012,.016,'#514e4c',[.74,1.15,1.19,.741]);
    }
    for(let j=-6;j<=6;j++){
       const q=j*.06;
       rect(q-.014,q+.014,-.46,-.078,.015,'#7f7770',[.73,.711,1.286,1.3]);
       rect(q+.014,q+.017,-.444,-.092,.016,'#a29a89');
    }
    streetDrains.push({s:center,side,gradient:(P(c).y-P(a).y)/(c-a),corners:[
       drain(-.396,-.482,.011),drain(.396,-.482,.011),drain(.396,-.051,.011),drain(-.396,-.051,.011)]});
 }
}

// The first four metres of a side street's pavement are the end of
// the main footway. Close its open end with a single vertical return.
// Continuing a second slab over this footprint used to leave a 20 cm
// shelf sticking out above each gutter, especially visible at Pine.
const cornerReturns=[];
function streetReturn(batch,n,side,k,half){
 const s=n.s-k*half;
 const segment=walkwayRuns.find(r=>side===r[2]&&Math.abs(s-r[k===1?1:0])<.0005);
 if(!segment)return false;
 const offset=side>0?widths(s)[1]:widths(s)[0];
 const point=(x,h)=>offsetPoint(s,offset+side*x,h);
 const limits=[[0,.069],[.004,.153],[.026,.175],[.213,.176],[.229,.166],[.238,.166],[segment[5],.166]];
 const face=(l,a,r,b,y,z,col)=>{
    const A=point(l,y),B=point(r,z),C=point(r,b),D=point(l,a);
    batch.quad(A,B,C,D,col,'blank',[.493,.534,.957,.93]);
 };
 for(let i=1;i<limits.length;i++){
    const [l,h]=limits[i-1],[r,H]=limits[i];
    face(l,h,r,H,-.084,-.084,i<6?'#b5a797':'#b9b0a6');
 }
 cornerReturns.push({s,side,k,origin:point(0,.069),end:point(segment[5],.166)});
 return true;
}
