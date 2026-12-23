// A few close silhouettes do more for the scale of the car than traffic
// on the next six streets. Contact shadows, lights and windows share an atlas.
const lacquer=['#f3e7cf','#416476','#993e2d','#cfac62','#36526a','#786666','#536e63','#dfd8cd','#959998','#313740'];
function saloonCar(f,style,r=rand(116)){
 const body=choose(r,lacquer),blueGrey='#536371',silver='#dbcfc0';
 const cab=style?.94:.73,roof=style?1.684:1.417,wd=.926;
 f.box(0,.563,0,wd*2,.574,4.194,body);
 f.box(0,.844,.073,1.82,.249,3.756,body);
 const b=f.b;
 function glass(sign){
    const x=sign*wd,y=sign*.797;
    const a=f.at(x,.885,1.403),d=f.at(y,roof-.036,cab);
    const k=f.at(x,.885,-1.289),e=f.at(y,roof-.036,-.765);
    b.quad(a,k,e,d,'#9aadb3','wash');
    f.rod([x,.91,0],[y,roof,0],.045,iron,4);
    f.rod([x,.92,1.39],[y,roof,cab],.071,body,4);
    f.rod([x,.92,-1.26],[y,roof,-.772],.062,body,4);
    f.rod([x,.869,-1.32],[x,.869,1.41],.027,silver,3);
    f.box(x*1.075,.975,-.824,.162,.147,.185,body);
 }
 glass(1);glass(-1);
 f.box(0,roof,0,1.697,.112,1.825,body);
 b.quad(f.at(-wd,.903,1.4),f.at(wd,.903,1.4),f.at(.812,roof,cab),f.at(-.812,roof,cab),'#87929a','wash');
 b.quad(f.at(wd,.897,-1.31),f.at(-wd,.897,-1.31),f.at(-.821,roof,-.792),f.at(.821,roof,-.792),'#bfcdce','wash');
 f.face(0,.497,-2.108,1.362,.204,'#242a31');
 f.face(0,.56,-2.113,1.485,.034,'#dddbd0');
 f.face(0,.442,-2.116,.384,.168,'#dad5bd');
 f.face(0,.396,2.101,1.737,.119,'#343942');
 f.face(0,.606,2.102,.367,.181,chalk);
 f.face(0,.716,2.104,.45,.033,'#f1e3cb');
 f.face(0,.754,1.489,.856,.042,'#b73523');
 for(let q of [-1,1]){
    f.face(q*.694,.74,2.109,.347,.135,'#81172b');
    f.face(q*.735,.779,2.112,.238,.068,'#f34c29');
    f.face(q*.61,.771,2.116,.095,.046,'#f3cca4');
    f.face(q*.653,.761,-2.107,.451,.13,'#fff4d6');
    f.face(q*.738,.746,-2.111,.089,.045,'#ffc55c');
    for(let d of [-1.327,1.31]){
       f.rod([q*.735,.339,d],[q*.974,.339,d],.347,'#23242b',8,.355,true);
       f.rod([q*.968,.339,d],[q*.98,.339,d],.208,silver,7,.207,true);
       f.rod([q*.972,.339,d],[q*.999,.339,d],.12,blueGrey,5,.12,true);
    }
 }
}
function parkedDrop(b,s,o,side){
 const pa=P(s),f=routeFrame(b,s,o,.011,side<0?PI:0);
 const first=b.count;
 saloonCar(f,Math.round(s)%2===0,rand(Math.imul(Math.floor(s*98),1640531513)));
 for(let j=first;j<b.count;j++){
    const k=j*3;
    const step=-(b.xyz[k]-pa.x)*Math.sin(pa.th)-(b.xyz[k+2]-pa.z)*Math.cos(pa.th);
    b.xyz[k+1]+=step*pa.g;
 }
 const link=(e,u)=>offsetPoint(s+e,o+u,.027);
 b.quad(link(-2.17,-1.069),link(-2.17,1.05),link(2.1,1.05),link(2.1,-1.069),'#292634');
}
function silhouette(b,s,o,id,h=2.066,rot=0){
 const f=routeFrame(b,s,o,.17,rot);
 addCards(b,f,id,1.219*h/2.08,h,1.14);
}
function parkStreet(b,people,s1,s2,detail){
 const r=rand(Math.round(s1*1235));
 const points=NODES.filter(n=>n.s>=s1&&n.s<s2);
 for(let side of [-1,1]){
    for(let s=s1+r()*5+5;s<s2-2;s+=7.2+r()*8){
       if(NODES.some(n=>Math.abs(n.s-s)<14.7))continue;
       if(s>ST.Washington-9&&s<ST.Hyde+27)continue;
       if(S.events.some(e=>e.kind!=='signal'&&Math.abs(e.s-s)<16))continue;
       const off=widths(s)[side<0?0:1]-side*1.346;
       if(side<0&&off>-5.2||side>0&&off<2.974)continue;
       if(r()<(L.id==='L1'?.64:.24))continue;
       if(detail)parkedDrop(b,s,off,side);
       else routeFrame(b,s,off,.45).box(0,.134,0,1.762,1.19,3.972,choose(r,lacquer));
    }
    for(const node of points){
       const s=node.s-9.1;
       if(Math.abs(node.s-ST.Jackson)<1||node.name==='Market')continue;
       const o=widths(s)[side>0?1:0]+side*.89;
       if(L.id==='L1'&&side<0)continue;
       for(let j=0;j<(L.id==='L1'?1:2+Math.round(1.7*r()));j++){
          silhouette(people,s-j*.75,o+side*(j*.48+r()*.38),1+Math.floor(9*r()),1.92+r()*.254,-side*.49);
       }
    }
 }
}
function singlePerson(parent,id,s,o,rot,h=2.14){
 const b=new Batch(),group=new THREE.Group();
 const f=new Frame(b,[0,0,0]);
 addCards(b,f,id,1.236*h/2.12,h,1.13);
 b.mesh(group,leafPaint,false,false);
 parent.add(group);placeOnPath(group,s,o,.178,rot);
 return group;
}
function signalAt(node){
 const s=node.s-4.55,x=2.265;
 const b=new StreetBatch(),f=routeFrame(b,s,x,0);
 f.rod([2.94,0,0],[2.94,5.55,0],.098,'#435353',6,.066);
 f.rod([2.94,5.37,0],[-.187,5.37,0],.061,'#626c64',5,.045);
 f.box(0,4.417,0,.748,1.954,.208,'#161d20');
 f.face(0,4.417,.108,.703,1.905,'#d69931');
 f.face(0,4.417,.125,.617,1.806,'#202321');
 const lamps=[];
 for(let i=0;i<3;i++){
    const y=4.997-.584*i;
    f.rod([0,y,0],[0,y,.225],.28,'#0c1217',12,.28,true);
    const g=new THREE.CircleGeometry(.214,20);
    const lamp=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x384037}));
    lamp.position.fromArray(f.at(0,y,.235));lamp.rotation.y=P(s).th;
    roadside.add(lamp);lamps.push(lamp);
    temporary.push(lamp.material);
 }
 b.deliver(roadside);
 const e=S.events.find(m=>m.kind==='signal'&&m.name===node.name);
 if(e){
    const line=new Batch(),a=routeFrame(line,e.target);
    a.top(0,.061,0,5.43,.379,'#fff9ee');
    line.mesh(roadside,metalWhite,false,false);
 }
 movements.push(t=>{
    const active=e?roadView(e,t).color:'green';
    const hot=['red','yellow','green'];
    lamps.forEach((lamp,i)=>{
       if(hot[i]===active)lamp.material.color.setHex([0xff2824,0xffca14,0x42ff8d][i]);
       else lamp.material.color.setHex([0x461b18,0x43371d,0x11312b][i]);
    });
 });
}
function deliveryVan(e){
 const van=new THREE.Group(),b=new StreetBatch(),f=new Frame(b,[0,0,0]);
 roadside.add(van);
 f.box(0,1.544,-1.956,2.215,2.23,3.855,'#f1e1c3');
 f.box(0,1.044,-4.51,2.008,1.483,1.33,'#356864');
 f.box(0,.795,-5.321,1.975,.73,.816,'#396561');
 f.box(0,1.922,-4.378,2.09,.777,1.045,'#265157');
 f.face(0,1.415,0,2.132,2.183,'#eadbbd','garage');
 f.face(0,1.923,.026,2.066,.569,WHITE,'call6');
 f.face(0,.688,.028,2.072,.32,'#285658');
 f.box(0,.406,.105,2.313,.161,.321,iron);
 f.face(0,.825,.058,.024,1.068,iron);
 f.face(0,.571,.058,.481,.189,'#e3bc6d');
 for(let q of [-1,1]){
    f.box(q,.834,.06,.118,.529,.116,'#93191a');
    for(const z of [-.86,-4.552])f.rod([q*.755,.423,z],[q*1.067,.423,z],.423,'#202328',9,.427,true);
 }
 b.deliver(van);
 const rear=new Batch();
 for(let q of [-1,1])new Frame(rear,[0,0,0]).face(q*.979,1.014,.124,.145,.119,'#ffbc32');
 const light=rear.mesh(van,metalWhite,false,false);
 const freight=new THREE.Group(),crate=new StreetBatch(),c=new Frame(crate,[0,0,0]);
 roadside.add(freight);
 for(let j of [0,1]){
    c.box(0,.327+j*.339,0,.523,.316,.386,j?'#b98958':'#c39a5e');
    c.face(.065,.34+j*.34,.198,.119,.309,'#ebc983');
    c.rod([j*.39-.19,.128,.18],[j*.39-.19,1.24,.084],.027,'#b05236',4);
    c.rod([j*.37-.18,.119,.204],[j*.49-.245,.119,.204],.122,iron,7,.114,true);
 }
 crate.deliver(freight);
 const driver=singlePerson(roadside,5,e.s,-.119,0);
 const wave=singlePerson(roadside,11,e.s,-.119,0);
 movements.push(t=>{
    const p=roadView(e,t),{advance,x,yaw}=truckPath(e,t),age=p.moving?t-e.moveAt:0;
    placeOnPath(van,e.s+.18+advance,x,.04,yaw);van.rotation.order='YXZ';van.rotation.x=Math.atan(P(e.s+advance).g);
    van.visible=t<(e.doneAt??Infinity)+9;
    light.visible=p.flash;
    freight.visible=age<2.31;placeOnPath(freight,e.s-.48+1.97*smooth(age/2.5),.33+.431*smooth(age/2.5),.043,0);
    driver.visible=age===0;wave.visible=age>0&&age<2.66;
    placeOnPath(driver,e.s-.19,-.255,.025,.11);
    placeOnPath(wave,e.s-.19+3.68*smooth((age-.88)/1.82),-.255-.29*smooth(age/2.5),.025,-.24);
 });
}
function takePictures(e){
 const tourist=singlePerson(roadside,10,e.s,.18,-.061,2.28),walker=singlePerson(roadside,5,e.s,.18,-.061,2.28);
 movements.push(t=>{
    const {leave,x,advance}=touristPath(e,t);
    tourist.visible=leave<.045;walker.visible=!tourist.visible;
    const pose=tourist.visible?tourist:walker;
    placeOnPath(pose,e.s+advance,x,.022+.141*smooth((x-4.14)/1.3),-.112+.85*smooth(leave));
 });
}
function installLife(from,to){
 if(L.id==='L6')for(const n of NODES)if(signalNodes[n.name]&&n.s>from&&n.s<to)signalAt(n);
 for(const e of S.events)if(e.kind==='truck')deliveryVan(e);else if(e.kind==='tourist')takePictures(e);
 if(L.id==='L4'||L.id==='DAILY'){
    const row=ST.Lombard+64,o=widths(row)[1]+.8;
    const crowd=new Batch();
    for(let i=0;i<4;i++)silhouette(crowd,row+i*.84,o+.65+i*.17,[4,8,9,3][i],1.87+i*.072,-.43);
    crowd.mesh(roadside,leafPaint,false,false);
    const greeter=singlePerson(roadside,5,row,o,-.47);
    const arm=singlePerson(roadside,11,row,o,-.47);
    movements.push(t=>{
       arm.visible=hand.replied;greeter.visible=!hand.replied;
       arm.rotation.z=.036*Math.sin(t*7);arm.position.y=greeter.position.y+.022*Math.abs(Math.sin(t*6));
    });
 }
 const r=rand(S.seed);
 for(const n of NODES){
   if(n.s<from+26||n.s>=to||L.id==='L1')continue;
   const person=singlePerson(roadside,6,n.s,-6,.98);
   movements.push(t=>{
      const station=n.s+14+(t*1.24)%49;
      placeOnPath(person,station,widths(station)[0]-1.083,.17+.04*Math.abs(Math.sin(t*5.95)),.672);
      person.rotation.z=.021*Math.sin(t*5.95);
      person.visible=Math.abs(S.s-station)<107;
   });
   if(n.name==='Jackson'||n.name==='Mason')continue;
   // A cross-street vehicle yields to the cable car. It only crosses
   // during a protected red, or before the car reaches its approach.
   const car=new THREE.Group(),b=new StreetBatch();
   saloonCar(new Frame(b,[0,0,0]),r()>.5,r);b.deliver(car);roadside.add(car);
   const e=S.events.find(e=>e.name===n.name&&e.kind==='signal');
   const sign=r()>.5?-1:1;
   movements.push(t=>{
     const off=n.s-S.s;
     const delta=e&&e.carAt!=null&&off>0&&S.wheel>.28&&!e.yieldAt?smooth((t-e.carAt)/3.3):0;
     const x=sign*(10.76+clamp(59-off,0,12)*-.111-28*delta);
     placeOnPath(car,n.s+1.5,x,.032,sign*PI*.5);
     car.visible=off>-7&&off<88&&Math.abs(x)>7.5||off>2&&off<23&&delta>0;
   });
 }
 observed.walking=movements.length;
}
