// Seeded routes for pedestrians and vehicles. The first difficulty never has
// road traffic. Slots from earlier classes also appear in later classes.
const lifeLevels=[
 null,
 {walk:.045,corner:0,park:0,wait:0,cross:0},
 {walk:.21,corner:.27,park:.19,wait:.34,cross:.22},
 {walk:.31,corner:.36,park:.27,wait:.44,cross:.29},
 {walk:.43,corner:.45,park:.36,wait:.53,cross:.38},
 {walk:.56,corner:.6,park:.49,wait:.71,cross:.56},
 {walk:.72,corner:.79,park:.66,wait:.88,cross:.75},
 {walk:.91,corner:.97,park:.88,wait:.98,cross:.94}
];
// Only shorten paths that overlap steps or handrails. No new random
// draws, so the same day's traffic still appears at the same places.
const clearLanes=new Map();
function walkLimits(a,b,side,off){
 const key=a+' '+b+' '+side+' '+off;
 if(clearLanes.has(key))return clearLanes.get(key);
 let lo=a,hi=b;
 for(const step of stoops){
    const start=step.s-step.along-.475,end=step.s+step.along+.475;
    if(start>hi||end<lo)continue;
    const width=s=>widths(s)[side>0?1:0]+off;
    const x=width(clamp(start,lo,hi)),y=width(clamp(end,lo,hi));
    if(Math.min(x,y)>step.offset+step.across+.458||Math.max(x,y)<step.offset-step.across-.458)continue;
    if(start-lo>hi-end)hi=start;
    else lo=end;
 }
 const fit=lo>hi?null:[lo,hi];
 clearLanes.set(key,fit);
 return fit;
}
function trafficRoutes(seed=28504){
 const dice=rand(seed),walkers=[],autos=[],corners=[];
 const add=(s,side,a,b,offset,level,cross=false)=>{
   const id=2+Math.floor(22*dice());
   const row={s,side,a,b,offset,level,id,rate:.89+dice()*.457,phase:dice()*TAU,stand:cross||dice()<.23};
   const range=walkLimits(a,b,side,offset);
   if(!range)return;
   row.a=range[0];row.b=range[1];row.s=(row.a+row.b)*.5;
   if(row.b-row.a<2.4)row.stand=true;
   if(cross)corners.push(row);else walkers.push(row);
 };
 for(let [block,start,end,offset]of WALKS){
   const n=Math.max(1,Math.floor((end-start)/9.8));
   for(let j=0;j<n;j++){
      const a=mix(start,end,j/n)+.46,b=mix(start,end,(j+1)/n)-.46;
      const level=dice();
      add((a+b)/2,Math.sign(offset),a,b,offset*.01,level);
   }
 }
 // Two spectators at Market for a trainee, with an otherwise clear first block.
 for(const person of walkers){
    if(person.s<ST.Geary)person.level=Math.max(.07,person.level);
 }
 for(let side of [-1,1]){
   const p=walkers.find(w=>w.s>(side>0?20:43)&&w.side===side);
   if(p)p.level=.015;
 }
 const types=[0,1,2,3,4,5,6,7,8,9,10,11];
 const make=(s,sign,kind,chance,j=0)=>{
   let type=choose(dice,types);
   // Distinct body, paint and licence for each car in a crossing group.
   if(kind!=='park'){
      for(let i=0;autos.some(a=>a.s===s&&a.id===type)&&i<types.length;i++)type=(type+5)%types.length;
   }
   const p=P(s),x=widths(s);
   const off=x[sign>0?1:0];
   if(kind==='park'&&Math.abs(off)<4.172)return;
   const lateral=kind==='park'?off-(1.115+.118*Math.sin(s*31.94))*sign:off;
   const gate=kind==='park'?-1:NODES.findIndex(n=>n.s===s)*3;
   autos.push({s,sign,kind,level:chance,id:type,lateral,delay:j,th:p.th,gate});
 };
 for(let i=0;i<NODES.length;i++){
    const {s,name}=NODES[i],end=NODES[i+1]?.s;
    if(i>0&&i!==12&&i!==17){
       for(let q of [-1,1]){
          const corner=s+(name==='Broadway'?12.7:name==='California'?10.7:8.85);
          const off=q*1.503;
          if(fixtureClear(corner,off+widths(corner)[q>0?1:0],.381))add(corner,q,corner,corner,off,dice(),true);
          if(i===25&&q===1)continue;
          const waitChance=dice();
          make(s,q,'wait',waitChance);
          make(s,q,'tail',waitChance+.371,1);
          if(i!==25&&q===(i%2?1:-1))make(s,q,'cross',dice());
       }
    }
    if(i<3||i>=30)continue;
    for(let sign of [-1,1]){
       for(let u=s+19.3+dice()*5;u<end-18;u+=7.3+dice()*4.6){
          if(i===25&&u<s+29)continue;
          if(allStops.some(p=>Math.abs(p.s-u)<11)||LETGO.some(p=>Math.abs(p.s-u)<4))continue;
          let draw=dice();
          if(i===25&&u<s+74){
             if(sign<0&&u<s+56)draw=Math.min(draw,.356);
             if(sign>0&&u>s+40&&u<s+52)draw=Math.max(draw,.694);
          }
          make(u,sign,'park',draw);
       }
    }
 }
 walkers.sort((a,b)=>a.s-b.s);autos.sort((a,b)=>a.s-b.s);
 // The same cast should not meet itself as it rounds the corner.
 const recent=[];
 for(const row of walkers.concat(corners).sort((a,b)=>a.s-b.s)){
    let profile=(row.id+Math.floor(row.s*7))%9;
    while(recent.length&&(row.s-recent[0].s>33||recent.length>7))recent.shift();
    while(recent.some(other=>other.profile===profile))profile=(profile+2)%9;
    row.profile=profile;recent.push(row);
 }
 return {walkers,autos,corners};
}
// A single vehicle on cross green starts from the waiting queue. Either
// it brakes to a stop short of the tracks or clears the junction at 19 mph.
function crossingTravel(event,t){
 if(!(t>event.carAt))return 0;
 const elapsed=t-event.carAt,accel=2.65;
 if(t>=event.yieldAt){
    const powered=Math.max(0,event.yieldAt-event.carAt);
    const speed=accel*powered,coast=Math.min(t-event.yieldAt,speed/3.41);
    return .5*speed*powered+coast*(speed-1.705*coast);
 }
 const ramp=Math.min(elapsed,3.2);
 return accel*ramp*(elapsed-.5*ramp);
}
function autoTransform(row,front,t=0,times=null,crossing=null){
 const {s,sign,kind,lateral:o,th}=row,delta=s-front;
 if(kind==='park'){
    const pos=offsetPoint(s,o,.022);
    return {pos,yaw:th+(sign>0?PI:0)+.018*Math.cos(s*11.219),pitch:-sign*Math.atan(P(s).g),x:o};
 }
 const cross=kind==='cross',tail=kind==='tail';
 if(cross&&delta<51)return null;
 const q=sign;
 // A car in front clears the crossing well ahead of the tram. The waiting
 // queue stays outside the crosswalk until the rear platform has passed.
 const age=k=>times&&Number.isFinite(times[row.gate+k])?Math.max(0,t-times[row.gate+k]):0;
 // Distance acts as a limit in case the player arrives early. Elapsed time
 // supplies motion when the tram inches forward, boards or comes to rest.
 let x;
 if(cross)x=q*mix(Math.abs(o)+14,-41,smooth(Math.max((approachGates[0]-delta)/72,age(0)/13.7)));
 else {
    const lead=Math.abs(o)+6.26+(tail?6.78:0);
    const arrive=smooth(Math.min((delta-(tail?6:8))/41,1-Math.max(0,age(1)-(tail?.43:0))/7.4));
    const depart=smooth(Math.max((-delta-(tail?17:11))/29,(age(2)-(tail?1.46:0))/8.1));
    const advance=crossing&&!tail&&q===crossing.side?crossingTravel(crossing,t):0;
    if(advance>lead+49)return null;
    // Keep the rest of the queue behind its red, even after the rear
    // platform clears. Only uncontrolled junctions use the departure gate.
    x=q*(lead+arrive*15.7-(crossing?advance:depart*42));
 }
 const z=-q*(s===ST.California?2.331:1.898),f=routeFrame(null,s),pos=f.at(x,0,z);
 const railStreet=s===ST.California||s===ST.Mason||s===ST.Washington;
 const style=carStyles[row.id][0],wheelbase=halfAxleSpacing(style);
 // Use the same 4.8 m intervals as the sloping cross pavement. Centre
 // samples alone can leave a tyre above the edge of a grade change.
 const contact=at=>{
    const side=at>=0?1:-1,edge=Math.abs(widths(s)[side>0?1:0])-.2;
    if(Math.abs(at)<edge)return f.origin[1];
    const u=(Math.abs(at)-edge)/crossingStep,a=side*(edge+crossingStep*Math.floor(u));
    return mix(crossLevel(s,f,a),crossLevel(s,f,a+side*crossingStep),u-Math.floor(u));
 };
 // On a slope the horizontal axle spacing is shorter. Reproject the
 // contact points after pitching, especially at a change of grade.
 let pitch=0,one,two;
 for(let pass=0;pass<3;pass++){
    const dx=q*wheelbase*Math.cos(pitch);
    one=contact(x-dx);two=contact(x+dx);
    pitch=Math.atan((two-one)*.5/dx*q);
    if(Math.abs(two-one)<.01)break;
 }
 pos[1]=(one+two)*.5+(railStreet?.022:.003);
 return {pos,yaw:th-q*PI*.5,pitch,x};
}

