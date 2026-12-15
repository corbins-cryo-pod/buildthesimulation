import {atTime,method} from './model.js';
const paper='#fff9e9',mist='#a6c5d0',ice='#89daff',green='#5aefbe',red='#ff896e',gold='#ffd283',night='#07171e';
const value=x=>x.toLocaleString('en-US');
const violet='#c4a6ff';
export function paint(canvas,c,{key='guard_1000_4_100',view=0,f=1,spin=0,letter='A'}={}){
 const g=canvas.getContext('2d'),m=c.byKey[key],n=m.n,t=Math.round(2200*f),q=atTime(m,t);
 function label(txt,x,y,size=28,color=paper,font='Lab',align='left',w=400){
  g.font=w+' '+size+'px '+font;g.textAlign=align;g.fillStyle=color;g.fillText(String(txt),x,y);
 }
 function bar(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function path(pts,color,width=2){
  g.beginPath();for(const p of pts)g.lineTo(...p);g.strokeStyle=color;g.lineWidth=width;g.stroke();
 }
 function dot(x,y,r,color,stroke='',w=2){
   g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
   if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
 }
 g.save();g.setTransform(canvas.width/1080,0,0,canvas.height/1350,0,0);g.lineCap='round';g.lineJoin='round';
 bar(0,0,1080,1350,night);
 const grad=g.createRadialGradient(540,588,30,540,588,640);grad.addColorStop(0,'#153742');grad.addColorStop(1,night);bar(0,81,1080,900,grad);
 label('06 O   /   TIMING & CURRENT',52,55,24,green,'Mono');label('CULTURE '+letter+'   •   MODEL',1028,55,24,mist,'Mono','right');bar(52,78,976,1.5,'#537480');
 if(view===3){
  label('What if one group goes silent?',52,154,54,paper,'Title');
  label(value(n)+' targets    /    '+m.k+' separate omission trials',52,207,30,mist);
  label((t/100).toFixed(2)+' ms',1028,207,30,ice,'Mono','right');
  label('Each row shows one group of '+value(n/m.k)+' cells.',52,280,30);
  label('Group driven',177,358,28,green);label('Same group muted',614,358,28,red);
  let visible=0,full=0;
  for(const p of m.omit){
   const y=394+p.group*(605/m.k);
   label('G'+(p.group+1),52,y+35,31,ice,'Mono');
   label(p.group+' ms',52,y+74,24,mist);
   const cols=p.n===250?50:100,dx=397/cols,dy=83/(p.n/cols);
   for(let j=0;j<p.n;j++){
    const code=m.targets[p.group+j*m.k],when=code&4095,x=(j%cols)*dx,top=y+Math.floor(j/cols)*dy;
    const response=p.first[j]&&p.first[j]<=t,done=p.complete[j]&&p.complete[j]<=t;
    if(response)visible++;if(done)full++;
    bar(177+x,top,dx-1,dy-2,code<4096&&when<=t?green:'#33505a');
    bar(614+x,top,dx-1,dy-2,done?red:response?gold:'#33505a');
   }
  }
  label('Hit',177,1025,28,green);label('Full event',614,1025,28,red);label('Partial',845,1025,28,gold);
  bar(52,1060,976,1.5,'#537480');
  for(const [x,num,txt,color]of [[52,q.hit,'Hits with drive',green],[407,visible,'Any when muted',gold],[757,full,'Full when muted',red]]){
   label(value(num),x,1155,56,color,'Lab','left',700);label(txt,x,1203,26,mist);
  }
  bar(52,1238,976,1.5,'#537480');
  label('All other currents and pulse times stay fixed in each replay.',52,1300,28,paper);
  g.restore();return;
 }
 label(value(n)+' targets  /  '+(m.k===1?'all at once':m.k+' groups of '+value(n/m.k)),52,154,55,paper,'Title');
 label(method(m)+(m.k>1?'    ·    '+m.gap/100+' ms apart':'')+(m.offset?'    ·    set 2':''),52,207,30,mist);
 label((t/100).toFixed(2)+' ms',1028,207,30,ice,'Mono','right');
 const slotPulse=i=>i*m.gap<=t;
 const colorFor=(code)=>code<4096?green:code<8192?violet:gold;
 const xTime=z=>72+z*936/2200;
 if(view===0){
  const angle=spin+.25+.36*f,b=.37,cos=Math.cos(angle),sin=Math.sin(angle);
  function project(x,y,z){x-=250;y-=250;return [540+.89*(x*cos-y*sin),560+.89*((z-250)*Math.cos(b)+(x*sin+y*cos)*Math.sin(b))]}
  for(const i of [0,1,2])for(const x of [0,500])for(const y of [0,500]){
   const s=[x,y];s.splice(i,0,0);const e=s.slice();e[i]=500;path([project(...s),project(...e)],'#5a849285',1.5)
  }
  const C=c.coords,loc=i=>project(C[3*i]/100,C[3*i+1]/100,C[3*i+2]/100);
  for(let i=0;i<10000;i++){const [x,y]=loc(i);bar(x-1,y-1,2,2,'#b6e5f03a')}
  const r=n===1000?4.45:2.32;
  function illuminate(i,when,color){
   const p=loc(i);
   if(t-when<36&&n===1000)dot(...p,r*2.3,color+'33');
   dot(...p,r,color);
  }
  for(let j=0;j<n;j++){
   const code=m.targets[j],when=code&4095;
   if(code<8192&&when<=t)illuminate(m.offset+j,when,colorFor(code));
   else dot(...loc(m.offset+j),r*.76,slotPulse(j%m.k)?gold:'#ffda9185');
  }
  for(let j=0;j<m.others.length;j+=2){
   const when=m.others[j+1]&4095;
   if(when<=t)illuminate(m.others[j],when,red);
  }
 }else if(view===1){
  label('Scheduled group',72,275,26,mist);
  label('One dot per responding cell',1008,275,25,mist,'Lab','right');
  const h=386/m.k;
  for(let j=0;j<m.k;j++){
   const y=300+j*h;
   bar(72,y,936,h-4,j%2?'#183741':'#112b36');
   bar(xTime(j*m.gap),y,xTime(50)-72,h-4,ice+'44');
   label(j+1,48,y+h/2+8,24,ice,'Mono','right');
  }
  label('First unintended events',72,747,27,red);
  bar(72,770,936,108,'#3b292b');
  for(let j=0;j<n;j++){
   const code=m.targets[j],when=code&4095;
   if(when>0&&when<=t)dot(xTime(when),300+(j%m.k)*h+(h-10)*j/n+3,n===1000?3:1.8,colorFor(code));
  }
  for(let i=0;i<m.others.length;i+=2){
   const when=m.others[i+1]&4095;
   if(when<=t)dot(xTime(when),775+m.others[i]*.0098,n===1000?3:1.65,red);
  }
  bar(xTime(t),300,2,580,paper);
 }else{
  label('Central current per source  /  model µA',75,275,28,mist);
  const y=a=>852-526*a/8000,step=900/m.k;
  for(let i=0;i<=4;i++){
   const v=i*2000;path([[113,y(v)],[1013,y(v)]],'#50717c');label((v/10000).toFixed(1),90,y(v)+8,24,mist,'Mono','right');
  }
  for(let i=0;i<m.k;i++){
   const x=113+i*step;
   if(slotPulse(i))bar(x,316,step-2,536,'#92d9ff0c');
   label('G'+(i+1),x+step/2,898,24,slotPulse(i)?ice:mist,'Mono','center');
  }
  const base=c.byKey[(m.offset?'checkfixed':'fixed')+'_'+n+'_'+m.k+'_'+m.gap];
  for(let i=0;i<n;i++){
   const x=113+(i%m.k+.09+.82*i/n)*step,code=m.targets[i],a=y(base.current[i]),b=y(m.current[i]);
   const tone=!slotPulse(i%m.k)?'#70919b':(code&4095)>t?gold:colorFor(code);
   path([[x,a],[x,b]],'#a6c5d053',1.4);dot(x,a,2.25,mist+'97');dot(x,b,n===1000?3:1.7,tone);
  }
 }
 let left=62;
 for(const [title,color]of [['Complete',green],['Early',violet],['Pending / missed',gold],[view===2?'':'Unintended',red]]){
  if(!title)continue;dot(left+8,945,8,color);label(title,left+27,954,26);left+=g.measureText(title).width+81;
 }
 for(let s=0;s<m.k;s++){
  const x=xTime(s*m.gap);
  bar(x,987,xTime(50)-72,44,slotPulse(s)?ice:'#416475');
 }
 bar(72,1034,936,2,'#638390');bar(72,1034,xTime(t)-72,3,ice);
 dot(xTime(t),1035,6,paper);label('Pulse windows',1008,1015,25,mist,'Lab','right');
 for(const i of [0,2,4,6,8,10,12,14,16,18,20,22])label(i===22?'22 ms':i,xTime(100*i),1076,23,mist,'Mono','center');
 const metrics=[[value(q.hit)+' / '+value(n),'Completed after onset',green],[value(q.early),'Early targets',violet],[value(q.extra),'Unintended cells',red]];
 metrics.forEach(([num,txt,color],i)=>{const x=[52,479,764][i];label(num,x,1160,48,color,'Lab','left',700);label(txt,x,1204,26,mist)});
 bar(52,1238,976,1.5,'#537480');
 const note=view===2?'Gray marks show the original individual calibration.':view===1?'Blue bands mark the pulse for each group.':!m.on?'Synapses disabled. The same currents are applied.':n===5000?'With half requested, watch the other 5,000 cells.':m.key.startsWith('joint')?'The field fit reduces spillover but loses targets.':m.key.startsWith('guard')?'The active check adjusts each current before replay.':m.k===1?'One pulse window for all targets. Watch the red cells.':'Voltage and synaptic activity persist between groups.';
 label(note,52,1300,28,paper);
 g.restore();
}
