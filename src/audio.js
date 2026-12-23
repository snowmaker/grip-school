// The slot runs at one speed even as the car comes to rest. Bed and action
// sounds share the same acoustic bus. No recordings and no streamed assets.
let AC=null,stereo=null;
function cableMixer(ctx,tap=null){
 const sampleRate=ctx.sampleRate,noise=rand(976531),random=rand(314853);
 const master=ctx.createGain(),room=ctx.createGain();
 const limiter=ctx.createDynamicsCompressor();
 limiter.threshold.value=-12;limiter.knee.value=8;limiter.ratio.value=5;
 limiter.attack.value=.003;limiter.release.value=.19;
 master.gain.value=.87;
 master.connect(limiter);limiter.connect(ctx.destination);
 // Two early reflections, from the faces of the buildings across the street.
 const pan=(node,amount)=>{
   if(!ctx.createStereoPanner||!amount)return node;
   const p=ctx.createStereoPanner();p.pan.value=amount;node.connect(p);return p;
 };
 const wall=ctx.createBiquadFilter();wall.type='lowpass';wall.frequency.value=2840;
 room.connect(wall);
 for(const [t,v,x] of [[.041,.138,-.65],[.091,.087,.73],[.158,.042,-.26]]){
    const d=ctx.createDelay(.28),g=ctx.createGain();
    d.delayTime.value=t;g.gain.value=v;
    wall.connect(d);d.connect(g);pan(g,x).connect(master);
 }
 const sounds={},beds={},oneShots=new Set();
 // Precompute damped modes once. Each tuple gives frequency, initial weight,
 // and the time for the partial to fall to 1/e of its initial amplitude.
 function strike(name,length,partials,hiss=0,attack=.001,hold=0){
   const buf=ctx.createBuffer(1,Math.ceil(sampleRate*length),sampleRate);
   const d=buf.getChannelData(0);
   for(const [hz,volume,decay] of partials){
      const k=2*Math.PI*hz/sampleRate,fall=Math.exp(-1/(decay*sampleRate));
      const p=Math.cos(k)*fall,q=Math.sin(k)*fall;
      let re=volume,im=0;
      for(let i=0;i<d.length;i++){
         d[i]+=im;
         const n=re*p-im*q;
         im=im*p+re*q;re=n;
      }
   }
   let max=.00001,v=hiss;
   const rate=Math.exp(-1/(.0095*sampleRate));
   for(let i=0;i<d.length;i++){
      const t=i/sampleRate;
      const ramp=(1-Math.exp(-t/attack))*Math.min(1,(length-t)/.037);
      const flutter=hold>0?.87+.13*Math.sin(t*12.1+.53*Math.sin(11*t)):1;
      d[i]=(d[i]+(noise()*2-1)*v)*ramp*flutter*(hold?1-smooth((t-hold)/(length-hold)):1);
      v*=rate;max=Math.max(max,Math.abs(d[i]));
   }
   for(let i=0;i<d.length;i++)d[i]/=max;
   sounds[name]=buf;
 }
 strike('gong',2.91,[[409,.24,.48],[525.8,1,.532],[528.1,.34,.583],[1098,.45,.27],[1392,.35,.32],[1971,.28,.164],[2430,.23,.212],[3697,.09,.08],[5210,.066,.041]],.41,.0012);
 strike('signal',1.266,[[1051,.16,.136],[1426,.84,.235],[1432.1,.25,.186],[2764,.39,.11],[3395,.2,.103],[4290,.102,.096],[6184,.09,.065]],.27,.00075);
 strike('grade',.68,[[660,.93,.15],[1320,.31,.082],[1980,.17,.066],[2698,.04,.03]],.06,.003);
 strike('axle',.235,[[68,.98,.039],[104,.692,.023],[296,.36,.043],[619,.212,.022],[1281,.25,.016],[3113,.19,.012]],.858);
 strike('pawl',.09,[[1306,.58,.012],[781,.32,.011],[2122,.44,.015],[93,.24,.011],[4245,.21,.006]],.529,.0003);
 strike('clamp',.396,[[116,.98,.045],[276,.76,.049],[564,.48,.036],[933,.45,.084],[1515,.28,.074],[2276,.356,.026],[2894,.235,.034],[5220,.19,.033]],.665,.00044);
 strike('step',.196,[[69,.72,.041],[165,.72,.036],[202,.366,.042],[295,.24,.034],[627,.194,.016]],.426);
 strike('deck',.626,[[83,.95,.072],[168,.891,.052],[338,.431,.069],[427,.49,.091],[1197,.374,.039],[1783,.156,.083]],.54);
 strike('harbor',3.92,[[128,.93,6],[128.65,.38,7],[191.46,.51,9],[255.97,.89,8],[383,.54,5],[512,.29,4],[639,.156,5],[767,.068,3]],0,.158,2.82);
 strike('traffic',.421,[[341.3,.42,.78],[422,.79,.93],[511,.426,2],[843,.286,.66],[1265,.175,.41]],0,.039,.203);
 // Recirculate a lightly damped bank of noisy modes. Crossfading a short
 // overlap into the head keeps the loops quiet at their splice.
 function bed(name,len,parts,x=0){
   const n=Math.floor(sampleRate*len),join=Math.floor(sampleRate*.085);
   const d=new Float32Array(n+join);
   for(const [hz,span,weight]of parts){
      const phase=2*Math.PI*hz/sampleRate,r=Math.exp(-Math.PI*span/sampleRate);
      const p=Math.cos(phase)*r,q=Math.sin(phase)*r,k=weight*Math.sqrt(1-r*r);
      let re=0,im=0;
      for(let i=0;i<d.length;i++){
         const n=re*p-im*q+(2*noise()-1)*k;
         im=im*p+re*q;re=n;d[i]+=re;
      }
   }
   const buf=ctx.createBuffer(1,n,sampleRate);
   const data=buf.getChannelData(0);
   let rms=0;
   for(let i=0;i<n;i++){
      data[i]=i<join?mix(d[i+n],d[i],smooth(i/join)):d[i];
      rms+=data[i]*data[i];
   }
   const norm=.17/Math.sqrt(rms/n);
   for(let i=0;i<n;i++)data[i]*=norm;
   const source=ctx.createBufferSource(),volume=ctx.createGain();
   source.buffer=buf;source.loop=true;volume.gain.value=0;
   source.connect(volume);pan(volume,x).connect(master);source.start();
   beds[name]={level:volume.gain,pitch:source.playbackRate,lastGain:0,lastRate:1};
 }
 bed('rope',3.89,[[84,3.2,.91],[168.5,6,.53],[253,5,.141],[450,275,.525],[935,862,.276]]);
 bed('air',4.12,[[113,119,.81],[229,272,.803],[476,532,.635],[971,1633,.324],[3082,2160,.12]],-.32);
 bed('street',3.53,[[53,93,.545],[198,89,.79],[352,339,.742],[933,1120,.732],[2213,2388,.247]],.52);
 bed('rolling',2.31,[[70,24,.843],[118,16,.668],[282,89,.719],[579,119,.34],[1098,1213,.551]]);
 bed('slip',1.186,[[336,193,.344],[783,121,.412],[1111,23,.47],[1441,34,.319],[2522,895,.367],[3741,1200,.289]],-.14);
 bed('wood',1.672,[[107,23,.7],[145,8,.665],[212,36,.664],[327,26,.61],[429,122,.516],[791,963,.415],[1793,683,.193]],.17);
 bed('steel',1.633,[[294,65,.587],[906,29,.303],[1630,47,.19],[2061,795,.328],[3416,1064,.281]],.06);
 bed('grit',1.01,[[792,370,.49],[1850,785,.47],[3489,2382,.744],[6526,3938,.47]],.31);
 // Sand fractures in clusters as the tread bears down. Vary the ring
 // and grain size within each burst. Use an independent seed so the
 // city's incidental sounds don't shift when the valve is fitted.
 {
    const grit=rand(802721),duration=.39;
    const buf=ctx.createBuffer(1,Math.ceil(sampleRate*duration),sampleRate);
    const a=buf.getChannelData(0);
    for(let i=0;i<235;i++){
       const t=.325*grit()**1.6,start=Math.floor(t*sampleRate);
       const decay=.0012+.007*grit()**2,grain=(1-t/.398)*(.085+.21*grit());
       const omega=2*Math.PI*(493+6120*grit()**2);
       const count=Math.min(a.length-start,Math.ceil(decay*sampleRate*6));
       let low=0;
       for(let n=0;n<count;n++){
          const phase=n/sampleRate,noise=grit()*2-1;
          low+=.27*(noise-low);
          a[start+n]+=grain*Math.exp(-phase/decay)*(.37*Math.sin(omega*phase)+low+.51*noise);
       }
    }
    let peak=1e-5;for(const v of a)peak=Math.max(peak,Math.abs(v));
    for(let i=0;i<a.length;i++)a[i]/=peak;
    sounds.crunch=buf;
 }
 function mixAt(name,gain,rate,t,smoothing=.044){
    const a=beds[name];
    if(Math.abs(a.lastGain-gain)>.00036||!gain&&a.lastGain){
       a.level.setTargetAtTime(gain,t,smoothing);a.lastGain=gain;
    }
    if(Math.abs(a.lastRate-rate)>.002){
       a.pitch.setTargetAtTime(rate,t,smoothing);a.lastRate=rate;
    }
 }
 let lastGong=-5;
 function play(id,gain,position=0,rate=1,t=ctx.currentTime){
    if(id==='gong'&&t-lastGong<.078)return;
    if(id==='gong')lastGong=t;
    tap?.(id,gain,t);
    const node=ctx.createBufferSource(),amp=ctx.createGain();
    node.buffer=sounds[id];node.playbackRate.value=rate;amp.gain.value=gain;
    node.connect(amp);pan(amp,position).connect(master);amp.connect(room);
    oneShots.add(node);node.onended=()=>oneShots.delete(node);
    node.start(t);
 }
 function signal(id,t=ctx.currentTime){
    if(id==='pin'){
       // Heavy pin landing, then the catch falling against the plate.
       play('deck',.51,.24,.89,t);
       play('clamp',.29,-.187,.77,t+.079);
       return;
    }
    if(['ace','mark','miss','short'].includes(id)){
       // Lighter wooden tones in a different register from Lou's coded bell.
       const rates=id==='ace'?[.8,1,1.2]:id==='mark'?[.8,1]:id==='miss'?[.75,.5]:[.69];
       rates.forEach((rate,i)=>play('grade',.22,.05,rate,t+i*.084));
       return;
    }
    const big=id==='gong';
    play(id,big?.6:.388,big?-.236:.33,big?1:.998+random()*.004,t);
 }
 let prev=null;
 function hush(){
    for(const n of oneShots)try{n.stop();}catch{}
    lastGong=-5;oneShots.clear();prev=null;
    for(let k in beds)mixAt(k,0,1,ctx.currentTime,.015);
 }
 function update(s,wet,turn,people={},t=ctx.currentTime){
   if(!turn&&!s)return;
   const clock=turn?turn.time:s.t,distance=turn?0:s.s,deck=turn?turn.angle:0;
   const speed=turn?0:Math.abs(s.v),moving=clamp(speed/4.247,0,1.7);
   const id=turn||s;
   const cut=!prev||prev.id!==id||clock<prev.clock||clock-prev.clock>.55||Math.abs(prev.s-distance)>5;
   const rate=.72+moving*.28,body=turn?clamp(turn.speed/10):0;
   const clampLoad=turn?0:s.wheel*clamp(speed/1.93);
   const roll=turn?0:s.wheel*clamp(speed/.97);
   const slip=turn||s.locked||!s.onRope?0:s.grip*clamp(s.slip/1.23+(s.straining?.56:0));
   const breeze=Math.sin(.749*clock+.89*Math.sin(clock*.67));
   const pulse=Math.sin((distance*.897+clock*.863)*Math.PI*2);
   const onRope=turn?.36:s.onRope?1:.437;
   const cars=clamp((people.moving||0)/4),life=clamp((people.walking||0)/17);
   mixAt('rope',(.126+.018*pulse+.015*moving)*onRope,1,t,.022);
   mixAt('air',.031+(wet?.022:0)+.026*moving+.011*breeze,.925+.061*moving,t,.125);
   mixAt('street',.017+.032*life+(.051+.023*breeze)*cars,.96+.107*breeze,t,.26);
   mixAt('rolling',.119*moving+.07*body,turn?.526:rate+.026*pulse,t);
   mixAt('slip',.211*Math.sqrt(slip),.76+.08*(s?.slip||0)+.05*pulse,t,.021);
   mixAt('wood',.067*clampLoad+body*.101,turn?.547:.72+moving*.21+clampLoad*.125-.048*pulse,t,.044);
   mixAt('steel',roll*(s?.slide?.167:.055),.68+moving*.351+.052*breeze,t);
   const sandFlow=!turn&&s.sandLead>0,crushing=!turn&&s.sandM>0;
   mixAt('grit',sandFlow?.122*clamp(speed+.18):crushing?.071*clamp(speed*.36):0,.91+.08*moving+.04*breeze,t,.058);
   const gear=turn?0:Math.floor(s.grip*18+.47);
   const foot=turn?Math.floor(deck/Math.PI*32):Math.floor((s.boardDur-s.boardT)*3.64);
   const wetDue=cut||!prev.wet?clock+7.53:prev.wetDue;
   const trafficDue=cut?clock+12.2:prev.trafficDue;
   const slotDue=cut?clock+.209:prev.slotDue;
   const now={id,clock,sandFlow,crushing,s:distance,gear,foot,deck,wet,wetDue,trafficDue,slotDue,
      locked:s?.locked,grip:s?.grip,wheel:s?.wheel};
   const old=prev;prev=now;
   if(cut)return;
   if(crushing&&(!old.crushing||old.sandFlow&&!sandFlow)&&speed>.04){
      play('crunch',.37,-.38,.91,t);
      play('crunch',.266,.42,1.14,t+.057);
   }
   if(wet&&clock>=wetDue){
      play('harbor',.143,-.457,.97+random()*.053,t);now.wetDue=clock+27.31+random()*15;
   }
   if(cars&&clock>=trafficDue){
      play('traffic',.037,random()<.5?-.746:.847,.788+random()*.34,t);now.trafficDue=clock+24+random()*22;
   }
   if(clock>=slotDue){
      play('axle',(.038+random()*.028)*onRope,random()*.18-.09,1.826+random()*.489,t);
      now.slotDue=clock+.218+random()*.163;
   }
   if(turn){
      if(foot!==old.foot&&foot>0)play('step',.137,(foot%2?.29:-.207),.812+random()*.367,t);
      if(deck>0&&old.deck===0)play('deck',.22,.1,.85,t);
      if(Math.floor(deck*2.58)!==Math.floor(old.deck*2.58))play('axle',.165,-.148,.743+random()*.142,t);
      return;
   }
   if(old.gear!==gear)play('pawl',old.gear<gear?.097:.055,-.096,.927+random()*.131,t);
   if(!old.locked&&s.locked){
      play('clamp',.348,-.11,.935,t);play('step',.135,.082,.74,t+.019);
   }
   if(s.grip<=.01&&old.grip>.01)play('clamp',.267,.003,1.196,t);
   if(s.wheel>.19&&old.wheel<=.19)play('step',.139,.136,.975,t);
   if(s.state==='boarding'&&s.exchangeNow&&foot!==old.foot&&foot>0&&foot<8)play('step',.075+random()*.07,.548,.86+.387*random(),t);
   // Each of the four axle centres crosses the same 9 metre section joints.
   if(speed>.09)for(let truck of [-1,1])for(let ax of [-1,1]){
      const offset=4.19+truck*2.33+ax*.633;
      if(Math.floor((distance-offset)/9)!==Math.floor((old.s-offset)/9)){
         const level=(truck<0?.262:.168)*clamp(speed/4.25,.12,1.24);
         play('axle',level,ax*.177,.835+moving*.123+random()*.092,t);
         play('pawl',level*.167,-ax*.238,.69,t+.023);
      }
   }
 }
 return {update,signal,hush};
}
function audio(){
 if(!options.sound||typeof window==='undefined')return;
 const Context=window.AudioContext||window.webkitAudioContext;
 if(!Context||window.navigator?.userActivation?.hasBeenActive===false)return;
 try{
   if(!AC){AC=new Context();stereo=cableMixer(AC);}
   if(AC.state==='suspended'||AC.state==='interrupted')AC.resume()?.catch(()=>{});
 }catch{}
}
function quietAudio(){
 if(!AC)return;
 stereo?.hush();AC.suspend()?.catch(()=>{});
}
function bell(kind){if(options.sound&&!simulating)stereo?.signal(kind);}
function soundFrame(){
 if(!stereo||!options.sound||simulating||paused&&!turning)return;
 stereo.update(S,weather==='fog',turning,observed);
}
