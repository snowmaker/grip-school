// The grip can transfer power in either direction. No engine or target-speed drive.
const VC=4.247;                  // 9.5 mph
const G=9.81, M=10500;           // loaded Powell car
const FCAP=95000, WHEEL_F=16000;
const ROLLING=.0055;
const hillGrade=g=>Math.abs(g)>ROLLING;
// A seated brake shoe has more holding force than a sliding one. This
// term only exists under pedal pressure, and cannot start the car moving.
const PARK_FORCE=23600;
// One-key brake. With the cable governing the car, the operator takes
// up slack and holds a service setting. On release the remaining pedal
// stroke becomes available. The gauge, brake shoes and adhesion all read
// the actual stroke. A held key is a request, never a force measurement.
const SERVICE_STROKE=.62;
function brakeReady(){
 return S.locked&&S.onRope&&S.grip>=.025&&S.wheel>=SERVICE_STROKE-.001;
}
// Gravity is already doing most of the braking as the car coasts uphill.
// Ease the foot down at low speed on the grade. Full travel still gives
// the same force. Rest, rollback and downhill keep the quick pedal.
function pressureRate(grade,v){
 if(v<=0)return 2.2;
 return 2.2-1.6*smooth((grade-.034)/.015)*smooth((4.2-v)/.85);
}

// A pickup is a short, controlled slip. Once the car catches the rope, the
// spring-loaded starting position won't maintain jaw pressure under load.
// As successive lays pass the dies, a loose setting alternately bites and
// lets go. The cyclic force is bounded by the prototype's grip capacity.
// Position, bell time and the fixed physics clock determine every cycle.
function gripCapacity(dt,rope){
 if(!rope||S.grip<.025){
    S.bitten=false;S.settle=0;S.straining=false;S.warned=false;S.stallWatch=false;
    S.stressT=0;S.loadT=0;
 }
 const raw=rope?FCAP*Math.pow(S.grip,1.6):0;
 if(!S.bitten)return raw;
 S.settle+=dt;
 if(S.grip>=.76)return raw;
 const bite=smooth((S.grip-.44)/.32);
 // Leave enough time to see LOCKED and finish the pull. Opening the
 // lever to brake still releases force promptly, including on a descent.
 const relaxation=smooth((S.settle-.82)/.33)*(1-bite);
 const cycle=.5-.5*Math.cos(Math.max(0,S.settle-.95)*2.27);
 const pressure=1110+14600*smooth((cycle-.34)/.36);
 return mix(raw,Math.min(raw,pressure),relaxation);
}
function watchGrip(dt,grade,power){
 if(S.locked&&!S.bitten){
   S.bitten=true;S.settle=0;
 }
 // Track excess work separately from the normal heat of a clean pickup.
 // Short pulses while opening the grip cannot become an uphill warning.
 const loaded=S.bitten&&S.grip>.16&&S.grip<.72&&S.settle>.94&&S.onRope&&Math.abs(grade)>.006;
 S.loadT=loaded&&!keys.arrowdown?S.loadT+dt:0;
 S.straining=loaded&&!S.locked&&S.loadT>.08;
 S.stressT=S.straining?S.stressT+dt:0;
 if(S.straining&&S.loadT>.43){
   S.dieStress+=dt*(.065+Math.min(.32,power/37000));
   S.looseTime+=dt;
   if(grade>.095&&S.v<VC-.28&&!S.warned){
      S.warned=true;S.stallWatch=true;
      lou('She’s slipping, take a bite!',true);
   }
 }
 if(S.stallWatch&&grade>.08&&S.v<.08){
    S.stallWatch=false;S.stalls++;
    note('Stalled on the climb. Tighten the lever as soon as the rope locks.',-9,'stall',12);
 }
 if(S.grip>.78&&S.locked){S.warned=false;S.stallWatch=false;}
}
