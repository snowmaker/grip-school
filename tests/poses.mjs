export function setupPose(name,scope=window){
    const {__grip:G,__setCam,__lesson,__sim,__cams,document}=scope;
    if(['hill-stop','hill-bite','hill-roll','hill-go'].includes(name)){
       __lesson('L2');
       __sim(2.35);
       let lo=G.ST.Bush+5,hi=G.ST.Bush+16;
       for(let i=0;i<55;i++){
          const s=(lo+hi)/2;
          if(G.P(s).g<.1)lo=s;else hi=s;
       }
       Object.assign(G.S,{s:hi,lastMark:hi,t:14,v:0,lastV:0,grip:0,wheel:1,
          bitten:false,locked:false,cleared:true,dwelling:true,state:'running'});
       G.keys[' ']=true;
       __sim(.9);
       if(name==='hill-roll'){
          G.keys[' ']=false;
          __sim(1.94);
          if(!G.S.notes.some(n=>n.code==='back'))throw Error('Did not roll back');
       }
       if(name==='hill-go'||name==='hill-bite'){
          G.keys.arrowup=true;
          while(G.S.t<18&&scope.__state().cue==='hillGrip')__sim(1/120);
          G.keys.arrowup=false;
          if(name==='hill-go'){
             G.keys[' ']=false;
             __sim(7,()=>{G.keys.arrowup=['pull','tighten'].includes(scope.__state().cue);});
          }
       }
       return;
    }
    if(name==='shift-roads'||name==='shift-book-roads'){
       __lesson('SHIFT',{seed:28504,book:name==='shift-book-roads'});
       __sim(1550,scope.drive(G));
       if(!G.S.done||G.S.fail||G.S.roadLog.length!==G.S.events.length)throw Error('Incomplete shift');
       return;
    }
    if(name.startsWith('haz-')){
       const [,kind,phase,variant]=name.split('-'),lesson=variant==='fog'?'SHIFT':'EX';
       const plan=G.classPlan(lesson,false);
       const match=e=>e.kind===kind&&(kind!=='robotaxi'||e.cone===(variant!=='plain'))&&
          (!['green','broadway'].includes(variant)||e.name.toLowerCase()===variant);
       const first=kind==='crowd'?0x80000000:0;
       let seed=first;
       while(seed<first+150&&!G.roadPlan(plan,seed).some(match))seed++;
       if(seed===first+150)throw Error('No seed for '+name);
       __lesson(lesson,{seed,book:false,weather:variant==='fog'?'fog':'golden'});
       const e=G.S.events.find(match),pilot=scope.drive(G);
       const ready=()=>{
          const t=G.S.t;
          if(phase==='call')return t>=e.calledAt+.2;
          if(phase==='move')return t>=e.moveAt+e.duration*.57;
          if(phase==='go')return t>=e.doneAt+.53;
          if(phase==='drop'&&kind==='crossing')return t>e.doneAt&&G.S.s>=G.ST.California-11.8;
          if(phase==='hold')return t>=e.holdAt+.16;
          if(phase==='cab')return kind==='crossing'?t>=e.moveAt+2.173:e.s-G.S.s<(kind==='scooter'?12:kind==='santa'?10:9.8);
          return e.s-G.S.s<=Number(phase);
       };
       for(let i=0;i<6800&&!G.S.done&&!ready();i++)__sim(e.s-G.S.s<25?.04:.23,pilot);
       if(!ready()||!e.seenAt||G.S.fail)throw Error('Missing scene '+name);
       return;
    }
    if(name.startsWith('approach-')){
       const [,service,spot,want]=name.split('-');
       const book=service==='book',lesson=service==='shift'?'SHIFT':'EX';
       const matches=e=>[e.name.toLowerCase(),e.kind].includes(spot)&&
          (want!=='preview'||plan.stops.some(m=>e.s>m.s&&e.s-m.s<72));
       const plan=G.classPlan(lesson,book);
       let seed=0;
       while(seed<50&&!G.roadPlan(plan,seed).some(matches))seed++;
       if(seed===50)throw Error('Missing approach '+name);
       __lesson(lesson,{seed,book,weather:'golden'});
       const e=G.S.events.find(matches),pilot=scope.drive(G);
       const ready=()=>want==='preview'?e.seenAt!=null&&G.L.stops[G.S.stopIdx]?.s<e.s&&G.L.stops[G.S.stopIdx].s-G.S.s<15:
          want==='call'?G.S.t>=e.calledAt+.55:
          want==='brake'?G.S.t>=e.redAt+.88:G.S.t>=e.holdAt+.78;
       for(let i=0;i<6500&&!G.S.done&&!ready();i++)__sim(.2,pilot);
       if(!ready())throw Error('Did not reach '+name);
       return;
    }
    if(name.startsWith('red-')||name.startsWith('block-')){
       if(name==='red-class'){
          // Advance the actual school transcript to select Red Ahead.
          for(const l of [1,2,3,4,5]){__lesson(l);__sim(440,scope.drive(G));}
          G.menu('classes');return;
       }
       const tourist=name.includes('tourist'),miss=name.includes('violation')||name==='red-yield';
       __lesson('L6',{seed:tourist?7:8,book:name==='red-book',weather:'golden'});
       const contact=name==='block-contact'||name==='block-contact-sheet';
       const margin=name==='block-margin',warn=name==='block-tourist-gong';
       const slow=!miss&&!contact&&!warn&&!margin&&name!=='red-book'&&scope.delayedReader?.(G.keys,.64);
       const pilot=slow?s=>slow(s.t,scope.__state().coach):scope.drive(G);
       const [lamp,object]=G.S.events;
       const run=s=>{
          pilot(s);
          if((margin||warn)&&s.roadIndex===1){
             const gap=object.s-s.s;
             G.keys.arrowup=warn||gap>10;
             G.keys.arrowdown=margin&&gap<=10;
             G.keys[' ']=margin&&gap<=7.2;
             if(warn&&gap<=8&&object.gongAt==null)G.gong();
          }
          if(((miss||name==='red-book')&&!s.roadIndex&&s.s>lamp.s-35)||(contact&&s.roadIndex===1&&s.s>=object.s-42&&object.hitAt==null)){
             G.keys.arrowup=true;G.keys.arrowdown=G.keys[' ']=false;
          }
       };
       if(name==='red-lesson'){G.pause(true);return;}
       if(name==='red-sheet'||name==='red-book'||name==='red-violation'||name==='block-contact-sheet'){
          __sim(150,run);if(!G.S.done)throw Error('Missing Red Ahead report');return;
       }
       const want=()=>{
          const s=G.S;
          if(name==='red-yellow')return s.t>lamp.yellowAt+.61;
          if(name==='red-cab')return lamp.s-s.s<=16.9;
          if(name==='red-cross')return s.t>lamp.carAt+2.84;
          if(name==='red-yield')return s.t>lamp.yieldAt+1.09;
          if(name==='red-hold')return s.t>lamp.holdAt+.68;
          if(name==='red-green')return s.t>lamp.greenAt+.46;
          if(name==='block-truck-80')return object.s-s.s<=80.08;
          if(name==='block-truck-35')return object.s-s.s<=35;
          if(name==='block-tourist-80')return object.s-s.s<=80;
          if(name==='block-tourist-15')return object.s-s.s<=15;
          if(margin)return s.t>object.holdAt+.42;
          if(warn)return s.t>object.moveAt+1.28;
          if(name==='block-contact')return s.t>object.hitAt+.29;
          if(name==='block-wave')return s.t>object.moveAt+.46;
          if(name==='block-leave'||name==='block-tourist-leave')return s.t>object.moveAt+object.duration*(tourist?.48:.846);
          return s.t>object.holdAt+.93;
       };
       for(let i=0;i<9000&&!want()&&!G.S.done;i++)__sim(1/120,run);
       if(!want())throw Error('Missed shot '+name);
       if(name.endsWith('-replay')){
          const time=G.S.t;
          __sim(100,run);
          document.querySelector('[data-act=replay]').click();
          document.querySelector('#position').oninput({target:{value:time}});
          document.querySelector('#lens').onchange({target:{value:'road-ahead'}});
       }
       return;
    }
    if(name==='resume-hill'||name==='resume-hill-cab'){
       __lesson('EX',{book:false,seed:28504});
       const d=scope.drive(G);
       for(let i=0;i<800&&G.S.stopIdx<4&&!G.S.done;i++)__sim(1,d);
       if(G.S.stopIdx!==4)throw Error('Exam did not reach Jackson');
       G.pause(true);document.querySelector('#pause [data-screen=classes]').click();
       if(name==='resume-hill')return;
       document.querySelector('#intro [data-trip=resume]').click();
       if(!G.S.hillStart||!G.S.resumed)throw Error('Expected a resumed hillside start');
       G.keys[' ']=true;__sim(.72);
       return;
    }
    if(name.startsWith('resume-')){
       __lesson('EX',{book:false});
       const d=scope.drive(G);
       for(let i=0;i<900&&!G.S.done&&G.S.stopIdx<6;i++)__sim(1,d);
       if(G.S.stopIdx!==6)throw Error('Exam did not reach Leavenworth');
       if(name==='resume-dialog'){
          G.pause(true);document.querySelector('#pause [data-screen=classes]').click();return;
       }
       __sim(100,s=>{
          G.keys.arrowup=s.state==='running';
          G.keys.arrowdown=G.keys[' ']=false;
       });
       if(name==='resume-failed')return;
       document.querySelector('#choices [data-act=resume]').click();
       if(name==='resume-cab')return;
       if(name==='resume-pause'){G.pause(true);return;}
       __sim(1180,scope.drive(G));
       if(name==='resume-log')document.querySelector('#choices [data-act=log]').click();
       return;
    }
    if(['turn-rest','turn-push','turn-green','turn-locked'].includes(name)){
       G.menu('guide');G.turn(name==='turn-push'?'market':'beach');
       if(name==='turn-rest'){__sim(10);return;}
       G.keys[' ']=true;
       if(name==='turn-push'){__sim(10.7);return;}
       while(!scope.__state().turntable.inWindow&&scope.__state().turntable.elapsed<20)__sim(.05);
       __sim(.08);
       if(name==='turn-locked'){G.keys[' ']=false;__sim(2);}
       return;
    }
    if(['crosswalk-d','crosswalk-card','overrun-c','overrun-d','overrun-f','overrun-card','overrun-rolling'].includes(name)){
       __lesson(1);
       const report=name.endsWith('-card');
       const brake=name.startsWith('crosswalk')?2:name==='overrun-c'?2.64:name==='overrun-f'?-7:-1;
       for(let n=0;n<1800&&!G.S.done;n++){
          __sim(.1,s=>{
             const d=G.L.stops[s.stopIdx].s-s.s,k=G.keys;
             k.arrowup=s.cleared&&(s.grip<.38||s.locked)&&d>8;
             k.arrowdown=d<=8||!s.cleared;
             k[' ']=d<(s.stopIdx?6:brake);
          });
          if(name==='overrun-rolling'&&G.S.s-G.L.stops[0].s>4.55)break;
          if(!report&&G.S.stopLog.length)break;
       }
       if(report&&!G.S.done)throw Error('No overrun report');
       if(name.startsWith('crosswalk')&&G.S.stopLog[0]?.blocked!=='Ellis')throw Error('Missed crosswalk');
       return;
    }
    if(['souvenir','visitor','west-board','outing','emiphone','courier','oops-phone','second-look'].includes(name)){
       __lesson('L4');
       const guide={
          'souvenir':[7,2.501,[-2.591,2.039,-3.798],[-.868,1.749,-2.97],35],
          'visitor':[7,2.532], 'west-board':[4,5.26],
          'outing':[4,5.18,[-.142,2.364,-3.161],[-1.141,1.921,-1.761],31.76],
          'emiphone':[1,12.89,[-1.813,1.956,-4.361],[-.9,1.822,-3.558],30.08],
          'courier':[0,8.614,[2.864,2.269,-1.313],[1.162,1.916,-3.067],29.78],
          'oops-phone':[4,5.58,[-3.653,2.501,-1.81],[-1.176,1.805,-2.08],36.1],
          'second-look':[4,5.91,[-2.529,2.258,-.441],[-1.344,1.972,-2.193],27.73]
       };
       const [seat,age,from,aim,fov]=guide[name],t=52+age,s=G.ST.Lombard+4.32+age*4.247;
       Object.assign(G.S,{s,t,bayAt:52,lastMark:G.ST.Lombard,stopIdx:1,state:'running',cleared:true,dwelling:false,boardT:0,grip:1,v:4.247,lastV:4.247,bitten:true,locked:true});
       if(name==='oops-phone')Object.assign(G.S,{bumpAt:t-.337,bump:-2.234,bumpReset:false});
       if(!from){__setCam(name);return;}
       const a=G.P(s-4.19-2.33),b=G.P(s-4.19+2.33);
       const p=Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z)),u=Math.atan2(a.x-b.x,a.z-b.z);
       const c=Math.cos(u),q=Math.sin(u),r=Math.sin(p),d=Math.cos(p);
       const at=([x,y,z])=>[(a.x+b.x)*.5+c*x+q*(r*y+d*z),(a.y+b.y)*.5+y*d-z*r,(a.z+b.z)*.5-q*x+c*(y*r+z*d)];
       __setCam({name,s,pos:at(from),look:at(aim),fov,up:[q*r,d,c*r]});
       return;
    }
    __setCam(null);
    if(['taxicab','hatch','wagon','front-hatch','shop-van','wet-hatch','rear-sedan','taxi-sign'].includes(name)){
       const [s,pos,look,fov]={
          'taxicab':[2918,[-738.962,67.582,-2180.19],[-741.887,66.513,-2183.895],29.2],
          'taxi-sign':[2918,[-741.007,67.365,-2183.24],[-741.699,67.05,-2185.72],28.1],
          'hatch':[2142,[-732.553,68.014,-1401.01],[-730.048,67.267,-1404.919],31.83],
          'wet-hatch':[2142,[-732.982,67.401,-1401.009],[-730.136,67.287,-1404.972],29.12],
          'front-hatch':[2142,[-733.386,67.766,-1409.326],[-730.164,67.312,-1405.751],30.6],
          'shop-van':[2135,[-737.921,68.458,-1385.727],[-740.996,68.116,-1390.254],35.85],
          'wagon':[2832,[-733.68,83.543,-2085.76],[-731.373,82.182,-2090.079],31.82],
          'rear-sedan':[2197,[-733.045,67.47,-1446.747],[-730.002,67.249,-1450.562],28.28]
       }[name];
       __lesson(name==='wet-hatch'?'L5':'EX');
       Object.assign(G.S,{s,lastMark:s,t:6.5,state:'running',cleared:true,dwelling:false});
       __setCam({s,pos,look,fov,name});return;
    }

    document.documentElement.classList.toggle('touch',name.startsWith('mobile'));
    if(['chestnut-corner','chestnut-lobby','chestnut-top','chestnut-grade'].includes(name)){
       __lesson('L4');
       const [pos,look,fov]={
          'chestnut-corner':[[-722.5,70.33,-2158.9],[-753.3,78.7,-2179],47],
          'chestnut-lobby':[[-746.8,69.92,-2166.2],[-749.07,69.53,-2174.97],46],
          'chestnut-top':[[-739.11,92.03,-2106.5],[-758.6,91.85,-2179.6],27],
          'chestnut-grade':[[-732,65.19,-2198.45],[-748.53,66.45,-2189.33],42]
       }[name];
       Object.assign(G.S,{t:23,s:G.ST.Chestnut-41,state:'running',dwelling:false,cleared:true});
       __setCam({name,pos,look,fov,s:G.S.s});return;
    }
    if(['pine-mark','pine-seat','creep-release','creep-catch','creep-grade'].includes(name)){
       __lesson('L2');
       const recovering=name.startsWith('creep');
       if(recovering){
          Object.assign(G.S,{s:G.L.stops[0].s-4,t:29.7,state:'running',cleared:true,dwelling:false,wheel:1});
          G.keys[' ']=true;
          __sim(.12);
          if(name==='creep-release')return;
       }
       const apply=()=>{
          const text=scope.__state().coach;
          G.keys.arrowup=text.includes('↑')&&!text.startsWith('Release ↑');
          G.keys.arrowdown=text.includes('↓');
          G.keys[' ']=text.includes('Space')&&!text.startsWith('Release Space');
       };
       for(let j=0;j<205;j++){
          apply();
          __sim(16/60);
          if(name==='creep-catch'&&scope.__state().cue==='waitGrip')return;
          if(name==='pine-seat'&&G.S.stopsMade&&G.S.locked)return;
          if(['pine-mark','creep-grade'].includes(name)&&G.S.stopsMade)return;
       }
       throw Error('Unreached pose '+name);
    }
    // Keep the real stops, grades, captions and conductor through the
    // approach. Read game state for the controller and use only key inputs.
    const driven={
          'powell':['L2',G.ST.Bush+32],
          'california':['L2',G.ST.California-21],
          'crest':['L4',G.ST.Lombard+14.33],
          'descent':['L4',G.ST.Lombard+42.33],
          'ellis-call':['L1',G.ST.Ellis-54],
          'ellis-zone':['L1',G.ST.Ellis-19.16],
          'ellis-open':['L1',G.ST.Ellis-16.54],
          'beach-brake':['L4',G.ST.Beach+36.7],
          'beach-landing':['L4',Infinity],
          'beach-halt':['L4',G.ST.Beach+73.55],
          'sand-call':['L5',Infinity],
          'sand-puff':['L5',Infinity],
          'sand-streak':['L5',Infinity],
          'sand-wheel':['L5',Infinity],
          'sand-crunch':['L5',Infinity],
          'sand-ahead':['L5',G.ST.Broadway-31.11],
          'sand-slip':['L5',G.ST.Broadway-15.1],
          'sand-grade':['L5',Infinity],
          'beach-clear':['L4',G.ST.Beach+49.25],
          'beach-stripe':['L4',G.ST.Beach+63.21],
          'mason-drive':['L3',G.ST.Mason-32],
          'jackson-first':['L3',G.ST.Jackson-74],
          'jackson-heads-up':['L3',G.ST.Mason-61],
          'jackson-release':['L3',G.ST.Mason-16.85],
          'mason-coast':['L3',G.ST.Mason-7],
          'mason-brake':['L3',G.ST.Mason+5.1],
          'taylor-heads-up':['L3',G.ST.Taylor-93],
          'hill-tip':['L4',G.ST.Lombard-66],
          'taylor-approach':['L3',G.ST.Taylor-13],
          'taylor-arrival':['L3',Infinity],
          'taylor-graded':['L3',Infinity],
          'beach-approach':['L4',G.ST.Beach+18],
          'lombard-drive':['L4',G.ST.Lombard+14],
          'california-drive':['L2',G.ST.California-19.5],
          'ellis-drive':['L1',Infinity]
    };
    if(Object.hasOwn(driven,name)){
       const [id,target]=driven[name];
       __lesson(id);
       for(let j=0;j<50000&&!G.S.done;j++){
          if(G.S.sandTime>=0){
            const age=G.S.t-G.S.sandTime;
            if(name==='sand-puff'&&age>.643||name==='sand-crunch'&&age>.953||name==='sand-streak'&&age>1.99)return;
            if(name==='sand-wheel'&&age>.642){
               const s=G.S.s,q=G.P(s-.82);
               const side=(d,h,z)=>[q.x+Math.cos(q.th)*d+Math.sin(q.th)*z,q.y+h,q.z-Math.sin(q.th)*d+Math.cos(q.th)*z];
               __setCam({s,pos:side(1.67,.33,-1.32),look:side(.52,.196,.52),fov:36});
               return;
            }
          }
          if(name==='sand-call'&&scope.__state().cue==='sand')return;
          if(name==='mason-brake'&&scope.__state().coach?.startsWith('Coasting'))return;
          if(j%(name.startsWith('taylor-')?18:9)===0){
             const cue=scope.__state().cue,k=G.keys;
             k.arrowup=['pull','tighten','creep','hillGrip'].includes(cue);
             k.arrowdown=['open','brake','wait'].includes(cue);
             k[' ']=['holdBrake','brake','wait','sandBrake','hillGrip'].includes(cue);
             k.x=name!=='sand-slip'&&['sand','sandBrake'].includes(cue);
          }
          __sim(1/60);
          // Let the animation frame finish braking. The headless runner skips
          // the 2.45 s final grade so a completed run would show the report.
          if(name==='taylor-arrival'&&G.S.s>G.L.stops.at(-1).s-3.3&&G.S.v<.04+1.59/60&&G.S.v>=.04)return;
          if(name==='beach-landing'&&G.S.s>G.ST.Beach+74&&G.S.v<.072&&G.S.v>=.04)return;
          if(name==='sand-grade'&&G.S.stopsMade>0)return;
          if(G.S.s>=target||name==='ellis-drive'&&G.S.stopsMade===1)break;
       }
       if(G.S.fail||target<Infinity&&G.S.done)throw Error('Replay failed before '+name);
       if(name==='taylor-graded')document.querySelector('[data-act=log]').click();
       return;
    }
    if(['sewer','tread','cover-hill','sidewalk','granite','inlet','kerb-red','counter','cafe','market-block','awning','panes','panes-side','panes-high','walk-up','walk-down','walk-side','crowd-corner','tree-grate','tree-collar','tree-row','threshold','tree-tip','tree-low','market-fig','trolley','trolley-hardware','trolley-hill','lamps','stoop','stoop-side','garage'].includes(name)){
       const [id,s,t,cam,aim,fov]={
          'stoop':['L2',665.44,0,[3.868,1.658,2.46],[6.38,1.347,.41],58],
          'stoop-side':['L2',665.44,0,[4.995,.672,1.93],[6.23,.551,.33],47],
          'garage':['L2',668.75,0,[3.975,2.058,-.68],[6.77,1.36,.08],58],
          'sewer':['L2',636.48,6.66,[3.03,1.088,1.094],[3.15,.023,.014],41],
          'tread':['L1',56.64,7.37,[3.079,1.14,.361],[3.06,.02,.045],44],
          'cover-hill':['L4',2800.32,62.87,[2.21,.818,.998],[3.222,.081,-.076],48],
          'sidewalk':['L2',660.1,6.71,[4.07,.806,2.53],[5.63,.217,-.334],49],
          'granite':['L4',2849.22,13.55,[3.873,1.18,1.983],[5.35,.26,.144],46],
          'inlet':['L4',2813.76,13.55,[3.83,.76,1.24],[4.73,.015,0],41],
          'kerb-red':['L2',G.ST.Pine-9,2.31,[2.15,.963,3.57],[4.49,.644,.08],48],
          'counter':['L1',56,6.47,[-2.15,1.655,1.11],[-9.62,1.985,.24],35],
          'cafe':['L1',62.67,6.47,[-5.88,1.72,1.31],[-9.62,1.651,.13],46],
          'market-block':['L1',36,7.04,[1.32,1.72,7.1],[8.13,2.54,.23],54],
          'awning':['L1',30,8.3,[4.86,3.51,1.7],[9.4,3.13,0],48],
          'panes':['L2',661.8,0,[4.048,1.98,1.11],[6.7,1.91,0],46],
          'panes-side':['L2',661.8,0,[4.24,1.98,-2.0],[6.7,1.91,0],46],
          'panes-high':['L2',661.8,0,[2.066,5.115,.7],[6.44,5.1,.3],50],
          'walk-up':['L2',661.8,0,[1.9,1.45,2.93],[5.5,1.04,-.5],40],
          'tree-grate':['L4',2830.68,41.55,[4.97,1.03,1.24],[6.55,.39,0],48],
          'trolley':['L1',G.ST.Geary,7,[-.93,1.98,25],[-1,6.54,-2],46],
          'trolley-hill':['L2',G.ST.Pine,7,[1.93,2,27],[-1,6.65,-2],48],
          'trolley-hardware':['L4',G.ST.Broadway,7,[10.87,6.8,7.92],[14,7.37,1.17],55],
          'lamps':['L1',19.6,7,[3.49,4.9,2.63],[5.15,4.935,0],51],
          'tree-row':['L4',G.ST.Lombard+17,42.55,[.41,4.3,6.284],[-7,5.2,-1.561],51],
          'threshold':['L4',G.ST.Lombard+17,42.55,[-8.34,2.07,3.93],[-12.38,.235,-.73],45],
          'tree-tip':['L4',G.ST.Lombard+27,40.64,[2.946,6.13,3.9],[6.942,6.696,-.21],43],
          'tree-low':['L4',2830.68,41.55,[.04,1.41,3.55],[6.13,4.59,.41],64],
          'market-fig':['L1',24,12,[2.34,2.168,5.24],[-4.128,3.42,.417],61],
          'tree-collar':['L4',2830.68,41.55,[3.28,1.62,1.95],[6.57,2.29,0],70],
          'walk-down':['L4',2845.24,41.55,[4.8,1.6,-3.8],[7.4,1.07,0],37],
          'walk-side':['L4',2830.71,41.55,[4.38,1.65,3.23],[7.46,1.04,.14],34],
          'crowd-corner':['SHIFT',G.ST.Mason+9,16.3,[1.5,1.61,3.7],[5.41,1.26,0],42]
       }[name];
       __lesson(id);
       const offset=name.startsWith('trolley')?58:19;
       Object.assign(G.S,{t,s:s-offset,lastMark:s-offset,state:'running',boardT:0,dwelling:false,cleared:true});
       const p=G.P(s),c=Math.cos(p.th),q=Math.sin(p.th);
       const at=([x,y,z])=>[p.x+c*x+q*z,p.y+y,p.z-q*x+c*z];
       __setCam({name,s:G.S.s,pos:at(cam),look:at(aim),fov});return;
    }
    if(['sterling','marble','hyde-walk','hill-side','switch-market','switch-beach','washington-link','california-link','hyde-link','rail-profile','steel-joint','west-neighborhood','west-corridor','broad-shop','driver-van','driver-sedan','through-glass','tunnel-cab','east-light','broad-east-face','under-deck','bore-drive','portal','bridge-cars','broad-bridge','hill-roofs','roof-inspect','powell-roofs','jackson-link','powell-asphalt','hyde-asphalt'].includes(name)){
       const [id,s,cam,aim,fov]={
          'sterling':['L4',G.ST.Lombard,[-5,26,2],[-54,10,50],53],
          'marble':['L4',G.ST.Lombard,[-57,49,103],[-53,8,47],52],
          'hyde-walk':['L4',G.ST.Lombard,[-8.94,2.64,12],[-17,6,39],55],
          'hill-side':['L4',G.ST.Lombard,[-6,5.83,74],[-32,10,42],50],
          'switch-market':['L1',23,[.3,6.6,-14],[-1.35,.25,-1],63],
          'switch-beach':['L4',G.ST.Beach+9,[-1.7,10.4,12.45],[-1,.4,-2.3],58],
          'california-link':['L2',G.ST.California,[-4.1,6.4,7.72],[-1.6,.2,.46],48],
          'washington-link':['L2',G.ST.Washington,[-1,12.38,7],[-4,0,.2],60],
          'hyde-link':['L4',G.ST.Hyde+12,[-6.36,11,-8],[-2,0,11],62],
          'jackson-link':['L3',G.ST.Jackson+15,[.32,6,-10],[-1,0,4],56],
          'rail-profile':['L1',32,[1.42,.79,1.54],[0,0,-.125],48],
          'west-neighborhood':['L4',G.ST.Chestnut,[1.125,73.552,-21.45],[-135,60.49,23.17],25],
          'west-corridor':['L4',G.ST.Broadway,[-1.14,22.1,-3.95],[-129,15.87,-7],19],
          'broad-shop':['L4',G.ST.Broadway,[27.21,2.48,21.443],[53.242,4.92,32.82],43],
          'driver-van':['EX',G.ST.Broadway,[-16.811,1.37,-.002],[-20.338,.674,1.66],26.67],
          'through-glass':['EX',G.ST.Broadway,[-17.517,.886,1.156],[-20.477,.762,1.467],19.92],
          'driver-sedan':['EX',G.ST.Broadway,[-10.187,1.61,-.397],[-14.307,.829,1.73],23.67],
          'tunnel-cab':['EX',G.ST.Broadway,[21.272,-6.203,13.274],[16.441,-6.587,14.049],21.2],
          'east-light':['EX',G.ST.Broadway,[-10.148,1.69,4.885],[-16.829,.364,1.708],22.44],
          'broad-east-face':['L4',G.ST.Broadway,[28.14,4.812,-.694],[62.641,7.274,38.22],39],
          'under-deck':['L4',G.ST.Broadway,[24.103,-3.96,11.138],[-1,-5.33,13.91],42],
          'bore-drive':['L4',G.ST.Broadway,[-12.31,-5.28,16.12],[47,-4.051,12.6],39],
          'portal':['L4',G.ST.Broadway,[4.16,4.74,12.25],[55,-3.65,12.6],27],
          'bridge-cars':['L4',G.ST.Broadway,[36.35,6.848,10.147],[-3,-.302,8.298],36.85],
          'broad-bridge':['L4',G.ST.Broadway,[36.35,6.24,9.446],[-6,1.217,6.1],35],
          'hill-roofs':['L4',G.ST.Filbert,[7.92,36.21,92.8],[-119,6.93,-36],21],
          'roof-inspect':['L4',G.ST.Broadway,[-28,33.61,-6.8],[25,10.93,26],32],
          'powell-roofs':['L2',G.ST.California,[42,47.21,42],[-59,3.49,166],26],
          'steel-joint':['L4',2844,[1.073,.644,.728],[.392,.008,-.147],42],
          'powell-asphalt':['L2',G.ST.Bush+32,[2.21,1.01,-1.6],[.2,.17,-8],56],
          'hyde-asphalt':['L4',G.ST.Filbert-19,[-3.93,1.43,.21],[.5,0,-8],60]
       }[name];
       __lesson(id);
       G.S.s=name==='switch-market'?6.25:['broad-bridge','bridge-cars','driver-van','driver-sedan','through-glass','tunnel-cab','east-light','roof-inspect'].includes(name)?s-4:s-26;
       if(name==='bridge-cars')G.S.t=20.91;
       G.S.lastMark=G.S.s;
       const p=G.P(s),c=Math.cos(p.th),q=Math.sin(p.th);
       const at=([x,y,z])=>[p.x+c*x+q*z,p.y+y,p.z-q*x+c*z];
       __setCam({name,s:G.S.s,pos:at(cam),look:at(aim),fov});return;
    }
    if(['crest-release','crest-press','chestnut-braking','chestnut-open'].includes(name)){
       __lesson('L4');
       const s=G.ST.Lombard+12;
       Object.assign(G.S,{s,lastMark:s,v:4.247,lastV:4.247,grip:1,locked:true,bitten:true,cleared:true,
          dwelling:false,state:'running',t:41,stopIdx:G.L.stops.filter(x=>x.s<s-4).length});
       if(name!=='crest-release'){
          G.keys[' ']=true;
          __sim(name==='crest-press'?.17:.55);
          if(name.startsWith('chestnut-')){
             for(let j=0;j<1400;j++){
                const state=scope.__state();
                G.keys.arrowdown=state.cue==='open'||state.cue==='brake';
                __sim(1/60);
                if(name==='chestnut-open'?G.S.grip<.52:G.S.grip===0&&G.S.wheel===1&&G.S.v<3.4)break;
             }
          }
       }
       return;
    }
    if(name==='sand-valve'){
       __lesson('L5');G.S.t=12;
       G.keys.x=true;__sim(.119);G.keys.x=false;
       const p=G.P(G.S.s-4.19),c=Math.cos(p.th),q=Math.sin(p.th);
       const at=(x,y,z)=>[p.x+c*x+q*z,p.y+y,p.z-q*x+c*z];
       __setCam({name,s:G.S.s,pos:at(.2,1.845,-1.355),look:at(-.34,1.078,-2.525),fov:44});
       return;
    }
    if(['hyde-crest-cab','over-lombard','looking-down','approach-hyde'].includes(name)){
       __lesson('L4');
       const s=G.ST.Lombard+({'over-lombard':16,'looking-down':46,'approach-hyde':2}[name]??21);
       Object.assign(G.S,{s,t:51,v:4.247,lastV:4.247,grip:1,bitten:true,locked:true,cleared:true,dwelling:false,state:'running',wheel:0,stopIdx:G.L.stops.filter(x=>x.s<s-4).length});
       G.keys[' ']=true;__sim(.36);
       if(name==='hyde-crest-cab')__setCam(name);
       return;
    }
    if(['maya-brake','maya-seat','jean-seat','jean-profile','rosa-profile','jean-side','darius-profile','ear-fit','walt-turn','walt-detail','inez-profile'].includes(name)){
       const [from,aim,t,fov]={
          'maya-brake':[[-1.691,1.818,-.232],[-.848,1.622,-1.184],22.94,38.3],
          'maya-seat':[[-2.024,1.983,-1.113],[-.848,1.622,-1.184],22.94,38.3],
          'jean-seat':[[2.149,1.908,-2.15],[.783,1.69,-2.334],23.82,40.7],
          'jean-profile':[[1.837,1.998,-1.507],[.795,1.873,-2.376],23.82,25.7],
          'walt-turn':[[1.873,2.12,-2.312],[.784,1.887,-1.803],38.79,27.15],
          'walt-detail':[[1.713,1.784,-1.164],[.795,1.868,-1.791],38.96,26.14],
          'ear-fit':[[-.503,2.142,-1.585],[-1.198,2.061,-2.092],34.92,34.61],
          'darius-profile':[[-.437,2.109,-2.693],[-1.198,2.056,-2.092],34.92,34.7],
          'inez-profile':[[.502,2.111,-2.299],[1.24,1.946,-3.089],41.46,34.22],
          'jean-side':[[1.249,1.91,-1.254],[.823,1.885,-2.381],38.79,26.37],
          'rosa-profile':[[-1.778,1.961,-3.625],[-.787,1.904,-2.98],39.22,24.76]
       }[name];
       const s=44;
       __lesson('L4');
       Object.assign(G.S,{s,lastMark:s,t,state:'running',cleared:true,dwelling:false,boardT:0,grip:1,v:4.247,lastV:4.247,bitten:true,locked:true});
       if(name==='inez-profile')G.S.exchanges=1;
       if(name==='maya-brake')Object.assign(G.S,{bumpAt:t-.24,bump:-2.2,bumpReset:false});
       const p=G.P(s-4.19),c=Math.cos(p.th),q=Math.sin(p.th);
       const at=([x,y,z])=>[p.x+c*x+q*z,p.y+y,p.z-q*x+c*z];
       __setCam({name,s,pos:at(from),look:at(aim),fov});
       return;
    }
    if(['face-lou','bench-pair','alight','climb-aboard','bell-pull','lou-speaks','fare-punch','ticket-close','fare-talk','reaction','late-riders','inside-saloon'].includes(name)){
       __lesson(name==='late-riders'?'SHIFT':'L4');
       const rear=['bell-pull','lou-speaks','fare-punch','ticket-close','fare-talk'].includes(name),step=['alight','climb-aboard'].includes(name);
       const preset=__cams.find(c=>c.name===(name==='face-lou'?'lou':name==='bench-pair'?'bench':step?'boarding':name==='ticket-close'?'ticket':name==='fare-talk'?'collect-fares':rear?'conductor':name==='inside-saloon'?'open-platform':'riders'));
       const t=name==='bench-pair'?38.79:36.55;
       Object.assign(G.S,{s:preset.s,lastMark:preset.s,t,boardT:0,state:'running',cleared:true,dwelling:false});
       if(step)Object.assign(G.S,{state:'boarding',stopIdx:1,exchanges:1,exchangeNow:true,boardT:name==='alight'?2.96:.71,boardDur:3.68});
       if(name==='face-lou')Object.assign(G.S,{lastVoice:t-.56,subUntil:t+1.71,pulseAt:t-6.3});
       if(name==='lou-speaks')Object.assign(G.S,{lastVoice:t-1.41,subUntil:t+1.9,pulseAt:t-6.3});
       if(name==='fare-punch')Object.assign(G.S,{pulseAt:t-4,subUntil:t-1,state:'boarding',stopIdx:1,exchanges:1,exchangeNow:true,boardT:2.18,boardDur:3.67});
       if(name==='bell-pull')Object.assign(G.S,{bellAt:t-.11,bellsRung:2,pulseAt:t-.11});
       if(name==='fare-talk'||name==='ticket-close'){
          const at=name==='fare-talk'?1.931:1.138;
          Object.assign(G.S,{pulseAt:t-4,lastVoice:t-at,subUntil:t+2.9-at,state:'boarding',stopIdx:1,exchanges:1,exchangeNow:true,boardT:3.68-at,boardDur:3.68});
       }
       if(name==='reaction')Object.assign(G.S,{bumpAt:t-.354,bump:-2.95});
       if(name==='bench-pair'&&preset.up){
          G.photo();
          const lens=document.querySelector('#lens');
          lens.onchange({target:{value:'bench'}});
          document.querySelector('#studio').classList.add('hide');
          return;
       }
       __setCam(preset);return;
    }
    if(['mason-40','mason-let-go','mason-12','taylor','beach-drop','beach-lead','beach-stop','beach-turn-in'].includes(name)){
       const jas=name.startsWith('mason')||name==='taylor';
       __lesson(jas?'L3':'L4');
       const dip=G.L.stops.find(p=>p.kind==='dip')?.s,term=G.L.stops.at(-1).s;
       const s={'mason-40':dip-40,'mason-let-go':G.ST.Mason-10,'mason-12':dip-12,taylor:term-12,
         'beach-drop':G.ST.Beach-22,'beach-lead':G.ST.Beach+1,'beach-turn-in':term-38,'beach-stop':term-16}[name];
       const on=jas?s<G.ST.Mason-14||name==='taylor':s<G.ST.Beach-9;
       Object.assign(G.S,{s,t:jas?60:200,v:4.247,lastV:4.247,grip:on?1:0,bitten:on,locked:on,onRope:on,cleared:true,dwelling:false,state:'running',stopIdx:G.L.stops.filter(x=>x.s<s-4).length});
       return;
    }
    if(name==='mason-rear'||name==='california-rear'){
       const mason=name==='mason-rear';
       __lesson(mason?'L3':'L2');__sim(2.4);
       const dip=G.L.stops.findIndex(p=>p.kind===(mason?'dip':'farside'));
       Object.assign(G.S,{s:G.L.stops[dip].s-4,stopIdx:dip,t:72.1,cleared:true,dwelling:false,state:'running',wheel:1});
       G.keys[' ']=true;__sim(.3);
       if(G.S.feedback?.grade!=='D'||G.S.stopLog[0].blocked!==(mason?'Mason':'California'))throw Error('Missing rear platform incursion');
       return;
    }
    // Match the four-metre Ellis fixture in tests/autopilot.mjs. Once
    // stopped, use only ordinary key inputs right through the correction.
    if(['ellis-short','ellis-long','ellis-ease','ellis-crept'].includes(name)){
       __lesson('L1');
       const S=G.S,k=G.keys,offset=name==='ellis-long'?4:-4;
       Object.assign(S,{s:G.L.stops[0].s+offset,t:21.3,cleared:true,dwelling:false,state:'running',wheel:1});
       k[' ']=true;__sim(.32);
       if(name==='ellis-long'){
          if(S.stopLog[0]?.off!==4||S.stopLog[0].grade!=='C')throw Error('Expected a C at four metres long');
          return;
       }
       if(S.feedback?.off!==-4)throw Error('Expected four metres short');
       if(name==='ellis-short')return;
       let next=0;
       for(let frame=0;frame<420;frame++){
          if(next<=S.t){
             next=S.t+.18;
             const {cue}=scope.__state();
             k.arrowup=cue==='creep';
             k.arrowdown=['open','brake','wait'].includes(cue);
             k[' ']=cue==='brake';
          }
          __sim(1/60);
          if(name==='ellis-ease'&&scope.__state().cue==='creep')return;
          if(S.stopIdx){
             const result=S.stopLog[0];
             if(!result.corrected||result.grade!=='C'||result.off!==-4||Math.abs(result.berthOff)>.5)throw Error('Bad Ellis grade');
             return;
          }
       }
       throw Error('Could not recover at Ellis');
    }
    if(name==='sutter-call'){
       __lesson('SHIFT');
       const k=G.keys;
       for(let i=0;i<2500&&!G.S.done;i++){
          const {s,v,grip,locked,stopIdx,state}=G.S,stop=G.L.stops[stopIdx];
          if(!stop)break;
          if(G.S.subtitle.includes('Sutter')&&G.S.bellsRung&&G.S.t-G.S.bellAt>.72)return;
          const d=stop.s-s,brake=state==='boarding'||d<10.75;
          k.arrowup=!brake&&(locked||grip<.446);
          k.arrowdown=brake;
          k[' ']=state==='boarding'||d<.5||brake&&v*v/(2*Math.max(.1,d))>1.3+9.81*G.P(s).g;
          __sim(.1);
       }
       throw Error('Sutter request missing');
    }
    if(['zone','signed','grade','short','long','miss','finish-grade','grade-book','grade-daily'].includes(name)){
      const book=name==='grade-book';
      __lesson(book?'EX':name==='grade-daily'?'DAILY':'L1',{book});
      if(book||name==='grade-daily'){
        for(const [i,stop] of G.L.stops.entries()){
          Object.assign(G.S,{s:stop.s+([.35,-.56,1.36,.8,.2,1.77,2.2,.2][i%8]),state:'running',dwelling:false,cleared:true,wheel:1,v:0,grip:0,t:20+36*i});
          __sim(.03);
        }
        return;
      }
      const d={zone:13.4,signed:3.4,grade:.3,short:4,long:-1.2,miss:-4,'finish-grade':.17}[name];
      const v=['zone','signed','long'].includes(name)?d>5?4.247:1.5:0;
      Object.assign(G.S,{s:G.L.stops[0].s-d,t:21.3,v,lastV:v,grip:d>5?1:0,bitten:d>5,locked:d>5,cleared:true,dwelling:false,state:'running',wheel:d>5?0:1});
      if(!v){G.keys[' ']=true;__sim(.07);}
      return;
    }
    if(['first-catch','loose-climb','stall-climb','open-now','brake-now','exam-quiet','coast-now'].includes(name)){
      const climb=name==='loose-climb'||name==='stall-climb';
      __lesson(climb?'L2':name==='exam-quiet'?'EX':'L1');
      const time={'first-catch':5.8,'loose-climb':9.6,'stall-climb':12.61,'exam-quiet':6.4}[name];
      if(time)__sim(time,s=>{G.keys.arrowup=s.cleared&&s.grip<.38;});
      else{
        const d=name==='open-now'?10.2:name==='coast-now'?7.2:4.5;
        Object.assign(G.S,{s:G.L.stops[0].s-d,t:20,v:4.247,lastV:4.247,grip:d>8?1:0,bitten:d>8,locked:d>8,cleared:true,dwelling:false,state:'running'});
      }
      return;
    }
    if(name.includes('note-')||name==='mobile-trip-log'||name==='mobile-tiny-log'){
       const fail=name.endsWith('snag')||name.endsWith('failure');
       setupPose(fail?'failed':'result',scope);
       document.documentElement.classList.toggle('touch',name.startsWith('mobile'));
       document.querySelector('[data-act=log]').click();
       if(name.endsWith('log')||name.endsWith('failure'))return;
       const index=fail?G.S.notes.length:name.endsWith('lurch')?G.S.notes.findIndex(n=>n.code==='lurch'):0;
       const time=G.S.notes[index]?.t??G.S.t;
       document.querySelector('[data-note="'+index+'"]').click();
       const slider=document.getElementById('position');
       slider.value=String(time-(name.endsWith('stop')?1.9:0));
       slider.oninput({target:slider});return;
    }
    if(['steep-gloves','steep-pedal','mobile-steep-gloves','mobile-steep-pedal','pause-pedal','hands-start','wheels'].includes(name)){
       const slot=name==='wheels'?'wheels':name.endsWith('pedal')?'wheel-pedal':'driver-hands';
       const still=name==='pause-pedal'||name==='hands-start'||name==='wheels';
       __lesson(still?'L1':'L4');
       if(still){
          __sim(1.92);G.keys.arrowup=true;__sim(.941);G.keys.arrowup=false;
          G.pause(true);G.photo();
       }else{
          Object.assign(G.S,{s:G.ST.Lombard+33,v:4.247,lastV:4.247,grip:1,locked:true,state:'running',cleared:true,dwelling:false,stopIdx:1});
          G.keys[' ']=true;__sim(1.38);
          G.photo(true);
          const slider=document.getElementById('position');slider.value='.64';slider.oninput({target:slider});
       }
       const lens=document.getElementById('lens');lens.onchange({target:{value:slot}});return;
    }
    if(['gripman','driver-braking','heel','pedal','gauntlets','grip-tight','early-brake','crew-check'].includes(name)){
       __lesson('L1');
       const brake=['driver-braking','pedal','grip-tight'].includes(name);
       const early=name==='early-brake';
       const s=27, p=G.P(s-4.19), c=Math.cos(p.th), a=Math.sin(p.th);
       const at=([x,y,z])=>[p.x+c*x+a*z,p.y+y,p.z-a*x+c*z];
       Object.assign(G.S,{s,t:6.64,grip:brake||early?1:.35,wheel:brake?1:0,cleared:true,dwelling:false,state:'running',aS:early?3.1:-1.21});
       const [pos,look,fov]=name==='crew-check'?[[1.211,2.235,5.125],[.211,2.223,3.623],38]:
        ['heel','pedal'].includes(name)?[[.033,1.228,-2.477],[.234,.945,-2.46],58]:
        ['gauntlets','grip-tight','early-brake'].includes(name)?[[.436,2.327,-3.504],[.136,1.933,-2.647],39]:
        [[-1.68,2.374,-3.409],[.002,1.919,-2.416],51];
       __setCam({name,s,pos:at(pos),look:at(look),fov});return;
    }
    if(['wheel-band','mobile-band','trackpad','blur-card','little-open'].includes(name)){
       __lesson(1);__sim(1.87);
       const wheel=(deltaY,n)=>{
          for(let i=0;i<n;i++){
            const e=new scope.Event('wheel',{cancelable:true});
            e.deltaY=deltaY;e.deltaMode=0;
            document.getElementById('view').dispatchEvent(e);
          }
       };
       if(name==='trackpad')wheel(-3,63);
       else if(name==='little-open')wheel(-1,2);
       else wheel(-100,7);
       __sim(.82);
       if(name==='blur-card')scope.dispatchEvent(new scope.Event('blur'));
       return;
    }
    if(['go-ahead','band','mobile-board','mobile-go','drop-point','on-cable','sand-beach','back-to-table'].includes(name)){
       __lesson(name==='drop-point'?'L2':['sand-beach','back-to-table'].includes(name)?'SHIFT':'L1');
       if(name==='mobile-board')return;
       if(name==='go-ahead'||name==='mobile-go'){__sim(1.93);return;}
       if(name==='band'||name==='on-cable'){__sim(name==='band'?2.85:5.96,S=>{G.keys.arrowup=S.state==='running'&&(S.grip<.38||S.locked);});return;}
       const drop=name==='drop-point',push=name==='back-to-table',s=drop?G.ST.California-15:G.L.stops.at(-1).s-(push?.92:24.82);
       const v=drop?4.247:push?.927:5.894;
       Object.assign(G.S,{s,v,lastV:v,t:drop?38:916,grip:drop?.864:0,locked:drop,boardT:0,cleared:true,state:'running',dwelling:false,stopIdx:G.L.stops.length-(drop?2:1),pushT:push?8.75:0,onRope:drop,stopsMade:drop?1:G.L.stops.length-1});
       return;
    }
    if(['ferry-port','ferry-underway','bay-hero-65','bay-hero-804','ferry-wide','over-bay','sailing','bay-hero-late'].includes(name)){
      __lesson('L4');
      const t={'ferry-underway':8,'bay-hero-65':65,'bay-hero-804':804,'bay-hero-late':967.4}[name]||0;
      G.S.t=t;
      const s=G.ST.Lombard+12;
      G.S.s=s;
      if(name.startsWith('bay-hero-')){__setCam('hyde-crest-hero');return;}
      const [pos,look,fov]=name==='over-bay'?[[-727,139,-2320],[-638,24,-4587],18]:
          name==='sailing'?[[-530,14,-3218],[-579,6,-3301],25]:
          name==='ferry-wide'?[[-593,84,-3773],[-531,4,-3990],33]:
          [[-410,35,-3849],[-472,5,-3990],34];
      __setCam({s,pos,look,fov});return;
    }
    if(name==='station'){G.menu('home');return;}
    if(['vehicle-window','clear-track','queue-behind','across'].includes(name)){
      __lesson('EX');
      const n=G.ST.California,p=G.P(n),queue=name==='queue-behind',s=n-(queue?8:108);
      G.S.s=s;G.S.stopIdx=G.L.stops.filter(a=>a.s<s-3).length;
      __sim(name==='clear-track'?6.583:1.62);
      const anchor=(x,y,z)=>[p.x+x,p.y+y,p.z+z];
      const [pos,look,fov]=name==='vehicle-window'?[anchor(1.82,1.58,-.96),anchor(-2.12,.884,2.33),36]:
         queue?[anchor(3.144,1.947,1.28),anchor(11.94,1.057,-2.335),36]:
         [anchor(-6.92,3.139,10.22),anchor(-1.323,1.183,1.202),49];
      __setCam({s,pos,look,fov});return;
    }
    if(['mobile-tiny','mobile-tablet','mobile-climb','mobile-strip','mobile-braking','mobile-fog'].includes(name)){
       __lesson(name==='mobile-climb'?'L2':name==='mobile-fog'?'L5':'L1');
       if(name==='mobile-fog'){
          Object.assign(G.S,{s:G.ST.Broadway-23,v:4.247,grip:1,locked:true,cleared:true,state:'running',t:28});return;
       }
       __sim(name==='mobile-strip'?2.94:2.11,S=>{G.keys.arrowup=S.state==='running'&&S.grip<.39;});
       if(name==='mobile-braking'){
           G.keys.arrowup=false;G.keys[' ']=true;G.S.grip=0;
           Object.assign(G.S,{v:3.82,lastV:3.82,locked:false,s:G.ST.Ellis-13.22,wheel:.663,t:21});
           document.querySelector('#touch [data-key=" "]').classList.add('pressed');
       }
       if(name==='mobile-strip')document.querySelector('#grip-strip').classList.add('pressed');
       return;
    }
    const st=G.ST;const mobileResult=name==='mobile-result',log=name==='trip-log';if(mobileResult||log)name='result';const cases={market:['L1',8],mobile:['L1',22],dip:['L3',st.Mason-5],jackson:['L3',st.Jackson-5],lombard:['L4',st.Lombard],street:['L1',40],fog:['L4',st.Lombard+68],'fog-class':['L5',st.Broadway-27],'grit':['L5',st.Broadway-17],'skid':['L5',st.Broadway-11],result:['L1',8]};
    if(['new-school','menu','home','mobile-menu','classes','guide','settings','credits','mobile-guide'].includes(name)&&G.menu){
      const page=name.replace('mobile-','');G.menu(page==='menu'||page==='new-school'?'home':page);return;
    }
    if(['brake-smoke','block-detail','brake-tail','brake-cab'].includes(name)){
      __lesson('L4');
      const mark=G.ST.Lombard+27;
      Object.assign(G.S,{s:mark,v:4.247,lastV:4.247,grip:1,locked:true,cleared:true,dwelling:false,state:'running',t:20,stopIdx:1});
      G.keys.t=true;__sim(3.36);
      if(name==='brake-cab')return;
      const s=G.S.s;
      const [dx,h,dz,dy]=name==='block-detail'?[-3.23,.679,-6.033,.419]:name==='brake-tail'?[-3.76,2.75,-13.356,1.74]:[-3.28,1.69,-12.84,1.447];
      const p=G.P(s+dz),target=G.P(s-4.38);
      __setCam({s,pos:[p.x+dx,p.y+h,p.z],look:[target.x,target.y+dy,target.z],fov:name==='block-detail'?42:51});return;
    }
    if(['broadway-day','hyde-day','broadway-east'].includes(name)){
      __lesson('L4');
      const s=st.Broadway-4,p=G.P(st.Broadway);
      Object.assign(G.S,{t:12,s,lastMark:s,v:4.247,locked:true,cleared:true,dwelling:false,state:'running',grip:1});
      const at=(x,y,z)=>[p.x+x,p.y+y,p.z+z];
      const [pos,look,fov]={
         'broadway-day':[at(-28,10.4,-6.8),at(1,.61,.31),48],
         'hyde-day':[at(4.72,12.5,-17.2),at(-2.4,.9,9.2),49],
         'broadway-east':[at(21,9.75,4.31),at(-5,1.14,-1.66),47]
      }[name];
      __setCam({s,pos,look,fov});return;
    }
    if(name==='wet-street'||name==='sand-trail'||name==='puddles'||name==='broadway-lane'){
      __lesson('L5');
      const s=st.Broadway-22;
      Object.assign(G.S,{t:24,s,grip:1,v:4.247,locked:true,state:'running',sandHistory:[s-13],sandM:27});
      if(name==='broadway-lane'){
         const p=G.P(st.Broadway);
         // A stationary queue fixes the van position regardless of how
         // much simulated time passes between setup and the camera read.
         G.S.s=st.Broadway-4;
         __setCam({s:G.S.s,pos:[p.x-16.31,p.y+1.168,p.z+4.48],look:[p.x-20.67,p.y+.119,p.z+1.682],fov:45});return;
      }
      if(name==='puddles'){
         const p=G.P(s-10.63),ahead=G.P(s+8);
         __setCam({s,pos:[p.x+4.39,p.y+1.02,p.z],look:[ahead.x+1.34,ahead.y+.69,ahead.z],fov:47});return;
      }
      const p=G.P(s-12.7),ahead=G.P(s+14),h=name==='sand-trail'?.54:2.54;
      __setCam({s,pos:[p.x+(name==='sand-trail'?1.2:2.59),p.y+h,p.z],look:[ahead.x,ahead.y+.32,ahead.z],fov:51});return;
    }
    const turnShot={'turn-front':['beach',10.59],'post-grip':['market',8.68],'post-side':['beach',6.97],'turn-market':['market',2.86],'turn-beach':['beach',19.3],pushers:['market',9.58],'turn-low':['beach',6.68],'turn-late':['market',11.66],'turn-high':['beach',13.32],'mobile-turn':['beach',3.3],align:['beach',22.86]};
    if(turnShot[name]){__lesson('L4');G.turn(...turnShot[name]);return;}
    if(['garden','kiosk','wharf-wide','wharf-path'].includes(name)){
       __lesson('L4');const t=G.MAP_INFO.turn,p=G.P(t);
       const a=(x,y,z)=>[p.x+Math.cos(p.th)*x+Math.sin(p.th)*z,p.y+y,p.z-Math.sin(p.th)*x+Math.cos(p.th)*z];
       const [pos,look,fov]=name==='garden'?[a(3,16,15),a(0,0,-4),58]:name==='wharf-wide'?[a(-22,17,16),a(0,-1,-4),66]:name==='wharf-path'?[a(1.27,1.91,0),a(-.3,.83,-19),64]:[a(3.36,2.14,7.68),a(8.32,1.58,3.83),58];
       __setCam({s:t-24,pos,look,fov});return;
    }
    if(['deck-boards','deck-lock','deck-apron'].includes(name)){
       __lesson(name==='deck-lock'?'L1':'L4');const t=name==='deck-lock'?0:G.MAP_INFO.turn,p=G.P(t);
       const a=(x,y,z)=>[p.x+Math.cos(p.th)*x+Math.sin(p.th)*z,p.y+y,p.z-Math.sin(p.th)*x+Math.cos(p.th)*z];
       const [pos,look,fov]=name==='deck-lock'?[a(1.01,.87,-5.34),a(.76,.066,-4.17),51]:name==='deck-apron'?[a(4.78,1.56,-1.64),a(.85,.01,.63),49]:[a(2.05,.717,3.853),a(.804,.06,2.46),55];
       __setCam({s:t?t-24:30,pos,look,fov});return;
    }
    if(name==='deck'||name==='lead'){
      __lesson('L4');const t=G.MAP_INFO.turn;
      const p=G.P(t),a=G.P(t-7);
      const pos=name==='deck'?[p.x,p.y+12,p.z+1.6]:[a.x+.13,a.y+2.04,a.z-1];
      __setCam({s:t-24,pos,look:[p.x,p.y,p.z],fov:56});return;
    }
    if(['first-shift','mobile-shift','timetable','late','rush','service','rush-high'].includes(name)){
      __lesson('SHIFT');
      if(name==='rush'||name==='rush-high'){
         G.S.s=st.Ellis-8;G.S.boardT=2.16;G.S.boardDur=4.26;
         Object.assign(G.S,{exchangeNow:true,exchanges:1,t:24,stopIdx:1});
         if(name==='rush-high'){
            const s=G.S.s,p=G.P(s-1.05),a=G.P(s-1.05);
            __setCam({s,pos:[p.x+3.82,p.y+5.45,p.z+1.34],look:[a.x+2,a.y+.6,a.z-.124],fov:47});
         }else __setCam('boarding');return;
      }
      if(name==='service'){
        G.S.s=st.Lombard+40;__setCam('cable-car-at-crest');return;
      }
      if(name==='late')__sim(29.31);
      __sim(name==='timetable'?11.26:6.63,S=>{G.keys.arrowup=S.state==='running'&&(S.grip<.38||S.locked);});
      if(name==='timetable'){G.pause(true);document.querySelector('[data-screen=schedule]').click();}
      return;
    }
    if(['daily','mobile-daily','daily-result','mobile-daily-result','daily-pause','today'].includes(name)){
      __lesson('DAILY');let next=0;
      __sim(name.includes('result')||name==='today'?79:11.28,S=>{
         if(S.t<next)return;next=S.t+.231;
         const cmd=scope.__state().cue,k=G.keys;
         k.arrowup=cmd==='pull';k.arrowdown=['open','brake','wait'].includes(cmd);
         k[' ']=['holdBrake','brake','wait','sandBrake','hillGrip'].includes(cmd);
         k.x=cmd==='sand'||cmd==='sandBrake';
      });
      if(name==='daily-pause')G.pause(true);if(name==='today')G.menu();
      return;
    }
    if(name==='photo'){
       __lesson('L4');G.S.s=st.Lombard+29;G.pause(true);G.photo();return;
    }
    if(name==='film'||name==='mobile-film'){
       __lesson('L1');
       __sim(180,S=>{const k=G.keys;let d=G.L.stops[S.stopIdx]?.s-S.s;k[' ']=S.state==='boarding'||d<=6;k.arrowup=!k[' ']&&d>11&&(S.grip<=.38||S.locked);k.arrowdown=d<=11;});
       G.photo(true);const slider=document.getElementById('position');slider.value='16.2';slider.oninput({target:slider});
       const lens=document.getElementById('lens');lens.onchange({target:{value:'front'}});return;
    }
    if(['exam-card','mobile-card','mobile-exam','mobile-service','mobile-tiny-card','climb-card'].includes(name)){
       const id=name==='mobile-service'?'SHIFT':name==='climb-card'?'L2':['mobile-tiny-card','mobile-exam','exam-card'].includes(name)?'EX':'L1';
       __lesson(id,{book:id==='EX'||id==='SHIFT'});G.pause(true);return;
    }
    if(name==='pause'){__lesson('L1');G.pause(true);return;}
    if(name==='failed'){
      __lesson('L2');
      __sim(160,S=>{G.keys.arrowup=S.state==='running';G.keys.arrowdown=false;G.keys[' ']=false;});
    }else if(name==='menu'){document.querySelector('#intro').classList.remove('hide');}
    else if(cases[name]){
      const [id,s]=cases[name];__lesson(id);
      if(name==='result'){
        __sim(180,S=>{const k=G.keys;let d=G.L.stops[S.stopIdx]?.s-S.s;k[' ']=S.state==='boarding'||d<=6;k.arrowup=!k[' ']&&d>11&&(S.grip<=.38||S.locked);k.arrowdown=d<=11;});
        if(log)document.querySelector('[data-act=log]').click();
      }else if(name!=='market'){
        if(name==='fog') G.setWeather('fog');
        Object.assign(G.S,{s,v:4.247,lastV:4.247,grip:1,locked:true,cleared:true,dwelling:false,state:'running',stopIdx:G.L.stops.filter(x=>x.s<s-4).length});
        if(name==='grit')Object.assign(G.S,{t:20,sandHistory:[s-10],sandAt:s-10,sandM:28.8,sand:7});
        if(name==='skid'){Object.assign(G.S,{t:20,v:3.62,grip:0,locked:false,wheel:1,slide:true});G.keys[' ']=true;}
      }
    }else{
      const preset=__cams.find(c=>c.name===name);
      if(!preset)throw Error('Unknown shot '+name);
      __lesson(name==='boarding'?'L1':['street-traffic','cross-street'].includes(name)?'EX':'L4');G.S.s=preset.s||2410;
      G.S.lastMark=Math.min(G.S.lastMark,G.S.s);__setCam(preset);
      if(name==='boarding')Object.assign(G.S,{stopIdx:1,exchanges:1,exchangeNow:true,boardT:2.22,boardDur:3.68,t:24.7});
      if(name==='conductor')Object.assign(G.S,{boardT:.063,t:1.57,pulseAt:1.46});
    }
}
export const standard=['market','powell','california','hyde-crest-hero','descent','beach-turntable','result','crest'];
