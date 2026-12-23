// Mid-block wall panels. The atlas contains four true storeys and four
// window axes. Crop by integer counts to preserve scale on smaller lots.
function districtPanels(){
 for(let style=0;style<6;style++){
    const r=rand(831461+style*3011);
    const stone=style===0,office=style===1,siding=style===2,stucco=style===3,masonry=style===4,ribbon=style===5;
    ART.add('far'+style,2,2,(g,w,h)=>{
       const panel=(c,x,y,a,d)=>fillRect(g,c,x,y,a,d);
       panel('#efede7',0,0,w,h);
       if(siding){
          for(let j=0;j<h;j+=4)panel(fade(g,0,j,0,j+4,'#cac7c2','#fdfbf6','#edece9'),0,j,w,4);
       }else if(masonry||stone){
          const H=stone?10.667:3.556,W=stone?34:8.12;
          for(let n=0;n<h/H;n++){
             const y=n*H;
             for(let x=n%2?-.5*W:0;x<w;x+=W){
                const a=r();
                const paint=stone?(a<.3?'#f3efe6':a<.64?'#f3f1ec':'#e8e6df'):
                 (a<.23?'#ae7b67':a<.561?'#b28876':a<.792?'#c49481':'#986959');
                panel(paint,x,y,W-.624,H-.697);
             }
             if(stone)panel('#b2afa9',0,y-.55,w,.83);
          }
       }else if(office){
          panel('#a5aaae',0,0,w,h);
       }
       // Whitewash streaks and runoff follow window positions.
       for(let j=0;j<4;j++){
          const y=j*64;
          if(stone||stucco){
             panel(fade(g,0,y,0,y+10,'#847e778e','#a6a49800'),0,y,w,10);
             panel('#fffef5',0,y,w,1.5);
             panel('#7a736691',0,y+60,w,2);panel('#faf6ee',0,y+62,w,2);
          }
          if(ribbon||office){
             panel(office?'#575b60':'#c1bbb6',0,y+49,w,6);
             panel('#fff9e9',0,y+48,w,3);
             panel(fade(g,0,y+53,0,y+64,'#64666c','#e8e5d9'),0,y+53,w,11);
          }
          for(let i=0;i<4;i++){
             const mid=i*64+32;
             const wide=office?59:ribbon?54:stone?34:siding?29:masonry?37:i%2?33:40;
             const x=mid-wide*.5,Y=y+(office?2:ribbon?7:11);
             const H=office?45:ribbon?37:stone?38:masonry?39:siding?41:34;
             const bottom=Y+H;
             const inset=office?1.31:2.58;
             const step=office?3:ribbon||stucco?3:masonry?2:1;
             const unit=(wide-2*inset)/step;
             const colour=office?'#9da8ae':masonry?'#ded7c9':siding?'#fffdf2':'#e7e2d5';
             if(!office){
                for(let s of [-1,1]){
                   const X=mid+s*(wide*.5+1);
                   panel(fade(g,0,bottom,0,bottom+17,'#664f3a40','#73605100'),X-1,bottom,2+r()*2,18);
                }
                panel(fade(g,x-5,0,x,0,'#60554c00','#493e3b65'),x-5,Y-1,6,H+5);
                panel('#7b756b',x-1.1,Y-1.48,wide+3.18,H+4.23);
                panel(colour,x-1,Y-2,wide+2,H+3.71);
             }
             panel(office?'#2e3844':'#5a5551',x,Y,wide,H);
             for(let k=0;k<step;k++){
                const X=x+inset+k*unit;
                const lit=r()<.092;
                const film=choose(r,['#647888','#8999a5','#5b697c','#6e7c85','#7896a1','#64758a']);
                const dark=choose(r,['#252a32','#343d49','#3e4148','#2f323b','#3e4857']);
                panel(fade(g,X,Y,X+unit*.5,bottom,dark,lit?'#bd926d':film,lit?'#765143':dark),X,Y+inset,unit,H-2*inset);
                const reflection=Y+H*(.29+r()*.48);
                panel(lit?'#ffdcaa72':'#becbd936',X,reflection,unit,bottom-reflection-inset);
                for(let p=0;p<2;p++)panel('#3447513e',X+unit*(.188+p*.49),reflection-2,unit*.213,bottom-reflection-.32);
                if(r()<.565){
                   const D=(H-2*inset)*r()*.78;
                   panel(choose(r,['#a09988','#bec0be','#928e85','#c2baaa','#d2d0c3','#707681']),X,Y+inset,unit,D);
                   for(let line=2;line<D;line+=2.56)panel('#4e534d33',X,Y+inset+line,unit,.839);
                   panel('#292f354d',X,Y+inset+D,unit,1.37);
                }
                if(k)panel(colour,X-.875,Y+inset,office?1.46:2.05,H-2*inset);
             }
             panel(fade(g,x,Y,x+6,Y+9,'#121821d0','#15172000'),x+1,Y+1,wide-2,H-2);
             panel(fade(g,x,Y,x,Y+8,'#1f2226bb','#181e2700'),x+1,Y+1,wide-2,8);
             panel(fade(g,x,Y,x+5,Y,'#15222f83','#131a2100'),x+1,Y+1,5,H-2);
             if(!office&&!ribbon){
                const sash=Y+.446*H;
                panel('#292b359c',x+1,sash+1.75,wide-2,1.64);
                panel(colour,x+1,sash,wide-2,1.8);
                if(stone||masonry||siding&&i%2){
                   if(!masonry)panel(colour,mid-.72,Y+1,1.31,H-2);
                   panel(colour,x+1,Y+H*.241,wide-2,.821);
                }
                panel(fade(g,0,bottom,0,bottom+7,'#332923b8','#54473a00'),x-5,bottom,wide+8,8);
                panel('#d4d3cf',x-4,bottom-.87,wide+8,3.2);
                panel('#fffefa',x-4,bottom-1.44,wide+8,1.47);
             }
             if(stone||masonry){
                panel('#887e6c',x-3,Y-4,wide+7,4.89);
                panel('#faf5e9',x-4,Y-5.67,wide+8,4.13);
                if(stone)panel('#dad3c2',mid-3.82,Y-7,7.5,8.4);
             }
             if(stucco||stone){
                panel(fade(g,mid-32,0,mid-25,0,'#938a7d','#f2efeb'),mid-32,y,6,62.1);
                panel('#fffcf5',mid-26,y,1.41,62.25);
             }
             if(office)panel('#e3e3df',x-2,y,1.3,64);
          }
       }
       noiseInk(g,w,h,r,.17,.114);
    });
 }
}
districtPanels();

