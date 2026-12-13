export function playback(D,{numbers,unpack,when,evaluate}){
const W=1440,H=810, N=10000, start=[0,12,26,38,50,60],duration=start.at(-1);
const canvas=document.querySelector('canvas'), g=canvas.getContext('2d',{alpha:false});
const paper='#f6f3e6',mint='#69f1c5',coral='#ff8462',blue='#78cfff',gold='#f4c373',lilac='#ccacff',grey='#afc5c8',quiet='#7e9ea3',line='#2c484f',bg='#08171c';
const min=Math.min,max=Math.max,floor=Math.floor,round=Math.round,abs=Math.abs;
const clip=(x,a=0,b=1)=>min(b,max(a,x)), mix=(a,b,t)=>a+(b-a)*t;
const ease=u=>{let t=clip(u);return t*t*(3-2*t)};
const lerp=(t,...pairs)=>{for(let i=2;i<pairs.length;i+=2)if(t<pairs[i])return mix(pairs[i-1],pairs[i+1],clip((t-pairs[i-2])/(pairs[i]-pairs[i-2])));return pairs.at(-1)};
const fmt=n=>Number(n).toLocaleString('en-US');
const time=t=>(t/100).toFixed(2)+' ms';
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
const $=id=>document.getElementById(id);
const runs=D.records.map(unpack),xy=numbers(D.xy),traces=D.trace.map(s=>numbers(s,Int16Array)),wave=numbers(D.drive,Int32Array);
const px=i=>xy[2*i]/38500,py=i=>xy[2*i+1]/21000;
const name=['Original currents','Optimized currents'],arms=['before','fit'];
const stats=(a,r=0,span='1-40')=>D.summary[arms[a]+(r?'_strict':'_full')][span];
const scores=[0,1].map(r=>[0,1].map(a=>evaluate(runs,a,r)));
const pct=(n,d=N)=>(100*n/d).toFixed(2)+'%';
const meanCharge=[0,1].map(a=>D.groups.reduce((v,u)=>v+u[a].abs_nC,0)/runs.length);
const cost=(100*(meanCharge[1]/meanCharge[0]-1)).toFixed(1);
const siteMax=[0,1].map(a=>max(...D.groups.map(u=>u[a].peak_phase_nC)));
const largestOff=max(...scores[0].flatMap(u=>u.series.map(r=>r.off)));
let probe=false,selected=0,rule=0,focus=6379;
const rounds=[0,1,2,3,4],chapter=['NETWORK REPLAY','VOLTAGE TRACE','NEW COMMANDS','CUMULATIVE SCORE','DISTANCE TO 100%'];
function heading(k,title,clock,detail){
 rect(0,0,W,H,bg);rect(0,0,W,5,mint);
 mono('CRYSTAL PALACE   /   SIMULATION LABORATORY',48,44,18,mint);
 mono('0'+(k+1)+'  /  05     '+chapter[k],W-48,44,18,grey,'right');
 seg(48,62,W-48,62,line);
 text(title,46,121,47,paper,'Title','left',400,1030);
 mono(detail,1392,93,17,grey,'right');mono(clock,1392,127,30,mint,'right');
}
function foot(a,b){
 seg(48,684,W-48,684,line);
 bold(a,48,730,30,paper,'left',1344);
 text(b,48,770,23,grey,'Lab','left',400,1344);
}
function path(points,col,width=2,c=g){
 if(!points.length)return;
 c.beginPath();c.moveTo(...points[0]);for(let j=1;j<points.length;j++)c.lineTo(...points[j]);
 c.strokeStyle=col;c.lineWidth=width;c.stroke();
}
function badge(s,x,y,col,w=160){
 rect(x,y,w,33,col+'18');mono(s,x+w/2,y+23,17,col,'center');
}
const mw=654,mh=357,mY=213;
let sheet,layout=-1;
function backdrop(index){
 if(layout===index)return;
 layout=index;
 const c=surface(mw*2,mh*2);c.scale(2,2);
 rect(0,0,mw,mh,'#050f15',c);
 for(let j=0;j<mw;j+=85)seg(j,0,j,mh,'#10272f',.9,c);
 for(let j=0;j<mh;j+=85)seg(0,j,mw,j,'#10272f',.9,c);
 for(let i=0;i<N;i++){
  const x=px(i)*mw,y=py(i)*mh;
  if(runs[index].want[i])circle(x,y,2,blue,1.1,c);
  else dot(x,y,.79,'#365058',c);
 }
 sheet=c.canvas;
}
function mapFrame(u,index=0,strict=0,cell=null){
 const t=round(lerp(u,0,0,.8,49,3.9,220,8.3,625,10.3,1500,12,1500));
 const r=runs[index];
 heading(0,strict?'Did any soma or tip respond off cue?':'Can we stop the extra responses?',time(t),'PATTERN '+String(index+1).padStart(2,'0')+'   /   40');
 backdrop(index);
 for(let a=0;a<2;a++){
  const x=48+a*690,y=mY;
  bold(name[a],x,188,30,a?mint:paper);
  mono('SYNAPSES ON',x+mw,186,17,grey,'right');
  g.drawImage(sheet,x,y,mw,mh);stroke(x,y,mw,mh,line,2);
  g.save();g.beginPath();g.rect(x,y,mw,mh);g.clip();
  let hit=0,extra=0;
  const off=[];
  for(const i of r.ids){
   const at=when(r,i,a,strict),dx=x+px(i)*mw,dy=y+py(i)*mh;
   if(!at||at>t){
    if(r.want[i]&&t===1500)circle(dx,dy,5,gold,2);
    continue;
   }
   if(!r.want[i]){off.push([dx,dy,t-at]);continue}
   hit++;
   if(t-at<48)glow(dx,dy,10,mint,.6*(1-(t-at)/48));
   dot(dx,dy,2.18,mint);
  }
  for(const [dx,dy,age] of off){
   extra++;glow(dx,dy,10,coral,.6);
   if(age<65)circle(dx,dy,4+age*.14,'rgba(255,151,114,'+clip(1-age/65)+')',1.6);
   dot(dx,dy,3.55,coral);circle(dx,dy,3.95,'#341d1b',.8);
  }
  if(cell!==null){
   const x0=x+px(cell)*mw,y0=y+py(cell)*mh;
   circle(x0,y0,9,paper,1.8);circle(x0,y0,14,paper,.8);
   seg(x0-20,y0,x0-11,y0,paper,1.5);seg(x0+11,y0,x0+20,y0,paper,1.5);
  }
  g.restore();
  dot(x+5,606,5,mint);bold(fmt(hit)+' / 1,000',x+20,616,31,mint);
  mono('ON CUE',x+20,648,17,grey);
  dot(x+323,606,5,coral);bold(fmt(extra),x+339,616,31,coral);
  mono('OFF CUE',x+339,648,17,grey);
  if(t===1500){circle(x+520,606,5,gold,1.8);bold(fmt(1000-hit),x+535,616,31,gold);mono('MISSED',x+535,648,17,grey)}
 }
 if(cell!==null){
  const state=a=>{
   const f=when(r,cell,a,strict);
   return f&&f<=t?'response at '+time(f):'no response yet';
  };
  foot('Cell '+fmt(cell+1)+'   /   '+(r.want[cell]?'Requested':'Asked to stay quiet')+'   /   '+(strict?'Strict tip rule':'Soma + main axon'),
       'Original  ·  '+state(0)+'            Optimized  ·  '+state(1)+'            The rings locate this cell on both maps.');
 }else if(u<3.8)foot('Same 10,000 neurons. Same 1,000 targets. One million connections.',
   'Blue rings mark requested cells. Green marks a full response on cue. Orange marks a full response off cue.');
 else if(u<8.6)foot('A second wave reaches cells that were asked to stay quiet.',
   'Both maps accumulate responses from the simulation. The optimizer uses the first replay to change the currents.');
 else{
  const b=scores[0][0].series[0],f=scores[0][1].series[0];
  foot('Pattern 1 went from '+b.off+' unintended full responses to '+f.off+'.',
       'Targets reached   '+b.ok+' → '+f.ok+' of 1,000.   Yellow rings mark misses at 15 ms.   Each map spans 3.85 × 2.10 mm.');
 }
}
function traceFrame(u){
 const t=round(lerp(u,0,0,1.4,220,5.8,550,9.8,1500,12.1,3000,14,3000));
 const x=142,w=1200,xx=j=>x+w*(j<=700?.62*j/700:.62+.38*(j-700)/2300);
 const ys=v=>300-v*1.58,ya=v=>576-v*335;
 heading(1,'What happened to neuron 6,380?',time(t),'PATTERN 01    /    OFF CUE');
 mono('SOMA VOLTAGE   /   mV',48,177,19,grey);
 seg(595,169,631,169,coral,4);text('Original',646,177,22,paper);
 seg(822,169,858,169,mint,4);text('Optimized',875,177,22,paper);
 mono('30 ms CHECK',1392,177,17,grey,'right');
 for(const [top,bot] of [[205,468],[492,624]]){
  rect(x,top,w,bot-top,'#0b1f26');rect(xx(1500),top,xx(3000)-xx(1500),bot-top,'#182832');
  for(const q of [0,100,200,300,400,500,600,700,1500,2250,3000])seg(xx(q),top,xx(q),bot,line,1);
  seg(xx(700),top,xx(700),bot,quiet,1.5);
  seg(xx(1500),top,xx(1500),bot,gold,1.7);
 }
 for(const v of [40,0,-40,-80]){
  seg(x,ys(v),x+w,ys(v),v===0?quiet:line,1);mono(String(v),120,ys(v)+6,18,grey,'right');
 }
 for(const v of [-.1,0,.2]){
  seg(x,ya(v),x+w,ya(v),v===0?quiet:line,1);mono(v.toFixed(1),120,ya(v)+6,17,grey,'right');
 }
 for(const j of [0,100,200,300,400,500,600,700,1500,2250,3000])mono(String(j/100),xx(j),655,18,j===1500?gold:grey,'center');
 mono('ms',1390,655,17,grey,'right');
 mono('FOLLOW-UP CURRENT   /   µA',1333,517,17,blue,"right");
 mono('15 ms cutoff',xx(1500)+11,229,16,gold);
 mono('Extended replay',xx(1500)+11,257,16,grey);
 g.save();g.beginPath();g.rect(x,205,w,263);g.clip();
 for(const a of [0,1]){
  const pts=[],col=a?mint:coral;
  for(let j=0;j<=t;j++)pts.push([xx(j),ys(traces[a][3*j]/100)]);
  path(pts,col,3.3);dot(xx(t),ys(traces[a][3*t]/100),5,col);
 }
 g.restore();
 const drive=j=>(wave[j]||0)/1e5;
 const pts=[];for(let j=0;j<=t;j++)pts.push([xx(j),ya(drive(j))]);
 path(pts,blue,2.9);dot(xx(t),ya(drive(t)),4.5,blue);
 seg(xx(t),203,xx(t),625,'#f6f3e68c',1);
 if(t>=347){
  circle(xx(347),ys(traces[0][3*347]/100),6,paper,1.6);
  badge('3.47 ms',xx(347)-143,235,coral,116);
 }
 if(u<3.6)foot('The first pulse ends at 0.50 ms. The correction starts at 2.20 ms.',
   'The lower trace shows the second waveform at the calibrated contact. The time axis compresses after 7 ms.');
 else if(u<9.8)foot('The original soma crossed 0 mV at 3.47 ms. The fitted trace stayed below.',
   'The main axon tip followed at 4.81 ms in the original run. Both traces use the same cell and connected network.');
 else{
  const ext=D.extended.filter(a=>a.pattern===1&&a.arm==='fit')[0];
  foot('Did responses come back after the correction ended?',
       'Pattern 1 only   /   '+ext.new_full+' new full responses and '+ext.added_somas+' additional soma crossings between 15 and 30 ms in the fitted run.');
 }
}
function groupFrame(u){
 const upto=clip(1+floor((u-.45)*3.23),1,30),current=9+upto;
 heading(2,'What changed on the 30 new patterns?',String(upto).padStart(2,'0')+' / 30','NEW PATTERNS');
 mono('UNINTENDED FULL RESPONSES   /   PER PATTERN',48,181,18,grey);
 rect(829,164,17,17,coral);text('Original',857,181,22);rect(1057,164,17,17,mint);text('Optimized',1085,181,22);
 const scale=Math.ceil(largestOff/50)*50,x=110,y=473,w=1260,h=247;
 for(let k=0;k<=scale;k+=50){
  const b=y-k/scale*h;
  seg(x,b,x+w,b,line);mono(String(k),x-16,b+6,17,grey,'right');
 }
 const metric=scores[0].map(a=>a.series);
 for(let j=0;j<30;j++){
  const p=x+j*42;
  if(j===upto-1)rect(p,202,42,271,'#bdf8e312');
  if(j%10===0)seg(p,203,p,y,quiet,1);
  if(j<upto)for(const a of [0,1]){
   const n=metric[a][j+10].off,L=n/scale*h;
   rect(p+6+16*a,y-L,14,L,a?mint:coral);
  }
  if(j%2===0||j===29)mono(String(j+11),p+21,499,16,j<upto?paper:quiet,'center');
 }
 for(let j=0;j<3;j++)mono('ROUND '+(j+2),x+210+420*j,531,17,quiet,'center');
 for(let a=0;a<2;a++){
  const k=metric[a],hit=k[current].hits-k[9].hits,extra=k[current].extras-k[9].extras;
  const left=48+a*686;
  rect(left,556,657,100,'#0e232a');rect(left,556,4,100,a?mint:coral);
  mono(name[a].toUpperCase(),left+20,586,17,grey);
  bold(fmt(hit)+' / '+fmt(1000*upto)+' on cue',left+20,633,30,paper,'left',376);
  bold(fmt(extra)+' off cue',left+630,633,30,a?mint:coral,'right',238);
 }
 const b=stats(0,0,'11-40'),f=stats(1,0,'11-40');
 if(u<5)foot('Every new pattern requests a different set of 1,000 neurons.',
   'The bars show errors among 9,000 other cells. Each pair of bars uses the same targets and the same connections.');
 else if(u<9.6)foot('The optimizer fits each pattern using its own network replay.',
   'The results measure how well those fitted commands work in this network. Performance on unseen commands is unknown.');
 else foot('The 30 new patterns produced '+fmt(b.extras)+' off-cue responses before fitting and '+fmt(f.extras)+' after.',
   'The next test combines all 40 patterns. A single error now disqualifies a neuron for the entire sequence.');
}
const maskKey=[mint,gold,coral,lilac];
let cumulativeCache,previous=-1;
function coverage(u){
 const j=clip(floor((u-.55)*4.25),0,39),a=scores[0][0].series[j],b=scores[0][1].series[j];
 heading(3,'Which cells followed every command?',String(j+1).padStart(2,'0')+' / 40','PATTERNS SCORED');
 const x=48,y=186,w=821,h=448;
 mono('OPTIMIZED CURRENTS   /   CELL OUTCOMES SO FAR',x,163,17,grey);
 if(previous!==j){
  previous=j;const c=surface(w*2,h*2);c.scale(2,2);rect(0,0,w,h,'#041117',c);
  for(const bad of [false,true]){
   c.beginPath();
   for(let i=0;i<N;i++)if(Boolean(b.mask[i])===bad){
    const p=px(i)*w,q=py(i)*h;
    if(!bad){c.moveTo(p+1.45,q);c.arc(p,q,1.45,0,Math.PI*2)}
    else dot(p,q,2.9,maskKey[b.mask[i]],c);
   }
   if(!bad){c.fillStyle='#4eae99';c.fill()}
  }
  cumulativeCache=c.canvas;
 }
 g.drawImage(cumulativeCache,x,y,w,h);stroke(x,y,w,h,line,1.5);
 for(const [i,label] of ['All correct','Missed','Off cue','Both errors'].entries()){
  const left=x+[0,211,388,577][i];dot(left+6,658,5,maskKey[i]);text(label,left+20,665,21,grey);
 }
 const xx=917;
 mono('NO ERRORS   /   10,000 NEURONS',xx,192,18,grey);
 bold(pct(b.passes),xx-3,277,78,mint);
 text(fmt(b.passes)+' with optimized currents',xx,315,24,paper);
 text(fmt(a.passes)+' with original currents',xx,354,24,coral);
 const top=405,hh=183,ww=400;
 const low=floor(stats(0).passes/1000)*1000;
 for(let v=low;v<=N;v+=1000){
  const p=top+(N-v)/(N-low)*hh;seg(xx,p,xx+ww,p,line);
  mono(pct(v).replace('.00',''),1392,p+5,16,grey,'right');
 }
 for(const arm of [0,1]){
  const pts=[[xx,top]];
  for(let m=0;m<=j;m++)pts.push([xx+ww*(m+1)/40,top+(N-scores[0][arm].series[m].passes)/(N-low)*hh]);
  path(pts,arm?mint:coral,3.4);dot(...pts.at(-1),5,arm?mint:coral);
 }
 for(const i of rounds)mono(String(i*10),xx+ww*i/4,616,16,grey,'center');
 mono('PATTERNS CHECKED',xx+ww/2,655,17,quiet,'center');
 if(u<5.0)foot('A neuron drops out on its first miss or unintended response.',
   'Scores accumulate across trials. Each simulated trial starts from rest. Green means every instruction so far was correct.');
 else if(u<9.7)foot('Four rounds give each cell four chances to fire and 36 to stay quiet.',
   'Every pair receives opposite instructions in both directions. No two cells have the same list of commands.');
 else foot(fmt(b.passes)+' of 10,000 cells passed every command after optimization.',
   fmt(N-b.passes)+' cells made at least one error. A full response requires a soma signal and an ordered main axon response.');
}
function finish(u){
 const b=stats(0),f=stats(1),s=stats(1,1);
 heading(4,'How close did we get to 100%?',fmt(N-f.passes)+' cells short','SOMA + MAIN AXON');
 const left=48,w=1344,barY=[258,398,538];
 const fields=[
  ['Target responses',stats(0).hits,f.hits,40000,'correct requests'],
  ['Flawless cells',b.passes,f.passes,N,'all 40 commands'],
  ['Flawless cells under the strict rule',stats(0,1).passes,s.passes,N,'including side tips']
 ];
 for(const [i,[title,old,n,d,note]] of fields.entries()){
  const y=barY[i],len=old/d*w,full=n/d*w,k=ease((u-.45*i)/1.75);
  bold(title,left,y-35,30,paper);
  mono(fmt(n)+' / '+fmt(d),1095,y-35,22,grey,'right');
  bold(pct(n,d),1392,y-34,43,i===2?blue:mint,'right');
  rect(left,y,w,23,'#472e28');rect(left,y,len,23,'#567782');rect(left+len,y,(full-len)*k,23,i===2?blue:mint);
  seg(left+len,y-5,left+len,y+28,paper,2);seg(left+w,y-5,left+w,y+28,coral,2);
  mono('Original '+pct(old,d),left,y+54,18,grey);
  mono('Optimized '+pct(n,d)+'   /   '+note,left+w,y+54,18,i===2?blue:mint,'right');
 }
 const c=f.exact_patterns;
 text(fmt(f.missed_cells)+' cells missed a target. '+fmt(f.extra_cells)+' responded off cue. '+fmt(f.both)+' did both.',48,656,24,paper);
 if(u<4.6)foot('The fitted currents used '+cost+'% more absolute charge on average.',
   'This comparison includes the extra waveform. The strict rule rejects any unrequested soma or tip signal.');
 else foot(fmt(c)+' of 40 patterns were error-free across the whole culture.',
   'These results describe one simulated network. Arbitrary command control and statistical independence remain unproven.');
}
function draw(t){
 t=clip(t,0,duration);
 let k=start.slice(1).findIndex(v=>t<v);if(k<0)k=4;
 const u=t-start[k];g.save();g.lineJoin='round';g.lineCap='round';
 if(!k)mapFrame(u,probe?selected:0,probe?rule:0,probe?focus:null);
 if(k===1)traceFrame(u);
 if(k===2)groupFrame(u);
 if(k===3)coverage(u);
 if(k===4)finish(u);
 g.restore();
 for(let i=0;i<5;i++){
   const sz=262,x=48+i*270.5;
   rect(x,795,sz,3,'#284147');
   rect(x,795,sz*clip((t-start[i])/(start[i+1]-start[i])),3,i===k?mint:'#5fab9b');
 }
 if(t>0&&t<duration){
  const alpha=1-clip(min(k?u:1,k<4?start[k+1]-t:1)/.15);
  if(alpha>0)rect(0,65,W,723,'rgba(8,23,28,'+alpha+')');
 }
 return k;
}
window.paint=draw;
const chapters=Array.from(document.querySelectorAll('nav button'));
let pos=0,then=0,running=false,frame=0;
function update(){
 const k=draw(pos);$('time').value=pos;
 $('clock').textContent=floor(pos/60)+':'+String(floor(pos%60)).padStart(2,'0')+' / 1:00';
 chapters.forEach((a,i)=>a.setAttribute('aria-current',String(i===k)));
 $('play').textContent=running?'Pause':probe&&pos>=11.84||pos>=duration?'Replay':'Play';
}
function tick(now){
 if(!running)return;
 const stop=probe?11.84:duration;
 pos=min(stop,pos+(now-then)*Number($('rate').value)/1000);then=now;
 if(pos>=stop)running=false;
 update();if(running)frame=requestAnimationFrame(tick);
}
function toggle(){
 if(pos>=duration||(probe&&pos>=11.84))pos=0;
 running=!running;cancelAnimationFrame(frame);
 if(running){then=performance.now();frame=requestAnimationFrame(tick)}
 update();
}
canvas.onclick=$('play').onclick=toggle;
$('time').oninput=()=>{
 const seek=Number($("time").value);
 if(running)toggle();pos=seek;if(pos>=12)probe=false;update();
};
chapters.forEach((a,i)=>a.onclick=()=>{
 probe=false;pos=start[i]+.18;then=performance.now();if(!running)toggle();else update();
});
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else $('stage').requestFullscreen()};
if(!document.fullscreenEnabled)$('full').hidden=true;
document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'Exit':'Full screen'});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)toggle()});
document.addEventListener('keydown',e=>{
 if(['BUTTON','SELECT','INPUT','SUMMARY'].includes(e.target.tagName))return;
 if(e.code==='Space'){e.preventDefault();toggle()}
 else if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
  e.preventDefault();if(running)toggle();
  pos=clip(pos+(e.code==='ArrowRight'?1:-1)*(e.shiftKey?1:.05),0,probe?11.84:duration);update();
 }
});
for(let i=0;i<runs.length;i++)$('pattern').add(new Option(String(i+1).padStart(2,'0')+' · Round '+(1+floor(i/10)),String(i)));
function inspect(){
 const r=runs[selected],subject='Cell '+fmt(focus+1)+' · Pattern '+(selected+1)+' · '+(r.want[focus]?'Requested':'Asked to stay quiet');
 const messages=[],hist=[];
 for(let a=0;a<2;a++){
  const strip=$('strip'+a);strip.replaceChildren();
  const at=when(r,focus,a,rule);
  messages.push((a?'optimized':'original')+(at?' response at '+time(at):' quiet through 15 ms'));
  const {hit,extra}=scores[rule][a];
  hist.push(name[a]+' reached this cell on '+hit[focus]+' of 4 requests and triggered '+extra[focus]+' off-cue responses.');
  runs.forEach((run,i)=>{
   const button=document.createElement('button'),on=!!when(run,focus,a,rule);
   const code=run.want[focus]?(on?'hit':'miss'):on?'extra':'quiet';
   const desc=name[a]+', pattern '+(i+1)+', '+code;
   button.textContent=({hit:'✓',miss:'M',extra:'+',quiet:'·'})[code];
   button.title=desc;button.setAttribute('aria-label',desc);
   button.className=code+(selected===i?' now':'');
   button.onclick=()=>{$('pattern').value=String(i);choose(true)};
   strip.append(button);
  });
 }
 $('result').textContent=subject+' · '+messages.join(' · ')+'.';
 $('history').textContent=hist.join(' ');
}
function choose(play=false){
 const id=$('cell').valueAsNumber;
 if(!Number.isInteger(id)||id<1||id>N){$('cell').reportValidity();return}
 focus=id-1;rule=Number($('rule').value);selected=Number($('pattern').value);
 inspect();
 if(play||probe){
  probe=true;pos=play?0:11.84;running=false;cancelAnimationFrame(frame);
  if(play){$('stage').scrollIntoView({block:'start'});toggle()}else update();
 }
}
for(const id of ['cell','rule','pattern'])$(id).onchange=()=>choose(false);
$('inspect').onclick=()=>choose(true);
$('bad').onclick=()=>{
 for(let n=1;n<=N;n++){
  const i=(n+focus)%N;
  const k=runs.findIndex(r=>!!when(r,i,1,rule)!==!!r.want[i]);
  if(k>=0){$('cell').value=i+1;$('pattern').value=k;choose(false);$('probe').scrollIntoView({block:'center'});return}
 }
};
$('save').onclick=()=>{
 const csv=['cell_id,pattern_1,pattern_2,pattern_3,pattern_4,original_hits,original_off_cue,original_pass,optimized_hits,optimized_off_cue,optimized_pass'];
 for(let i=0;i<N;i++){
  const row=[i+1];runs.forEach((r,j)=>{if(r.want[i])row.push(j+1)});
  for(const {hit,extra} of scores[rule])row.push(hit[i],extra[i],Number(hit[i]===4&&!extra[i]));
  csv.push(row.join(','));
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv.join('\n')+'\n'],{type:'text/csv'}));
 a.download='cells-'+(rule?'strict':'main')+'-40-patterns.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
