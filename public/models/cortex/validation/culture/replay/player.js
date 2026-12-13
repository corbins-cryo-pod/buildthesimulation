// Timed, deterministic playback of the same solver outputs as the network viewer.
// See docs/cortex/PALACE_NETWORK.md for units and event rules.
async function run(){
const response=await fetch(new URL('./events.json',import.meta.url));
if(!response.ok)throw Error('Replay data could not be loaded');
const D=await response.json();
'use strict';
const W=1440,H=810, N=10000, start=[0,9.5,22.5,34.5,44.5,55.5,69],duration=start.at(-1);
const canvas=document.querySelector('canvas'), g=canvas.getContext('2d',{alpha:false});
const paper='#f6f3e6',mint='#69f1c5',coral='#ff8462',blue='#78cfff',gold='#f4c373',lilac='#ccacff',grey='#afc5c8',quiet='#7e9ea3',line='#2c484f',bg='#08171c';
const min=Math.min,max=Math.max,floor=Math.floor,round=Math.round,abs=Math.abs;
const clip=(x,a=0,b=1)=>min(b,max(a,x)), mix=(a,b,t)=>a+(b-a)*t;
const ease=u=>{let t=clip(u);return t*t*(3-2*t)};
const lerp=(t,...pairs)=>{for(let i=2;i<pairs.length;i+=2)if(t<pairs[i])return mix(pairs[i-1],pairs[i+1],clip((t-pairs[i-2])/(pairs[i]-pairs[i-2])));return pairs.at(-1)};
const fmt=n=>Number(n).toLocaleString('en-US');
const time=t=>(t/100).toFixed(2)+' ms';
const typed=(s,kind=Uint8Array)=>new kind(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const xy=typed(D.xy,Uint16Array),wanted=typed(D.wanted),states=typed(D.states),parents=D.parents;
const timings=[D.ais,D.network,D.strong].map(s=>typed(s,Uint16Array));
const cell=D.cells;
for(const c of Object.values(cell)){
 c.v=typed(c.v,Int16Array);c.off=typed(c.off,Int16Array);
 c.mv=(t,i)=>c.v[123*clip(round(t),0,c.last-1)+i]/100;
}
function rect(x,y,w,h,col,c=g){c.fillStyle=col;c.fillRect(x,y,w,h)}
function stroke(x,y,w,h,col=line,l=1,c=g){c.strokeStyle=col;c.lineWidth=l;c.strokeRect(x,y,w,h)}
function dot(x,y,r,col,c=g){c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=col;c.fill()}
function circle(x,y,r,col,l=1,c=g){c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.strokeStyle=col;c.lineWidth=l;c.stroke()}
function seg(x,y,xx,yy,col,l=1,c=g){c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=col;c.lineWidth=l;c.stroke()}
function text(s,x,y,z=24,col=paper,f='Lab',align='left',w=400,maxw=null){
 g.font=w+' '+z+'px '+f+', sans-serif';g.fillStyle=col;g.textAlign=align;g.textBaseline='alphabetic';
 if(maxw&&g.measureText(s).width>maxw+1&&window.checkWidth)console.log('Long text',s,g.measureText(s).width,maxw);
 if(maxw)g.fillText(s,x,y,maxw);else g.fillText(s,x,y);
}
function mono(s,x,y,z=18,col=grey,align='left'){text(s,x,y,z,col,'Mono',align)}
function bold(s,x,y,z=24,col=paper,align='left',maxw){text(s,x,y,z,col,'Lab',align,700,maxw)}
function grid(x,y,w,h,size=48,col='#183137'){
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
 for(let u=x;u<=x+w;u+=size)seg(u,y,u,y+h,col,.8);
 for(let v=y;v<=y+h;v+=size)seg(x,v,x+w,v,col,.8);
 g.restore()
}
function surface(w,h){const a=document.createElement('canvas');a.width=w;a.height=h;return a.getContext('2d')}
const sprites={};
function sprite(name,color,sharp=false){
 const c=surface(90,90);const r=c.createRadialGradient(45,45,0,45,45,45);
 for(const [x,alpha] of (sharp?[[0,'ff'],[.17,'bf'],[.4,'3a'],[1,'00']]:[[0,'ec'],[.23,'76'],[.54,'24'],[1,'00']]))r.addColorStop(x,color+alpha);
 rect(0,0,90,90,r,c);sprites[name]=c.canvas;
}
for(const col of [mint,coral,gold,blue,lilac,paper])sprite(col,col);
function glow(x,y,r,col,a=1,c=g){if(a<=0)return;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=clip(a);c.drawImage(sprites[col],x-r,y-r,2*r,2*r);c.restore()}
function cross(x,y,col=quiet){seg(x-7,y,x+7,y,col);seg(x,y-7,x,y+7,col)}
function ruler(x,y,len,s){seg(x,y,x+len,y,paper,2);for(const k of [x,x+len])seg(k,y-5,k,y+5,paper,2);mono(s,x+len/2,y-12,17,paper,'center')}
function heading(k,title,clock,detail){
 rect(0,0,W,H,bg);rect(0,0,W,5,mint);
 const heading=['ELECTRODE ARRAY','WHOLE CULTURE','AXON PROPAGATION','DETECTOR CHECK','SENSITIVITY TEST','TEN GROUPS'][k];
 mono('CRYSTAL PALACE    /    SIMULATION LABORATORY',48,44,18,mint);
 mono('0'+(k+1)+'  /  06     '+heading,W-48,44,18,grey,'right');
 seg(48,62,W-48,62,line);
 text(title,46,121,47,paper,'Title','left',400,1030);
 mono(detail,1392,93,17,grey,'right');
 mono(clock,1392,127,30,mint,'right');
}
function foot(a,b){
 seg(48,684,W-48,684,line);
 bold(a,48,730,30,paper,'left',1344);
 text(b,48,770,23,grey,'Lab','left',400,1344);
}
function voltageColor(v){
 const stops=[[-95,[47,90,116]],[-73,[61,142,169]],[-51,[78,202,214]],[-32,[119,252,216]],[-15,[249,214,121]],[0,[255,127,77]],[20,[255,245,206]],[50,[255,255,255]]];
 for(let j=1;j<stops.length;j++)if(v<=stops[j][0]){
   let [prev,a]=stops[j-1],[now,b]=stops[j],t=clip((v-prev)/(now-prev));
   return 'rgb('+a.map((p,l)=>round(mix(p,b[l],t))).join(',')+')'
 }
 return paper;
}
const colors=Array.from({length:151},(_,i)=>voltageColor(i-100));
const vcolor=v=>colors[clip(round(v)+100,0,150)];
function legendV(x,y){
 mono('MEMBRANE VOLTAGE',x,y,15,grey);
 for(let k=0;k<195;k++)rect(x+k,y+11,1.2,8,vcolor(-85+k*100/195));
 mono('−85',x,y+40,16,grey);mono('0',x+165,y+40,16,grey,'center');mono('mV',x+209,y+40,16,grey);
}
function neurite(c,t,pos,baseWidth,radius){
 g.save();g.lineCap='round';g.lineJoin='round';
 for(let j=11;j<123;j++){
   const [x,y]=pos[j],[a,b]=pos[parents[j]],dw=baseWidth*(j<87?1:j<103?.68:.59);
   seg(a,b,x,y,'#02090c',dw+3.5);
 }
 for(let j=11;j<123;j++){
   const [x,y]=pos[j],[a,b]=pos[parents[j]],dw=baseWidth*(j<87?1:j<103?.68:.59),v=c.mv(t,j);
   seg(a,b,x,y,vcolor(v),dw);
   seg(a,b-dw*.19,x,y-dw*.19,'#ffffff53',max(1,dw*.23));
 }
 for(let j=11;j<123;j++){
   const [x,y]=pos[j],v=c.mv(t,j);
   if(v>-54)glow(x,y,clip(3.2*baseWidth,16,46),v>=-12?coral:v>-31?gold:mint,.57*ease((v+54)/50));
 }
 const [sx,sy]=pos[10],v=c.mv(t,10);
 glow(sx,sy,radius*2.4,v>-23?coral:blue,.35+.55*ease((v+65)/65));
 const h=g.createRadialGradient(sx-radius*.35,sy-radius*.4,0,sx,sy,radius);
 h.addColorStop(0,'#edf9ee');h.addColorStop(.3,vcolor(v+5));h.addColorStop(.82,vcolor(v));h.addColorStop(1,'#163640');
 dot(sx,sy,radius,h);circle(sx,sy,radius,'#c3f8f1cc',1.6);circle(sx,sy,radius*.78,'#dcfff734',1.2);
 g.restore();
}
function labelAt(px,py,x,y,label,col=paper,align='left'){
 const dx=align==='left'?-9:9;
 seg(px,py,x+dx,y-7,col,1.2);dot(px,py,3,col);
 g.save();g.shadowColor='#001114';g.shadowBlur=7;
 bold(label,x,y,21,col,align);g.restore();
}
function clipArea(x,y,w,h){g.save();g.beginPath();g.rect(x,y,w,h);g.clip()}
const weights=new Map(D.sites.map(([x,y,v])=>[x+y*10000,v]));
function contact(x,y,scale,amp){
 const w=scale*5,h=scale*9,xx=x-w/2,yy=y-h/2;
 if(scale<3.5){rect(xx,yy,w,h,amp?'#bfb47f':'#293b3d');return}
 const grad=g.createLinearGradient(xx,yy,xx+w,yy+h*.65);
 for(const [s,c] of [[0,'#766c54'],[.3,'#aa9774'],[.55,'#655d4a'],[.82,'#776d55'],[1,'#514f41']])grad.addColorStop(s,c);
 rect(xx,yy,w,h,grad);rect(xx+1,yy+1,w-2,h-2,'#04131b68');
 seg(xx,yy,xx+w,yy,'#c5c5a88c',1.2);seg(xx,yy,xx,yy+h,'#cec39881');
 if(amp)rect(xx,yy,w,h,'#f8df9d40');
}
function micro(u){
 const c=cell[3214],t=round(lerp(u,0,0,1.75,0,4.45,50,8.7,233,9.5,271));
 heading(0,'One of 1,000 targets',time(t),'GROUP 01    /    CELL 3,214');
 const z=ease((u-2.8)/4.6),s=10.7*Math.pow(.121,z),cx=3318+201*z,cy=463-113*z;
 const X=x=>523+(x-cx)*s,Y=y=>408+(y-cy)*s;
 const pos=c.pos.map(([x,y])=>[X(x),Y(y)]);
 clipArea(48,155,941,497);rect(48,155,941,497,'#0b2228');
 for(let a=max(5,5+floor((cx-483/s)/10)*10);a<=min(3845,cx+484/s);a+=10)for(let b=max(5,5+floor((cy-266/s)/10)*10);b<cy+267/s;b+=10){
    const k=weights.get(a+10000*b);
    contact(X(a),Y(b),s,k);
    if(k&&t>0&&(t<=20||t>30&&t<=50)){
      const color=(t<=20)===(k>0)?gold:blue;
      g.save();g.globalAlpha=.88*clip(abs(k)/580);rect(X(a)-2.5*s,Y(b)-4.5*s,s*5,s*9,color);g.restore();
      glow(X(a),Y(b),s*8,color,.87*clip(abs(k)/500));
    }
 }
 if(z>.3)rect(48,155,941,497,'rgba(1,16,22,'+(.62*ease((z-.3)/.7))+')');
 neurite(c,t,pos,max(s,5.4),8*s);
 if(z<.38){
   g.save();g.globalAlpha=clip(1-z*3.2);
   const [a,b]=pos[10];labelAt(a,b-7*s,a-50,b-11*s,'Soma',paper,'right');
   const x=X(3325),y=Y(455);
   stroke(x-2.5*s,y-4.5*s,5*s,9*s,gold,2.3);
   labelAt(x+2.5*s,y-4*s,x+5.7*s,y-9.8*s,'Selected contact',gold);
   const y0=Y(475)+5*s;seg(x,y0,x+10*s,y0,paper,2);
   for(const m of [x,x+10*s])seg(m,y0-5,m,y0+5,paper,2);
   mono('10 µm',x+5*s,y0-10,19,paper,'center');
   g.restore();
 }
 if(z>.88){
  g.save();g.globalAlpha=ease((z-.88)/.12);
  labelAt(...pos[86],pos[86][0]+22,pos[86][1]+80,'Main tip',paper,'right');
  labelAt(...pos[102],pos[102][0]+45,pos[102][1]+14,'Side A',paper);
  labelAt(...pos[122],pos[122][0]-58,pos[122][1]+32,'Side B',paper,'right');
  ruler(73,624,50*s,'50 µm');
  g.restore()
 }
 g.restore();stroke(48,155,941,497,line,1.5);
 for(let [a,b] of [[48,155],[989,155],[48,652],[989,652]])cross(a,b);
 mono('PLANAR ARRAY',1029,191,18,mint);
 for(const [j,[name,v]] of [['Electrode pitch','10 µm'],['Opening','5 × 9 µm'],['Axon length','500 µm']].entries()){
  const y=240+58*j;text(name,1029,y,22,grey);bold(v,1392,y,25,paper,'right');seg(1029,y+17,1392,y+17,line)
 }
 mono('DRIVE AT SELECTED SITE',1029,428,17,grey);
 const x=1031,y=491;
 seg(x,y,x+356,y,line,1.4);
 g.beginPath();g.moveTo(x,y);for(const [a,b] of [[0,36],[118,36],[118,0],[177,0],[177,-36],[295,-36],[295,0],[355,0]])g.lineTo(x+a,y+b);
 g.strokeStyle=gold;g.lineWidth=3;g.stroke();
 if(t<=60){seg(x+t*5.9,y-42,x+t*5.9,y+42,paper,2);dot(x+t*5.9,y+(t>0&&t<=20?36:t>30&&t<=50?-36:0),5,paper)}
 mono('0',x,y+64,16);mono('0.50 ms',x+295,y+64,16,grey,'center');
 legendV(1029,600);
 if(u<4.46)foot('A calibrated electrode sits beneath this neuron’s axon.','The two pulse phases and the gap last 0.5 ms. Other cells are hidden here so you can follow one target.');
 else foot('The voltage change travels along the axon and into its branches.','Cell 3,214 crosses 0 mV at the soma at 0.67 ms and at the main tip at 1.86 ms.');
}
const mapW=650,mapH=355,xx=new Float64Array(N),yy=new Float64Array(N);
function backdrop(){
 const base=surface(mapW,mapH);
 rect(0,0,mapW,mapH,'#0c242b',base);
 for(let j=0;j<N;j++){
  xx[j]=xy[2*j]/38500*mapW;
  yy[j]=xy[2*j+1]/21000*mapH;
  dot(xx[j],yy[j],.8,'#406169',base)
 }
 for(let j=0;j<N;j++)if(wanted[j])circle(xx[j],yy[j],1.75,'#93cfbeaa',1,base);
 return base.canvas;
}
const base=backdrop();
const fired=timings.map(a=>Array.from({length:N},(_,i)=>i).filter(i=>a[i]).sort((a,b)=>wanted[b]-wanted[a]));
function comparePanel(x,t,mode,title){
 const y=223;
 bold(title,x,192,30);
 mono('GROUP 01',x+mapW,192,18,grey,'right');
 g.save();g.translate(x,y);clipArea(0,0,mapW,mapH);
 g.drawImage(base,0,0);let hits=0,miss=0;
 for(const i of fired[mode]){
   const age=t-timings[mode][i];if(age<0)continue;
   const hot=max(0,1-age/48),ok=wanted[i],color=ok?mint:coral;
   if(ok)hits++;else miss++;
   const a=xx[i],b=yy[i];
   if(hot>.03)glow(a,b,(ok?9:16)*(.62+hot*.52),color,.77*hot);
   if(ok)dot(a,b,1.78+.8*hot,hot>.73?paper:mint);
   else{
      const r=(mode===2?2.5:3.9)+hot*1.7;
      g.beginPath();g.moveTo(a-r,b);g.lineTo(a,b-r);g.lineTo(a+r,b);g.lineTo(a,b+r);g.closePath();
      g.fillStyle=coral;g.fill();g.strokeStyle='#301d16';g.lineWidth=.7;g.stroke();
      if(hot>.08&&mode!==2)circle(a,b,3+8*(1-hot),'rgba(255,171,124,'+hot+')',1.6);
   }
 }
 g.restore();g.restore();
 stroke(x,y,mapW,mapH,'#41636a',1.2);
 for(const [a,b] of [[x,y],[x+mapW,y],[x,y+mapH],[x+mapW,y+mapH]])cross(a,b);
 dot(x+6,611,5,mint);
 mono('TARGET HITS',x+22,618,18,grey);
 bold(fmt(hits),x+228,625,39,mint,'right');
 mono('/ 1,000',x+240,620,18,grey);
 g.save();g.translate(x+350,612);g.rotate(Math.PI/4);rect(-5,-5,10,10,coral);g.restore();
 mono('UNINTENDED',x+367,618,18,grey);bold(fmt(miss),x+mapW,625,39,coral,'right');
}
function compare(u,strong=false){
 const t=round(strong?lerp(u,0,0,1.7,200,3.7,380,7.4,610,9,1500):lerp(u,0,0,2.3,166,4,221,6.1,408,9.8,604,11.5,1500));
 heading(strong?4:1,strong?'What if the connections get stronger?':'What changes when synapses switch on?',time(t),'10,000 CELLS   /   SAME INPUTS');
 comparePanel(48,t,strong?1:0,strong?'Reference strength':'Synapses off');
 comparePanel(742,t,strong?2:1,strong?'Twice the strength':'Synapses on');
 rect(48,655,1344,4,line);
 rect(48,655,1344*t/1500,4,mint);
 dot(48+1344*t/1500,657,5,mint);
 if(strong){
  if(u<4.8)foot('We doubled both excitatory and inhibitory synaptic weights.','The electrode pattern, cell positions and response test stay the same.');
  else foot('The target count stays high as unintended responses spread.','By 15 ms, the count rises from 122 to 2,475. This is a sensitivity test in one simulated group.');
 }else if(u<4.6)foot('Each ring marks a target. It fills when the full response arrives.','A full response needs the soma plus a shaft signal followed by the main axon tip. Marks accumulate.');
 else if(u<8.9)foot('Watch for orange diamonds after the first wave of responses.','Both sides receive the same calibrated currents. Only the right side has synaptic connections.');
 else foot('Both trials hit 992 targets. The network recruits 113 more cells.','By 15 ms, 9 unrequested cells meet the full criterion with synapses off and 122 with them on.');
}
function chart(c,t,lo,hi){
 const x=934,y=256,w=450,h=240;
 const X=step=>x+w*(step-lo)/(hi-lo);
 const Y=v=>y+h*(20-v)/110;
 mono('MEMBRANE VOLTAGE  /  mV',x-48,190,18,grey);
 for(let [name,col,xx] of [['Soma',mint,886],['Main tip',gold,1018],['Soma, links off',lilac,1169]]){
   seg(xx,219,xx+20,219,col,4);
   text(name,xx+28,226,20,col);
 }
 rect(x,y,w,h,'#0b222a');
 for(let k of [20,0,-40,-80]){
    seg(x,Y(k),x+w,Y(k),k===0?'#d8e3d9':'#294449',k===0?1.4:1);
    mono(String(k).replace('-','−'),x-11,Y(k)+6,17,k===0?paper:grey,'right')
 }
 for(let s=lo;s<=hi;s+=100){
   seg(X(s),y,X(s),y+h,line,1);
   mono((s/100).toFixed(0),X(s),y+h+25,17,grey,'center');
 }
 mono('ms',x+w-24,y+h+25,16,grey,'right');
 const paths=[[s=>c.off[s]/100,lilac],[s=>c.mv(s,10),mint],[s=>c.mv(s,86),gold]];
 clipArea(x-4,y-4,w+8,h+8);
 for(const [fn,col] of paths){
   g.beginPath();for(let s=lo;s<=min(t,hi);s++)g.lineTo(X(s),Y(fn(s)));
   g.lineWidth=col===lilac?2.4:3.2;g.strokeStyle=col;
   if(col===lilac)g.setLineDash([7,4]);g.stroke();g.setLineDash([]);
 }
 seg(X(t),y,X(t),y+h,'#e8edd78c',1.25);
 for(const [fn,col] of paths)dot(X(t),Y(fn(t)),4.6,col);
 g.restore();
 for(const [idx,lab,k,x1,col] of [[10,'SOMA',0,886,mint],[86,'MAIN TIP',2,1151,gold]]){
   const stamp=c.times[k],found=stamp>0&&t>=stamp;
   mono(lab,x1,565,18,col);
   bold(c.mv(t,idx).toFixed(1).replace('-','−')+' mV',x1,604,31,paper);
   mono(found?'0 mV at '+time(stamp):'Below 0 mV',x1,637,17,found?col:grey);
 }
}
function closeup(u,second){
 const k=second?1432:6380,c=cell[k],t=round(second?lerp(u,0,200,2,366,6.8,594,8.5,700):lerp(u,0,100,3.1,299,8,520,10.5,600));
 heading(second?3:2,second?'What the soma detector missed':'Inside an unintended response',time(t),'UNREQUESTED CELL  /  '+fmt(k));
 const x0=48,y0=155,w=789,h=497,s=1.25,[xx,yy]=c.pos[10];
 const pos=c.pos.map(([x,y])=>[129+(x-xx)*s,401+(y-yy)*s]);
 rect(x0,y0,w,h,'#0a2027');grid(x0,y0,w,h,44,'#112d34');stroke(x0,y0,w,h,line);
 mono('SYNAPSES ON',69,191,17,mint);

 neurite(c,t,pos,6.2,15);
 for(const [idx,lab,n,dx,dy,a] of [[10,'Soma',0,0,-69,'center'],[44,'Shaft',1,10,second?78:-63,'center'],[86,'Main tip',2,-8,second?-65:74,'center'],[102,'Side A',3,-74,second?-19:15,'right'],[122,'Side B',4,66,second?-20:-12,'left']]){
   const [x,y]=pos[idx],tt=c.times[n],hot=tt>0&&t>=tt;
   const x2=x+dx,y2=y+dy,col=hot?gold:grey;
   const end=a==='center'?x2:x2+(a==='left'?-11:11);
   seg(x,y,end,y2+(a==='center'?(dy<0?31:-21):-6),'#80a2a5',1.1);
   circle(x,y,idx===10?21:8,col,1.5);
   if(hot&&t-tt<32){circle(x,y,10+26*(t-tt)/32,'rgba(255,222,151,'+(1-(t-tt)/32)+')',1.5)}
   bold(lab,x2,y2,21,hot?paper:grey,a);
   if(hot)mono(time(tt),x2,y2+23,17,gold,a);
 }
 ruler(76,620,62.5,'50 µm');
 mono('Widths enlarged',811,630,16,grey,'right');
 chart(c,t,second?200:100,second?700:600);
 if(second){
   if(u<3.7)foot('Cell 1,432 was also outside the target group.','The soma trace approaches the 0 mV line. Watch all three axon tips as the signal travels.');
   else foot('The soma peaks at −1.49 mV, yet every axon tip crosses zero.','A soma-only readout misses this event. The strict rule flags it as an unintended response.');
 }else{
   if(u<4.05)foot('Cell 6,380 stays below threshold with synapses off.','The dashed trace shows the same soma without connections. The drawing shows the connected cell.');
   else if(u<8.05)foot('The soma crosses zero at 3.47 ms. The main tip follows at 4.81 ms.','The shaft marker uses −20 mV. The soma and all three tips use 0 mV.');
   else foot('The soma and main axon both responded without a request.','This cell counts as one unintended response. Each label shows its first crossing time.');
 }
}
const coverBg=surface(823,449);
rect(0,0,823,449,'#0b2228',coverBg);
for(let i=0;i<N;i++)dot(xx[i]*823/mapW,yy[i]*449/mapH,.98,'#35535b',coverBg);
function finish(u){
 const num=clip(1+floor((u-.2)/.42),1,10),strict=u>=7.9;
 heading(5,'How many passed every group test?',String(num)+' / 10','GROUPS SCORED');
 rect(48,155,823,449,'#09232a');g.drawImage(coverBg.canvas,48,155);
 const counts=[0,0,0,0];
 for(let layer=0;layer<2;layer++)for(let i=0;i<N;i++){
    const k=states[4*i],hit=states[4*i+1],pass=states[4*i+(strict?3:2)];
    if(k>num||(pass?0:1)!==layer)continue;
    const x=48+xx[i]*823/mapW,y=155+yy[i]*449/mapH;
    const recent=clip(1-(u-.2-.42*(k-1))/.48);
    counts[0]++;counts[1]+=hit;counts[2]+=hit-pass;counts[3]+=pass;
    const color=pass?mint:hit?coral:lilac;
    if(recent>.01)glow(x,y,7,color,recent*.5);
    dot(x,y,(pass?1.34:2.46)+recent*.96,color);
    if(strict&&states[4*i+2]&&!pass&&u<8.65)glow(x,y,9,coral,1-(u-7.9)/.75);
 }
 stroke(48,155,823,449,'#3a585c');
 for(const [x,col,lab] of [[55,mint,'Passed'],[236,coral,'Hit and also off cue'],[553,lilac,'Missed own group']]){
    dot(x,639,5.5,col);text(lab,x+15,646,21,grey);
 }
 mono(strict?'STRICT BRANCH TEST':'SOMA + MAIN AXON',919,187,20,mint);
 mono('15 ms PER GROUP',919,218,16,grey);
 for(const [j,[lab,val,color]] of [['Requested cells',counts[0],paper],['Hit on cue',counts[1],paper],['Also responded off cue',counts[2],coral]].entries()){
   const y=277+j*65;
   text(lab,919,y,22,grey);bold(fmt(val),1392,y,32,color,'right');seg(919,y+19,1392,y+19,line)
 }
 mono('PASSED BOTH CONDITIONS',919,477,18,grey);
 text(num<10?fmt(counts[3]):(counts[3]/100).toFixed(2)+'%',915,568,94,mint,'Title');
 bold(fmt(counts[3])+' of '+fmt(counts[0])+' cells',919,620,28,paper);
 if(u<4.25)foot('Each group asks a different 1,000 cells to respond.','The map reveals final scores by assigned group. Every cell has nine other trials to stay quiet.');
 else if(u<7.9)foot('Of 9,886 hits, 1,043 also responded in another group.','That leaves 8,843 cells that responded only in their own group by the soma and main axon test.');
 else if(u<10.6)foot('The strict test flags even one unintended soma or tip event.','It requires the soma, main axon and both branches on cue. Now 8,244 cells pass.');
 else foot('Passing a group test does not establish independent control.','Cells in the same group always share a command. These results come from one simulated culture.');
}
function draw(t){
 t=clip(t,0,duration);let k=start.slice(1).findIndex(v=>t<v);if(k<0)k=5;
 const u=t-start[k];g.save();g.lineJoin='round';g.lineCap='round';
 if(!k)micro(u);
 if(k===1)compare(u);
 if(k===2||k===3)closeup(u,k===3);
 if(k===4)compare(u,true);
 if(k===5)finish(u);
 g.restore();
 for(let i=0;i<6;i++){
   const sz=218.5,x=48+i*225;
   rect(x,795,sz,3,'#284147');
   rect(x,795,sz*clip((t-start[i])/(start[i+1]-start[i])),3,i===k?mint:'#5fab9b');
 }
 if(t>0&&t<duration){const a=1-clip(min(k?u:1,k<5?start[k+1]-t:1)/.14);if(a>0)rect(0,65,W,723,'rgba(8,23,28,'+a+')')}
 return k;
}
window.paint=draw;
const $=id=>document.getElementById(id);
const chapters=Array.from(document.querySelectorAll('nav button'));
let pos=0,then=0,running=false,frame=0;
function update(){
 const k=draw(pos);$('time').value=pos;
 $('clock').textContent=floor(pos/60)+':'+String(floor(pos%60)).padStart(2,'0')+' / 1:09';
 chapters.forEach((a,i)=>a.setAttribute('aria-current',String(i===k)));
 $('play').textContent=running?'Pause':pos>=duration?'Replay':'Play';
}
function tick(now){
 if(!running)return;
 pos=min(duration,pos+(now-then)*Number($('rate').value)/1000);then=now;
 if(pos>=duration)running=false;
 update();if(running)frame=requestAnimationFrame(tick);
}
function toggle(){
 if(pos>=duration)pos=0;
 running=!running;cancelAnimationFrame(frame);
 if(running){then=performance.now();frame=requestAnimationFrame(tick)}
 update()
}
canvas.onclick=$('play').onclick=toggle;
$('time').oninput=()=>{const seek=Number($("time").value);if(running)toggle();pos=seek;update()};
chapters.forEach((a,i)=>a.onclick=()=>{pos=start[i]+.18;then=performance.now();if(!running)toggle();else update()});
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else $('stage').requestFullscreen()};
if(!document.fullscreenEnabled)$('full').hidden=true;
document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'Exit':'Full screen'});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)toggle()});
document.addEventListener('keydown',e=>{
 if(['BUTTON','SELECT','INPUT'].includes(e.target.tagName))return;
 if(e.code==='Space'){e.preventDefault();toggle()}
 else if(e.code==='ArrowRight'||e.code==='ArrowLeft'){e.preventDefault();pos=clip(pos+(e.code==='ArrowRight'?1:-1)*(e.shiftKey?1:.05),0,duration);update()}
});
window.ready=Promise.all(['400 20px Lab','700 20px Lab','400 20px Mono','400 20px Title'].map(f=>document.fonts.load(f))).then(()=>{update();return true});

await window.ready;
}
run().catch(error=>{
 console.error(error);
 document.querySelector('header').textContent='Unable to load the replay. Reload to try again.';
});
