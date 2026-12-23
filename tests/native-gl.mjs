// Optional test-only ANGLE pbuffer. The active game's Three renderer draws here
// for geometry and lighting diagnostics, without opening an additional browser.
import ffi from 'koffi';
import {chromium} from 'playwright';
import {dirname} from 'node:path';
const lib=dirname(chromium.executablePath());
process.env.VK_ICD_FILENAMES=lib+'/vk_swiftshader_icd.json';
const egl=ffi.load(lib+'/libEGL.so');
const gles=ffi.load(lib+'/libGLESv2.so');
const f=(def)=>egl.func(def),getError=f('int eglGetError()');
function verify(handle,method){if(!handle)throw new Error(method+' '+getError().toString(16));return handle;}
export function surface(width,height){
 const e=0x3038,pi=Int32Array.from.bind(Int32Array);
 const d=verify(f('void *eglGetPlatformDisplayEXT(int,void *,const int *)')(0x3202,null,pi([0x3203,0x3450,0x3209,0x3487,e])),'platform');
 verify(f('int eglInitialize(void *, int *, int *)')(d,null,null),'init');
 const config=[null],n=new Int32Array(1);
 verify(f('int eglChooseConfig(void *,const int *,_Out_ void **,int,int *)')(d,
   pi([0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,24,0x3033,1,0x3040,0x40,e]),config,1,n),'config');
 const surface=verify(f('void *eglCreatePbufferSurface(void *, void *,const int *)')(d,config[0],pi([0x3057,width,0x3056,height,e])),'surface');
 const ctx=verify(f('void *eglCreateContext(void *, void *, void *, const int *)')(d,config[0],null,pi([0x3098,3,e])),'context');
 verify(f('int eglMakeCurrent(void *,void *,void *,void *)')(d,surface,surface,ctx),'current');
 const getString=gles.func('const char *glGetString(int)');
 console.log(getString(0x1f02),getString(0x1f01));
 return {getString,width,height,close(){
    f('int eglMakeCurrent(void *,void *,void *,void *)')(d,null,null,null);
    f('int eglDestroySurface(void *,void *)')(d,surface);
    f('int eglDestroyContext(void *,void *)')(d,ctx);
    f('int eglTerminate(void *)')(d);
 }};
}
import {readFileSync} from 'node:fs';
const codes=JSON.parse(readFileSync('tests/webgl-enums.json','utf8'));
export function localContext(canvas,width,height){
 const view=surface(width,height);
 const gl={ZERO:0,ONE:1,NONE:0,...codes,canvas,drawingBufferWidth:width,drawingBufferHeight:height,getContextAttributes:()=>({alpha:true,antialias:false,preserveDrawingBuffer:true,depth:true,stencil:false}),
    isContextLost:()=>false,getExtension:name=>null,getSupportedExtensions:()=>[],getShaderPrecisionFormat:()=>({precision:23,rangeMin:127,rangeMax:127})};
 const floatTargets=(view.getString(0x1f03)||'').split(' ').filter(n=>n==='GL_EXT_color_buffer_half_float'||n==='GL_EXT_color_buffer_float').map(n=>n.slice(3));
 gl.getExtension=name=>floatTargets.includes(name)?{}:null;
 gl.getSupportedExtensions=()=>floatTargets;
 const g=def=>gles.func(def),int=g('void glGetIntegerv(int,int*)');
 const query=(fn,...args)=>{const out=new Int32Array(4);fn(...args,out);return out;};
 gl.getParameter=k=>{
   if(k===gl.VERSION)return 'WebGL 2.0';
   if(k===gl.VENDOR||k===gl.RENDERER||k===gl.SHADING_LANGUAGE_VERSION)return view.getString(k);
   if(!k)return 0;
   const out=query(int,k);
   return [gl.SCISSOR_BOX,gl.VIEWPORT,gl.MAX_VIEWPORT_DIMS].includes(k)?out:out[0];
 };
 for(const [kind,op]of [['Texture','Textures'],['Framebuffer','Framebuffers'],['Renderbuffer','Renderbuffers'],['VertexArray','VertexArrays'],['Buffer','Buffers'],['Sampler','Samplers']]){
    const create=g('void glGen'+op+'(int,int*)'),del=g('void glDelete'+op+'(int,int*)');
    gl['create'+kind]=()=>new Number(query(create,1)[0]);
    gl['delete'+kind]=n=>del(1,new Int32Array([n]));
 }
 const basic={
    clearColor:'ffff',clearDepthf:'f',clearStencil:'i',clear:'i',colorMask:'iiii',stencilMask:'i',stencilOp:'iii',stencilFunc:'iii',depthFunc:'i',depthMask:'i',depthRangef:'ff',
    blendColor:'ffff',blendFunc:'ii',blendFuncSeparate:'iiii',blendEquation:'i',blendEquationSeparate:'ii',cullFace:'i',frontFace:'i',polygonOffset:'ff',lineWidth:'f',viewport:'iiii',scissor:'iiii',
    enable:'i',disable:'i',flush:'',finish:'',bindTexture:'ii',activeTexture:'i',bindBuffer:'ii',bindBufferBase:'iii',bindVertexArray:'i',generateMipmap:'i',
    texParameterf:'iif',texParameteri:'iii',texStorage2D:'iiiii',texStorage3D:'iiiiii',deleteProgram:'i',deleteShader:'i',linkProgram:'i',compileShader:'i',attachShader:'ii',useProgram:'i',detachShader:'ii',validateProgram:'i',bindAttribLocation:'iis',
    bindRenderbuffer:'ii',renderbufferStorage:'iiii',renderbufferStorageMultisample:'iiiii',bindFramebuffer:'ii',framebufferTexture2D:'iiiii',framebufferTextureLayer:'iiiii',framebufferRenderbuffer:'iiii',blitFramebuffer:'iiiiiiiiii',readBuffer:'i',readPixels:'iiiiiip',copyTexSubImage2D:'iiiiiiii',
    enableVertexAttribArray:'i',disableVertexAttribArray:'i',vertexAttribPointer:'iiiiio',vertexAttribIPointer:'iiiio',vertexAttribDivisor:'ii',vertexAttrib1fv:'ip',vertexAttrib2fv:'ip',vertexAttrib3fv:'ip',vertexAttrib4fv:'ip',
    drawElements:'iiio',drawElementsInstanced:'iiioi',drawArrays:'iii',drawArraysInstanced:'iiii'
 };
 const chars={i:'int',f:'float',p:'void *',o:'uintptr_t',s:'const char *'};
 const shim=(key,spec,res='void')=>{
    const name='gl'+key[0].toUpperCase()+key.slice(1),fn=gles.func(name,res,spec.split('').map(q=>chars[q]));
    gl[key]=(...args)=>fn(...Array.from(spec,(c,j)=>c==='p'?args[j]:c==='s'?args[j]:Number(args[j]||0)));
 };
 for(const [key,spec] of Object.entries(basic))shim(key,spec);
 for(const [key,spec] of Object.entries({getError:'',createProgram:'',createShader:'i',getUniformLocation:'is',getAttribLocation:'is',checkFramebufferStatus:'i'}))shim(key,spec,'int');
 gl.clearDepth=gl.clearDepthf;gl.depthRange=gl.depthRangef;
 const readString=(fn,...args)=>{
   const s=Buffer.alloc(16384);fn(...args,s.length,null,s);
   return s.subarray(0,Math.max(0,s.indexOf(0))).toString();
 };
 for(const k of ['Program','Shader']){
   const param=g('void glGet'+k+'iv(int,int,int*)'),logs=g('void glGet'+k+'InfoLog(int,int,int*,void*)');
   gl['get'+k+'Parameter']=(o,p)=>{
      const result=query(param,o,p)[0];
      return p===gl.LINK_STATUS||p===gl.COMPILE_STATUS||p===gl.VALIDATE_STATUS?!!result:result;
   };
   gl['get'+k+'InfoLog']=o=>readString(logs,o);
 }
 const source=g('void glShaderSource(int,int,const char **,int*)');
 const sources=new Map();
 gl.shaderSource=(n,s)=>{sources.set(n,s);source(n,1,[s],null);};
 gl.getShaderSource=n=>sources.get(n);
 for(const k of ['Uniform','Attrib']){
    const info=g('void glGetActive'+k+'(int,int,int,int*,int*,int*,void*)');
    gl['getActive'+k]=(program,index)=>{
       const size=new Int32Array(1),type=new Int32Array(1),s=Buffer.alloc(2048);
       info(program,index,s.length,null,size,type,s);
       return {name:s.subarray(0,s.indexOf(0)).toString(),size:size[0],type:type[0]};
    };
 }
 for(let i=1;i<=4;i++)for(const suffix of ['f','i','ui']){
    shim('uniform'+i+suffix,'i'+suffix[0].replace('u','i').repeat(i));
    const fn=g('void glUniform'+i+suffix+'v(int,int,void*)');
    gl['uniform'+i+suffix+'v']=(loc,v)=>{
       if(Array.isArray(v))v=suffix==='f'?new Float32Array(v):new Int32Array(v);
       fn(loc,v.length/i,v);
    };
 }
 for(let n=2;n<=4;n++){
    const fn=g('void glUniformMatrix'+n+'fv(int,int,int,void*)');
    gl['uniformMatrix'+n+'fv']=(loc,transpose,arr)=>fn(loc,arr.length/(n*n),+transpose,Array.isArray(arr)?new Float32Array(arr):arr);
 }
 const data=g('void glBufferData(int,uintptr_t,void*,int)'),sub=g('void glBufferSubData(int,uintptr_t,uintptr_t,void*)');
 gl.bufferData=(target,a,use)=>data(target,a?.byteLength??a,typeof a==='number'?null:a,use);
 gl.bufferSubData=(target,offset,a,start=0,count)=>{let part=a.subarray(start,count?start+count:undefined);sub(target,offset,part.byteLength,part);};
 const drawBuffers=g('void glDrawBuffers(int,int*)');
 gl.drawBuffers=list=>drawBuffers(list.length,Int32Array.from(list));
 const pix=g('void glPixelStorei(int,int)');let flip=false;
 gl.pixelStorei=(k,v)=>{if(k===gl.UNPACK_FLIP_Y_WEBGL)flip=!!v;else if(k!==gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL&&k!==gl.UNPACK_COLORSPACE_CONVERSION_WEBGL)pix(k,+v);};
 function pixels(a){
    if(!a?.getContext)return a;
    const {width:w,height:h}=a,bytes=a.getContext('2d').getImageData(0,0,w,h).data;
    if(!flip)return bytes;
    const raw=new Uint8Array(bytes.length),stride=4*w;
    for(let j=0;j<h;j++)raw.set(bytes.subarray(j*stride,(j+1)*stride),(h-j-1)*stride);
    return raw;
 }
 const tex=g('void glTexImage2D(int,int,int,int,int,int,int,int,void*)'),subtex=g('void glTexSubImage2D(int,int,int,int,int,int,int,int,void*)');
 gl.texImage2D=(...a)=>{if(a.length===6)a.splice(3,0,a[5].width,a[5].height,0);tex(...a.slice(0,8),pixels(a[8]));};
 gl.texSubImage2D=(...a)=>{if(a.length===7)a.splice(4,0,a[6].width,a[6].height);subtex(...a.slice(0,8),pixels(a[8]));};
 shim('texImage3D','iiiiiiiiip');shim('texSubImage3D','iiiiiiiiiip');
 gl.close=view.close;
 return gl;
}
