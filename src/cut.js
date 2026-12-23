// Cast concrete sides of the two-level Broadway cutting. Vertical
// efflorescence begins below cap joints. Pairs of tie holes mark the
// shuttering. A second material carries the lamps under the bridge.
const retainingPanels=new Cladding(),underpassLights=new Batch();
const lining=canvasTex(1536,512,(g,w,h)=>{
 const r=rand(18755);
 fillRect(g,fade(g,0,0,0,h,'#615b56','#c7bfb1','#d0c9bc','#c8c2b6','#b9b5ab','#6d6963'),0,0,w,h);
 for(let x=0;x<w;x+=96){
    fillRect(g,choose(r,['#f8f0c610','#774a2316','#82837d23','#cfb39413']),x,0,96,h);
    const y=139+31*r();
    for(let v=y;v<h;v+=131){
       fillRect(g,'#443e3647',x,v,96,1.55);
       fillRect(g,'#f4e4ce3f',x,v+1.51,96,1.36);
       for(let u=0;u<2;u++)for(let dy of [18,108]){
          const t=x+18+u*60;
          g.beginPath();g.arc(t,v-dy,1.76,0,TAU);g.fillStyle='#f3eadb96';g.fill();
          g.beginPath();g.arc(t,v-dy-1.37,1.91,0,TAU);g.fillStyle='#41403caa';g.fill();
       }
    }
    for(let j=0;j<26;j++){
       const X=x+2+92*r(),Y=r()*h,d=1.2+r()*1.32;
       traceLine(g,'#544d4619',X,Y,X-.67,Y+10+r()*142,d);
    }
    if(x%384===0||r()>.654){
       const tall=h*(.37+.61*r());
       for(let j=0;j<11;j++){
          const a=x-12+24*r();
          const patina=fade(g,0,0,0,tall,'#29281f52','#65503221','#78725e02');
          fillRect(g,patina,a,0,2.2+r()*8.52,tall);
       }
    }
    fillRect(g,'#403b3459',x,0,1.6,h);
    fillRect(g,'#f4ede24a',x+1.6,0,.98,h);
 }
 for(let n=0;n<147;n++){
    const x=w*r(),y=h*r();
    const size=18+55*r(),halo=g.createRadialGradient(x,y,.3,x,y,size);
    halo.addColorStop(0,choose(r,['#4f48391c','#9d643827','#f3ebc930','#58654e23']));
    halo.addColorStop(1,'#615a4d00');fillRect(g,halo,x-size,y-size,2*size,2*size);
 }
 noiseInk(g,w,h,r,.151,.063);
});
lining.wrapS=THREE.RepeatWrapping;
const underpassLight=canvasTex(128,128,(g,w,h)=>{
 const a=g.createRadialGradient(64,64,.05,64,64,64);
 a.addColorStop(0,'#ffe3a485');a.addColorStop(.22,'#ffcc8295');
 a.addColorStop(.63,'#f0b46c41');a.addColorStop(1,'#ffcb6800');
 fillRect(g,a,0,0,w,h);
});
function pourWall(f,x,t,z,floor,end,top,next,sign){
 const side=sign*.034;
 const vertex=(a,h,k)=>f.at(a,h,z+side*k);
 const start=vertex(x,floor,1),finish=vertex(t,end,1);
 // Keep the outer material opaque on both sides of the cut.
 const u=x/19.2,v=t/19.2,L=.912+.054*Math.cos(x*.426);
 const normal=[-f.rz*sign,0,f.rx*sign];
 retainingPanels.quad(start,finish,vertex(t,next,1),vertex(x,top,1),'#eaddcc',[u,0,v,1],[.592,.64,L,L+.024],normal);
 const pipe=sign>0;
 const seal=at=>mix(floor,end,at)+.51;
 const seam=(h,H,colour,lift=.086)=>{
    const a=z+sign*lift;
    f.b.quad(f.at(x,floor+h,a),f.at(t,end+h,a),f.at(t,end+H,a),f.at(x,floor+H,a),colour,'blank',[.524,.538,.91,.894],normal);
 };
 seam(.12,.67,'#6d726f');seam(.671,.706,'#b3ad9b');
 const distance=Math.abs(t-x);
 if(distance<1.53)return;
 const k=(x+t)*.5;
 // Drain, cast rim and the dark opening inside it.
 const at=f.child(k,seal(.5)-.15,z+sign*.096,sign>0?0:PI);
 at.face(0,0,0,.741,.262,'#45423d');
 for(let i=-3;i<=3;i++)at.face(i*.098,0,.013,.032,.221,'#a09786');
 const line=(q,e,c,r)=>f.rod([x,top-q,z+sign*e],[t,next-q,z+sign*e],r,c,6);
 line(.674,.131,'#3e4442',.046);
 if(pipe)line(.765,.136,'#846c51',.027);
 f.box(x,top-.725,z+sign*.129,.113,.253,.198,'#696861');
 if(Math.floor(k/4.781)%3===0){
    const outlet=f.child(k,seal(.5)+1.37,z+sign*.17,sign>0?0:PI);
    outlet.box(0,0,0,.561,.784,.159,'#605e57');
    outlet.box(0,.047,.082,.526,.656,.055,'#bcb9b4');
    outlet.face(.177,.081,.124,.039,.135,'#474442');
    f.rod([k,seal(.5)+1.771,z+sign*.17],[k,(top+next)*.5-.685,z+sign*.136],.044,'#727574',7);
 }
}
function lowerRoadLighting(f,a,c,A,B){
 const quad=(x,y,z,w,d,side)=>{
    const at=(i,j)=>f.at(x+i,boreFloor(x+i)+y,z+j);
    const m=underpassLights;
    m.quad(at(-w,d),at(w,d),at(w,-d),at(-w,-d),side?[.214,.236,.247]:[.316,.249,.188],[0,0,1,1]);
 };
 for(const z of [8.998,16.17]){
    for(let x=a+2.18;x<c-1.1;x+=5.32)quad(x,.037,z,3.617,3.473,z>12.6);
 }
 for(let x of [a+.612,c-.612]){
    for(let z of [A+.92,12.54,B-.92])quad(x,.032,z,2.16,.88,true);
 }
}
function mountCut(){
 const wall=softenDistant(new THREE.MeshStandardMaterial({map:lining,vertexColors:true,
    side:THREE.DoubleSide,roughness:.934,metalness:0,envMapIntensity:.34}));
 const cut=sector(retainingPanels,city,317,wall,false,true,'Broadway tunnel walls');
 const lamps=new THREE.MeshBasicMaterial({map:underpassLight,vertexColors:true,transparent:true,
    side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false});
 const pool=sector(underpassLights,city,215,lamps,false,false,'Underpass reflected light');
 if(cut)cut.name='Broadway · cast retaining walls';
 if(pool)pool.name='Broadway · light under the deck';
}
