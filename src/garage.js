// Sectional garage doors stay plumb on a hill. A custom lower panel
// follows the sidewalk, with a continuous dark seal and a drip edge.
const garageSills=[];
function garageDoor(f,w,h,paint,index,trim){
 const left=-w*.5,right=w*.5;
 const g=f.b,stones=shade(trim,.82),jamb=blend(trim,'#fff9ea',.35),groove=shade(paint,.554);
 const seal='#4f4c48',rail=shade(paint,.835),recess=shade(paint,.7);
 const at=x=>pavementAt(f,x,.107);
 const lf=at(left),rf=at(right);
 const foot=Math.max(lf,rf,at(0))+.134;
 const height=Math.max(1.43,h-foot-.051);
 const courses=4,span=height/courses;
 const cols=clamp(Math.round(w/(index%2===1?.96:1.16)),3,5);
 const upperGlass=index%4!==0;
 const doorTop=foot+height;
 function slope(a,b,y,v,c,z,from=at(a),to=at(b)){
    g.quad(f.at(a,from+y,z),f.at(b,to+y,z),f.at(b,to+v,z),f.at(a,from+v,z),c);
 }
 // Use the grade at each split. A plate on a grade transition need not
 // have the same drop on its left side as on its right.
 for(let j=0;j<cols;j++){
    const a=mix(left,right,j/cols),b=mix(left,right,(j+1)/cols);
    const lo=at(a),hi=at(b);
    garageSills.push([f.at(a,lo,.107),f.at(b,hi,.107)]);
    driveway(f,a,b,lo,hi,index);
    slope(a,b,-.203,.032,seal,.126,lo,hi);
    slope(a,b,.029,.048,'#bcb09e',.132,lo,hi);
    g.quad(f.at(a,lo+.047,.097),f.at(b,hi+.047,.097),f.at(b,foot,.097),f.at(a,foot,.097),
       rail,'blank',[.677,.74,.89,.9]);
    if(j)f.face(a,(lo+foot)*.5,.111,.011,foot-lo,groove);
 }
 const lip=shade(paint,1.022);
 f.face(0,foot+height/2,.076,w,height,groove);
 for(let i=0;i<courses;i++){
    const cy=foot+(i+.5)*span;
    const col=shade(paint,(i%2?.904:.965)*(i===3?.817:1));
    f.face(0,cy,.104,w,span-.011,col,'blank',[.934,.89,1,1]);
    f.face(0,cy-span/2+.014,.109,w,.011,lip);
    const W=w/cols;
    const glass=i===courses-1&&upperGlass;
    const pad=glass?.093:index%3===1?.087:.062;
    for(let j=0;j<cols;j++){
       const x=(j+.5)*W+left;
       const width=W*.5-pad,y=span*.5-(glass?.074:.052);
       const r=glass?.026:.029;
       const corner=(q,k,t=.0)=>f.at(x+q*(width-t),cy+k*(y-t),.127-t*.56);
       // A pressed inner bevel and four different edges reflecting the sky.
       const p=[[-1,-1],[1,-1],[1,1],[-1,1]];
       for(let k=0;k<4;k++){
          const a=p[k],b=p[(k+1)%4];
          g.quad(corner(...a),corner(...b),corner(...b,r),corner(...a,r),
             glass?'#60554c':[lip,rail,groove,recess][k]);
       }
       if(glass){
          const light=.83+.143*Math.sin(index+j*3.61);
          f.face(x,cy,.117,(width-r)*2,(y-r)*2,shade(WHITE,light),'transom'+((index+j)%3),[.81,.67,1.14,1.34]);
          if(index%3===1)f.face(x,cy,.125,.032,(y-r)*2,rail);
       }else{
          f.face(x,cy,.113,(width-r)*2,(y-r)*2,rail,'blank',[1.019,.966,.81,.845]);
       }
    }
 }
 for(const q of [-1,1]){
    const x=q*(w*.5+.06),base=Math.min(lf,rf)-.073;
    f.box(x,(h+base)*.5,.145,.122,h-base+.126,.291,jamb,'blank',false);
    f.box(q*(w*.5-.023),(h+base)*.5,.129,.059,h-base,.102,stones,'blank',false);
    f.face(q*(w*.5-.056),(h+base)*.5,.158,.018,h-base,seal);
    f.face(x,(h+base)*.5,.294,.041,h-base+.131,trim);
 }
 f.box(0,h+.047,.119,w+.242,.159,.337,jamb,'blank',false);
 f.face(0,h-.049,.188,w,.053,stones);
 f.face(0,h+.099,.289,w+.26,.031,shade(jamb,1.1));
 const handle=foot+span*1.012;
 f.face(0,handle,.149,.254,.109,'#5a4c40');
 f.box(0,handle,.166,.13,.036,.056,'#aba08d');
 f.face(0,handle-.032,.169,.032,.024,'#29272b');
}
for(let i=0;i<3;i++){
 ART.add('transom'+i,1,1,(g,w,h)=>{
    fillRect(g,fade(g,0,0,0,h,'#27323a',i===0?'#706151':i===1?'#53616b':'#5e5146','#263137'),0,0,w,h);
    const r=rand(112+i);
    for(let j=0;j<4;j++){
       const y=r()*57+11;
       fillRect(g,j%2?'#252630a2':'#14182096',j*32,y,32,h);
       for(let k=0;k<4;k++)if(r()>.54)fillRect(g,'#e7c19c38',j*32+5+(k%2)*15,y+11+Math.floor(k*.5)*25,8,15);
    }
    fillRect(g,fade(g,0,0,0,h,'#000000ad','#a8c1c847','#f7dbbd00','#070d169e'),0,0,w,h);
    noiseInk(g,w,h,r,.18,.12);
 });
}

