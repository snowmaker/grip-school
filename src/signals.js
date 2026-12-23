// Lou Moreno, rear platform. Bell patterns use simulation time including the
// pause between pairs of four. Audio and local speech are optional outputs.
let simulating=false;
const welcomes={
 L1:'Two bells, then take it easy. I’d like to finish this coffee.',
 L2:'That hill wants a full grip. California wants an empty one.',
 L3:'Let the rope pull you round. I’ll watch the running board.',
 L4:'That’s Alcatraz. Quick look, then eyes on the hill.',
 L5:'Wet steel today. Tap X once about 25 metres before the stop. One dose covers 40 metres.',
 L6:'Lights and people today. Leave some room and wait for my two bells.',
 EX:'I’ve got the rear platform. The rest is yours.',
 SHIFT:'First paying crowd. Same rope, different stakes.',
 DAILY:'Same hill for everyone today. Make it a good stop.'
};
function resetSignals(){
 Object.assign(S,{signal:null,signalLog:[],pulseAt:-20,bellAt:-20,bells:0,bellsRung:0,
    gongCount:0,gongDue:0,requested:-1,reply:'',replyUntil:0,stopNow:false,
    subtitle:'',subUntil:0,guardian:false,lastVoice:-40});
}
function speakLocal(text){
 if(simulating||!options.sound||!options.voice||typeof window==='undefined')return;
 const synth=window.speechSynthesis;
 if(!synth||!window.SpeechSynthesisUtterance)return;
 try{
    const available=synth.getVoices().filter(v=>v.localService&&/^en[-_]/i.test(v.lang));
    if(!available.length)return;
    const voice=available.find(v=>/alex|daniel|david|fred|aaron|arthur|george|ralph/i.test(v.name))
       ||available.find(v=>/US/i.test(v.lang))||available[0];
    const line=new window.SpeechSynthesisUtterance(text);
    line.voice=voice;line.lang=voice.lang;line.rate=1;line.pitch=.91;line.volume=.79;
    synth.cancel();synth.speak(line);
 }catch(e){ /* Captions are always drawn. */ }
}
function cancelVoice(){
 if(typeof window==='undefined')return;
 try{window.speechSynthesis?.cancel();}catch(e){}
}
function lou(text,priority=false,ttl){
 if(!S||!text||(!priority&&S.t<S.lastVoice+4.7))return;
 const seconds=ttl??clamp(1.3+text.length/16,2.3,6.4);
 S.subtitle=text;S.subUntil=S.t+seconds;S.lastVoice=S.t;
 speakLocal(text);
}
function reply(text,t=2.86){
 S.reply=text;S.replyUntil=S.t+t;
}
function trainBell(count,description,kind='request'){
 S.bells=count;S.bellsRung=0;S.bellAt=S.t;
 S.signal={count,description,kind,due:S.t};
 S.signalLog.push({at:S.t,s:S.s,count,description,kind});
 pulseBell();
}
function pulseBell(){
 const signal=S.signal;
 if(!signal||S.bellsRung>=signal.count||signal.due>S.t+.00001)return;
 S.bellsRung++;S.pulseAt=S.t;
 signal.due=S.t+(signal.count===4&&S.bellsRung===2?.618:.297);
 if(!simulating)bell('signal');
}
function requireStop(reason='Stop now, easy on the brake.'){
 if(S.stopNow)return;
 S.stopNow=true;
 trainBell(3,'Stop now','urgent');
 lou(reason,true);
}
function ringGong(){
 if(!S||S.done||paused)return;
 S.gongs++;S.gongCount=Math.min(4,S.gongCount+1);S.gongDue=S.t+.516;
 S.gongTime=S.t;
 if(!simulating){gongMotion=.26;bell('gong');}
 if(roadGong())S.gongCount=0;
}
// A private joke between the two platforms. No gong count can change a
// brake, interrupt a clearance, request a stop or authorize backing.
function answerGong(n){
 if(S.stopNow||S.straining||S.state==='boarding'||S.feedback&&S.feedback.until>S.t)return;
 if(!simulating)bell('signal');
 lou(n>=3?'I can hear you from here, you know.':S.gongs%2?'Heard you in Oakland.':'Loud and clear. Easy on my good ear.');
}
function signals(dt){
 pulseBell();
 if(S.gongCount>0&&S.t>=S.gongDue){
   const count=S.gongCount;S.gongCount=0;answerGong(count);
 }
 if(S.state!=='running')return;
 if((S.v>5.62&&S.onRope||S.v>6.7)&&!S.guardian){
   S.guardian=true;requireStop('Three bells. Open the grip and brake now.');
 }
 if(!S.hydeWarning&&L.letgo.includes(2)&&S.s>ST.Hyde-84&&S.s<ST.Hyde-74&&!L.book){
   S.hydeWarning=true;lou('Hyde ahead. Open the jaws and coast around the turn.',true);
 }
 const mark=L.stops[S.stopIdx];
 if(mark&&(!S.events.length||!nextRoad())&&S.v>1.7&&mark.s-S.s<(mark.call?64:52)&&S.requested!==S.stopIdx&&S.t-S.bellAt>2.75&&!S.stopNow){
   S.requested=S.stopIdx;
   const name=mark.label.split(' ·')[0];
   trainBell(1,(mark.call?'Request · ':'Stop at ')+name,mark.call?'rider':'request');
   if(mark.call)lou(mark.call,true);
   else if(mark.kind==='farside')lou('California. Let go first, stop on the far side.');
   else if(mark.label.startsWith('Lombard'))lou('Lombard. Give them a second to see the bay.');
   else if(mark.label.startsWith('Hyde ·'))lou('Near side at Hyde. Then it’s a drop curve.');
   else if(mark.label.startsWith('Beach · near'))lou('Near side at Beach. One more pull after that.');
   else if(mark.kind==='dip')lou('Right into the dip. Let her settle.');
   else if(mark.kind==='end')lou('Last stop. Bring her right onto the table.');
   else if(L.id==='L1'&&S.stopIdx===0)lou('One bell for Ellis. Aim for the stripe in the green zone.');
   else if(S.stopIdx%3===1)lou(name+' next. Nice and easy.');
 }
}
function conductBoarding(dt){
 S.boardT-=dt;
 if(S.boardT<=.317&&S.signal?.kind!=='go'){
    trainBell(2,'Go ahead','go');
 }
 if(S.boardT<=0&&S.bellsRung>=2&&S.signal?.kind==='go'){
    S.cleared=true;S.state='running';S.boardT=0;
    if(S.stopIdx===1)lou('Steps clear. Take the rope.');
 }
}
