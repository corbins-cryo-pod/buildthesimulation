import {fmt,pct,get,rotation,probability,threshold,trace,levels,gains,fan,options,timeFor} from './model.js';
const ink='#071a21',paper='#fff7e8',line='#34535d',panel='#102e37',pale='#b5d0d5',teal='#69efc3',cold='#83d1ff',heat='#ff8e79',gold='#ffd189';
const limit=x=>Math.max(0,Math.min(1,x));
export function paint(canvas,D,{mode=0,f=1,example='base',index=-1,cut=0}={}){
 const g=canvas.getContext('2d'),rows=index<0?D.rows:[D.rows[index]],n=rows.length*1000;
 const E=D.example,v=E.vm[example],tick=timeFor(mode,f);
 const text=(s,x,y,size=32,color=paper,align='left',font='Lab',weight=400,w=978)=>{
  g.font=weight+' '+size+'px '+font;g.fillStyle=color;g.textAlign=align;g.fillText(String(s),x,y,w);
 };
 const bar=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
 const path=(xy,col,width=4)=>{
  if(!xy.length)return;
  g.lineWidth=width;g.strokeStyle=col;g.beginPath();g.moveTo(...xy[0]);
  for(let i=1;i<xy.length;i++)g.lineTo(...xy[i]);g.stroke();
 };
 const number=(value,x,y,color=paper,sz=36)=>text(value,x,y,sz,color,'right','Lab',700);
 const legend=(s,x,y,c)=>{bar(x,y-22,22,22,c);text(s,x+35,y,28,pale)};
 const intro=(s,b)=>{text(s,48,160,57,paper,'left','Title');text(b,50,221,29,pale)};
 const end=(s,b)=>{bar(48,1172,984,2,line);text(s,48,1234,32,paper);text(b,48,1293,28,pale)};
 const col=(j,total)=>limit(f*total-j);
 const headers=(names,xs,y=318)=>names.forEach((s,i)=>text(s,xs[i],y,26,pale,i?'right':'left'));
 const val=(r)=>pct(r.hit,r.n,1);
 g.save();g.setTransform(canvas.width/1080,0,0,canvas.height/1350,0,0);
 g.lineJoin='round';g.lineCap='round';bar(0,0,1080,1350,ink);bar(0,0,1080,8,teal);
 text('06 Q   /   SYNAPTIC SENSITIVITY',48,62,24,teal,'left','Mono');
 text((mode<2?'CULTURE A':index<0?'POOLED':'CULTURE '+'ABC'[index])+'   ·   SIMULATION',1032,62,23,pale,'right','Mono');
 bar(48,89,984,2,line);
 if(mode===0){
  const q=Math.round(tick/5),vm=v.volt[q],soma=10,tip=86;
  intro('Did the soma cross zero?',options[example]+'   /   neuron 2   /   pulse at 4 ms   /   123 compartments');
  const theta=-.04+.21*f;
  const coords=E.coords.map(([x,y,z])=>[x*Math.cos(theta)-y*Math.sin(theta),-z*.67+.74*(x*Math.sin(theta)+y*Math.cos(theta))]);
  const xs=coords.map(v=>v[0]),ys=coords.map(v=>v[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const scale=Math.min(605/(x1-x0),390/(y1-y0));
  const points=coords.map(([x,y])=>[390+scale*(x-(x1+x0)/2),490+scale*(y-(y1+y0)/2)]);
  const tone=z=>{
   const a=limit((z+760)/840);
   const A=[70,111,135],B=[100,251,204],C=[255,185,90];
   return 'rgb('+A.map((v,j)=>Math.round(a<.72?v+(B[j]-v)*a/.72:B[j]+(C[j]-B[j])*(a-.72)/.28)).join(',')+')';
  };
  const parent=j=>j===87?38:j===103?59:j-1;
  for(let j=1;j<123;j++){
    const w=j<=10?9:j<25?8:j>=87?4:6;
    path([points[parent(j)],points[j]],tone(vm[j]),w);
    if(vm[j]>-300)dot(...points[j],w+5,'rgba(245,220,138,0.13)');
  }
  for(const [k,s,c,ox,oy]of [[10,'Soma',teal,-52,70],[86,'Main tip',gold,4,51]]){
   dot(...points[k],k===10?25:13,c);dot(...points[k],k===10?19:9,tone(vm[k]));
   text(s,points[k][0]+ox,points[k][1]+oy,27,c,'center');
  }
  number((tick/100).toFixed(2)+' ms',1024,344,paper,48);
  for(const [j,[name,x,c]]of [['Soma',v.soma,teal],['Main tip',v.tip,gold]].entries()){
    text(name,1022,423+137*j,29,c,'right');number((x[tick]/10).toFixed(1)+' mV',1024,478+137*j,c,39);
  }
  const X=t=>137+858*(t-300)/430,Y=z=>1006-251*(z+80)/100;
  bar(X(400),750,X(450)-X(400),265,'#193745');
  for(let z of [-80,-40,0,20]){
   bar(137,Y(z),858,2,z===0?'#8ea3ad':line);text(z,117,Y(z)+8,25,pale,'right','Mono');
  }
  if(cut!==0){g.setLineDash([12,9]);path([[137,Y(cut)],[995,Y(cut)]],heat,3);g.setLineDash([])}
  for(let t=300;t<=700;t+=100)text(t/100,X(t),1055,25,pale,'center','Mono');
  text('ms',1017,1055,24,pale,'right','Mono');text('mV',55,721,23,pale,'left','Mono');
  for(const [a,c]of [[v.tip,gold],[v.soma,teal]]){
    path(a.slice(300,tick+1).map((z,i)=>[X(i+300),Y(z/10)]),c,5);
    dot(X(tick),Y(a[tick]/10),7,c);
  }
  bar(X(tick),747,2,267,paper);text('Shaded interval = applied pulse',48,1123,27,pale);
  number('Peak soma  '+v.peak.toFixed(2)+' mV',1022,1125,v.peak>=cut?teal:heat,32);
  end(v.peak>=cut?'The soma clears the selected cutoff.':'The axon tip crosses zero. The soma misses the cutoff.',
   'Recorded voltage at each node. Lines join compartment centers.');
 }else if(mode===1){
  intro('The fifth group, cell by cell',options[example]+'   /   1,000 target somas at their simulated positions');
  const theta=-.37+f*.82,cs=Math.cos(theta),sn=Math.sin(theta);
  const project=(x,y,z)=>[534+.96*(cs*x-sn*y),615+.91*(z*.91+(sn*x+cs*y)*.415),cs*y+sn*x-z*.44];
  const verts=Array.from({length:8},(_,i)=>project(i&1?250:-250,i&2?250:-250,i&4?250:-250));
  for(let j=0;j<8;j++)for(let k of [1,2,4])if(!(j&k))path([verts[j].slice(0,2),verts[j+k].slice(0,2)],line,2);
  const all=E.pulses[example],tally=[0,0,0,0];
  const dots=E.positions.map(([x,y,z],i)=>{
   const [a,b,d]=project(x/10-250,y/10-250,z/10-250);
   const [first,body,tip,status]=all[i];
   const state=first===0||first>tick?0:first<=400?1:status===0&&Math.max(body,tip)<=tick?2:3;
   tally[state]++;return [a,b,d,state,first];
  }).sort((a,b)=>b[2]-a[2]);
  const colors=['#556e7a',heat,teal,gold];
  for(const [x,y,d,s,t]of dots){
   const size=3.7-d*.003+(s?1.1:0);
   if(s&&tick-t<=17)dot(x,y,size+6,'rgba(240,229,176,.23)');
   dot(x,y,size,colors[s]);
  }
  text((tick/100).toFixed(2)+' ms',52,310,38,paper,'left','Mono');
  text(tick<400?'Waiting for pulse 5':tick<450?'Pulse 5 on':'After pulse 5',1024,310,31,tick<400?pale:teal,'right');
  for(const [i,k]of ['No event yet','Early','Qualified','Other event'].entries()){
   const x=65+249*i;
   legend(k,x,1031,colors[i]);text(fmt(tally[i]),x+35,1103,50,i?colors[i]:paper,'left','Lab',700);
  }
  end('Red cells crossed 0 mV before or at their own onset.','Gold marks an event without a qualifying response so far.');
 }else if(mode===2){
  intro('What reaches the final group?','Reference model   /   mean conductance per target   /   nS');
  const j=Math.round(18*f),t=50*j;
  const xx=i=>140+855*i/18,yy=z=>862-z*11.5;
  bar(xx(8),335,xx(9)-xx(8),528,panel);
  for(let z=0;z<=40;z+=10){bar(140,yy(z),855,1.5,line);text(z,122,yy(z)+8,25,pale,'right','Mono')}
  for(let q=0;q<=9;q++)text(q,xx(2*q),914,25,pale,'center','Mono');
  text('ms',1028,958,25,pale,'right','Mono');
  for(const [idx,c]of [[0,teal],[1,gold]]){
   const pts=Array.from({length:j+1},(_,i)=>[xx(i),yy(trace(rows,'base',i,idx))]);
   path(pts,c,6);dot(...pts.at(-1),8,c);
  }
  bar(xx(j),340,2,522,paper);text((t/100).toFixed(1)+' ms',1024,301,32,paper,'right','Mono');
  text('Pulse 5',xx(8)+25,314,28,pale,'center');
  const z=get(rows,'base');
  legend('Excitatory',66,1012,teal);legend('Inhibitory',593,1012,gold);
  text((z.eBefore/n).toFixed(2)+' arrivals',65,1094,48,teal);text((z.iBefore/n).toFixed(2)+' arrivals',591,1094,48,gold);
  end('Counts show mean input events per cell before 4 ms.','The curves show residual conductance, sampled every 0.5 ms.');
 }else if(mode===3||mode===7||mode===9){
  const rot=mode===3,loc=mode===7;
  const list=rot?['off','exc','inh','base','g50','mixed']:loc?['base','dend','mixed','mainOnly','sidesOnly']:['base','async','sync','asyncSham','syncSham'];
  const labels=rot?list.map(k=>options[k]):loc?['Both at soma','Both at dendrite','E dendrite, I soma','Main tip releases only','Side tips release only']:['Rest','Staggered pre-drive','Synchronous pre-drive','Staggered, no pulses','Synchronous, no pulses'];
  intro(rot?'Which cells still qualify?':loc?'Move the synaptic input':'Change the starting state',
   rot?fmt(n*5)+' final targets across five orders   /   same electrode currents':fmt(n)+' final targets   /   original order   /   22 ms window');
  legend('Qualifying hit',50,325,teal);legend('Early event',401,325,heat);legend('Other miss',723,325,gold);
  for(const [j,k]of list.entries()){
   const r=rot?rotation(rows,k):get(rows,k),y=420+j*(rot?126:147),s=col(j,list.length);
   text(labels[j],51,y,34,paper);number(val(r)+' hit',1026,y,teal,36);
   let x=52;
   bar(x,y+25,972,46,panel);
   for(const [v,c]of [[r.hit,teal],[r.early,heat],[r.other,gold]]){
    const w=v/r.n*972*s;bar(x,y+25,w,46,c);x+=w;
   }
  }
  if(rot)end('Excitation alone leads to many early events.','Inhibition alone leaves many responses incomplete.');
  else if(loc)end('Dendritic input uses a single point on a simplified cable.','The last two tests restrict which terminals can release.');
  else end('The same 500 cells receive input during a 10 ms lead-in.','These imposed histories test sensitivity to prior activity.');
 }else if(mode===4){
  intro('How much does strength matter?','All connection weights scaled together   /   original order');
  headers(['Gain','Fifth-group hits','Others with events'],[54,652,1026]);
  gains.forEach((k,j)=>{
    const a=get(rows,k),y=394+j*91,s=col(j,8);
    if(k==='base')bar(38,y-53,1000,76,panel);
    text(levels[j]+'%',54,y,32,k==='base'?gold:paper);
    bar(173,y-31,310,32,line);bar(173,y-31,310*a.hit/n*s,32,teal);
    number(val(a),652,y,teal,34);
    bar(701,y-31,157,32,line);bar(701,y-31,157*a.extra/(5*n)*s,32,heat);
    number(pct(a.extra,5*n),1026,y,heat,34);
  });
  text(fmt(n)+' targets in slot 5    /    '+fmt(n*5)+' cells outside the entire command',54,1124,27,pale);
  end('Weaker synapses can restore many qualifying hits.','The model does not determine the correct biological strength.');
 }else if(mode===5){
  intro('Is it just the connection count?','Change the number of inputs per neuron   /   fifth-group hit rate');
  legend('Fixed weight per link',52,312,teal);legend('Total scaled to match',553,312,gold);
  const X=i=>140+i*166,Y=z=>885-z*494;
  for(let i=0;i<=4;i++){bar(140,Y(i/4),830,1.6,line);text(i*25+'%',117,Y(i/4)+8,24,pale,'right','Mono')}
  for(const [j,x]of fan.entries())text(x,X(j),936,27,pale,'center','Mono');
  text('Inputs per neuron',550,997,29,pale,'center');
  const visible=f*5,step=Math.min(5,Math.floor(visible));
  for(const [prefix,c]of [['n',teal],['m',gold]]){
    const pts=fan.map((x,j)=>[X(j),Y(get(rows,x===100?'base':prefix+x).hit/n)]);
    const pathPts=pts.slice(0,step+1);
    if(step<5)pathPts.push([X(visible),pts[step][1]+(visible-step)*(pts[step+1][1]-pts[step][1])]);
    path(pathPts,c,6);
    for(const [j,pt]of pts.entries())if(j<=step)dot(...pt,9,c);
  }
  const fixed=get(rows,'n50'),scaled=get(rows,'m50');
  text('50 inputs',51,1107,32,paper);
  number(val(fixed)+' fixed',587,1108,teal,36);number(val(scaled)+' scaled',1026,1108,gold,36);
  end('With half as many inputs, try twice the weight per link.','The gold curve holds the nominal sum of weights constant.');
 }else if(mode===6){
  intro('If synapses sometimes fail','Independent transmission draw per connection and release');
  headers(['Probability','Fifth-group hits','Others with events'],[52,668,1027]);
  for(const [j,q]of [10,30,50,100].entries()){
   const r=probability(rows,q),y=427+j*177;
   text(q+'%',52,y,41,paper);
   number(val(r),665,y,teal,43);number(pct(r.extra,r.n*5),1024,y,heat,43);
   bar(52,y+33,975,27,panel);bar(52,y+33,975*col(j,4)*r.hit/r.n,27,teal);
   bar(52,y+73,975,27,panel);bar(52,y+73,975*col(j,4)*r.extra/(5*r.n),27,heat);
  }
  end('Each lower probability uses three random streams per culture.','The same targets repeat. The reference transmits every event.');
 }else if(mode===8){
  intro('Same voltage, different score','Only the required soma peak changes   /   original order');
  legend('Reference',54,328,teal);legend('Synapses off',549,328,cold);
  for(const [i,z]of [-20,-10,-5,0,5].entries()){
    const y=433+i*137,s=col(i,5);
    if(z===0)bar(38,y-48,1000,122,panel);
    text((z>0?'+':'')+z+' mV',53,y+28,33,z===0?gold:paper);
    for(const [j,k]of ['base','off'].entries()){
     const v=threshold(rows,k,i),c=j?cold:teal;
     bar(215,y-20+j*43,634,28,line);bar(215,y-20+j*43,634*v/n*s,28,c);
     number(pct(v,n),1025,y+5+j*43,c,31);
    }
  }
  end('The original criterion is 0 mV. The early-event rule stays fixed.','A more permissive score alone does not improve stimulation.');
 }
 g.restore();
}
