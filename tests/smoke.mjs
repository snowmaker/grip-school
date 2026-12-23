import {usingBrowser} from './browser.mjs';
await usingBrowser(async p=>{
 await p.locator('[data-l="L1"]').click({force:true});
 await p.evaluate(()=>__sim(1.7));
 await p.keyboard.down('ArrowUp');
 await p.evaluate(()=>__sim(1.06));
 await p.keyboard.up('ArrowUp');
 console.log(await p.evaluate(()=>{__sim(4);const {s,v,locked,grip}=__state(); return {s,v,locked,grip}}));
 await p.keyboard.down('ArrowDown');
 await p.evaluate(()=>__sim(.95));
 await p.keyboard.up('ArrowDown');
 await p.keyboard.down('Space');
 await p.evaluate(()=>__sim(3));
 console.log(await p.evaluate(()=>{const {s,v,wheel}=__state();return {s,v,wheel}}));
},{freeze:true});