for(const r of [0,1])for(const a of [0,1]){
 const s=stats(a,r),row=$('totals').insertRow();
 const vals=[(a?'Optimized':'Original')+(r?' · strict':' · main'),fmt(s.hits),fmt(s.extras),fmt(s.passes)+' ('+pct(s.passes)+')'];
 vals.forEach((value,i)=>{
  const td=row.insertCell();td.textContent=value;
  td.dataset.title=['','On cue / 40,000','Off cue / 360,000','Perfect / 10,000'][i];
 });
}
const before=stats(0),after=stats(1),newSet=stats(1,0,'11-40');
$('answer').textContent=fmt(after.passes)+' of 10,000 neurons followed all 40 commands in the fitted simulation, up from '+fmt(before.passes)+'. The remaining '+fmt(N-after.passes)+' made at least one error. '+fmt(after.exact_patterns)+' of 40 patterns were perfect across the entire culture. The 30 new patterns contributed '+fmt(newSet.hits)+' target responses in 30,000 requests and '+fmt(newSet.extras)+' off-cue responses.';
$('resources').textContent='The optimizer added a second waveform. Mean absolute charge summed across the full array rose from '+meanCharge[0].toFixed(1)+' to '+meanCharge[1].toFixed(1)+' nC per command (+'+cost+'%). Maximum charge in one phase at one site rose from '+siteMax[0].toFixed(3)+' to '+siteMax[1].toFixed(3)+' nC. The model imposes instantaneous current bounds. It does not establish hardware feasibility.';
$('status').textContent='Press Play for the one-minute comparison or select a pattern below.';
inspect();
return Promise.all(['400 20px Lab','700 20px Lab','400 20px Mono','400 20px Title'].map(f=>document.fonts.load(f))).then(()=>{update();return true});
}
