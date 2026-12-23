// Street-tree trunk. A shared ring at the fork eliminates the sharp break
// between the root flare and the long upper trunk, even on a steep sidewalk.
function stemSection(batch,pt,fork,base,trunk,seed,palm=false){
 const [x,y,z]=pt,start=batch.p.length/3,r=rand(seed+34102);
 const sides=trunk<.12?10:14;
 const phase=r()*TAU,twist=(r()-.5)*.58;
 const baseColour=color3(choose(r,['#d3cfc1','#b8b8b5','#d9cfca','#c8c7ba','#b9bdbb','#c1c0b9']));
 const h=fork[1];
 const stations=[
    [-.44,1.38,0,0,.34,0],[.06,1.29,0,0,.55,.104],
    [h*.27,1.108,fork[0]*.32,fork[2]*.22,.805,.214],
    [h*.65,1.031,fork[0]*.66,fork[2]*.78,.916,.358],
    [h,1.01,fork[0],fork[2],1,.52],
    [mix(h,base[1],.52),.911,mix(fork[0],base[0],.46),mix(fork[2],base[2],.65),1.01,.77],
    [base[1]+.039,.835,base[0],base[2],.91,1]
 ];
 for(let i=0;i<stations.length;i++){
    const [height,width,u,v,light,t]=stations[i];
    const idx=start+i*(sides+1);
    for(let k=0;k<=sides;k++){
       const turn=k*TAU/sides,angle=turn+phase+t*twist;
       const dx=Math.sin(angle),dz=Math.cos(angle);
       const channels=Math.cos(5*turn+.47+t*2.1)*.087+Math.sin(3*turn-.33+t*1.894)*.079;
       const radius=trunk*width*(1+channels*(palm?.208:i<2?1.33:.58));
       const radial=height<.3?.199:.052;
       const N=1/Math.sqrt(1+radial*radial);
       batch.vertex([x+u+dx*radius,y+height,z+v+dz*radius],
          [dx*N,radial*N,dz*N],baseColour,k/sides,t,light*(1+channels));
       if(k&&i){
          const a=idx+k-sides-2;
          batch.i.push(a,a+1,idx+k,a,idx+k,idx+k-1);
       }
    }
 }
}
// A cast perforated surround. The top of the iron follows the sidewalk
// plane instead of lying horizontal at the base of the trunk.
ART.add('treeWell',3,3,(g,w,h)=>{
 const r=rand(65803);
 fillRect(g,'#37302a',0,0,w,h);
 for(let k=0;k<3650;k++){
    const u=r()*w,v=r()*h;
    const color=choose(r,['#564231','#735841','#69513e','#907153','#3d392d','#ad7b46']);
    traceLine(g,color,u,v,u+7*r()-4,v+6*r()-3,1+2*r());
 }
 const mid=w*.5;
 g.save();g.translate(mid,mid);
 for(let i=0;i<4;i++){
    g.rotate(PI/2);
    g.save();
    g.beginPath();g.moveTo(-mid,-mid);g.lineTo(mid,-mid);g.lineTo(0,0);g.closePath();g.clip();
    const color=fade(g,-mid,-mid,mid,-mid,'#4b4c4a','#6e6a60','#535554','#434848');
    fillRect(g,color,-mid,-mid,w,mid);
    for(let x=-179;x<190;x+=12){
       for(const [from,to] of [[-183,-144],[-137,-93],[-87,-55]]){
          fillRect(g,'#252728',x,from,6,to-from);
          fillRect(g,'#15191a',x+1,from+2,4,to-from-4);
          fillRect(g,'#928978',x+6,from+2,1,to-from-2);
          fillRect(g,'#807866',x,to-1,7,1);
       }
    }
    g.restore();
    traceLine(g,'#2d3031',-mid,-mid,0,0,12);
    traceLine(g,'#6c6c62',-mid,-mid,0,0,8);
    for(let t of [112,174]){
       g.fillStyle='#373331';g.beginPath();g.arc(-t,-t,5,0,TAU);g.fill();
       g.fillStyle='#8b826e';g.beginPath();g.arc(-t+1,-t-1,3,0,TAU);g.fill();
    }
 }
 for(const [radius,co]of [[110,'#292d2c'],[107,'#736958'],[100,'#46443e'],[94,'#3c2e27']]){
    g.beginPath();g.arc(0,0,radius,0,TAU);g.fillStyle=co;g.fill();
 }
 for(let i=0;i<860;i++){
    const a=r()*TAU,d=Math.sqrt(r())*94,u=Math.sin(a)*d,v=Math.cos(a)*d;
    traceLine(g,choose(r,['#5d5242','#72593c','#30271d','#433726']),u,v,u+9*r()-3,v+9*r()-5,2+3*r());
 }
 const shade=g.createRadialGradient(0,0,48,0,0,142);
 shade.addColorStop(0,'#100e0ca6');shade.addColorStop(1,'#21181400');
 fillRect(g,shade,-mid,-mid,w,h);
 g.restore();noiseInk(g,w,h,r,.252,.173);
 outline(g,'#a09b8d',2,2,w-4,h-4,4);outline(g,'#272728',6,6,w-12,h-12,3);
});
function treeSurround(b,s,o,half,h,seed){
 const r=rand(86441+seed);
 function surface(radius,y,col,tile){
    stripe(b,s-radius,s+radius,o-radius,o+radius,o-radius,o+radius,y,col,tile);
 }
 surface(half+.058,.173,'#94897d');surface(half+.026,.178,'#302e2c');
 surface(half,.184,WHITE,'treeWell');
 const p=(x,z,y=.187)=>offsetPoint(s+z,o+x,y);
 for(let k=0;k<4;k++){
    const a=k*PI*.5,dx=Math.cos(a),dz=Math.sin(a);
    const end=(m,d,y)=>p(dx*d-dz*m,dz*d+dx*m,y);
    b.quad(end(-half,half,.191),end(half,half,.191),end(half,half-.022,.186),end(-half,half-.022,.186),'#766f61');
    b.quad(end(-half,half+.015,.176),end(half,half+.015,.176),end(half,half,.191),end(-half,half,.191),'#4f4d47');
 }
 // A few raised roots break through the compost, within the central ring.
 const trunk=Math.min(half*.451,h*.022);
 for(let i=0;i<7;i++){
    const a=(i+.62*r())*TAU/7,dx=Math.cos(a),dz=Math.sin(a);
    const radius=half*(.397+.096*r()),bulge=.13+r()*.14;
    const from=p(dx*trunk*.63,dz*trunk*.63,.196+bulge);
    const bend=p(dx*trunk-dz*.028,dz*trunk+dx*.028,.244);
    const tip=p(dx*radius,dz*radius,.17);
    b.rod(from,bend,trunk*.235,'#504334',5,trunk*.268);
    b.rod(bend,tip,trunk*.265,'#584633',5,.022);
 }
 for(let i=0;i<19;i++){
    const a=r()*TAU,d=half*Math.sqrt(.17+.79*r()),x=d*Math.cos(a),z=d*Math.sin(a);
    const m=(.017+r()*.054),dir=r()*PI,u=Math.cos(dir)*m,v=Math.sin(dir)*m;
    const fallen=choose(r,['#ad7432','#a58458','#724927','#897038','#766446','#baa175']);
    b.quad(p(x-u,z-v,.193),p(x+v*.3,z-u*.3,.195),p(x+u,z+v,.196),p(x-v*.32,z+u*.32,.202),fallen,'blank',[.63,1,.84,1.23]);
 }
}

