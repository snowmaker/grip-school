// One card per UTC day. The route, starting mark, weather and street plan are
// picked entirely here, so two offline files can race under the same conditions.
const utcDay=()=>new Date().toISOString().slice(0,10);
function dailyPlan(date=utcDay()){
 const seed=Number(date.replaceAll('-',''));
 const pick=Math.imul(seed,1597334677)>>>0;
 const start=ST.Lombard-4+((pick%11)-5)*.52;
 const weather=(pick>>>12)%8<3?'fog':'golden';
 return {id:'DAILY',n:'D',date,seed,weather,start,
   title:'Hyde Street daily',place:'Lombard → Chestnut',
   blurb:'One descent. One stop. Closest to the stripe wins.',
   goals:['Hold the rope down the 21% hill.','Set the wheel brake on the hill.',
     'Stop smoothly within half a metre for an A+.'],
   stops:[st(BERTH.Chestnut,'Chestnut')],letgo:[],end:{type:'stop'},
   tips:[[start,'Aim for the stripe at Chestnut. Within half a metre earns an A+.',7],
     [ST.Lombard+20,'Keep the grip tight on the hill. Keep the wheel brake set.',6],
     [ST.Lombard+63,'Open the jaws as the tracks level out.',5]]};
}
LESSONS.push(dailyPlan());
function dailyLine(){
 const offset=S.offs[0];
 const lurches=S.lurches+' lurch'+(S.lurches===1?'':'es');
 const stop=S.fail?'automatic fail':offset==null?'missed stop':'stopped '+(offset<-.049999?'-':'+')+Math.abs(offset).toFixed(1)+' m';
 return 'Grip School 🚋 Hyde St daily · '+(S.fail?'F':S.lessonGrade)+' · '+lurches+' · '+stop;
}
function dailyTicket(){
 const day=dailyPlan(),best=bestGrades[day.date]?.grade;
 const label=day.weather==='fog'?'Fog':'Golden hour';
 const stamp=day.date.slice(5).replace('-',' / ');
 return '<button class="day-ticket" data-l="DAILY" aria-label="Play the Hyde Street daily, '+day.date+', '+label+'">'+
   '<span class="day-stamp">'+stamp+'</span>'+
   '<span class="day-name"><b>Hyde Street daily</b><small>'+label+' · Lombard to Chestnut</small></span>'+
   '<span class="day-go">'+(best?'Best '+best:'Play')+' →</span></button>';
}
function dailyShare(){
 return '<div class="daily-share"><label for="copy-line">'+L.date+' · UTC</label>'+
  '<textarea readonly id="copy-line" rows="3" spellcheck="false">'+dailyLine()+'</textarea>'+
  '<button class="fare main" data-act="copy"><span id="copy-name" role="status">Copy result</span><b>↗</b></button></div>';
}
async function copyResult(){
 const text=ui('copy-line'),caption=ui('copy-name');
 const select=()=>{text.focus();text.select();text.setSelectionRange?.(0,text.value.length);};
 try{
    await navigator.clipboard.writeText(text.value);
    caption.textContent='Copied ✓';return;
 }catch(e){}
 try{
    select();
    if(document.execCommand?.('copy')){caption.textContent='Copied ✓';return;}
 }catch(e){}
 caption.textContent='Select & copy above';
}
