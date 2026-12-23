// Powell–Hyde outbound. The prototype's piecewise-grade path, evaluated on measured
// stationing from OSM relation 1959009 and the two terminal leads. s is the FRONT of the car.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const unpack=(list,q=10)=>{const pts=[];for(let i=0;i<list.length;i+=2)pts.push([list[i]/q,list[i+1]/q]);return pts;};
const FLAT=10,DS=.5,S0=-80,S1=Math.ceil(MAP.turn+65);
const NODES="Market|Ellis|O'Farrell|Geary|Post|Sutter|Bush|Pine|California|Sacramento|Clay|Washington|Jackson|Mason|Taylor|Jones|Leavenworth|Hyde|Pacific|Broadway|Vallejo|Green|Union|Filbert|Greenwich|Lombard|Chestnut|Francisco|Bay|North Point|Beach".split('|').map((name,i)=>({
  name,s:MAP.stops[i],e:MAP.heights[i],st:i<=12?'Powell':i<=17?'Jackson':'Hyde',
  flat:i===12||i===17?15:i===19?14:FLAT
}));
// A crossing move, the waiting queue and the all-clear for the back platform.
const approachGates=[123,49,-13];
const ST=Object.fromEntries(NODES.map(n=>[n.name,n.s]));
function widths(s){
  // Sidewalk curb offsets. Outbound on the right-hand track, single westbound street on Jackson.
  const a=smooth((s-ST.Geary+10)/35),b=smooth((s-ST.Jackson+22)/25),c=smooth((s-ST.Hyde-1)/24),e=smooth((s-ST.Beach+9)/24);
  const left=mix(mix(mix(-6.32,-7.6,a),-3.95,b),-7.95,c);
  const right=mix(mix(mix(4.65,4.3,a),3.9,b),5.05,c);
  return [mix(left,-5.8,e),mix(right,2.35,e)];
}
const CORNERS=[{s:ST.Jackson,turn:Math.PI/2},{s:ST.Hyde,turn:-Math.PI/2}];
const ARC=30;
const TERMINAL=MAP.turn+4.19;
const NOROPE=[[ST.California-10,ST.California+6],[ST.Mason-10,ST.Mason+2],[ST.Hyde-15,ST.Hyde+16],[ST.Beach-9,Infinity]];
const LETGO=[
  {s:NOROPE[0][0],label:'California St crossing',why:'The Powell rope runs under the California rope. Drop it or you snag both.'},
  {s:NOROPE[1][0],label:'Jackson & Mason',why:'End of the Powell rope. Coast, stop in the pick-up dip, take the Hyde rope.'},
  {s:NOROPE[2][0],label:'Jackson near Hyde',why:'Drop curve. Grip in reverse, coast around the corner onto Hyde.'},
  {s:NOROPE[3][0],label:'Hyde near Beach',why:'End of the line. Coast onto the terminal and stop with the brakes.'}];
// A stop is the FRONT platform, including when the far platform is
// still over a crosswalk. Keep a clear passenger berth on both sides.
const CAR_LENGTH=8.38;
const BERTH={
 Ellis:ST.Ellis-10,"O'Farrell":ST["O'Farrell"]-10,Geary:ST.Geary-8,
 Post:ST.Post-8,Sutter:ST.Sutter-8,Bush:ST.Bush-9.5,Pine:ST.Pine-9.5,
 California:ST.California+23,Sacramento:ST.Sacramento-9.5,
 Clay:ST.Clay-9.5,Washington:ST.Washington-9.5,Jackson:ST.Jackson-16,
 Mason:ST.Mason+20.8,Taylor:ST.Taylor-9.5,Leavenworth:ST.Leavenworth-9.5,
 Hyde:ST.Hyde-29,Pacific:ST.Pacific-9.5,Broadway:ST.Broadway-13.5,
 Vallejo:ST.Vallejo-8,Green:ST.Green-9.5,Union:ST.Union-9.5,
 Lombard:ST.Lombard-9.5,Chestnut:ST.Chestnut-9.5,
 'North Point':ST['North Point']-9.5,Beach:ST.Beach-23
};
// Both renderers, the yardstick and the referee use the outer edges of
// the same pair of crossings. The two bends have a junction but no zebra.
const crossHalf=n=>n.name==='Broadway'?10:n.name==='California'?7.9:6;
function walkSpec(n,sign){
 const entry=sign>0,light=entry&&signalNodes[n.name];
 const edge=light?4.06:crossHalf(n)+(entry&&BERTH[n.name]<n.s&&n.s-BERTH[n.name]<=13.5?0:2.85);
 const length=light?1.78:entry?2:2.4;
 return {edge,length,z:edge-length*.5};
}
function junction(n){
 return {name:n.name,a:n.s-walkSpec(n,1).edge,b:n.s+walkSpec(n,-1).edge};
}
function blockingCrossing(front){
 for(const n of NODES){
    if(!n.s||Math.abs(front-n.s)>22)continue;
    const j=junction(n);
    if(front>j.a+1e-7&&front-CAR_LENGTH<j.b-1e-7)return j;
 }
 return null;
}
const DIPS=[{s:BERTH.Mason,label:'pick-up dip'}];
const streetAt=s=>s<ST.Jackson?'Powell':s<ST.Hyde?'Jackson':'Hyde';
const nodeAt=s=>NODES.find(n=>Math.abs(n.s-s)<=n.flat+.5);
const inNoRope=s=>NOROPE.some(([a,b])=>s>=a&&s<b);
const CROWNS=NODES.filter((n,i)=>i&&i<NODES.length-1&&((n.e-NODES[i-1].e>1&&n.e-NODES[i+1].e>1)||n.name==='Lombard'));
// Share level pavement between the crossing and the boarding stripe.
// Fit the landings to keep Bush–Pine and Lombard–Chestnut at 17% and 21%.
const inFlat={Ellis:17,"O'Farrell":17,Geary:16.5,Post:13,Sutter:13,
 Bush:14,Pine:13.5,California:26,Sacramento:14.5,Clay:14,Washington:14,
 Taylor:14.5,Leavenworth:14,Hyde:36.5,Pacific:14,Broadway:18,Vallejo:13,
 Green:14,Union:14,Lombard:15,Chestnut:18.5,'North Point':17,Beach:30.5};
