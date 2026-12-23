// LESSONS
const st=(s,label,kind='nearside')=>({s,label,kind});
const LESSONS = [
 {id:'L1', n:'1', title:'Take the Rope', place:'Powell St · Market → Geary', start:8,
  blurb:'The rope runs at 9.5 mph under your feet. Stop within 3.7 m of each stripe. Aim for 2 m or less.',
  goals:['After two bells, hold ↑ to green, then release ↑.','When the rope locks, hold ↑ to tighten the lever.','Open fully with ↓. Hold Space to brake.'],
  stops:[st(BERTH.Ellis,'Ellis'),st(BERTH["O'Farrell"],"O'Farrell"),st(BERTH.Geary,'Geary · lesson end')], letgo:[], end:{type:'stop'},
  tips:[]},
 {id:'L2', n:'2', title:'Nob Hill & the Crossing', place:'Powell St · Bush → Sacramento', start:ST.Bush-5,
  blurb:'The Powell cable passes under the California line. Carrying your rope past the red paint will snag the crossing.',
  goals:['Don\'t stop on the steep upgrade','Grip fully open at the LET GO marker','Stop beyond the California crossing'],
  stops:[st(BERTH.Pine,'Pine'),st(BERTH.California,'California (far side)','farside'),st(BERTH.Sacramento,'Sacramento · lesson end')], letgo:[0], end:{type:'stop'},
  tips:[[ST.Bush+10,'Bush to Pine climbs at 17%. Green is for starting. A loose grip will slip.',5],[ST.Pine+30,'At California, coast over the crossing and stop on the far side.',5]]},
 {id:'L3', n:'3', title:'Pull Curve & the Dip', place:'Powell → Jackson · Washington → Taylor', start:ST.Washington-5,
  blurb:'At Mason the Powell rope turns into the powerhouse. The next rope waits in the pick-up dip.',
  goals:['Hold the rope around the Powell turn','Let go at Jackson & Mason','Stop in the dip, take the Hyde rope, then stop at Taylor St.'],
  stops:[st(BERTH.Jackson,'Jackson'),st(DIPS[0].s,'Pick-up dip (Mason)','dip'),st(BERTH.Taylor,'Taylor St · lesson end')], letgo:[1], end:{type:'stop'},
  tips:[[ST.Jackson-15,'Keep the grip closed through the bend. The rope will pull you around.',5]]},
 {id:'L4', n:'4', title:'Hyde Street', place:'Hyde St · Filbert → Beach', start:ST.Filbert-5,
  blurb:'On the 21% descent the cable holds the car to 9.5 mph. Set the wheel brake and keep the grip tight until the track levels out.',
  goals:['Stop on the crest at Lombard','Keep the rope and set the wheel brake until level track','Let go near Beach, then stop on the terminal mark'],
  stops:[st(BERTH.Lombard,'Lombard'),st(BERTH.Chestnut,'Chestnut'),st(BERTH['North Point'],'North Point'),st(TERMINAL,'Beach · terminal','end')], letgo:[3], end:{type:'stop'},
  tips:[[ST.Greenwich-20,'Alcatraz ahead. The next block drops 21% toward Chestnut.',5],[ST['North Point']+10,'Last let-go near Beach. Slow on the slope, then coast to the terminal stop.',6]]},
 {id:'L5', n:'5', title:'Fog on Hyde', place:'Hyde St · Pacific → Union',start:ST.Pacific-5,weather:'fog',
  blurb:'Steel wheels slide on wet rails. A patch of sand gives the wheel brake enough grip for the stop.',
  goals:['Tap X once about 25 m before the stop.','One dose covers 40 m after the first 4 m.','Make four full stops within 2.9 m'],
  stops:[st(BERTH.Broadway,'Broadway'),st(BERTH.Vallejo,'Vallejo'),st(BERTH.Green,'Green'),st(BERTH.Union,'Union · lesson end')],letgo:[],end:{type:'stop'},
  tips:[[BERTH.Pacific,'Tap X once about 25 m before the stop. One dose covers 40 m.',7],
   [ST.Broadway-50,'Tap X once about 25 m before the stop.',6],
   [ST.Vallejo+12,'The bar shows metres of sanded rail left. One tap covers 40 m.',5],
   [ST.Green+17,'Union is the last stop. Sand first, then wheel brake.',5]]},
 {id:'L6', n:'6', title:'Red Ahead', place:'Powell St · Geary → Sutter', start:ST["O'Farrell"]+5,
  blurb:'Stop for the light and a blocked track. Sutter is your only passenger stop.',
  goals:['Open the grip early. Stop before the white line.','Give people and trucks room. Ring B to clear the way.','Hold Space until two bells, then take the rope gently.'],
  stops:[st(BERTH.Sutter,'Sutter · lesson end')],letgo:[],end:{type:'stop'},tips:[]},
 {id:'EX', n:'★', title:'Final Exam', place:'Powell & Market → Hyde & Beach (full line)', start:8,
  blurb:'Drive from Market to Beach. Expect four to six surprises, from a red light to a rider waving for a stop.',
  goals:['Aim within 2.5 m of each stripe','Open fully at all four LET GO marks','Average a B or better. Avoid automatic fails.'],
  stops:[st(BERTH.Geary,'Geary'),st(BERTH.Pine,'Pine'),st(BERTH.California,'California (far side)','farside'),st(BERTH.Jackson,'Jackson'),st(DIPS[0].s,'Pick-up dip (Mason)','dip'),st(BERTH.Leavenworth,'Leavenworth'),st(BERTH.Pacific,'Pacific'),st(BERTH.Lombard,'Lombard'),st(BERTH.Chestnut,'Chestnut'),st(BERTH['North Point'],'North Point'),st(TERMINAL,'Beach · terminal','end')],
  letgo:[0,1,2,3], end:{type:'stop'}, tips:[[8,'Final exam. The instructor is watching. Two bells and go.',5]]},
];


