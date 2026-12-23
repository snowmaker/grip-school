// SESSION
const keys={},physical=new Set();let drag=null;let S=null,L=null,paused=true,lookYaw=0,lookPitch=-.116;
function readLocal(key,fallback){
 try{return JSON.parse(localStorage.getItem(key))??fallback;}catch(e){return fallback;}
}
function storeLocal(key,value){
 try{localStorage.setItem(key,JSON.stringify(value));return true;}catch(e){return false;}
}
const bestGrades=readLocal('grip_grades_v2',{});
let hillLearned=readLocal('grip_hill_learned',false)===true;
const save=readLocal('grip_best',{}),options={weather:'golden',book:false,voice:true,sound:true,coach:true,...readLocal('grip_options',{})};
const storeBest=()=>storeLocal('grip_best',save);
function clearControls(){
 for(const k in keys)keys[k]=false;
 physical.clear();drag=null;
}
// Both driver seats start with the same car, conductor and road event plan.
function resetRide(seed){
 S={s:L.start,seed,events:roadPlan(L,seed),roadIndex:0,roadStep:0,roadGoAt:0,roadPickup:false,redCalls:0,roadLog:[],date:L.date??null,v:0,grip:0,wheel:0,heat:0,wear:0,t:0,a:0,aS:0,lastV:0,
    resumed:false,resumeAt:0,resumeFrom:null,
    hillStart:false,hillBriefed:false,hillTipUntil:0,hillReadTime:0,hillRead:false,unbraked:0,
    gradeTrail:[],gpa:null,lessonGrade:null,feedback:null,correction:null,peakDecel:0,stopLurch:false,finalOverrun:false,finishAt:0,
    approach:0,approachTarget:-1,terminalCheck:0,pickup:null,bitten:false,settle:0,straining:false,warned:false,stallWatch:false,stalls:0,loadT:0,stressT:0,looseTime:0,dieStress:0,
    stopIdx:0,state:'boarding',boardT:1.6,boardDur:1.6,exchanges:0,exchangeNow:false,bells:0,cleared:false,score:100,
    notes:[],fail:null,done:false,onRope:true,locked:false,slip:0,wet:weather==='fog',sandM:0,sand:L.id==='L5'?Math.max(8,L.stops.length+2):0,sandLead:0,sandAt:-120,sandHistory:[],sandTimes:[],sandHeld:false,applications:0,
    slide:false,slides:0,skidding:false,skidTime:0,skidDistance:0,cool:{},
    gongs:0,pushT:0,maxV:0,stopsMade:0,offs:[],tipIdx:0,
    gripPrev:0,lurchT:0,lurches:0,recoveries:0,blockedAt:0,missed:0,
    lastMark:L.start,brakeT:0,early:false,dropArmed:false,tolerance:L.tolerance,
    hazards:L.hazards,rulebook:L.book,tier:L.tier,stopLog:[],bellAt:-10,rolling:false,
    dwelling:true,slipT:0,hot:false,holdT:0,riderKick:0,bayAt:0,bumpAt:-12,bump:0,bumpReset:true,gongTime:-10,sandTime:-10};
 if(L.id==='SHIFT')S.shift={onTime:0,served:0,worst:0,lastDelay:0,points:0};
 resetSignals();lookYaw=0;lookPitch=-.116;
}
function startLesson(id,settings={}){
 const checkpoint=settings.resume&&checkpointFor(id);
 if(settings.resume&&!checkpoint)return false;
 if(typeof turning!=='undefined'&&turning)finishTurn(false);
 if(studio)closeStudio(false);
 if(typeof window!=='undefined')window.__setCam?.(null);
 cancelVoice();clearControls();ui('pause').classList.add('hide');
 if(!checkpoint)clearCheckpoint(id);
 L=classPlan(id,checkpoint?.book??settings.book??options.book);
 setStopPaint(L);setWeather(L.weather??checkpoint?.weather??settings.weather??options.weather);audio();
 const seed=checkpoint?.stats.seed??roadSeed(L,settings);
 resetRide(seed);
 if(checkpoint)restoreCheckpoint(checkpoint);
 ui('ledger').classList.add('hide');ui('choices').inert=false;
 ui('intro').classList.add('hide');ui('result').classList.add('hide');paused=false;
 renderNotes();toastUntil=0;ui('toast').textContent='';ui('toast').classList.remove('on');
 if(!checkpoint&&L.tips[0]&&L.tips[0][0]<=L.start+1){toast(L.tips[0][1],6);S.tipIdx=1;}
 buildProfile();resetTape();
 const greeting=checkpoint?'Back at '+S.resumeFrom+'. Wait for two bells.':welcomes[L.id];
 lou(checkpoint&&S.hillStart?'Hold the brake. Two bells, then take the rope before you let off.':greeting,true);
 teachHill(0,P(S.s).g);return true;
}
function note(text,delta,key,cool=6){
 if(!S||S.done)return false;
 if(key==='downhill'||key==='dropgrade')rememberHill(false);
 if(key){if(S.cool[key]!=null&&S.t-S.cool[key]<cool)return false;S.cool[key]=S.t;}
 const cost=delta<0?-Math.max(1,Math.round(-delta*L.penalty)):delta;
 const amount=clamp(S.score+cost,0,100)-S.score;
 S.notes.push({t:S.t,s:S.s,text,delta:amount,code:key||''});
 S.score+=amount;takeFrame(true);renderNotes();if(amount<0)flash('bad');return true;
}
function endRun(){
 if(S.done)return;
 takeFrame(true);S.done=true;S.v=S.lastV=0;S.state='finished';S.slip=0;S.locked=false;S.a=S.aS=0;
 clearControls();
 // Keep Lou’s warning audible as the Rulebook sheet opens.
 if(S.failCode!=='red')cancelVoice();
 finish();
}
function tryAgain(reason,cost=6){
 // The note is the last frame before the car returns to the checkpoint.
 note(reason,-cost);
 S.recoveries++;
 if(S.correction){
    // A school reset returns to before this attempt, including its mark.
    S.stopLog.pop();S.gradeTrail.pop();
    Object.assign(S,courseAverage(S.gradeTrail,S.roadLog));
 }
 Object.assign(S,{s:S.lastMark,v:0,lastV:0,a:0,aS:0,grip:0,wheel:0,locked:false,onRope:true,slip:0,slide:false,
     feedback:null,correction:null,peakDecel:0,stopLurch:false,finalOverrun:false,finishAt:0,dieStress:0,
     hillStart:false,boardT:1.65,boardDur:1.65,state:'boarding',cleared:false,exchangeNow:false,dropArmed:false,
     brakeT:0,heat:0,pushT:0,approach:0,approachTarget:-1,terminalCheck:0,pickup:null,bitten:false,settle:0,straining:false,stallWatch:false,warned:false,loadT:0,stressT:0,slipT:0,sandLead:0,sandM:0,sandHeld:false,sandHistory:[],sandTimes:[],sandTime:-10,sandAt:-120,skidTime:0,skidding:false,bells:0,dwelling:true,rolling:false,early:false,holdT:0,hot:false});
 clearControls();
 resetSignals();lou('Back to the last stop. You’ve got time.',true);
 S.tipIdx=L.tips.findIndex(t=>t[0]>S.s+1);if(S.tipIdx<0)S.tipIdx=L.tips.length;
 toast('Let’s try again from the last stop. Wait for two bells.',5);
}
function fail(text,code){
 if(!S||S.done)return;
 if(code==='runaway')rememberHill(false);
 if(!L.hazards.includes(code))return tryAgain(text,code==='missed'?7:9);
 S.fail=text;S.failCode=code;endRun();
}
let toastUntil=0;
function toast(m,t=4){if(!m)return;ui('toast').textContent=m;ui('toast').classList.add('on');toastUntil=S.t+t;}
function flash(k){const f=ui('flash');f.className='flash '+k;void f.offsetWidth;f.classList.add('go');}
