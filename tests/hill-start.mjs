import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
import {delayedReader} from './read-panel.mjs';
const g=rig(),k=g.keys;
const atGrade=target=>{
  let lo=g.ST.Bush+1,hi=g.ST.Bush+16;
  if(target===.17)target=g.P(hi).g;
  for(let i=0;i<60;i++){
     const mid=(lo+hi)/2;
     if(g.P(mid).g<target)lo=mid;
     else hi=mid;
  }
  assert(Math.abs(g.P(hi).g-target)<1e-6);
  return hi;
};
const start=atGrade(.10);
function stopped(pos=start,who='L2',boarding=false){
  g.start(who);g.sim(2.35);
  Object.assign(g.S,{s:pos,lastMark:pos,v:0,lastV:0,grip:0,wheel:1,bitten:false,locked:false,
     state:boarding?'boarding':'running',cleared:!boarding,boardT:boarding?3.6:0,dwelling:true});
  k[' ']=true;g.sim(.5);
  assert.equal(g.S.s,pos);assert.equal(g.S.v,0);
}
for(const boarding of [false,true]){
  stopped(start,'L2',boarding);
  k[' ']=false;g.sim(2);
  const s=g.S;
  assert(s.v< -1.2&&s.s<start-1&&s.rolling);
  assert.equal(s.notes.filter(n=>n.code==='back'&&n.delta<0).length,1);
  assert.match(s.subtitle,/Rolling back/);
  assert.equal(g.drivingCue(),'brake');
  console.log('Brake released at +10% during '+(boarding?'boarding':'departure')+' ·',s.v.toFixed(2),'m/s,',s.notes.at(-1).text);
}
for(const grade of [.03,.10,.14,.17]){
  stopped(atGrade(grade));
  const s=g.S;let low=0,high=0;
  assert.equal(g.drivingCue(),'hillGrip');
  assert.match(g.routeBriefing().text,/On a hill, take the rope before you let off the brake/);
  assert.match(g.signalCode().action,/Space.+↑/);
  k.arrowup=true;
  while(g.drivingCue()==='hillGrip'&&s.t<7)g.sim(1/120);
  assert.equal(g.drivingCue(),'waitGrip');
  assert(s.grip>.32&&s.wheel===1&&s.v===0);
  assert.match(g.signalCode().action,/Release Space/);
  k[' ']=k.arrowup=false;
  g.sim(14,t=>{
    low=Math.min(low,t.v);high=Math.max(high,t.v);
    k.arrowup=['pull','tighten'].includes(g.drivingCue());
  });
  assert(low>=0&&s.locked&&s.grip===1&&s.v===4.247&&s.score===100,JSON.stringify([grade,low,high,s.s,s.notes]));
  assert(!s.notes.some(n=>['back','lurch','burn'].includes(n.code)));
  console.log('Grip, then brake release at',Math.round(grade*100),'%, minimum speed',low,'clean lock at 9.5 mph');
}
for(const ms of [120,340,640]){
  stopped();
  const reader=delayedReader(k,ms/1000);let low=0;
  g.sim(13,s=>{reader(s.t,g.signalCode().action);low=Math.min(low,s.v);});
  assert(low>=0&&g.S.locked&&g.S.score===100,JSON.stringify([ms,low,g.S.notes]));
}
stopped(g.ST.Jackson-35,'L3');
k[' ']=false;g.sim(1.4);assert(g.S.v>.55,'A released brake must also allow downhill motion');
stopped(g.ST.Bush+34,'EX');
k[' ']=false;g.sim(6);assert.equal(g.S.failCode,'rollback');
console.log('Sign-only delayed starts, downhill roll and exam rollback failure ✓');
