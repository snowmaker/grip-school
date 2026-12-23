// A first-time player sees the words on the sign and reacts with key edges.
// No access to speed, position, lever percentage or physics state.
export function readPanel(words){
 return {
   ArrowUp:/↑/.test(words)&&!/^[^↑]*release ↑/i.test(words),
   ArrowDown:/↓/.test(words),
   ' ':/\bSpace\b/.test(words)&&!/release Space/i.test(words),
   x:/\bX\b/.test(words)
 };
}

// Give every change a genuine reaction delay. Sampling the sign once every
// N milliseconds can accidentally yield a nearly instant response.
export function delayedReader(keys,delay,parse=readPanel){
 let previous='',edges=[];
 return (time,words)=>{
   if(previous!==words){
      const wait=typeof delay==='function'?delay(words):delay;
      edges.push({at:Math.max(time+wait,edges.at(-1)?.at||0),change:parse(words)});
      previous=words;
   }
   while(edges.length&&edges[0].at<=time){
      for(const [key,value]of Object.entries(edges.shift().change))keys[key.toLowerCase()]=value;
   }
 };
}
