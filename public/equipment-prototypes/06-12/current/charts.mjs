const NS='http://www.w3.org/2000/svg';
const put=(root,tag,attr={},text)=>{const e=root.ownerDocument.createElementNS(NS,tag);for(const [k,v]of Object.entries(attr))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;root.appendChild(e);return e};
const line=(s,x1,y1,x2,y2,cls)=>put(s,'line',{x1,y1,x2,y2,class:cls});
const text=(s,x,y,value,attrs={})=>put(s,'text',{x,y,...attrs},value);
const path=(s,d,cls)=>put(s,'path',{d,class:cls,fill:'none'});
const fmt=n=>Number(n.toFixed(3)).toString();
function axis(s,{x=65,y=54,w=535,h=255,maxX=1,maxY=1,xticks=5,yticks=5,xTitle,yTitle}){
 const X=v=>x+v/maxX*w,Y=v=>y+h-v/maxY*h;
 for(let i=0;i<=xticks;i++){const v=i*maxX/xticks,xx=X(v);line(s,xx,y,xx,y+h,'gridline');text(s,xx,y+h+32,fmt(v),{'text-anchor':'middle',class:'tick'})}
 for(let i=0;i<=yticks;i++){const v=i*maxY/yticks,yy=Y(v);line(s,x,yy,x+w,yy,'gridline');text(s,x-10,yy+8,fmt(v),{'text-anchor':'end',class:'tick'})}
 line(s,x,y,x,y+h,'axis');line(s,x,y+h,x+w,y+h,'axis');text(s,x+w/2,y+h+68,xTitle,{'text-anchor':'middle'});text(s,x,y-20,yTitle);
 return {X,Y}
}
function dryTrace(s,d){
 s.replaceChildren();const {X,Y}=axis(s,{maxX:160,maxY:5,xticks:4,yticks:5,xTitle:'Virtual travel (µm)',yTitle:'Virtual force (mN)'});
 line(s,X(25),Y(0),X(25),Y(5),'guide');text(s,X(25)+7,82,'Contact',{'class':'tick'});
 if(!d.result){text(s,330,172,'Run to compute the dry trace',{'text-anchor':'middle'});return}
 path(s,d.result.rows.map((p,i)=>(i?'L':'M')+X(p.travelUm)+' '+Y(p.idealMn)).join(' '),'ideal');
 for(const p of d.result.rows)put(s,'circle',{cx:X(p.travelUm),cy:Y(p.displayedMn),r:4,class:'rounded'});
}
function zig(s,x1,x2,y,cls){const d=['M',x1,y];for(let i=1;i<14;i++)d.push('L',x1+(x2-x1)*i/14,y+(i%2?13:-13));d.push('L',x2,y);path(s,d.join(' '),cls)}
function drySchematic(s,d){
 s.replaceChildren();const p=d.preview,open=Math.max(0,25-p.travelUm);
 const x=88,spring=280-.55*p.springCompressionUm,follower=spring+open*.55,motor=524-.55*p.travelUm;
 put(s,'rect',{x:x-10,y:88,width:10,height:96,class:'structure'});zig(s,x,spring,136,'spring');put(s,'rect',{x:follower,y:105,width:10,height:62,class:'structure'});zig(s,follower+10,motor,136,'beam');put(s,'rect',{x:motor,y:88,width:12,height:96,class:'structure'});
 text(s,166,55,'Dry spring',{'text-anchor':'middle'});text(s,457,55,'Sensing beam',{'text-anchor':'middle'});text(s,325,225,'Exaggerated motion diagram',{'text-anchor':'middle'});
 const y=270;line(s,x,y,spring,y,'spring');line(s,spring+open*.55,y,motor,y,'beam');text(s,325,303,'Not a physical cross-section',{'text-anchor':'middle',class:'tick'});
}
function compare(s,c){
 s.replaceChildren();const {X,Y}=axis(s,{x:65,y:58,maxX:1,maxY:1,xticks:4,yticks:4,xTitle:'Normalized contact stroke',yTitle:'Normalized quantities'});
 for(const [key,cls]of [['spring','spring'],['beam','beam']])path(s,c.samples.map((p,i)=>(i?'L':'M')+X(p.total)+' '+Y(p[key])).join(' '),cls);
 const q=c.current;line(s,X(q.total),Y(0),X(q.total),Y(1),'guide');for(const [k,cls]of [['spring','spring-dot'],['beam','beam-dot']])put(s,'circle',{cx:X(q.total),cy:Y(q[k]),r:6,class:cls});
}
export function renderPlates({projection,network,trace},report){drySchematic(projection,report.original);dryTrace(network,report.original);compare(trace,report.comparison)}