// A garage can be set back beyond the graded sidewalk. Give it a concrete
// apron of its own, including a short edge below the rubber strip. At
// shallow setbacks the far edge dies into the existing footway.
function driveway(f,a,b,lo,hi,index){
 const course=f.b.aprons??=new Cladding();
 const [X,,Z]=f.at(0),s=nearestStation(X,Z),p=P(s);
 const c=Math.cos(p.th),t=Math.sin(p.th);
 const d=(X-p.x)*c-(Z-p.z)*t;
 const back=Math.abs(widths(s)[d<0?0:1])+(d<0?5:4.85);
 const forward=Math.sign(d)*(c*f.rz+t*f.rx);
 const setback=Math.abs(d)-back;
 const length=forward>.41?clamp((setback+.39)/forward,.49,13.2):.53;
 const [wx,,wz]=f.at(0,0,length);
 const u=(wx*f.rx+wz*f.rz)/3.84;
 const tone=['#bcb0a1','#b6ada4','#aaa194'][index%3];
 const point=(x,y)=>z=>{
    if(z<=.18)return f.at(x,y+.007,z);
    const R=f.at(x,0,z),station=nearestStation(R[0],R[2]);
    const profile=P(station);
    const gap=Math.hypot(R[0]-profile.x,R[2]-profile.z)-back;
    const target=profile.y+.166-f.origin[1];
    const grade=target+smooth((gap+.062)/.48)*(lotHeight(R[0],R[2])-profile.y);
    R[1]+=mix(y+.007,grade-.011,smooth((z-.18)/Math.min(length-.18,1.4)));
    return R;
 };
 const left=point(a,lo),right=point(b,hi);
 const splits=Math.ceil(length/1.58);
 for(let k=-1;k<splits;k++){
    const z0=k<0?.081:mix(.178,length,k/splits),z1=mix(.178,length,(k+1)/splits);
    const T=u-Math.floor(u);
    course.quad(left(z1),right(z1),right(z0),left(z0),tone,
       [T+a/3.84,-z1/3.84,T+b/3.84,-z0/3.84],k<0?[.731,.726,.225,.237]:k?[.93,.926,.928,.918]:[.942,.934,.729,.724]);
 }
}
