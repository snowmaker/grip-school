// Review only. Hand the live route to the player before the first cue.
// All positions and scores come from the same 120 Hz input simulation as
// tests/autopilot. Keep automated trips in a separate browser origin.
export const drills=[
   ['ellis','L1','Powell & Ellis','On the stripe','market','Aim for the centre. The first stop counts, even if you creep forward.'],
   ['hill','L2','Powell & Bush','A hill start','hill-stop','Hold Space to begin. Keep it held as you take the rope. Try letting go early to feel the rollback.'],
   ['flag','SHIFT','Powell near O’Farrell','One bell','haz-flag-hold','Listen for Lou. Stop in green and wait for the rider to board.'],
   ['crossing','EX','Powell & California','Two lines cross','haz-crossing-cab','Wait on the level. After two bells, take a short pull and drop the rope before LET GO.'],
   ['sand','L5','Hyde & Broadway','Sand on wet rails','sand-wheel','Tap X once about 25 m before the stripe. Listen as the front wheels reach the grit.'],
   ['scooter','EX','Hyde & Broadway','The scooter','haz-scooter-hold','Watch the edge of the street. You have 24 m to drop the rope and stop.'],
   ['santa','SHIFT','Hyde & Broadway','SantaCon','haz-santa-cab-fog','Look for movement in the fog. Hold until everyone is across.'],
   ['robotaxi','EX','Hyde near Filbert','Somebody coned it','haz-robotaxi-hold','Stop behind the stalled taxi. The gong won’t get it moving.'],
   ['paint','EX','Hyde to North Point','The view downhill','curb/v2.3-WebGL2','Keep the grip tight and hold Space. Watch the parked cars as you roll downhill.']
].map(([key,id,place,title,photo,tip])=>({key,id,place,title,photo,tip,seed:key==='paint'?405614:28504}));

export function takeApproach(G,q,drive){
   const pilot=drive(G),s=G.S,k=G.keys;
   const event=s.events.find(e=>e.kind===q.key);
   const distance=q.key==='scooter'?39:q.key==='crossing'?62:58;
   const target=event?event.s-distance:q.key==='paint'?G.ST['North Point']-184:G.L.stops[0].s-39;
   if(q.key==='hill'){
      let stop=false;
      G.sim(13,u=>{
         stop||=u.s>=G.ST.Bush+1.46;
         if(stop)Object.assign(k,{arrowup:false,arrowdown:true,' ':true});
         else pilot(u);
      });
      if(!s.hillStart||s.wheel!==1||s.v!==0||Math.abs(G.P(s.s).g-.1)>.005)throw Error('Check the start at Bush.');
   }else{
      // A tenth of a second of approach leaves at most 43 cm of
      // variation. No subsequent callback runs once control transfers.
      while(!s.done&&s.s<target&&s.t<1400)G.sim(.1,pilot);
      if(s.done||!s.locked||Math.abs(s.s-target)>.44||s.roadStep||event?.calledAt!=null)
          throw Error('Unable to reach '+q.place+'.');
   }
   Object.assign(k,{arrowup:false,arrowdown:false,x:false,' ':q.key==='hill'});
   return s;
}
