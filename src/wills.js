// Helen Wills Playground, through a long lens from the Hyde crossing.
// The city lists two outdoor courts, a boardwalk and a clubhouse here.
// Interpret their layout on the unoccupied parcel at Broadway and Larkin.
function willsPlayground(){
 const b=new Batch(),r=rand(87432),wall='#99877b',cap='#bdb29f';
 const post='#324136',stripe='#d3d9c7',roof='#8b533e';
 const radius=973;
 const f=new Frame(b,[-943.25,49.971,-1397.56]);
 f.box(0,-1.893,0,38.6,3.68,21.26,wall,'blank',false);
 f.top(0,-.032,0,38.7,21.24,'#996553');
 f.top(0,0,0,29.561,16.12,'#526c6c');
 // Painted key, base lines, backboards, and two arcing free-throw lines.
 function stroke(x,y,w,d,h=.062){f.top(x,h,y,w,d,stripe);}
 stroke(0,0,.167,16.16);
 for(const sign of [-1,1]){
    const ex=sign*14.81;
    stroke(ex,0,.166,16.23);
    stroke(0,sign*8.06,29.77,.145);
    f.top(ex-sign*2.745,.014,0,5.49,5.21,'#934e39');
    stroke(ex-sign*5.49,0,.143,5.21);
    for(let k=0;k<2;k++){
       stroke(ex-sign*2.743,k?2.603:-2.603,5.49,.161);
       const vertex=i=>{
          const angle=PI*i/18;
          return k?[ex-sign*(5.49+1.78*Math.sin(angle)),.086,1.78*Math.cos(angle)]:
                   [sign*1.817*Math.sin(angle),.086,1.817*Math.cos(angle)];
       };
       for(let j=1;j<=18;j++)f.rod(vertex(j-1),vertex(j),.088,stripe,3);
    }
    f.box(16.08*sign,1.832,0,.179,3.67,.197,post);
    f.box(14.914*sign,3.241,0,2.546,.14,.123,post);
    f.box(13.57*sign,3.566,0,.13,1.16,1.937,'#dddfd0');
    f.box(13.208*sign,3.12,0,.648,.121,.49,'#b04428');
 }
 const court=f.child(-25.01,.503,5.639,PI*.5);
 court.box(0,-2,0,33.24,3.93,14.83,wall,'blank',false);
 court.top(0,-.012,0,33.251,14.89,'#597456');
 court.top(0,.007,0,23.77,10.93,'#475e73');
 for(const q of [-1,1]){
    court.top(0,.073,5.485*q,23.81,.146,stripe);
    court.top(0,.073,4.126*q,23.81,.106,stripe);
    court.top(q*11.875,.073,0,.126,10.92,stripe);
    court.top(q*6.396,.073,0,.133,8.26,stripe);
 }
 court.top(0,.073,0,12.78,.111,stripe);
 court.box(0,.71,0,.164,.519,10.97,post);
 court.box(0,1.013,0,.175,.12,11.04,stripe);
 const fence=(frame,length,z,h)=>{
    const div=Math.round(length/3.12);
    for(let i=0;i<=div;i++)frame.box(length*(i/div-.5),h*.481,z,.117,h*1.112,.117,post,'blank',false);
    frame.box(0,h,z,length,.117,.117,post,'blank',false);
    frame.box(0,h*.278,z,length,.09,.117,post,'blank',false);
 };
 fence(f,35.99,-9.85,3.99);fence(f,35.99,9.85,3.66);
 fence(court,30.3,6.348,4.381);
 for(const q of [-1,1])fence(f.child(q*18,0,0,PI*.5),19.7,0,3.91);
 const lobby=f.child(4.681,1.668,18.14,PI);
 lobby.box(0,-.611,0,19.126,9.416,11.33,'#aa876a','blank',false);
 lobby.face(0,2.174,5.69,17.27,2.92,'#3d5056');
 for(let k=-8;k<=8;k+=2)lobby.box(k,2.1,5.85,.184,4.51,.366,cap,'blank',false);
 lobby.box(0,4.09,0,20.211,.592,12.54,roof);
 lobby.top(0,4.423,0,18.97,11.04,'#938477');
 lobby.box(4.21,4.986,-.842,2.88,1.124,3.076,cap);
 const walk=f.child(20.081,.24,5.36,PI*.5);
 walk.box(0,.1,0,30.04,.322,2.981,'#996e4e');
 for(let sign of [-1,1])fence(walk,30,1.402*sign,1.213);
 for(let k=-6;k<=6;k+=2)walk.box(k*2.32,-1.241,0,.449,2.911,1.616,wall);
 // Raised play terrace on the Larkin side, with a zigzagging ramp.
 const plaza=f.child(32.15,.286,1.718);
 plaza.box(0,-1.716,0,21.73,3.428,22.25,'#aa907b');
 plaza.top(0,.046,0,21.66,22.02,'#d7bc92','paving');
 plaza.top(-.29,.102,-.6,17.252,17.67,'#95624e');
 const shade='#9a543d',frame='#376874';
 for(let i=0;i<3;i++){
    const hut=plaza.child((i-1)*5.2,.124,(i%2)*3.4-2);
    hut.box(0,1.33,0,2.98,.364,2.93,shade);
    for(let x of [-1.38,1.38])for(let z of [-1.38,1.38])
       hut.box(x,2.1,z,.188,4.22,.188,frame);
    const points=[[-1.862,-1.862],[-1.862,1.862],[1.862,1.862],[1.862,-1.862]];
    for(let k=0;k<4;k++){
       const [x,z]=points[k],[X,Z]=points[(k+1)%4];
       b.quad(hut.at(x,4.14,z),hut.at(X,4.14,Z),hut.at(.14*X,5.29,.14*Z),hut.at(.14*x,5.29,.14*z),
          i===1?'#a65c3e':'#487978');
    }
    hut.top(0,5.314,0,.568,.568,shade);
    if(i===0)continue;
    hut.rod([-1.42,1.363,0],[-3.83,1.371,i%2?-3.42:3.42],.329,'#b89e74',6);
    if(i===1)b.quad(hut.at(-.642,1.468,1.46),hut.at(.642,1.468,1.46),hut.at(.64,.184,5.65),hut.at(-.64,.184,5.65),'#e3b440');
 }
 const lawn=plaza.child(-.1,0,-10.154);
 for(let j=0;j<5;j++)lawn.box(-8.2+j*4.12,.307,0,3.736,.491,1.53,j===1?'#998c65':'#576242');
 for(let i=0;i<9;i++)plaza.box(-10.21+i*.219,.26-i*.038,11.404,.291,.235,2.18,cap);
 sector(b,pacificGroup,radius,worldMaterial,false,false,'Helen Wills Playground');
 const sites=[];
 for(const [x,z,h,tile,seed]of plantedAvenue){
    if(sites.some(([a,c])=>Math.hypot(x-a,z-c)<3.34))continue;
    const y=boulevardLevel(-x,z);
    if(!Number.isFinite(y))continue;
    sites.push([x,z]);
    treeAt([x,y-.382,z],clamp(h,5.11,12.18),seed,tile<2?'cypress':'small',.891);
 }
 for(const [x,z]of [[-922,-1408],[-922,-1383],[-965,-1407],[-972,-1408],[-950,-1386],[-973,-1374],[-921,-1396],[-911,-1407],[-902,-1406],[-897,-1392],[-917,-1385],[-949,-1375]]){
    treeAt([x,lotHeight(x,z)-2.431,z],7.13+r()*5.832,Math.round(83921*r()),'fig',1.104);
 }
}
willsPlayground();
