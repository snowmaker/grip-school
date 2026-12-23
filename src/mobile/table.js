let deck=null;
function addRollingStock(parent){
 // 8.38 m overall. The front has outward-facing benches and a clear
 // centre opening. The back saloon is glazed. Leave the turntable radius visible.
 const b=new StreetBatch(),f=new Frame(b,[0,0,0]);
 const red='#852c23',cream='#ffe5ae',rail='#d5a460';
 f.box(0,.414,0,1.71,.364,7.59,'#383138');
 f.box(0,.623,0,2.15,.28,8.02,'#5b3320','wood');
 f.box(0,1.05,0,2.25,.756,8.13,red);
 f.box(0,1.164,2.115,2.245,1.055,3.838,cream);
 f.box(0,1.248,2.139,2.338,.641,3.85,red);
 f.box(0,.77,0,2.318,.139,8.18,'#28485a');
 for(const side of [-1,1]){
    for(let z of [-2.49,-1.86,1.86,2.49]){
       f.rod([side*.425,.341,z],[side*.772,.341,z],.341,iron,10,.341,true);
    }
    f.box(side*1.017,1.272,-1.937,.298,.194,3.928,'#a96737');
    f.box(side*1.253,.485,0,.386,.119,7.984,'#865530');
    f.box(side*1.188,.61,0,.083,.083,8.051,'#4f352a');
    const a=f.child(side*1.172,0,0,side*PI*.5);
    for(let j=0;j<6;j++){
       const z=.038-j*.658-.348;
       a.face(z*side,2.083,0,.621,1.054,'#abc5cf','pane1');
       a.box((z+.328)*side,2.097,0,.085,1.115,.098,red);
       a.rod([(j*.667+.25)*side,.618,.11],[(j*.667+.25)*side,2.662,.104],.036,rail,5);
    }
    a.face(-side*2.006,1.32,.018,.68,.548,WHITE,'27');
    a.face(side*2.057,1.036,.028,3.32,.391,WHITE,'board');
    a.box(0,2.577,0,8.15,.188,.119,red);
    a.box(0,2.758,0,8.22,.095,.155,cream);
    const e=f.child(0,0,side*4.061,side>0?0:PI);
    for(const t of [-1,1]){
       e.face(t*.756,2.047,.047,.71,1.133,WHITE,'pane1');
       e.box(t*.453,2.046,.023,.105,1.223,.136,red);
    }
    e.box(0,1.206,0,2.246,.751,.135,cream);
    e.face(0,1.267,.087,.49,.41,WHITE,'27');
    e.box(0,2.66,0,2.356,.186,.168,red);
    e.face(0,2.78,.101,2.35,.432,WHITE,'board');
 }
 f.box(0,2.77,0,2.566,.176,8.354,red);
 f.box(0,2.882,0,2.567,.106,8.348,cream);
 for(let i=-13;i<=13;i++){
    f.box(i*.093,2.957+.074*Math.cos(i/13*PI/2),0,.092,.12,8.334,i%2?'#876245':'#77543c','wood',false);
 }
 f.box(0,3.107,0,1.177,.214,6.88,'#5c3020');
 f.box(0,3.24,0,1.345,.108,7.19,'#754630');
 for(let side of [-1,1]){
    const e=f.child(0,0,side*3.695,side===1?0:PI);
    e.box(0,3.32,0,2.346,.535,.167,red);
    e.face(0,3.32,.09,2.247,.44,WHITE,'board');
    for(let j=-5;j<=5;j++)f.face(j*.182,3.308,side*3.799,.063,.08,chalk);
 }
 b.deliver(parent);
}
function turnCircle(b,r1,r2,y,c,n=80){
 for(let i=1;i<=n;i++){
    const pt=(index,r)=>[Math.cos(TAU*index/n)*r,y,Math.sin(TAU*index/n)*r];
    b.quad(pt(i,r2),pt(i-1,r2),pt(i-1,r1),pt(i,r1),c,'blank',null,UP);
 }
}
function buildTable(){
 const a=new StreetBatch(),f=new Frame(a,[0,0,0]);
 for(let z=-8;z<=8;z++)for(let x=-8;x<=8;x++){
    f.top(x*4.4,-.18,z*4.4,4.41,4.41,'#dac6b6','pavement');
 }
 for(let side of [-1,1]){
    const e=f.child(0,0,side*5.06,side<0?PI:0);
    for(let x of [-.53,0,.53]){
       e.box(x,-.08,4.58,.184,.131,9.27,iron);
       e.top(x,-.009,4.58,.091,9.27,WHITE,'metal');
    }
    for(let x of [-1,1]){
       e.top(x*1.26,-.01,3.127,.146,6.21,brass);
       e.top(x*1.46,-.01,3.127,.062,6.21,brass);
    }
    for(let j=1;j<13;j++){
       const t=side*Math.PI*j/13;
       const x=7.07*Math.sin(t),z=7.07*Math.cos(t);
       f.rod([x,-.15,z],[x,.924,z],.109,'#433c37',5);
       f.rod([x,.924,z],[x,1.05,z],.124,brass,5,.079,true);
       if(j!==1){
          const prev=side*Math.PI*(j-1)/13;
          f.rod([7.07*Math.sin(prev),.787,7.07*Math.cos(prev)],[x,.787,z],.051,iron,5);
       }
    }
 }
 turnCircle(a,.042,5.262,-.018,'#271f1c');
 turnCircle(a,5.122,5.204,.07,'#867867');
 turnCircle(a,5.21,5.39,.035,'#facc74');
 for(let q of [-1,1]){
    const X=q*2.2;
    a.tri([X-.37,.051,-5.41],[X+.37,.051,-5.41],[X,.051,-6.1],'#963321');
    a.tri([-.396,.113,5.45*q],[.396,.113,5.45*q],[0,.113,4.88*q],'#fffac9');
 }
 for(let i=-4;i<=4;i++){
    const m=f.child(i*5,0,-16+Math.abs(i)*.51);
    m.box(0,3,0,4.94,7+Math.sin(i*3),4,faces[i+6],'plaster');
    m.face(0,1.419,2.047,4.88,3.21,WHITE,'shop'+(i+4));
    for(let x of [-1.21,0,1.21])m.face(x,4.45,2.05,1.048,1.67,WHITE,'pane1');
 }
 a.deliver(roadside);
 deck=new THREE.Group();roadside.add(deck);
 const b=new StreetBatch(),d=new Frame(b,[0,0,0]);
 for(let i=-27;i<=27;i++){
    const z=i*.181,len=Math.sqrt(25-z*z)*2;
    d.top(0,.082,z,len,.177,i%3===0?'#af8962':'#cda979','wood');
 }
 turnCircle(b,4.79,5.01,.09,iron);
 turnCircle(b,4.64,4.7,.091,brass);
 for(let x of [-.53,0,.53])d.top(x,.093,0,.157,9.84,WHITE,'metal');
 for(let q of [-1,1]){
    d.top(0,.096,4.716*q,.711,.274,'#fff4d4');
    d.top(q*2.1,.099,0,.16,8.93,'#ebc16b');
 }
 b.deliver(deck);
 const coach=new THREE.Group();deck.add(coach);coach.position.y=.12;
 addRollingStock(coach);
 for(let q of [-1,1]){
    const b=new Batch(),f=new Frame(b,[1.519*q,.112,-3.663*q],1,0);
    addCards(b,f,q>0?0:7,1.379,2.317);
    const crew=b.mesh(deck,leafPaint,false,false);
    movements.push(()=>{crew.position.y=.032*Math.sin(turning.angle*63)*clamp(turning.speed*.11);});
 }
 const crowd=new Batch();
 for(let i=0;i<18;i++){
    const th=(.24+(i%9)*.116)*(i<9?-1:1);
    const at=new Frame(crowd,[Math.sin(th)*(8+i%3),-.15,-Math.cos(th)*(8+i%3)]);
    addCards(crowd,at,i%10+1,1.26,2.14);
 }
 crowd.mesh(roadside,leafPaint,false,false);
}