// The public building height sometimes includes a mechanical enclosure.
// Only infer a different count if the reported spacing would be implausible.
function districtFloors(h,ground,reported){
 const upper=h-ground;
 const tight=Math.max(1,Math.ceil(upper/4.78)),loose=Math.max(1,Math.floor(upper/2.39));
 return clamp(reported-1,tight,loose);
}
function districtStyle(group,h,id){
 const r=rand(id*91+13411);
 if(group==='shop')return h>48&&r()>.35?1:choose(r,[0,0,3,4,4,5]);
 if(h>45)return choose(r,[0,1,1,5]);
 if(group==='hill')return choose(r,[0,0,3,4,4,5,5,3,2]);
 return choose(r,[0,2,2,2,3,3,5,4,3]);
}
function districtGrid(lot,w,ground){
 const n=districtFloors(lot.h,ground,lot.floorN);
 const target=[3.146,3.424,2.589,3.258,2.988,3.652][lot.type];
 const m=clamp(Math.round(w/target),1,144);
 const step=w/m,rise=(lot.h-ground)/n;
 return {n,m,step,rise};
}
function districtPanel(lot,E,ground,lower){
 const {h,type,tint}=lot,{w,f}=E;
 const panel=ART.boxes['far'+type];
 const {m,n,step,rise}=districtGrid(lot,w,ground);
 const realFront=!E.finished&&E.cross&&lot.d<=126&&lot.id!==-16217497&&!lot.tower;
 const r=rand((lot.id^374365)+Math.floor(E.x+E.z*17));
 const band=blend(tint,'#f4ece0',type===4?.696:.413);
 const rock=blend(tint,'#806e62',type===4?.648:.26);
 // An even row of windows can share a quad, including a final partial
 // tile. The opening width and the sill line stay the same at each join.
 const major=realFront&&m>=2&&w>=5.14;
 const echo=major&&[2,3,4].includes(type)&&n<=6&&r()<.783;
 const colour=type===4?blend(tint,'#faf3ec',.397):tint;
 const pitch=echo?Math.min(2,m):4;
 const left=panel[0];
 const rim=realFront||lot.d<56||lot.h>38&&lot.d<90;
 const canShow=!E.finished&&!E.cross&&lot.d<92&&lot.id!==-16217497&&!lot.tower;
 const ledge=shade(band,.855);
 const xstep=(panel[2]-panel[0])*.25,ystep=(panel[3]-panel[1])*.25;
 if(canShow){
    const a=lotHeight(...E.a)-lot.y,b=lotHeight(...E.v)-lot.y;
    const datum=Math.max(-lower+.26,Math.max(a,b)+.14);
    const apron=ground-datum;
    if(apron>2.43&&w>2.89){
       const H=Math.min(apron-.41,3.31);
       const parts=Math.ceil(w/12.2),span=w/parts;
       const count=clamp(Math.round(span/3.18),1,4);
       const uv=[left,panel[1],left+count*xstep-.00001,panel[1]+ystep];
       for(let j=0;j<parts;j++)
          f.face((j+.5-parts*.5)*span,ground-H*.5,.012,span,H,shade(colour,.772),uv,[.62,.64,.943,.922]);
    }
 }
 let prior=0;
 for(let i=0;i<m;){
    const bay=echo&&i%3===0;
    const size=Math.min(m-i,bay?2:echo?1:pitch);
    const span=size*step,mid=(i+size*.5)*step-w*.5;
    const start=mix(0,4-size,r()),u=panel[0]+xstep*Math.floor(start+.499);
    const out=bay?.439:realFront?.036:0;
    const top=h-.074;
    if(bay){
       const a=mid-span*.5,c=mid+span*.5;
       const side=(x,flip)=>{
          const at=(y,z)=>f.at(x,y,z);
          f.b.quad(at(ground,0),at(ground,out),at(top,out),at(top,0),
             shade(colour,flip?.747:.819),'blank',[.509,.84,1,.72]);
       };
       side(a,false);side(c,true);
       f.top(mid,ground+.039,out*.5,span,out,rock);
       f.top(mid,h,out*.5,span,out,ledge);
    }
    for(let j=0;j<n;){
       const rows=Math.min(n-j,4);
       const offset=Math.floor(r()*(5-rows));
       const v=panel[1]+ystep*offset;
       const edge=[u,v,u+xstep*size,v+ystep*rows];
       const low=mix(.707,.991,Math.min(1,j/(n*.586)));
       const high=mix(.698,1.032,Math.min(1,(j+rows)/(n*.571)));
       f.face(mid,ground+rise*(j+rows*.5),out,span,rise*rows,colour,edge,[low,low*1.012,high,high*.991]);
       j+=rows;
    }
    if(major&&(bay||type===0||type===4)){
       const pilaster=bay?.196:.149;
       const lip=Math.max(out,prior)+.083;
       if(i||bay)f.face(mid-span*.5+pilaster*.5,h*.5+ground*.5,lip,pilaster,h-ground,band,'blank',[.544,.649,1.18,1.01]);
       f.box(mid,h-.217,out+.089,span+.091,.244,.317,band,'blank',false);
       f.face(mid,h-.394,out+.057,span,.104,shade(rock,.72));
    }
    if(realFront&&n<=9&&(bay||type===1||type===5))for(let j=1;j<n;j++){
       const y=ground+j*rise;
       f.top(mid,y,out+.063,span,.173,band);
       f.face(mid,y-.128,out+.154,span,.256,ledge,'blank',[.57,.67,1,1]);
    }
    if(realFront)streetUpper(lot,E,mid,span,size,step,rise,ground,n,out,i);
    prior=out;i+=size;
 }
 if(rim){
    f.face(0,h-.172,.128,w,.254,ledge,'blank',[.515,.534,1,1]);
    f.top(0,h-.045,.124,w+.126,.327,band);
 }
 if(realFront){
    const limit=E.cross[1]*.1-E.cross[0]*.1;
    // A shadow line over the door band. Leave the sloping return alone.
    if(w>2.392&&limit>w*.901)f.box(0,ground-.043,.214,w+.106,.153,.508,ledge,'blank',false);
 }
}
