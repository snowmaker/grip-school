// The short edge of a step across a steep block can be 30 cm above its
// opposite edge. The sill is level. Its side skirts follow the sidewalk.
function pavementAt(f,x,z){
 const [u,,v]=f.at(x,0,z),s=nearestStation(u,v),p=P(s);
 // nearestStation starts from the half-metre survey. Correct longitudinal
 // position before evaluating a sloping surface at the foot of a stanchion.
 const t=s-(u-p.x)*Math.sin(p.th)-(v-p.z)*Math.cos(p.th);
 const y=Math.hypot(u-p.x,v-p.z)<12.3?P(t).y:lotHeight(u,v);
 return y+.166-f.origin[1];
}
function entrySteps(f,n,limit,id){
 const rise=.159,run=.267,landing=.444,end=landing+n*run;
 const at=(x,z)=>pavementAt(f,x,z);
 const ground=[at(-.73,end),at(.73,end),at(-.73,.01),at(.73,.01)];
 const lower=Math.min(...ground)-.079;
 const baseline=Math.max(...ground.slice(0,2))-.017;
 const peak=baseline+rise*n;
 const frameH=clamp(limit-peak-.198,1.864,2.302);
 const paint=choose(rand(id-812),['#e6ddc9','#eee7d9','#dfc9a7','#c9c2b5']);
 const masonry=choose(rand(id+93),['#c3b4a2','#aea09a','#b5a99a','#b5b4ad','#cfc2ad']);
 const rail=choose(rand(id-952),['#252c2b','#324345','#323435','#2a2522']);
 const stone=shade(masonry,.78),cut=shade(masonry,.421),b=f.b;
 const nosing=shade(masonry,1.11),grit=shade(masonry,.91);
 // Register the aggregate across the entire stringer, including the
 // short end face. Orthogonal fillets stay crisp at the cut edge.
 const uv=ART.boxes.porch;
 const stoneUV=(near,far,height)=>[mix(uv[0],uv[2],clamp(1-near/1.97)),uv[1],
      mix(uv[0],uv[2],clamp(1-far/1.97)),mix(uv[1],uv[3],clamp(height/1.19))];
 registerStoop(f,.48+n*.28);
 const tread=.721;
 for(let i=0;i<n;i++){
    const front=end-i*run,back=i===n-1?-.081:front-run;
    const y=baseline+(i+1)*rise,base=i===0?lower:y-rise;
    // Horizontal treads, recessed risers, and a double-bevel edge.
    f.face(0,(base+y-.041)*.5,front-.028,tread*2,y-.041-base,stone,stoneUV(1.5,.05,y-.041-base),[.98,.98,.726,.689]);
    f.face(0,y-.033,front-.008,1.448,.038,grit,'porch');
    b.quad(f.at(-.724,y-.015,front-.007),f.at(.724,y-.015,front-.007),
       f.at(.724,y,front-.02),f.at(-.724,y,front-.02),nosing);
    f.top(0,y,(back+front-.02)*.5,1.448,front-.02-back,masonry,stoneUV(1.48,.036,front-.02-back),[.99,1,.762,.735]);
    f.top(0,y+.0011,front-.071,1.428,.011,cut);
    for(const q of [-1,1]){
       const x=q*tread;
       supportStone(f,x,front-.026,back-.026,lower,y-.041,masonry);
       f.child(x,y-.022,(front+back)*.5-.015,q*PI*.5).face(0,0,.002,front-back+.014,.042,nosing);
    }
    if(i>0)f.face(0,base+.003,front-.027,1.44,.011,cut);
    f.top(0,y-.045,front-.0215,1.446,.035,cut);
 }
 // Sash, recessed lintel, drip ledge, aged brass lockset.
 f.face(0,peak+frameH*.5,.074,1.314,frameH,'#242224');
 entrance(f,0,peak+frameH*.5,.087,1.107,frameH,id);
 f.top(0,peak+.009,.161,1.216,.337,'#5e554a');
 for(let k of [-1,1]){
    const x=k*.573;
    f.box(x,peak+frameH*.5,.141,.098,frameH,.158,shade(paint,.69),'blank',false);
    f.box(k*.663,peak+frameH*.5,.176,.116,frameH,.225,paint,'blank',false);
    f.face(x,peak+frameH*.5,.227,.053,frameH,shade(paint,.91));
    f.box(k*.642,peak+.119,.168,.168,.245,.29,shade(paint,.88),'blank',false);
 }
 f.box(0,peak+frameH,.16,1.45,.119,.329,shade(paint,.784),'blank',false);
 f.box(0,peak+frameH+.092,.207,1.52,.089,.499,paint,'blank',false);
 f.box(0,peak+frameH+.153,.233,1.593,.037,.61,shade(paint,.77),'blank',false);
 // Tread-mounted iron posts. The two returns follow the line of ascent.
 const h=.867,front=end-.133;
 for(let q of [-1,1]){
    const x=q*.653;
    const post=(z,y,main)=>{
       const r=main?.0235:.011;
       f.rod([x,y-.019,z],[x,y+h,z],r,rail,6);
       if(main){
          f.rod([x,y-.007,z],[x,y+.032,z],.062,rail,8,.045,true);
          f.rod([x,y+h-.042,z],[x,y+h+.015,z],.036,rail,8,.039,true);
          f.rod([x,y+h+.014,z],[x,y+h+.038,z],.039,shade(rail,1.42),8,.016,true);
       }
    };
    const top=front-(n-1)*run;
    if(n>1){
       f.rod([x,peak+h,top],[x,baseline+rise+h,front],.032,rail,8,.032,true);
       f.rod([x,peak+.162,top],[x,baseline+rise+.162,front],.014,rail,5);
    }
    f.rod([x,peak+h,.197],[x,peak+h,top+.014],.031,rail,8);
    for(let i=0;i<n;i++)post(front-i*run,baseline+(i+1)*rise,i===0||i===n-1);
    if(n>=3)post(.388,peak,false);
 }
}
ART.add('porch',2,1,(g,w,h)=>{
 const r=rand(83925);
 fillRect(g,'#e9e5dd',0,0,w,h);
 for(let i=0;i<2807;i++){
    const x=r()*w,y=r()*h,v=1+r()*2.4;
    fillRect(g,r()>.35?'#3d383315':'#f9f7ec66',x,y,v,v*.68);
 }
 noiseInk(g,w,h,r,.158,.225);
});
