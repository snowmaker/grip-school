// Raised masonry base of the Nob Hill hotel. The grade changes by a full four floors
// along California, so each arch is set individually on the intersecting street.
function hotelFront(lot,e){
 const b=new Batch(),f=new Frame(b,e.f.at(0,0,.081),e.f.rx,e.f.rz);
 const w=e.w,top=lot.h-.2;
 const n=Math.round(w/4.93),size=w/n;
 const stone='#d4bfa3',cut='#eedcc0',shadow='#796d61',green='#344e47';
 const r=rand(lot.id+Math.round(e.w));
 for(let j=0;j<n;j++){
   const x=size*(j+.5-n/2),[X,_,Z]=f.at(x);
   const base=lotHeight(X,Z)-lot.y;
   const g=f.child(x,base+.14,0);
   const h=top-base-.14,doorH=clamp(h*.41,3.16,5.42);
   g.face(0,h/2-.85,0,size+.03,h+1.7,stone,'limestone',[.53,.55,.94,1]);
   g.box(0,.19,.05,size+.035,1.44,.26,shadow,'limestone',false);
   const gate=doorH>3.52;
   if(gate){
     const rad=1.545,capH=doorH-1.28;
     g.face(0,capH/2+.31,.061,rad*2,capH-.62,'#463d3b');
     g.face(0,capH/2+.33,.086,rad*2-.12,capH-.72,WHITE,'win'+(j%4));
     for(let k=0;k<11;k++){
       const a=PI*k/11,q=PI*(k+1)/11;
       const p=(t,l)=>g.at(Math.cos(t)*l,capH+Math.sin(t)*l,.089);
       b.tri(g.at(0,capH,.089),p(a,rad),p(q,rad),green);
       b.quad(p(a,rad),p(a,rad+.33),p(q,rad+.33),p(q,rad),shade(cut,.93+r()*.12));
       if(k>0)g.rod([0,capH,.096],[rad*Math.cos(a),capH+rad*Math.sin(a),.096],.032,cut,4);
     }
     for(let side of [-1,1])g.box(side*(rad+.16),capH/2,.083,.32,capH,.185,cut,'blank',false);
     g.box(0,capH,.123,3.96,.2,.29,cut,'blank',false);
     g.box(0,capH+rad,.188,.39,.74,.32,cut,'blank',false);
   }
   const len=h-doorH-1.16,rows=Math.max(0,Math.floor(len/2.64));
   for(let k=0;k<rows;k++){
     const y=h-.58-(k+.5)*len/rows;
     for(let dx of [-.85,.85]){
       g.face(dx,y,.014,1.48,2.19,shadow);
       g.face(dx,y,.026,1.31,2.03,WHITE,'win'+choose(r,[1,3,8,9]));
     }
     g.box(0,y-1.09,.105,3.53,.16,.25,cut,'blank',false);
   }
   g.box(-size/2,h/2,.086,.4,h,.39,cut,'blank',false);
   g.box(-size/2,.62,.186,.65,1.52,.62,stone,'blank',false);
   g.box(-size/2,h-.44,.182,.71,.64,.69,cut,'blank',false);
   g.box(0,h+.45,.2,size-.16,.73,.52,'#5e7149','blank',false);
   if(j%3===0)g.box(-size/2,h+.44,.09,.67,1.34,.77,stone);
 }
 cornice(f,top,e.w,cut,.83,1);
 f.box(0,top-.55,.186,e.w,.11,.57,shadow,'blank',false);
 f.box(0,top+1,.183,e.w,.112,.26,iron,'blank',false);
 sector(b,city,225);
}
const towerLamps=[];
function signalCabin(){
 const b=new Batch(),f=routeFrame(b,ST.California-9.97,6.51,.18);
 const stick='#48564a',base='#435247',mustard='#ca9448',trim='#faf0d0',glass='#456271';
 ART.add('signal',2,1,(g,w,h)=>{
    fillRect(g,'#2b443f',0,0,w,h);outline(g,'#fae1a4',5,5,w-10,h-10,3);
    ink(g,'#f7e8c1','P O W E L L',w/2,h*.36,30,w-32);
    ink(g,'#f7e8c1','SIGNAL  TOWER',w/2,h*.68,25,w-32);
 });
 f.box(0,.142,0,2.86,.626,2.98,'#aa9d86','limestone');
 f.box(0,1.68,0,2.32,2.51,2.32,base,'clapboard');
 f.box(0,2.72,0,2.65,.91,2.65,mustard,'clapboard');
 f.box(0,3.24,0,2.85,.17,2.85,trim);
 f.box(0,4.11,0,2.65,1.68,2.65,glass,'win11');
 f.box(0,5,0,2.87,.25,2.87,stick);
 for(let j=0;j<4;j++){
   const g=f.child(0,0,0,PI*j/2);
   g.box(0,.56,1.163,2.46,.3,.16,mustard);
   if(j===3)g.face(0,1.44,1.19,1,2.25,WHITE,'door2');
   else{
     for(let dx of [-.556,.556])g.face(dx,1.53,1.185,.79,1.07,WHITE,'win4');
     g.face(0,2.765,1.339,1.53,.692,WHITE,'signal');
   }
   for(let dx of [-1.28,-.43,.43,1.28]){
     g.box(dx,4.1,1.342,.098,1.77,.103,trim);
   }
   g.box(0,4.62,1.343,2.72,.092,.1,trim);
   g.box(0,5.15,1.56,3.24,.17,.23,trim);
   for(let side of [-1,1])g.rod([side*1.09,2.04,1.16],[side*1.22,2.77,1.46],.082,trim,4);
   b.tri(g.at(-1.78,5.22,1.78),g.at(1.78,5.22,1.78),g.at(0,6.35,0),base);
   g.rod([-1.76,5.25,1.76],[0,6.37,0],.056,iron,4);
 }
 f.rod([0,6.17,0],[0,6.72,0],.12,mustard,9,.069,true);
 f.box(0,4.14,1.49,.38,.85,.176,iron);
 for(let k=0;k<2;k++){
    const y=3.96+.36*k,lens=new Batch();
    f.rod([0,y,1.563],[0,y,1.66],.143,k?'#682e29':'#31433b',12,.14,true);
    lens.rod(f.at(0,y,1.659),f.at(0,y,1.671),.141,k?[3.18,.025,.016]:[.06,1.68,.65],16,.14,true);
    const lit=lens.mesh(city,worldMaterial,false,false);
    lit.visible=!k;towerLamps.push(lit);
 }
 sector(b,city,250);
}
signalCabin();