// Motor traffic in the Broadway cut moves wholly below Hyde. The same
// clock drives the wheel turns in play, in a still and after a seek.
const tunnelLanes=[
 {z:7.94,sign:1,id:1,phase:62,speed:10.23,tier:3},
 {z:14.24,sign:-1,id:6,phase:159,speed:11.25,tier:3},
 {z:17.285,sign:-1,id:4,phase:102,speed:10.56,tier:4},
 {z:10.926,sign:1,id:9,phase:138,speed:11.81,tier:4},
 {z:7.94,sign:1,id:3,phase:111,speed:10.23,tier:5},
 {z:14.24,sign:-1,id:7,phase:71,speed:11.25,tier:6},
 {z:10.926,sign:1,id:2,phase:49,speed:11.81,tier:7},
 {z:17.285,sign:-1,id:11,phase:223,speed:10.56,tier:7}
];
function boreTraffic(row,t,seed){
 const {z,sign,id,speed,phase}=row;
 const start=-142.58,end=78.38,cycle=248.7;
 const run=((t*speed+phase+Math.abs(seed-28504)%29)%cycle+cycle)%cycle;
 const x=sign===1?end-run:start+run;
 if(x<start||x>end)return;
 const q=routeFrame(null,ST.Broadway);
 const axle=halfAxleSpacing(carStyles[id][0]);
 let pitch=0,near,far;
 for(let k=0;k<3;k++){
    const d=axle*Math.cos(pitch);
    near=boreFloor(x-d);
    far=boreFloor(x+d);
    pitch=sign*Math.atan((far-near)*.5/d);
 }
 const pos=q.at(x,(near+far)*.5+.003,z);
 return {pos,yaw:broadCentre.th-sign*PI*.5,pitch,x};
}
