import {setupPose,standard} from './poses.mjs';
import {delayedReader,readPanel} from './read-panel.mjs';
import {drive} from './pilot.mjs';
import {usingBrowser} from './browser.mjs';
import {mkdirSync,existsSync} from 'node:fs';
const args=process.argv.slice(2),dir='shots/'+(args.shift()||'current');
// Match the published v2.2 reference gallery for desktop comparisons.
const width=Number(process.env.W||1366),height=Math.round(width*9/16);
mkdirSync(dir,{recursive:true});
const scenes=standard;
const archive=process.env.SNAPSHOT_FILE||'work/queue/'+dir.split('/').at(-1)+'.html';
await usingBrowser(async page=>{
 await page.addScriptTag({content:'window.setupPose='+setupPose.toString()+';'});
 await page.addScriptTag({content:'window.drive='+drive.toString()+';window.readPanel='+readPanel.toString()+';window.delayedReader='+delayedReader.toString()+';'});
 // Optional cross-version comparison. The live cab bobs with the RAF
 // timestamp even at identical simulation positions. Give both builds
 // the same presentation time and default road seed after loading. All
 // named road scenarios keep the explicit seeds from the camera script.
 if(process.env.MATCH_CLOCK==='1')await page.evaluate(()=>{
    window.current=120000;
    Object.defineProperty(performance,'now',{configurable:true,value:()=>window.current});
    const start=window.__lesson;
    window.__lesson=(id,opts)=>start(id,{seed:28504,...opts});
 });
 const order=args.length?args:scenes;
 if(order.includes('new-school'))order.unshift(...order.splice(order.indexOf('new-school'),1));
 for(const name of order){
  const mobile=name.startsWith('mobile');
  await page.setViewportSize(name.startsWith('mobile-tiny')?{width:568,height:320}:name==='mobile-tablet'?{width:1024,height:630}:mobile?{width:844,height:390}:{width,height});
  const result=await page.evaluate(async name=>{
    setupPose(name);
    await tick(.016);
    if(name==='station')document.querySelector('#station').classList.remove('hide');
    return [name,__tris];
  },name);
  await page.screenshot({path:dir+'/'+name+'.jpg',type:'jpeg',quality:92,animations:'disabled',timeout:90000});
  console.log(result.join(' · '));
 }
},{width,height,freeze:true,snapshot:existsSync(archive)?archive:null});
