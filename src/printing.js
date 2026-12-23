// Lettering and enamel work shared by the cab and the clipboard.
const INK={
 ivory:'#fff3ce',biscuit:'#f4dcaf',chamois:'#fff0cb',metal:'#d9ab62',
 gilt:'#ffd683',coal:'#132d2e',dark:'#0b1b20',teal:'#174849',claret:'#852c27',
 mint:'#93efbe',fire:'#ff9764',smoke:'#b7ccc5'
};
const SLAB='"Hyde Slab",serif',NOTES='"Conductor Notes",cursive',GOTHIC='Arial,sans-serif';
function letter(c,text,x,y,size,color=INK.ivory,width=999,align='left',font=GOTHIC,weight=font===GOTHIC?700:400){
 c.font=weight+' '+size+'px '+font;c.fillStyle=color;c.textAlign=align;c.textBaseline='alphabetic';
 c.fillText(String(text),x,y,Math.max(.1,width));
}
function enamel(c,x,y,w,h,r,fill,border=null,t=1){
 c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill();}
 if(border){c.strokeStyle=border;c.lineWidth=t;c.stroke();}
}
function dot2(c,x,y,r,fill,border,t=1){
 c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill();}
 if(border){c.lineWidth=t;c.strokeStyle=border;c.stroke();}
}
function etch(c,x,y,x2,y2,color,t=1){
 c.strokeStyle=color;c.lineWidth=t;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();
}
function brass(c,x,y,w,h,...colors){
 const gradient=c.createLinearGradient(x,y,x+w,y+h);
 colors.forEach((col,i)=>gradient.addColorStop(i/(colors.length-1),col));
 return gradient;
}
function polygon2(c,fill,...pts){
 c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
 c.closePath();c.fillStyle=fill;c.fill();
}
function faceplate(c,w,h,tone=INK.coal,edge=INK.metal){
 enamel(c,-1.5,-1,w+3,h+5,10,'#100b0866');
 enamel(c,0,0,w,h,8,tone,'#161810',2);
 enamel(c,2.5,2.5,w-5,h-5,6,null,edge,1.15);
 enamel(c,4.5,4.5,w-9,h-9,5,null,'#f4e7c326');
}
function panelAt(c,x,y,s=1){
 c.save();c.translate(x,y);c.scale(s,s);
}
function fasten(c,x,y,r=2.7){
 dot2(c,x,y+.8,r+.6,'#0e110e');
 dot2(c,x,y,r,brass(c,x,y-r,0,r*2,'#fef5c9','#d1a764','#87552b'));
 etch(c,x-.75*r,y+.5*r,x+.75*r,y-.5*r,'#623a20',.81);
}
function fitLines(c,text,width,n=10){
 const lines=[];let line='';
 for(let w of text.split(/\s+/)){
   const next=line?line+' '+w:w;
   if(c.measureText(next).width>width&&line&&lines.length<n-1){lines.push(line);line=w;}
   else line=next;
 }
 if(line)lines.push(line);
 return lines;
}
