// Press the sand valve once per application. The sand reaches the braked
// wheels after the car travels 3.8 metres. Time spent standing still does not help.
const SAND_LEAD=3.8,SAND_RUN=40;
function sandRails(){
 if(!S||L.id!=='L5')return;
 if(!S.sand){toast('Out of sand. Coast early and brake gently.',2.2);return;}
 S.sandTime=S.t;S.sand--;S.sandAt=S.s;S.applications++;
 S.sandLead=SAND_LEAD;
 S.sandHistory.push(S.s);S.sandTimes.push(S.t);
 takeFrame(true);
}
function sandTravel(dt){
 if(keys.x&&!S.sandHeld)sandRails();
 S.sandHeld=L.id==='L5'&&!!keys.x;
 // A second tap lays a fresh patch ahead. Keep the earlier patch under
 // the wheels during the lead-in. Time standing still consumes no sand.
 if(S.sandHistory.length){
    const station=S.s+S.v*dt;
    S.sandLead=clamp(S.sandAt+SAND_LEAD-station,0,SAND_LEAD);
    S.sandM=0;
    for(const at of S.sandHistory){
       const metres=station-at-SAND_LEAD;
       if(metres>=0&&metres<SAND_RUN)S.sandM=Math.max(S.sandM,SAND_RUN-metres);
    }
 }
 S.wet=weather==='fog';
}
function watchSlide(dt){
 if(S.slide&&!S.locked&&Math.abs(S.v)>1.25){
   S.skidTime+=dt;S.skidDistance+=Math.abs(S.v)*dt;
   if(S.skidTime>.33&&!S.skidding){
      S.skidding=true;S.slides++;
      note('Wheel brake slid. Sand the rails before braking.',-6,'skid',4);
      lou('Sand first. Too late once the wheels start skating.');
   }
 }else{S.skidTime=0;S.skidding=false;}
}
function timeToSand(){
 const d=L.stops[S.stopIdx]?.s-S.s;
 const ahead=nextRelease()?31:25;
 return L.id==='L5'&&S.wet&&S.sand>0&&S.sandLead<=0&&S.sandM<=4&&d>11.7&&d<ahead&&S.v>1.95;
}
