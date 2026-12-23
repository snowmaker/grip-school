// Rules drawn from the supplied 1976 Instructions. A scored note never stops a run.
function checkRules(dt,prevS,grade,rope){
 for(const i of L.letgo){
    const lg=LETGO[i];
    if(prevS<lg.s&&S.s>=lg.s&&!jawsOpen()){
       const why=i===0?'You snagged the California Street cable.':'The jaws struck the bumper bar.';
       fail('Carried the rope past LET GO at '+lg.label+'. '+why,'snag');return true;
    }
 }
 if(prevS<ST.California&&S.s>=ST.California&&!jawsOpen()){
    fail('Closed the grip over the crossing and hooked the California cable.','snag');return true;
 }
 // The arranged starting position is already a legal halt. Only evaluate
 // unscheduled stops after the car has actually left that position.
 if(Math.abs(S.v)<.05&&S.state==='running'&&!S.dwelling&&Math.abs(S.s-L.start)>.5){
    const atStop=L.stops.some(x=>S.s-x.s>-L.tolerance-.5&&!missedZone(S.s-x.s,L.tolerance));
    if(!atStop){
       if(grade>.08&&!(S.t-S.cool.stall<8))note('Stopped on a steep upgrade. Restarting here damages the grip.',-9,'upgrade',12);
       else if(Math.abs(S.s-ST.Jackson)<13)note('Stopped in the pull curve at Jackson.',-10,'pull',12);
       else if(CROWNS.some(c=>Math.abs(S.s-c.s)<6))note('Stopped on the crown of a hill.',-6,'crownstop',12);
    }
 }
 if(L.tier>=3&&S.state==='running'&&S.v>.7&&S.grip<.08&&Math.abs(S.s-ST.Jackson)<10){
    note('Opened on the Powell pull curve. Hold the rope around the turn.',-8,'pullgrip',24);
 }
 // Remember the grip across the entire release, which takes nearly a second.
 if(S.grip>.25)S.dropArmed=true;
 if(S.grip<.08){
    if(S.dropArmed&&grade<-.102&&S.v>1&&rope)note('Released on the steep descent. Wait for level track.',-9,'dropgrade',8);
    S.dropArmed=false;
 }
 if(grade<-.108&&S.v>2&&rope){
    if(S.wheel<.56)S.brakeT+=dt;
    else S.brakeT=0;
    if(S.brakeT>1.75){
       note('The brake was loose on a steep descent. Set the wheel brake and hold the rope.',-7,'downhill',18);
       S.brakeT=0;
    }
 }else S.brakeT=0;
 S.gripPrev=S.grip;
 const upcoming=L.stops[S.stopIdx];
 if(upcoming?.kind==='dip'&&Math.abs(S.s-upcoming.s)<6&&S.grip>.25&&S.v>.7)note('Took the rope on the move at the dip. Stop before closing.',-9,'dip',20);
 if(S.v>6.7)note('Exceeded 15 mph.',-10,'speed',8);
 if(S.v>8.94){fail('Runaway. You passed 20 mph on the hill.','runaway');return true;}
 if(S.v<-1.2)note('Rolling backwards. Apply the wheel brake.',-6,'back',6);
 if(S.v<-.35&&!S.rolling){
    S.rolling=true;
    if(!S.bitten)lou('Rolling back! Brake first. Take the rope before you let off the brake.',true);
 }
 if(S.v>=0)S.rolling=false;
 if(S.v<-3.1||S.s<S.lastMark-5){
    fail('Rolled away backwards down the hill.','rollback');return true;
 }
 // A stalled car can be pushed to the next rope. Travel is continuous even
 // when the conductor has to help. Release the wheel to let the crew push.
 if(!rope&&S.state==='running'&&(Math.abs(S.v)<.03||S.pushT>2.5)){
    S.pushT+=dt;
    if(S.pushT>2.5){
       if(S.pushT<=2.5+dt){
          note('Stranded off the rope. The crew had to push.',-11,'push',20);
          toast('Release the brake and open the jaws. We’ll push you clear.',5);
       }
       if(S.wheel<.15&&S.grip<.1)S.v=Math.max(S.v,Math.min(.94,(S.pushT-2.5)*.66));
    }
 }else S.pushT=0;
 return false;
}
function boardAfter(stop){
 S.state='boarding';S.cleared=false;S.bells=0;S.signal=null;S.bellsRung=0;S.early=false;S.dwelling=true;
 S.v=S.lastV=0;
 S.exchangeNow=stop.kind!=='dip'&&stop.kind!=='end';
 if(S.exchangeNow)S.exchanges++;
 S.boardT=S.boardDur=stop.dwell??(stop.kind==='dip'?1.2:3.55+.13*(S.stopIdx%3));
}
function arrived(){
 if(simulating||typeof window==='undefined')endRun();
 else{
    S.finishAt=S.t+2.45;S.v=S.lastV=S.slip=S.a=S.aS=0;
    S.state='arrived';S.locked=false;clearControls();
 }
 return true;
}
function checkStop(dt){
 if(S.finalOverrun){
    if(Math.abs(S.v)<.04&&S.grip<.19){
       S.finalOverrun=false;S.feedback.until=S.t+2.45;
       return arrived();
    }
    return false;
 }
 if(S.state==='boarding'){conductBoarding(dt);return false;}
 if(S.stopNow&&Math.abs(S.v)<.05&&S.grip<.12){
    S.stopNow=false;S.guardian=false;
    if(!L.stops[S.stopIdx]||Math.abs(S.s-L.stops[S.stopIdx].s)>30){
       boardAfter({kind:'dip'});S.boardT=S.boardDur=2.05;
       lou('That’s it. Wait until I give you two.',true);return false;
    }
 }
 const stp=L.stops[S.stopIdx];
 if(stp&&S.state==='running'){
   const off=S.s-stp.s,miss=missedZone(off,L.tolerance);
   const stopped=Math.abs(S.v)<.04&&(S.wheel>.07||S.grip<.19||S.lastV===0);
   if(stopped&&S.feedback?.kind==='miss'&&!S.feedback.seenAtRest&&S.s-S.stopLog.at(-1).s<27){
      // A driver can brake several seconds after passing the boundary. Keep
      // the F in view at rest without counting the missed stop twice.
      S.feedback.seenAtRest=true;S.feedback.until=S.t+2.6;
   }
   if(S.correction&&!S.correction.armed&&(S.v>.18||Math.abs(S.s-S.correction.at)>.05)){
      S.correction.armed=true;S.feedback=null;
   }
   if(stopped&&off < -L.tolerance-1e-9&&off>=-30&&(!S.correction||S.correction.armed)&&(!S.dwelling||Math.abs(S.s-S.lastMark)>2)){
      correctionNotice(stp,off);
   }else if(miss||stopped&&off>=-L.tolerance-1e-9){
      // The stripe and both late bands are continuous rail. Score once
      // at rest, or once the last possible stopping point has passed.
      recordStop(stp,off);
      if(S.stopIdx>=L.stops.length&&L.end.type==='stop'){
         // Even a complete miss at Taylor requires an actual halt.
         if(L.id==='L3'&&miss&&!stopped){
            S.finalOverrun=true;S.feedback.until=S.t+1.55;
            return false;
         }
         return arrived();
      }
      if(!miss){boardAfter(stp);writeCheckpoint();}
   }
 }
 return false;
}
