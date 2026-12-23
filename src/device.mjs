// Request a hardware WebGPU device once. Software adapters are only used
// in the explicit test mode. The classic WebGL2 build works without WebGPU
// and is also available via the renderer URL option for comparisons.
export async function requestDevice(){
 const q=new URLSearchParams(location.search),mode=q.get('renderer');
 if(!navigator.gpu||mode==='webgl'||mode==='webgl2'||location.protocol==='file:')return null;
 let timer,expired=false;
 const prepare=async()=>{
    const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});
    if(!adapter||expired)return null;
    if(mode!=='webgpu'&&(adapter.info?.isFallbackAdapter||/swiftshader|llvmpipe/i.test(adapter.info?.architecture||'')))return null;
    const {createEngine}=await import('./modern.mjs');
    const engine=await createEngine();
    if(expired){engine?.renderer.dispose();return null;}
    return engine;
 };
 try{
    return await Promise.race([prepare(),new Promise(resolve=>{
       timer=setTimeout(()=>{expired=true;resolve(null);},mode==='webgpu'?20000:2600);
    })]);
 }catch(error){
    console.warn('Using WebGL2',error);return null;
 }finally{clearTimeout(timer);}
}
