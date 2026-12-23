const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const schoolOrder=['L1','L2','L3','L4','L5','L6','EX','SHIFT'];
function nextLesson(){
 if(!L)return null;
 const lineup=lessonList(),i=lineup.findIndex(l=>l.id===L.id);
 return i<0?null:lineup[i+1];
}
function renderNotes(){
 const n=S?.notes.at(-1);if(n)ui('notes').textContent=n.text;
}
function reportFile(){
 const a=document.createElement('a');
 a.download='Grip-School-'+(L.date||L.id)+'-'+(S.fail?'Failed':S.lessonGrade)+'.png';
 a.href=ui('worksheet').toDataURL('image/png');
 document.body.appendChild(a);a.click();a.remove();
}
// Keep the log open under the film so Back returns to the same note, even
// near the end of a long shift. A failed attempt also has a final incident.
function closeLog(){
 ui('ledger').classList.add('hide');ui('choices').inert=false;
 ui('choices').querySelector('[data-act=log]')?.focus?.({preventScroll:true});
}
function reportLog(){
 const book=ui('log-body');
 const summary=fmt(S.t)+'  ·  '+S.stopsMade+'/'+L.stops.length+' stops  ·  '+S.lurches+' lurches'+
   (S.resumed?'<br>Resumed at '+S.resumeFrom+'. Replay begins at '+fmt(S.resumeAt)+'.':'');
 const events=S.notes.slice();
 if(S.fail)events.push({t:S.t,text:S.fail,short:reportRemarks()[0],code:S.failCode,failure:true});
 const line=(n,i)=>{
    const value=n.failure?'Fail':n.grade||(n.delta<0?'!':'✓');
    const negative=n.failure||n.grade==='F'||n.grade==='D'||!n.grade&&n.delta<0;
    const saved=S.resumed&&n.t<=S.resumeAt&&!n.failure;
    const text=n.text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    return (saved?'<div class="log-line saved-entry">':'<button class="log-line '+(n.failure?'incident':'entry')+'" data-note="'+i+'">')+
      '<time><span class="sr">'+(saved?'Saved at ':'Replay at ')+'</span>'+fmt(n.t)+'</time><span>'+text+'</span>'+
      '<b class="'+(negative?'deduct':'')+'">'+value+'</b>'+(saved?'</div>':'</button>');
 };
 book.innerHTML='<div class="book-title"><h2>Trip log</h2><button class="tag-btn" data-close>Close</button><p>'+summary+
   '</p></div><div class="list-heading"><span>Replay</span><span>Instructor’s note</span><span>Mark</span></div>'+
   '<div class="events" tabindex="0">'+(events.map(line).join('')||'<p>No deductions recorded.</p>')+
   (S.shift?'<h3>Timetable</h3><p>◆ Requests '+S.shift.served+'/5 · On time '+S.shift.onTime+'/'+L.stops.length+'</p>'+scheduleRows():'')+'</div><p class="fine">Grip wear '+S.wear.toFixed(1)+'  ·  Wheel slides '+S.slides+'</p>';
 ui('ledger').classList.remove('hide');ui('choices').inert=true;
 for(const row of book.querySelectorAll('[data-note]')){
   row.onclick=()=>enterStudio(true,{...events[Number(row.dataset.note)],row});
 }
 book.querySelector('[data-close]').onclick=closeLog;
 book.querySelector('[data-close]').focus?.();
}
function finish(){
 paused=true;
 const pass=passedRun(),key=L.date||L.id,best=save[key];
 if(pass)clearCheckpoint(L.id);
 if(pass&&(!best||S.score>best)){save[key]=Math.round(S.score);storeBest();}
 const previous=bestGrades[key];
 if(!S.fail&&S.gpa!=null&&(!previous||S.gpa>previous.gpa)){
    bestGrades[key]={grade:S.lessonGrade,gpa:S.gpa,pass,trail:[...S.gradeTrail]};
    storeLocal('grip_grades_v2',bestGrades);
 }
 if(!simulating&&pass&&L.stops.at(-1).kind==='end')startTurn('beach',showReport);
 else showReport();
}
function gradeStrip(trail,id,book){
 const stops=id?classPlan(id,book).stops:L.stops;
 const grades=trail.map((grade,i)=>'<b class="mark-'+grade[0]+'" title="'+stops[i].label+'">'+grade+'</b>').join('');
 return '<div class="trail" aria-label="Stop grades">'+(grades||(!id&&S?.roadLog?.length?'No passenger stops yet':'No stops graded'))+'</div>';
}
function roadSummary(log){
 if(!log?.length)return '';
 const marks=log.filter(n=>n.grade).map(n=>'<b class="'+(n.penalty?'fault':'')+'">'+n.label+' '+n.grade+'</b>');
 const safe=log.filter(n=>!n.grade).length;
 if(safe)marks.push('<b>Good eyes'+(safe>1?' × '+safe:'')+'</b>');
 return '<div class="road-marks">'+marks.join('')+'</div>';
}
function reportGrades(){
 const average=S.gpa==null?'—':gpaText(S.gpa)+' GPA';
 return '<div class="report-grades"><div><strong>'+(S.fail?'F':S.lessonGrade)+'</strong> <span>'+average+'</span></div>'+
   gradeStrip(S.gradeTrail)+roadSummary(S.roadLog)+(S.resumed?'<small>Resumed from '+S.resumeFrom+'</small>':'')+'</div>';
}
function showReport(){
 quietAudio();
 const pass=passedRun();
 const result=ui('result'),board=ui('worksheet'),next=pass&&nextLesson();
 ui('choices').inert=false;ui('ledger').classList.add('hide');result.classList.remove('hide');result.classList.toggle('fail',!pass);
 result.classList.remove('zoom');
 board.onclick=()=>result.classList.toggle('zoom');board.title='Enlarge or reduce report';
 drawReport(board,pass);
 if(document.fonts?.status==='loading')document.fonts.ready.then(()=>{if(S?.done)drawReport(board,passedRun());});
 board.setAttribute('aria-label',[L.title,pass?'Passed':'Failed',(S.fail?'F':S.lessonGrade),S.gpa!=null?gpaText(S.gpa)+' GPA':'','Stop grades '+S.gradeTrail.join(', '),...S.roadLog.map(m=>m.label+' '+(m.grade||'Good eyes')+' at '+m.name),S.fail||'',...reportRemarks()].filter(Boolean).join('. ').replace(/\.\./g,'.'));
 if(S.resumed)board.setAttribute('aria-label',board.getAttribute('aria-label')+'. Resumed from '+S.resumeFrom);
 const checkpoint=!pass&&checkpointFor(L.id);
 const title=pass?(next?'Up next':'Run complete'):checkpoint?'Run saved':'Try it again';
 const text=pass?(next?next.title:L.title):S.failCode==='red'?S.subtitle:S.fail?reportRemarks()[1]:'Average at least '+(passGpa()===3?'B (3.0)':'C (2.0)')+' across all stops.';
 const panel=ui('choices');
 panel.classList.toggle('daily-choices',!!L.date);
 panel.classList.toggle('has-save',!!checkpoint);
 panel.innerHTML=reportGrades()+(L.date?dailyShare():'<div class="next-run"><span>'+title+'</span><strong>'+text+'</strong></div>')+
   (next?'<button class="fare main" data-act="next">Continue <span>→</span></button>':'')+
   (checkpoint?'<button class="fare main" data-act="resume">Resume from '+checkpoint.name+'</button>':'')+
   '<button class="fare '+(next||L.date||checkpoint?'':'main')+'" data-act="retry">'+(checkpoint?'Start over':'Drive again')+' <span>R</span></button>'+
   '<div class="twin"><button class="tag-btn" data-act="log">Trip log</button><button class="tag-btn" data-act="save">Save image</button></div>'+
   '<div class="twin"><button class="tag-btn" data-act="replay">Replay</button><button class="tag-btn" data-act="menu">'+(L.date?'Home':'All lessons')+'</button></div>';
 panel.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{
    switch(b.dataset.act){
      case 'resume':if(!startLesson(L.id,{resume:true}))showReport();break;
      case 'retry':startLesson(L.id,{book:L.book});break;
      case 'menu':showMenu(L.date?'home':'classes');break;
      case 'copy':copyResult();break;
      case 'next':if(next){
        if(checkpointFor(next.id)){showMenu('classes');offerCheckpoint(next.id);}
        else depart(next.id);
      }break;
      case 'save':reportFile();break;
      case 'log':reportLog();break;
      case 'replay':enterStudio(true);break;
    }
 });
}
