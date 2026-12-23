// Fixed at 120 Hz. Nothing in the physics reads a display clock or a random number.
function step(dt){
 if(!S||S.done||paused)return;
 takeFrame();S.t+=dt;
 if(S.finishAt){
    if(S.t>=S.finishAt)endRun();
    return;
 }
 signals(dt);sandTravel(dt);
 // Gripping is deliberately slower in the band where the dies first bite.
 const protectedStop=roadNow()?.hitAt!=null;
 const up=keys.arrowup&&!protectedStop,dn=keys.arrowdown;
 if(protectedStop)S.grip=0;
 if(up&&!dn){
    // The stripe moves downhill on a falling grade and up on a steep restart.
    // Slow the hand through that stripe so there is time to release the key.
    const aim=S.correction?pickupAim():S.pickup??.34;
    // Give a driver coming off a safety hold 640 ms inside the green
    // band. Jaw force and the fast stroke outside the band are unchanged.
    const feather=S.hillStart?.072:aim<.319||S.correction||S.roadPickup||L.id==='L6'?.093:.145;
    // Don't grind the dies against a stationary car for the whole uphill stroke.
    const rate=S.grip<(S.hillStart?aim-.007:Math.min(.32,aim-.015)) ? (S.hillStart?.56:.47)
              :S.bitten||S.grip>=Math.max(.43,aim+.08) ? .56 : feather;
    S.grip=Math.min(1,S.grip+rate*dt);
 }
 if(dn)S.grip=Math.max(0,S.grip-1.1*dt);
 const p=P(S.s),grade=p.g,th=Math.atan(grade);
 const rope=!inNoRope(S.s);S.onRope=rope;
 const governing=rope&&S.grip>=.025&&Math.abs(S.v-VC)<.06;
 const stroke=governing?SERVICE_STROKE:1;
 S.wheel=protectedStop?1:keys[' ']?Math.min(stroke,S.wheel+pressureRate(grade,S.v)*dt):Math.max(0,Math.min(stroke,S.wheel-4*dt));
 if(!rope||S.grip<.025)S.pickup=null;
 else if(S.pickup==null)S.pickup=startTarget(grade);
 else if(!S.bitten&&S.grip>=S.pickup&&S.aS<.58){
    const higher=startTarget(grade);
    if(higher>S.pickup+.07)S.pickup=higher;
 }
 const Fg=-M*G*Math.sin(th),drag=M*G*ROLLING*Math.cos(th);
 const Fr=-Math.sign(S.v)*drag;
 // Other fog runs use treated rails. L5 alone has the manual sand valve.
 const mu=WEATHER[L.id==='L5'?weather:'golden'].mu+(S.sandM>0?.13:0),adh=mu*M*G*Math.cos(th);
 let Fw=S.wheel*WHEEL_F;S.slide=false;
 if(Fw>adh&&Math.abs(S.v)>.2){Fw=adh*.6;S.slide=true;}
 const Fb=Fw;
 const loading=S.state==='boarding';
 // The boarding interlock prevents an early pull, never a rollback.
 const Fcap=gripCapacity(dt,rope&&!loading);let power=0;
 // Prototype friction. A locked cable can do positive or negative work, but
 // only up to the available grip force. Kinetic friction is 75% of that limit.
 S.locked=false;S.slip=0;
 if(Fcap>0&&Math.abs(S.v-VC)<.06){
   const Fext=Fg+Fr-Fb;
   if(Math.abs(Fext)<=Fcap){S.v=VC;S.locked=true;}
 }
 if(!S.locked){
    let F=Fg;
    if(Fcap>0){
      const fk=.75*Fcap*Math.sign(VC-S.v);F+=fk;S.slip=Math.abs(VC-S.v);
      power=Math.abs(fk*S.slip);
      // Fresh cable carries heat away while the stopped car takes a bite.
      // Die wear still includes every joule of slip, even on a hill start.
      const retained=1-.34*clamp(S.slip/VC);
      S.heat+=power*retained*dt/1000;S.wear+=power*dt/9e5;
    }
    // Integrate gravity and jaw force, then oppose the resulting travel
    // with rolling resistance and the wheel. A brake impulse can take a
    // wheel to rest but must not drive it backwards. Dwelling is a flag
    // for the conductor and coach, never a source of force.
    const free=S.v+F*dt/M;
    const pedal=Math.abs(S.v)<.008?S.wheel*PARK_FORCE:Fb;
    S.v=Math.sign(free)*Math.max(0,Math.abs(free)-(drag+pedal)*dt/M)||0;
 }
 if(Math.abs(S.v)>=.05)S.dwelling=false;
 if(S.onRope&&hillGrade(grade)&&!S.bitten&&Math.abs(S.v)<.04&&S.grip<.19)S.hillStart=true;
 if(!S.onRope||!hillGrade(grade)||S.bitten||S.v>.18)S.hillStart=false;
 // Place notes at the end of this time step, like the replay sample
 // at S.t. Keep the force calculation on the original grade and rope.
 const prevS=S.s;
 S.s+=S.v*dt;S.maxV=Math.max(S.maxV,S.v);
 if(loading&&S.grip>.215&&!S.early){
    if(S.boardT>.65)trainBell(1,'Stop · still boarding','urgent');
    S.early=true;note('Applied the grip before the two bells.',-8,'early',3);
    toast('Still boarding. Open the grip and wait for two bells.',2.2);
 }
 watchGrip(dt,grade,power);
 if(S.bitten)S.roadPickup=false;
 const slipping=S.slip>.18&&S.grip>.09&&S.onRope;
 S.slipT=slipping?S.slipT+dt:0;
 S.heat=Math.max(0,S.heat-(slipping?6:35)*dt);
 watchSlide(dt);
 // Record the first clear view after restarting at Lombard. A stalled car,
 // a long dwell and a rewind must never advance this cue a second time.
 if(!S.bayAt&&prevS<ST.Lombard+4.32&&S.s>=ST.Lombard+4.32)S.bayAt=S.t;
 S.a=(S.v-S.lastV)/dt;S.lastV=S.v;S.aS+=(S.a-S.aS)*Math.min(1,dt*8);
 S.riderKick+=(S.aS-S.riderKick)*Math.min(1,dt*6);
 // Only record a new rider reaction at the onset of a pull. A long steady
 // brake application must not keep restarting the same animation.
 if(Math.abs(S.riderKick)<.49)S.bumpReset=true;
 if(Math.abs(S.riderKick)>.88&&(S.bumpReset||S.bump*S.riderKick<0)&&S.t-S.bumpAt>.74){
   S.bumpAt=S.t;S.bump=S.riderKick;S.bumpReset=false;
 }
 if(S.t-S.bumpAt<.42&&Math.abs(S.riderKick)>Math.abs(S.bump))S.bump=S.riderKick;
 const nearStop=S.state==='running'&&L.stops[S.stopIdx]?.s-S.s<=30;
 if(nearStop)S.peakDecel=Math.max(S.peakDecel,-S.aS);
 if(Math.abs(S.aS)>1.9){
    S.lurchT+=dt;
    if(S.lurchT>.15){
       if(nearStop&&S.aS<0)S.stopLurch=true;
       if(note(S.aS>0?'Rough start. Riders lurched back.':'Rough stop. Riders pitched forward.',-4,'lurch',2.4)){S.lurches++;lou(S.aS>0?'Leave a little coffee in the cup.':'Easy. They paid for the ride, too.');}
       S.lurchT=0;
    }
 }else S.lurchT=0;
 S.hot=S.heat>179;
 if(S.heat>260){S.dieStress=Math.max(1,S.dieStress);note('Burned the rope by slipping too long.',-7,'burn',5);S.heat=120;}
 // Forces used the rope at the beginning of this step. The HUD and
 // next input need contact at the *new* station, including the very
 // first frame beyond LET GO.
 S.onRope=!inNoRope(S.s);
 if(checkRules(dt,prevS,grade,rope))return;
 if(S.events.length&&updateRoad(dt))return;
 if(checkStop(dt))return;
 if(!S.onRope&&L.id==='L4')terminalAdvice();
 if(L.stops[S.stopIdx]?.s-S.s<25||S.approach)advanceApproach(L.stops[S.stopIdx],p);
 teachHill(dt,grade);
 if(toastUntil&&S.t>=toastUntil){toastUntil=0;ui('toast').classList.remove('on');}
 // Skip tips left a block behind by a replay, training reset or camera jump.
 while(L.tips[S.tipIdx]&&S.s>=L.tips[S.tipIdx][0]){
   const [at,tip,seconds]=L.tips[S.tipIdx++];
   if(S.s-at<16)toast(tip,seconds||5);
 }
}
