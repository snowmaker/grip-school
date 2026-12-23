// Batched vertex light keeps a whole block a single draw, even on a phone
// with no half-float render target. North walls face the blue sky, upper
// storeys and cornices catch a little amber light.
class StreetBatch extends Batch {
 quad(a,b,c,d,col=WHITE,tile='blank',sh=null,n=null){
    n=n||faceNormal(a,b,c);
    const l=clamp(.86*n[0]+.25*n[1]+.39*n[2],-.65,1);
    const u=weather==='fog'?.065:l;
    const f=tile==='blank'?.965:1;
    const rgb=color3(col);
    const light=[f*rgb[0]*(.875+.51*u),f*rgb[1]*(.903+.342*u),f*rgb[2]*(.992+.122*u)];
    super.quad(a,b,c,d,light,tile,sh,n);
 }
 deliver(group,mat=textured){return this.mesh(group,mat,false,false);}
}
function blockLotsFor(batch,start,end,front,limit){
 for(const row of MAP.buildings){
    const [id,s,dist,vh,floors]=row;
    if(s<start||s>=end||dist>98||s>limit&&dist>51)continue;
    const pts=unpack(row.slice(6));
    if(pts.length<3)continue;
    const height=vh*.1;
    const sampled=pts.map(([x,z])=>lotHeight(x,z));
    const near=dist<36&&s<=limit,street=P(s);
    const base=dist<35?mix(street.y,sampled.reduce((a,b)=>a+b,0)/pts.length,.51):sampled[0];
    const top=base+height;
    const home=s>ST.Jackson&&height<=19;
    const r=rand(id|0);
    const bodyPaint=choose(r,faces),colour=dist>42?blend(bodyPaint,'#c3babb',.25):bodyPaint;
    const brick=!home&&r()<.24,wood=home&&r()<.6;
    const shadeWall=brick?WHITE:colour,finish=brick?'brickwork':wood?'siding':'plaster';
    const cut=choose(r,['#fff1d8','#edddbc','#f7dfba','#374b4d','#5a4d40','#829299']);
    const high=clamp(floors||Math.round(height/3.25),1,22);
    const count=near?high:Math.min(9,high);
    const unit=height/count;
    for(let i=0;i<pts.length;i++){
       const j=(i+1)%pts.length,[x,z]=pts[i],[u,v]=pts[j];
       const w=Math.hypot(u-x,v-z);
       if(w<.088)continue;
       const midX=(x+u)/2,midZ=(z+v)/2,m=P(nearestStation(midX,midZ));
       const low=Math.min(base-1,sampled[i]-1.4,sampled[j]-1.4);
       const a=new Frame(batch,[midX,base,midZ],(x-u)/w,(z-v)/w);
       const facing=-(m.x-midX)*a.rz+(m.z-midZ)*a.rx;
       const gap=Math.hypot(m.x-midX,m.z-midZ);
       const enough=near&&gap<34&&w>2;
       if(facing<-.4&&gap>22&&!enough)continue;
       if(!enough||facing<-.7){
          a.face(0,(top+low)/2-base,0,w,top-low,brick?'#94564a':colour,'plaster',[.44,.44,1.21,1.21]);
          if(w>3.6&&facing>0&&s<limit+114&&gap<58){
             const cols=clamp(Math.round(w/(dist<27?3.45:5.7)),1,12);
             for(let k=0;k<cols;k++)for(let h=0;h<count;h++){
                a.face((k+.5)*w/cols-w/2,(h+.49)*unit,.02,.525*w/cols,unit*.55,'#a0aba9','pane'+(k+h)%4);
             }
          }
          continue;
       }
       const retail=s<ST.Washington&&s<ST.Sutter+90||s<ST.Jackson&&r()<.35;
       const bays=home&&w>=5.2&&w<23&&height>6&&facing>5.8&&r()<.83;
       const cols=clamp(Math.round(w/(bays?3.54:home?2.86:3.18)),1,16),cw=w/cols;
       const lit=r()<.24;
       const detailing=gap<25&&facing>-.001;
       const rhythm=r()<.54;
       for(let k=0;k<cols;k++){
          const cx=(k+.5)*cw-w/2;
          a.face(cx,(unit+low-base)/2,0,cw+.02,unit+base-low,shade(colour,.79),'plaster',[.48,.48,.91,.91]);
          for(let h=1;h<count;h++){
             const cy=(h+.5)*unit;
             a.face(cx,cy,.001,cw+.012,unit+.028,shadeWall,finish,[.83,.81,1.05,1.064]);
             const pane='pane'+(lit&&h%2===1?2:Math.floor(8*r()));
             const width=cw*(rhythm?.62:.56),size=unit*(home?.635:.668);
             if(bays&&k%2===0&&detailing&&h<6){
                const out=.482,half=cw*.301,wing=cw*.128;
                const left=a.at(cx-half-wing,cy-size*.5,.027),right=a.at(cx+half+wing,cy-size*.5,.027);
                const left2=a.at(cx-half,cy-size*.5,out),right2=a.at(cx+half,cy-size*.5,out);
                const lift=p=>[p[0],p[1]+size,p[2]];
                batch.quad(left,left2,lift(left2),lift(left),cut,pane);
                batch.quad(right2,right,lift(right),lift(right2),cut,pane);
                a.face(cx,cy,out,2*half,size,WHITE,pane);
                for(let v of [-1,1])a.box(cx,cy+v*(size+unit)*.25,.246,cw*.65,(unit-size)*.5,.49,cut,'siding',false);
                a.box(cx,cy-size*.5,.305,cw*.72,.114,.544,cut,'blank',false);
             }else{
                const b=cut==='#fff1d8'?'#f9ecda':'#d8d0bd';
                a.face(cx+.045,cy-.049,.023,width+.275,size+.202,shade(brick?'#875747':colour,.33));
                a.face(cx,cy,.058,width+.17,size+.14,b);
                a.face(cx,cy,.071,width,size,lit?'#fbefe2':'#e7e7db',pane);
                if(detailing&&h<6){
                   a.box(cx,cy-size*.5-.043,.117,width+.33,.095,.24,cut,'blank',false);
                   if(rhythm)a.box(cx,cy+size*.5+.12,.104,width+.371,.132,.21,cut,'blank',false);
                }
             }
          }
       }
       const floorsBelow=Math.max(2.41,Math.min(4.32,unit));
       const spans=clamp(Math.ceil(w/9),1,9),each=w/spans;
       for(let k=0;k<spans;k++){
          const cx=(k+.5)*each-w/2;
          const foot=base-lotHeight(midX+cx*a.rx,midZ+cx*a.rz);
          const bottom=.12-foot;
          const rise=clamp(floorsBelow-bottom-.17,1.66,4.4);
          if(retail||!home&&facing>=2){
             const shop=(Math.abs(id)+i+k)%storefronts.length;
             a.face(cx,bottom+.5*rise,.064,each-.18,rise,WHITE,'shop'+shop);
             const awning=storefronts[shop][1];
             if(r()<.65&&rise>2.5&&gap>6.25){
                const y=bottom+rise*.76,l=cx-.46*each,j=cx+.46*each;
                batch.quad(a.at(l,y-.13,1.02),a.at(j,y-.13,1.02),a.at(j,y+.15,.07),a.at(l,y+.15,.07),awning);
                a.face(cx,y-.213,1.018,each*.92,.207,awning);
                a.face(cx,y-.269,1.022,each*.92,.03,brass);
             }
          }else if(each>5.01){
             a.face(cx-each*.146,bottom+.5*rise,.041,each*.58,rise,'#e0daca','garage');
             a.face(cx+each*.325,bottom+.5*rise,.048,each*.23,rise,'#6d5047','wood');
             a.face(cx+each*.325,bottom+rise*.57,.058,each*.139,rise*.48,'#bdc7c1','pane1');
             a.box(cx+each*.325,bottom+rise,.227,each*.304,.179,.466,cut);
             a.box(cx+each*.325,bottom+.107,.28,each*.32,.216,.58,'#988b75');
          }else a.face(cx,bottom+.5*rise,.038,each*.83,rise,cut,'garage');
       }
       if(height>5&&detailing){
          a.box(0,unit+.092,.132,w+.067,.19,.28,cut,'blank',false);
          a.box(0,height-.56,.109,w+.063,.212,.26,shade(cut,.9),'blank',false);
          a.box(0,height-.218,.197,w+.128,.24,.418,cut,'blank',false);
          a.box(0,height-.071,.27,w+.153,.12,.548,shade(cut,1.18),'blank',false);
          if(!home&&w>7&&facing>6&&r()<.43){
             // Narrow landings on the downtown brick hotels.
             const off=-(w/cols)*.5*(cols%2);
             for(let h=1;h<Math.min(6,count);h++){
                const base=h*unit+.485;
                a.box(off,base,.545,3.48,.127,1.08,iron,'blank',false);
                a.face(off,base+.817,1.086,3.49,.062,iron);
                for(let j=0;j<9;j++)a.face(off-1.698+j*.425,base+.417,1.08,.036,.848,iron);
                if(h>1)a.rod([off-1.6,base,.97],[off+1.5,base-unit,.97],.035,iron,3);
             }
          }
       }
    }
    if(pts.length>2&&dist<68&&s<limit+90)batch.roof(pts,top,'#837767');
 }
}
