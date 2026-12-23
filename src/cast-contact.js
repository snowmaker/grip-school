// Imported with the Powell–Hyde cast. The player owns the mixer and the
// shared decoder. Keep the authored bone correction paired with the models.
// Post positions are supplied in coach space. Work in actor coordinates so a
// moving, yawing or banked car cannot perturb the reach. Bone lengths stay fixed.
function boardGrip(scene,bones,post) {
 const {MathUtils,Vector3,Quaternion}=THREE;
 const a=bones.upperarm_l,b=bones.lowerarm_l,c=bones.hand_l
 const chain=[]
 for(let o=a.parent;o&&o!==scene;o=o.parent) chain.unshift(o)
 const v=()=>new Vector3(),q=()=>new Quaternion()
 const p0=v(),p1=v(),p2=v(),end=v(),base=v(),reach=v(),bend=v(),t=v(),r=v()
 const R0=q(),R1=q(),R2=q(),endR=q(),s=q(),tq=q()
 const orig=[q(),q(),q()]
 const L=b.position.length(),F=c.position.length()
 const socket=c.userData.grip&&v().fromArray(c.userData.grip)
 let active=false
 function clear(){
  if(!active)return
  a.quaternion.copy(orig[0]);b.quaternion.copy(orig[1]);c.quaternion.copy(orig[2])
  active=false
 }
 function solve(action) {
  const clip=action?.getClip(),name=clip?.name
  if(!name||name.startsWith('sit_')||name==='idle_stand')return
  const step=name==='board'||name==='alight'
  let grip=1
  if(step){
   const u=action.time/clip.duration
   grip=MathUtils.smoothstep(name==='board'?u:1-u,.148,.41)
   if(!grip)return
  }
  active=true
  orig[0].copy(a.quaternion);orig[1].copy(b.quaternion);orig[2].copy(c.quaternion)
  p0.set(0,0,0);R0.identity()
  for(const parent of chain) {
   p0.add(t.copy(parent.position).applyQuaternion(R0))
   R0.multiply(parent.quaternion)
  }
  p0.add(t.copy(a.position).applyQuaternion(R0))
  R1.multiplyQuaternions(R0,a.quaternion)
  R2.multiplyQuaternions(R1,b.quaternion)
  endR.multiplyQuaternions(R2,c.quaternion)
  p1.copy(b.position).applyQuaternion(R1).add(p0)
  p2.copy(c.position).applyQuaternion(R2).add(p1)
  if(socket&&grip===1){
   t.copy(socket).applyQuaternion(endR)
   end.set(-Math.abs(post.x)-t.x,p2.y,-post.z-t.z)
  }else{
   end.copy(p2)
   end.x+=(.425-Math.abs(post.x))*grip
   end.z+=(.107-post.z)*grip
  }
  reach.subVectors(end,p0)
  const d=MathUtils.clamp(reach.length(),Math.abs(L-F)+.00005,L+F-.00005)
  reach.normalize()
  const x=(d*d+L*L-F*F)/(2*d),y=Math.sqrt(Math.max(0,L*L-x*x))
  bend.subVectors(p1,p0)
  bend.addScaledVector(reach,-bend.dot(reach)).normalize()
  base.copy(p0).addScaledVector(reach,x).addScaledVector(bend,y)
  end.copy(p0).addScaledVector(reach,d)
  s.setFromUnitVectors(t.subVectors(p1,p0).normalize(),r.subVectors(base,p0).normalize())
  R1.premultiply(s)
  s.setFromUnitVectors(t.subVectors(p2,p1).normalize(),r.subVectors(end,base).normalize())
  R2.premultiply(s)
  a.quaternion.copy(tq.copy(R0).invert()).multiply(R1)
  b.quaternion.copy(tq.copy(R1).invert()).multiply(R2)
  c.quaternion.copy(tq.copy(R2).invert()).multiply(endR)
 }
 return {solve,clear}
}

