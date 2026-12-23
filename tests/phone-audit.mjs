import assert from 'node:assert/strict';
export const margins={
 'iphone15-portrait':[28,0,25,0],'iphone15-landscape':[0,44,21,44],
 'pixel7-portrait':[22,0,16,0],'pixel7-landscape':[0,18,12,20]
};
export async function watchPhone(page,device,synthetic=true){
 const edges=synthetic&&margins[device]||[0,0,0,0];
 await page.addInitScript(edges=>{
   const values=window.samples={pressed:0,taps:0,moves:0,untrusted:0,mouse:0,maxContacts:0,times:[],console:[],first:0,edges,path:[]};
   const doc=document.documentElement;
   function safe(){
      const el=document.getElementById('p-shell')||document.documentElement;
      ['top','right','bottom','left'].forEach((id,i)=>el.style.setProperty('--test-'+id,edges[i]+'px'));
   }
   document.addEventListener('DOMContentLoaded',safe);
   let last=0;
   for(const type of ['touchstart','touchmove','touchend','pointerdown','pointerup']){
      document.addEventListener(type,e=>{
         if(!e.isTrusted)values.untrusted++;
         if(e.pointerType==='mouse')values.mouse++;
         if(type==='touchstart')values.pressed++;
         if(type==='touchmove')values.moves++;
         if(type==='touchend')values.taps++;
         if(e.isTrusted&&e.changedTouches?.length){
            const t=e.changedTouches[0];
            values.path.push([Math.round(performance.now()),type,Math.round(t.clientX),Math.round(t.clientY)]);
         }
         if(e.touches)values.maxContacts=Math.max(values.maxContacts,e.touches.length);
      },true);
   }
   requestAnimationFrame(function observe(t){
      const s=document.getElementById('p-shell');
      if(!values.first&&s?.dataset.page==='home')values.first=performance.now();
      if(s?.dataset.page==='play'&&document.getElementById('p-loading').hidden&&!document.hidden){
         if(last&&t>last)values.times.push(t-last);last=t;
      }else last=0;
      requestAnimationFrame(observe);
   });
 },edges);
}
export async function audit(page,list,phase,{assertNow=false}={}){
 const row=await page.evaluate(phase=>{
   const v=window.visualViewport;
   const w=v?.width||innerWidth,h=v?.height||innerHeight;
   const [T,R,B,L]=window.samples?.edges||[0,0,0,0];
   const errors=[],labels=[],areas=[];
   const shell=document.getElementById('p-shell');
   const buttons=Array.from(shell.querySelectorAll('button')).filter(b=>b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden');
   const gap=1.01;
   for(const b of buttons){
      const {width,height,top,left,right,bottom,x,y}=b.getBoundingClientRect(),label=b.dataset.do;
      labels.push(label);
      areas.push({label,w:Math.round(width),h:Math.round(height),x:Math.round(left),y:Math.round(top)});
      if(width<47.99||height<47.99)errors.push(label+' undersized '+[width,height].join('×'));
      if(top<T-gap||left<L-gap||bottom>h+gap-B||right>w+gap-R)errors.push(label+' outside '+JSON.stringify(areas.at(-1))+' '+[w,h,T,R,B,L]);
      // A centred tap can pass even when a brass ornament covers one edge.
      // Also sample a thumb which lands 18 pixels off the centre of a circle.
      for(const [dx,dy] of [[0,0],[0,-18],[0,18],[-18,0],[18,0]]){
         const hit=document.elementFromPoint(x+width*.5+dx,y+height*.5+dy);
         if(!hit||!b.contains(hit))errors.push('obscured '+label+' at '+[dx,dy]+' by '+hit?.id);
      }
      if(b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2)errors.push(label+' text clipped '+[b.scrollWidth,b.clientWidth,b.scrollHeight,b.clientHeight]);
   }
   for(let i=0;i<areas.length;i++)for(const b of areas.slice(i+1)){
      const a=areas[i];
      const dx=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x);
      const dy=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
      if(dx>1&&dy>1)errors.push('buttons overlap '+a.label+' '+b.label);
   }
   for(const el of shell.querySelectorAll('.p-paper,#p-next,#p-gap,#p-brand,#p-actions,#p-prompt,#p-degrees,#p-motion')){
     if(el.getClientRects().length&&el.scrollWidth>el.clientWidth+2)
        errors.push('clipped '+(el.id||el.className)+' '+el.scrollWidth+'/'+el.clientWidth);
     if(el.matches('.p-paper')&&el.scrollHeight>el.clientHeight+2)
        errors.push('short page '+el.className+' '+el.scrollHeight+'/'+el.clientHeight);
   }
   const text=shell.innerText+' '+buttons.map(b=>b.ariaLabel||b.getAttribute('aria-label')).join(' ');
   // A B or B+ earned on paper is a stop grade, not a gong shortcut.
   const words=text.replace(/\bB[+−-]?(?=\s*(?:·|\n|$))/g,' ');
   const key=words.match(/(?:\b(?:space(?:bar)?|wasd|key(?:board)?s?|escape|esc|arrows?|mouse|wheel mouse|trackpad|press [a-z]|shift\+|keycap|control key|kbd|ctrl|(?<!['’])[WXSBTE])\b|[↑↓⇧⌨␣↵])/i);
   if(key)errors.push('desktop words '+key[0]+' '+text.replace(/\s+/g,' '));
   const state=window.__state(),canvas=document.getElementById('p-street');
   if(!state.touch)errors.push('wrong shell');
   if(['play','rides','about'].includes(state.view)&&document.getElementById('p-message')?.getClientRects().length)errors.push('old notification overlaps the active page');
   if(state.view==='play'){
      if(getComputedStyle(canvas).touchAction!=='none')errors.push('browser gestures');
      const grip=document.getElementById('p-slide'),prompt=document.getElementById('p-prompt');
      if(grip.getClientRects().length){
         const rect=grip.getBoundingClientRect(),knob=document.getElementById('p-handle').getBoundingClientRect();
         for(let y=rect.top+20;y<rect.bottom-18;y+=12){
            const target=document.elementFromPoint(knob.left+knob.width/2,y);
            if(!grip.contains(target))errors.push('interrupted lever at '+Math.round(y));
         }
      }
      if(prompt.getClientRects().length){
         const r=prompt.getBoundingClientRect();
         for(const b of areas){
            const dx=Math.min(r.right,b.x+b.w)-Math.max(r.left,b.x);
            const dy=Math.min(r.bottom,b.y+b.h)-Math.max(r.top,b.y);
            if(dx>1&&dy>1)errors.push('prompt collides with '+b.label);
         }
      }
      if(canvas.width>2*canvas.clientWidth+1||canvas.height>2*canvas.clientHeight+1||canvas.width*canvas.height>842000)errors.push('unbounded draw buffer');
      if(!window.__tris||__tris>160000)errors.push('geometry cost '+__tris);
   }
   if(window.scrollX||window.scrollY||Math.abs((v?.scale||1)-1)>.01)errors.push('unexpected scroll/zoom');
   if(!buttons.length)errors.push('no controls');
   return {phase,viewport:[w,h],view:state.view,lesson:state.lesson,cue:state.cue,action:state.coach,
      s:state.s,v:state.v,lag:state.t,areas,errors,buffer:[canvas.width,canvas.height],
      windowPixels:window.__perf().sizes,tris:window.__tris};
 },phase);
 list.push(row);
 if(row.errors.length){
    console.log('layout',phase,JSON.stringify(row.errors).slice(0,480));
    if(assertNow)assert.deepEqual(row.errors,[]);
 }
 return row;
}
export async function performanceSummary(page){
 const report=await page.evaluate(()=>{
    const data=window.samples,a=[...data.times].sort((x,y)=>x-y),p=q=>+(a[Math.floor(q*a.length)]||0).toFixed(2);
    const perf=__perf(),context=document.querySelector('#p-street').getContext('webgl2');
    return {startupMs:Math.round(data.first),hits:data.taps,drags:data.moves,untrusted:data.untrusted,mouse:data.mouse,
      contacts:data.maxContacts,path:data.path,samples:a.length,medianMs:p(.5),p90ms:p(.9),worst:p(.999),frames:perf.frames,draws:perf.draws,renderer:context.getParameter(context.RENDERER),
      cpuMs:+(perf.cpu/(perf.frames||1)).toFixed(2),buffer:perf.sizes,textureCount:perf.textureCount,safe:data.edges,
      viewport:[innerWidth,innerHeight],requests:performance.getEntriesByType('resource').filter(r=>r.name.startsWith('http')).map(e=>e.name)};
 });
 return report;
}
