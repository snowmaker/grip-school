// The original traffic poles and dark hoods remain in their street batches.
// Each of the four controlled crossings adds two small groups of switchable
// lenses. The lamps and the route strip use precisely the same phase clock.
const junctions=new Map();
// The existing heads on California protect the transverse cable car.
// They follow its yield, never generate a second traffic-light event.
const calHeads={root:new THREE.Group(),along:{},across:{}};
calHeads.root.name='California · cable crossing';
city.add(calHeads.root);
const signalGlass=canvasTex(128,128,(c,w,h)=>{
 const g=c.createRadialGradient(64,64,0,64,64,64);
 for(const [r,a] of [[0,1],[.155,.99],[.174,.94],[.189,.45],[.26,.27],[.4,.12],[.77,.026],[1,0]])
    g.addColorStop(r,'rgba(255,255,255,'+a+')');
 fillRect(c,g,0,0,w,h);
});
const bulbColors={green:'#31ff96',yellow:'#ffc12d',red:'#ff3023'};
function signalBank(name){
 if(!junctions.has(name)){
    const root=new THREE.Group();root.name='Signal · '+name;city.add(root);
    const paint=new Batch(),s=ST[name]-5;
    // Keep the polished rail heads and the centre slot exposed.
    for(const [a,b] of [[-2.74,-.645],[-.562,-.065],[.065,.562],[.645,2.74]]){
       stripe(paint,s-.464,s+.464,a,b,a,b,.034,'#272729');
       stripe(paint,s-.282,s+.282,a,b,a,b,.044,[2.26,2.2,2.06]);
    }
    const line=paint.mesh(root,worldMaterial,false,true);
    line.name='White line · '+name;
    junctions.set(name,{root,s,line,along:{},across:{}});
 }
 return junctions.get(name);
}
function signalLens(name,forward,f){
 const bank=name==='California'?calHeads:signalBank(name);
 const side=forward?bank.along:bank.across;
 for(const [j,key] of ['green','yellow','red'].entries()){
    if(!side[key]){
       const g=side[key]=new THREE.Group();bank.root.add(g);
       g.name=(forward?'Facing cab ':'Cross street ')+key;
    }
    const y=(j-1)*.357;
    const lamp=new THREE.Mesh(new THREE.PlaneGeometry(1.97,1.97),
       new THREE.MeshBasicMaterial({color:bulbColors[key],map:signalGlass,
          transparent:true,depthWrite:false,toneMapped:false,fog:false}));
    lamp.position.fromArray(f.at(0,y,.32));
    lamp.rotation.y=Math.atan2(-f.rz,f.rx);
    lamp.renderOrder=18;side[key].add(lamp);
 }
}
function signalAspect(front,t,events){
 calHeads.root.visible=Math.abs(front-ST.California)<138;
 for(const lit of towerLamps)lit.visible=false;
 if(calHeads.root.visible){
    const car=events?.find(e=>e.kind==='crossing');
    const waiting=t>=car?.calledAt&&!(t>=car.doneAt);
    towerLamps[waiting?1:0].visible=true;
    const color=waiting?t<car.calledAt+2.6?'yellow':'red':'green';
    const cross=waiting&&t>=car.moveAt&&t<car.moveAt+car.duration-.38?'green':'red';
    for(const key in calHeads.along)calHeads.along[key].visible=key===color;
    for(const key in calHeads.across)calHeads.across[key].visible=key===cross;
 }
 for(const [name,bank] of junctions){
    bank.root.visible=front>bank.s-156&&front<bank.s+98;
    if(!bank.root.visible)continue;
    const e=events?.find(e=>e.node===signalNodes[name]);
    const color=e?roadView(e,t).color:'green';
    const cross=color==='red'&&t>e.redAt+.55&&t<e.greenAt-.62?(t>e.greenAt-2.8?'yellow':'green'):'red';
    bank.line.visible=!!e;
    for(const key in bank.along){
       const lit=bank.along[key];
       lit.visible=key===color;
       if(lit.visible){
          const brightness=1-.64*smooth((bank.s-front-43)/46);
          // Keep the lit lens readable against sunlit facades and mist at
          // the warning distance, without enlarging the housing up close.
          const scale=color==='green'?1:1+.71*smooth((bank.s-front-13)/23);
          for(const lamp of lit.children){
             lamp.material.opacity=brightness;
             lamp.scale.setScalar(scale);
          }
       }
    }
    for(const key in bank.across)bank.across[key].visible=key===cross;
 }
}
