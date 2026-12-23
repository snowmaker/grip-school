// This controller only touches the keys that a player has. It never overwrites the car.
export function drive(G,{naive=false,skipDrop=false,runaway=false,delay=.15,brakeAt=6,openAt=11,sand=true,ignoreRoad=false}={}) {
 const k=G.keys;
 let next=0, braking=false, dropping=false, departed=false, last=-1, target=.38;
 return function(S){
    if(S.t<next)return;
    next=S.t+delay;
    const L=G.L,stop=L.stops[S.stopIdx],grade=G.P(S.s).g;
    const d=stop?stop.s-S.s:Infinity;
    const marker=L.letgo.map(i=>G.LETGO[i]).find(x=>x.s>S.s-.5&&(!stop||x.s<=stop.s));
    k[' ']=k.arrowup=k.arrowdown=k.x=false;
    if(sand&&L.id==='L5'&&S.wet&&d>12&&d<24&&S.sandM<=4&&!S.sandLead&&S.v>1)k.x=true;
    if(last!==S.stopIdx){
      last=S.stopIdx; braking=dropping=departed=false;
      target=.38;
    }
    if(S.state==='boarding'){k[' ']=true;k.arrowdown=true;return;}
    if(!ignoreRoad&&(S.roadStep||S.roadGoAt)){
      k.arrowdown=true;
      k[' ']=S.roadStep>=2||!!S.roadGoAt;
      return;
    }
    if(!naive&&S.hillStart&&!S.bitten&&S.onRope&&S.grip<(S.pickup??G.startTarget?.(grade)??.35)&&S.v<.15){
       k[' ']=k.arrowup=true;return;
    }
    if(naive){k.arrowup=d>openAt;k.arrowdown=d<=openAt;k[' ']=d<brakeAt;return;}
    if(runaway&&grade<-.1)dropping=true;
    if(runaway&&dropping){k.arrowdown=true;return;}
    if(skipDrop){k.arrowup=true;return;}
    if(grade<-.08&&S.locked) k[' ']=true;
    if(marker&&marker.s-S.s<5.6) dropping=true;
    // Budget the wheel stop on the grade at the mark, plus the travel of the lever.
    // The approach to Jackson stays downhill much longer than the one to Chestnut.
    const targetGrade=stop?G.P(stop.s).g:0;
    // Variable red-light waits change which polling tick lands on the steep
    // climb. Use the shorter uphill opening distance taught to the driver.
    const releaseAt=grade>.14?9.25:targetGrade<-.032&&grade<-.062?14.9:targetGrade<-.012&&grade<-.07?12.3:10.4;
    if(d<releaseAt&&grade>-.09&&S.v>2.7 || d<8.7&&S.v>1 || d<.55) braking=true;
    if(braking || dropping || !S.onRope){
      k.arrowdown=true;
      const need=S.v*S.v/(2*Math.max(.1,d));
      if(need>1.32+9.81*grade||d<.4)k[' ']=true;
      if(!marker&&S.onRope&&dropping&&!braking) dropping=false;
      if(S.v<.12&&d>2.8)braking=false;
    } else {
      if(S.v<3) target=Math.min(.63,Math.max(.32,Math.pow(Math.max(.25,1.5+grade*9.81)/6.78,1/1.6)));
      if(S.locked||S.grip<target-.008||S.v<.5&&grade>.12)k.arrowup=true;
    }
 };
}
export function details(G){
 const S=G.S;
 return {id:G.L.id,done:S.done,fail:S.fail,score:S.score,gpa:S.gpa,grade:S.lessonGrade,trail:S.gradeTrail,time:Math.round(S.t),s:+S.s.toFixed(1),
 made:S.stopsMade,target:G.L.stops.length,offs:S.offs.map(x=>+x.toFixed(2)),notes:S.notes.filter(n=>n.delta<0).map(n=>n.text)};
}