// Outbound compulsory stops in addition to the exam's regular passenger service.
// The Hyde and Beach nearside marks precede the rope drop so there is room to start.
const ruleStops=[
 st(BERTH.Ellis,'Ellis'),st(BERTH["O'Farrell"],"O'Farrell"),st(BERTH.Post,'Post'),
 st(BERTH.Sutter,'Sutter'),st(BERTH.Bush,'Bush'),st(BERTH.Sacramento,'Sacramento'),
 st(BERTH.Clay,'Clay'),st(BERTH.Washington,'Washington'),
 st(BERTH.Hyde,'Hyde · near side'),st(BERTH.Beach,'Beach · near side')
];
const tierOf={L1:1,L2:2,L3:3,L4:4,L5:5,L6:5,EX:6,SHIFT:7,DAILY:6};
const autoAt={snag:2,rollback:3,runaway:4};
const tolerances=[0,3.7,3.5,3.3,3.1,2.9,2.5,2.5];
const deductions=[0,.4,.6,.75,.88,.95,1,1];
function classPlan(id,book=false){
 if(id==='DAILY')book=false;
 const base=id==='DAILY'?dailyPlan():LESSONS.find(l=>l.id===id);
 if(!base)throw new Error('Unknown lesson '+id);
 const tier=tierOf[id],end=base.stops.at(-1).s;
 let stops=base.stops.map(p=>({...p}));
 // Red Ahead is a short drill. Leave the block after Geary clear of
 // boarding calls, including the supplementary Rulebook stop at Post.
 if(book&&id!=='L6'){
   for(let p of ruleStops)if(p.s>base.start+12&&p.s<end-11&&!stops.some(a=>Math.abs(a.s-p.s)<11))stops.push({...p,rule:true});
   stops.sort((a,b)=>a.s-b.s);
 }
 if(id==='SHIFT')timetable(stops,base.start);
 return {...base,stops,tier,book,tolerance:tolerances[tier],penalty:deductions[tier],
  hazards:Object.keys(autoAt).filter(k=>tier>=autoAt[k]).concat(book&&['L6','EX','SHIFT'].includes(id)?['red']:[])};
}
// Distance at which the driver should start to open the jaws. The final block
// approaching Jackson still slopes at the stop board. Chestnut levels off first.
function releaseDistance(mark,s){
 if(!mark)return 0;
 const here=P(s).g,there=P(mark.s).g;
 // On the approach to Pine, gravity takes away most of the kinetic energy.
 // Sacramento needs more coasting room after the California crown.
 if(here>.126)return 9.25;
 if(here>.072)return 10.2;
 if(here>.033)return 12.1;
 if(here<-.102)return 9.2;
 if(here<-.062&&there<-.032)return 23;
 if(here<-.062&&there<-.012)return 21.25;
 if(here<-.045)return 15;
 return 11.93;
}
