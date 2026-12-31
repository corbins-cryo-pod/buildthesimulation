const NS='http://www.w3.org/2000/svg';
const draw=(svg,tag,attrs,text)=>{const o=svg.ownerDocument.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))o.setAttribute(k,String(v));if(text!==undefined)o.textContent=String(text);svg.appendChild(o);return o};
const text=(s,x,y,v,anchor='start',cls='')=>draw(s,'text',{x,y,'text-anchor':anchor,...(cls?{class:cls}:{})},v);
const line=(s,x1,y1,x2,y2,cls='axis')=>draw(s,'line',{x1,y1,x2,y2,class:cls});
const rect=(s,x,y,width,height,cls)=>draw(s,'rect',{x,y,width,height,class:cls});
const poly=(s,points,cls)=>draw(s,'polygon',{points:points.map(p=>p.join(',')).join(' '),class:cls});
const circle=(s,cx,cy,r,cls)=>draw(s,'circle',{cx,cy,r,class:cls});
const fmt=x=>Number(x.toPrecision(6)).toString();
export function renderPlates({projection,network,trace},r){
 for(const s of [projection,network,trace])s.replaceChildren();
 const s=projection,d=r.original.drawing,cx=280,y=200,k=390;
 text(s,20,40,r.original.mode==='zero'?'Equal opposing moments':'Unequal opposing moments');
 line(s,54,y,506,y);poly(s,[[cx,y],[cx-25,y+41],[cx+25,y+41]],'structure');
 for(const p of d.points){const x=cx+p.xM*k,y0=y-9*p.forceDownN;
  line(s,x,y0,x,y-9,'measure');poly(s,[[x,y-4],[x-9,y-19],[x+9,y-19]],'arrow-head');
  text(s,x,y0-12,p.id+' '+p.forceDownN+' N','middle');text(s,x,y+38,fmt(p.xM)+' m','middle')
 }
 text(s,280,279,'Moment sum: '+fmt(d.netMomentNm)+' N·m','middle');
 const t=network,b=r.balance,CX=185,CY=220,unit=32;
 text(t,20,39,'Four cardinal point masses');
 for(const rad of [1,2,3])circle(t,CX,CY,unit*rad,'guide');
 line(t,CX-3.4*unit,CY,CX+3.4*unit,CY);line(t,CX,CY-3.4*unit,CX,CY+3.4*unit);
 for(const [slot,x,y]of [['E',326,228],['N',185,80],['W',44,228],['S',185,375]])text(t,x,y,slot,'middle');
 for(const p of b.points){const x=CX+p.position[0]*unit,y=CY-p.position[1]*unit;circle(t,x,y,16+p.mass*2,'mass-dot');text(t,x,y+10,p.mass,'middle','cell-label')}
 const RX=430,RY=220;text(t,RX,132,'Resultant','middle');circle(t,RX,RY,64,'guide');line(t,RX-64,RY,RX+64,RY,'guide');line(t,RX,RY-64,RX,RY+64,'guide');
 if(!b.zeroVector){const[vx,vy]=b.vector,mag=Math.hypot(vx,vy),dx=vx/mag,dy=-vy/mag,len=16+Math.min(44,mag*2),x=RX+dx*len,y=RY+dy*len;line(t,RX,RY,x,y,'vector');poly(t,[[x,y],[x-dx*14-dy*7,y-dy*14+dx*7],[x-dx*14+dy*7,y-dy*14-dx*7]],'arrow-head')}else circle(t,RX,RY,8,'zero-dot');
 text(t,280,416,'Vector ('+b.vector.join(', ')+') · total '+b.total,'middle');
 const u=trace,f=r.fractions;
 text(u,20,40,'Separate token accounting'); text(u,20,78,'Fixed pool: 12 ochre + 8 slate');
 const sx=50,bar=460;
 for(const [i,a]of f.trays.entries()){const y=112+i*100;text(u,sx,y,'Tray '+a.id+': '+a.ochre+' ochre + '+a.slate+' slate');rect(u,sx,y+13,bar,30,'outline-bar');if(a.ochre)rect(u,sx,y+13,bar*a.ochre/20,30,'ochre-bar');if(a.slate)rect(u,sx+bar*a.ochre/20,y+13,bar*a.slate/20,30,'slate-bar')}
 text(u,280,345,'Conservation residual: '+f.residual.total,'middle');
}
export function renderMonitor(canvas,r,dark=false){
 const g=canvas.getContext('2d');if(!g)throw Error('Detached display graphics unavailable');const w=canvas.width,h=canvas.height,cx=w/2,y=h*.56,k=w*.54;
 const bg=dark?'#292724':'#e7dfcf',fg=dark?'#f3e9d2':'#252522',guide=dark?'#e3b46f':'#805327';g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font='32px BTS Gothic, sans-serif';g.textAlign='center';g.fillText('Independent statics card',cx,45);
 g.strokeStyle=fg;g.lineWidth=4;g.beginPath();g.moveTo(45,y);g.lineTo(w-45,y);g.stroke();g.fillStyle=guide;g.beginPath();g.moveTo(cx,y);g.lineTo(cx-26,y+40);g.lineTo(cx+26,y+40);g.closePath();g.fill();
 for(const p of r.original.drawing.points){const x=cx+p.xM*k,y0=y-p.forceDownN*15;g.strokeStyle=guide;g.lineWidth=4;g.beginPath();g.moveTo(x,y0);g.lineTo(x,y-6);g.stroke();g.fillStyle=guide;g.beginPath();g.moveTo(x,y);g.lineTo(x-10,y-16);g.lineTo(x+10,y-16);g.fill();g.fillStyle=fg;g.font='26px BTS Gothic, sans-serif';g.fillText(p.id+' '+p.forceDownN+' N',x,y0-12);g.fillText(fmt(p.xM)+' m',x,y+38)}
 g.fillStyle=fg;g.font='30px BTS Gothic, sans-serif';g.fillText('Moment sum: '+fmt(r.original.drawing.netMomentNm)+' N·m',cx,h-28);
}

export function cardinalCanvas(doc,slot){
 if(!['E','N','W','S'].includes(slot))throw Error('Unknown cardinal label');
 const c=doc.createElement('canvas');c.width=128;c.height=96;const g=c.getContext('2d');if(!g)throw Error('Cardinal label graphics unavailable');
 g.fillStyle='#e7dfcf';g.fillRect(0,0,128,96);g.strokeStyle='#252522';g.lineWidth=4;g.strokeRect(2,2,124,92);g.fillStyle='#252522';g.font='60px BTS Gothic, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(slot,64,48);return c;
}
