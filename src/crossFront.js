// Additional ranges face one of the side streets, the plaza, or a station
// seen at a grazing angle. Centre-derived facade tests lose these corners.
const lowerBays=[];
function crossStreetFront(lot,E,range){
 const [start,end,clearance]=range;
 const low=start*.1,high=Math.min(E.w,end*.1),width=high-low;
 if(width<1.44)return;
 const index=Math.floor(lot.s/58);
 if(!frontCache.has(index))frontCache.set(index,new Batch());
 const f=new Frame(frontCache.get(index),E.f.at(0,0,.119),E.f.rx,E.f.rz);
 const district=lot.group,core=district==='shop'||lot.s>3210;
 const salt=Math.round(E.x*43-E.z*107);
 const r=rand(lot.id*3+salt);
 const shops=core||district==='hill'&&lot.h>21&&r()>.4||lot.s>2075&&lot.s<2410&&r()>.5;
 const trim=blend(lot.tint,'#e6dfcd',.6),base=blend(lot.tint,'#806c59',.38);
 const dark=choose(r,['#3b3936','#3b4541','#5a4436','#4d3534','#61594e']);
 const light=shade(trim,.87),ink=shade(dark,.81),preferred=shopNumber(lot,2,r);
 const bays=Math.max(1,Math.round(width/(shops?6.44:4.68))),span=width/bays;
 const grade=u=>{const [x,,z]=f.at(u);return lotHeight(x,z)-lot.y+.149;};
 const limit=E.podium??Math.min(4.25,lot.h*.46);
 for(let j=0;j<bays;j++){
    const a=low-E.w*.5+j*span,u=a+span*.5;
    const y=grade(u),l=grade(a),h=grade(a+span);
    const bottom=Math.min(y,l,h)-.405;
    const top=Math.min(lot.h-.12,Math.max(limit,Math.max(l,h)+2.78));
    const height=top-y;
    if(height<1.3)continue;
    const g=f.child(u,y,0);
    const near=lot.d<32&&Math.hypot(E.x-P(lot.s).x,E.z-P(lot.s).z)<66&&clearance<326;
    const windows=clamp(Math.floor((height-2.05)/3.38),0,7);
    const storey=Math.min(height-.15,Math.max(2.35,height-3.16*windows));
    const panel=span-.184;
    const glassTop=Math.min(storey-(shops?.72:.19),3.18);
    // The light band at ground level uses the colour of the same building.
    // Project a short head and sill even on the far side of a crossing.
    const sign=shops&&glassTop>1.2&&span>3.69&&(j%2===0||!near)?marketTenant(lot,g,preferred,j):preferred;
    const visible=!near&&lot.d<119&&span>2.247;
    const byPark=Math.abs(lot.s-ST.Broadway)<68&&lot.d<111;
    const furnished=near||byPark||lot.d<42&&clearance<390;
    const wallFamily=lot.type===4?'masonry':lot.type===2?'clapboard':shops?'limestone':'stucco';
    const body=lot.type===4?blend(lot.tint,'#976453',.527):blend(lot.tint,base,.318);
    const shadeStone=near?shade(trim,.904+j%2*.025):shade(body,.857+j%2*.025);
    lowerBays.push([lot.footprint,E.i,j,u,y,top,glassTop]);
    // Pitch the plinth from the actual pavement at each end. The floors
    // and windows above the masonry stay level, including on the steepest lots.
    wallFace(g,0,(top+bottom)*.5-y,0,span+.006,top-bottom,shadeStone,near?(shops?'limestone':'stucco'):wallFamily,[.51,.53,.957,.97]);
    g.b.quad(f.at(a,l-.24,.015),f.at(a+span,h-.24,.015),f.at(a+span,Math.max(h,l)+.235,.015),f.at(a,Math.max(h,l)+.235,.015),
       base,'limestone',[.5,.48,.85,.89]);
    if(glassTop>1.2){
       if(shops){
          const count=span>5.45?3:span>3.5?2:1,unit=panel/count;
          g.face(0,glassTop*.5,.034,panel,glassTop,dark);
          for(let k=0;k<count;k++){
             const x=(k+.5-count*.5)*unit;
             const door=count>=2&&k===(j%2?0:count-1);
             const on=door?0:.171;
             const W=door?Math.min(unit-.133,1.57):unit-.126;
             if(furnished)displayCase(g,x,(glassTop+on)*.5,.061,W,glassTop-on-.069,sign,j+k,door);
             else g.face(x,(glassTop+on)*.5,.046,W,glassTop-on-.069,WHITE,door?'door'+((lot.id+j)&3):'store'+((j*5+k+salt)&7),
                [.72,.742,1.19,1.27]);
             if((near||visible)&&k)g.box(x-unit*.5,glassTop*.5,.093,.085,glassTop,.106,dark,'blank',false);
          }
          const sy=glassTop+.316;
          g.face(0,sy,.08,panel,.619,dark);
          if(span>3.69&&(j%2===0||!near))fascia(g,sign,0,sy,.091,panel-.086,.532);
          else if(span>2.68)g.face(0,sy,.088,panel-.086,.485,trim,'win10');
          if((near||byPark)&&span>3.8&&j%3!==1&&glassTop>2.49)
             canopyRoof(g,glassTop+.026,span-.179,canopy[sign%canopy.length],sign%4===2?'striped':'solid',1.12);
          if(visible&&!byPark&&lot.d>31&&span>3.42&&glassTop>2.47&&((salt+lot.id+j)&3)===0){
             const reach=Math.min(1.24,clearance*.013);
             const cloth=choose(rand(lot.id+salt+j),['#843e38','#485749','#796345','#56333b','#214547']);
             g.b.quad(g.at(-panel*.5,glassTop-.279,reach),g.at(panel*.5,glassTop-.279,reach),
                g.at(panel*.5,glassTop,.083),g.at(-panel*.5,glassTop,.083),cloth);
             g.face(0,glassTop-.367,reach,panel,.176,shade(cloth,.71));
             g.face(0,glassTop-.461,reach+.01,panel,.043,trim);
          }
          g.face(0,sy+.357,.093,panel+.118,.102,light);
       }else{
          const frontDoor=span<3.13||j%3===0;
          const type=frontDoor?'door'+((lot.id+j)&3):'win'+((lot.id+j*3)&7);
          const wh=Math.min(glassTop-.19,frontDoor?2.287:1.484);
          const mid=frontDoor?wh*.5+.034:Math.min(1.558,glassTop-wh*.5-.06);
          const ww=Math.min(panel-.11,frontDoor?1.178:2.216);
          g.face(0,mid,.045,ww+.19,wh+.164,ink);
          if(furnished&&frontDoor){
             entrance(g,0,mid,.062,ww,wh,lot.id+j);
             if(!near)thresholdReturn(g,ww,light);
             if(!near&&byPark&&glassTop>2.61)shopBrackets(g,-ww*.744,ww*.744,mid+wh*.5+.287,ink,lot.id+j);
          }
          else if(furnished)sash(g,0,mid,.062,ww,wh,light,lot.id+j);
          else g.face(0,mid,.062,ww,wh,WHITE,type);
          if(visible){
             const paint=frontDoor?trim:light;
             for(const q of [-1,1]){
                const x=q*(ww+.133)*.5;
                g.face(x,mid,.116,.126,wh+.174,paint,'blank',[.65,.73,.941,.97]);
                g.b.quad(g.at(x,mid-wh*.5,.033),g.at(x,mid-wh*.5,.119),
                   g.at(x,mid+wh*.5,.119),g.at(x,mid+wh*.5,.033),shade(paint,.46));
                if(frontDoor&&span>4.08){
                   const wx=q*(ww+span)*.251;
                   g.face(wx,mid+.178,.044,.819,1.438,ink);
                   if(byPark)sash(g,wx,mid+.178,.078,.747,1.355,trim,lot.id+j+q);
                   else g.face(wx,mid+.178,.078,.747,1.355,WHITE,'win'+((j+(q+1)*2+salt)&7));
                   g.face(wx,mid-.523,.136,.922,.133,paint);
                }
             }
             const width=ww+.526;
             const y=mid+wh*.5+.134;
             g.face(0,y,.226,width,.156,paint,'blank',[.572,.604,1,1]);
             g.top(0,y+.078,.098,width,.268,trim);
             if(!frontDoor){
                g.face(0,mid-wh*.5-.097,.187,width,.124,base);
                g.top(0,mid-wh*.5-.031,.091,width,.203,paint);
             }
          }
          if(near){
             g.box(0,mid-wh*.5-.05,.09,ww+.259,.121,.264,base,'blank',false);
             g.box(0,mid+wh*.5+.08,.12,ww+.35,.174,.282,light,'blank',false);
             if(span>=4.32&&frontDoor){
                for(let q of [-1,1])g.face(q*span*.303,mid+.19,.04,span*.152,1.414,WHITE,'win1');
             }
          }
       }
    }
    if(visible){
       g.face(0,height-.117,.154,span+.013,.181,shade(trim,.815),'blank',[.5,.611,1,1]);
       g.face(0,height-.293,.143,span,.185,shade(base,.619));
       if(shops||j%2===0){
          g.face(-span*.5+.066,(height+bottom-y)*.5,.129,.209,top-bottom,shade(trim,.83),'blank',[.543,.572,.95,.91]);
       }
    }
    if(near){
       g.box(-span*.5+.066,(height+bottom-y)*.5,.098,.198,top-bottom,.189,light,'blank',false);
       g.box(0,height-.057,.11,span+.018,.115,.276,trim,'blank',false);
    }
    if(windows){
       const rows=(height-storey)/windows,cols=Math.max(1,Math.round(span/2.92));
       const unit=span/cols;
       for(let i=0;i<windows;i++)for(let k=0;k<cols;k++){
          const x=(k+.5-cols*.5)*unit,mid=storey+rows*(i+.5);
          const width=Math.min(unit*.636,2.082),h=Math.min(rows*.59,2.21);
          g.face(x,mid,.016,width+.135,h+.193,shade(base,.73));
          if(near&&i<2)sash(g,x,mid,.038,width,h,trim,i+lot.id+k);
          else g.face(x,mid,.038,width,h,WHITE,'win'+((i+lot.id)&7));
          if(near)g.box(x,mid-h*.5-.057,.083,width+.284,.118,.268,trim,'blank',false);
       }
    }
 }
}