// Follow a limb in its local normal plane, transporting the horizontal
// axis across the elbow so the grain does not jump at the turn.
function forkLimb(batch,pt,a,b,c,radii,light,sides=6){
 const start=batch.p.length/3;
 const color=color3('#c0bdaf'),axis=new THREE.Vector3(0,0,1);
 const along=new THREE.Vector3(),right=new THREE.Vector3(),up=new THREE.Vector3();
 const base=[a,b,c];
 for(let n=0;n<3;n++){
    const v=base[n],p=n?base[n-1]:a,t=n===2?c:base[n+1];
    along.set(t[0]-p[0],t[1]-p[1],t[2]-p[2]).normalize();
    if(Math.abs(axis.dot(along))>.98)axis.set(1,0,0);
    right.crossVectors(along,axis).normalize();
    up.crossVectors(along,right).normalize();
    axis.copy(up).negate();
    const idx=start+n*(sides+1);
    for(let i=0;i<=sides;i++){
       const angle=TAU*i/sides;
       const k=Math.cos(angle),q=Math.sin(angle);
       const normal=[k*right.x+q*up.x,k*right.y+q*up.y,k*right.z+q*up.z];
       const r=radii[n]*(1+.062*Math.cos(3*angle+n*.3824));
       const xyz=v.map((x,j)=>pt[j]+x+r*normal[j]);
       batch.vertex(xyz,normal,color,i/sides,.015+n*.471,light*(.86+n*.085));
       if(i&&n){
          const low=idx+i-sides-2;
          batch.i.push(low,low+1,idx+i,low,idx+i,idx+i-1);
       }
    }
 }
}