const outFlat={Bush:6.5,Pine:5,California:26.5,Mason:25,Lombard:4.5};
// Fit the longer level landings into the prototype's elevation profile
// without creating a grade steeper than the Powell climb on either side.
NODES.find(n=>n.name==='California').e-=1.24;
NODES.find(n=>n.name==='Mason').e+=2.25;
NODES.find(n=>n.name==='Lombard').e-=.63;
function rawElev(s){
 if(s<=0)return NODES[0].e;
 for(let i=1;i<NODES.length;i++){
  const a=NODES[i-1],b=NODES[i];
  if(s>b.s)continue;
  const exit=outFlat[a.name]??a.flat,approach=inFlat[b.name]??b.flat;
  if(s<=a.s+exit)return a.e;
  if(s>=b.s-approach)return b.e;
  return mix(a.e,b.e,(s-a.s-exit)/(b.s-a.s-exit-approach));
 }
 // Coast gently into Victorian Park after the final drop.
 return NODES.at(-1).e-1.35*smooth((s-ST.Beach-10)/(MAP.turn-ST.Beach-19));
}
const N=Math.round((S1-S0)/DS)+1;
const PX=new Float64Array(N),PZ=new Float64Array(N),PY=new Float64Array(N),PT=new Float64Array(N),PG=new Float64Array(N);
(function buildPath(){
 const data=unpack(MAP.track,100);
 let total=0;
 const points=data.map(([x,z],i)=>{
   if(i)total+=Math.hypot(x-data[i-1][0],z-data[i-1][1]);
   return {x,z,s:total};
 });
 function sample(s){
   const i=clamp(points.findIndex(a=>a.s>s),1,points.length-1);
   const b=points[s>=total?points.length-1:i],a=points[s>=total?points.length-2:i-1];
   const t=(s-a.s)/(b.s-a.s);
   return [mix(a.x,b.x,t),mix(a.z,b.z,t)];
 }
 for(let i=0;i<N;i++){
   const s=S0+DS*i;
   let x=0,z=0,y=0;
   for(let j=-6;j<=6;j++){
     const k=s+j*.5,q=sample(k);
     x+=q[0];z+=q[1];y+=rawElev(k);
   }
   PX[i]=x/13;PZ[i]=z/13;PY[i]=y/13;
 }
 for(let i=0;i<N;i++){
   const a=Math.max(0,i-2),b=Math.min(N-1,i+2);
   PT[i]=Math.atan2(PX[a]-PX[b],PZ[a]-PZ[b]);
   PG[i]=(PY[b]-PY[a])/((b-a)*DS);
 }
})();
function P(s){
 const f=(clamp(s,S0,S1)-S0)/DS,i=Math.min(N-2,Math.floor(f)),t=f-i;
 return {x:mix(PX[i],PX[i+1],t),y:mix(PY[i],PY[i+1],t),z:mix(PZ[i],PZ[i+1],t),th:mix(PT[i],PT[i+1],t),g:mix(PG[i],PG[i+1],t)};
}
function offsetPoint(s,o=0,h=0){
 const p=P(s);
 return [p.x+Math.cos(p.th)*o,p.y+h,p.z-Math.sin(p.th)*o];
}
