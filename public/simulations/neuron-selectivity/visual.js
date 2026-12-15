import {summaries,fmt} from './data.js';
const ink='#f7f3e5',soft='#d2c5af',fog='#929087',aqua='#92ddc5',ice='#9fcbee',fire='#ff907b',sun='#ffd181',grid='#635e54',pi=Math.PI;
const clip=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>clip(x)*clip(x)*(3-2*clip(x));
const sprites=new Map();
function sprite(c){
 if(sprites.has(c))return sprites.get(c);
 const el=document.createElement('canvas');el.width=el.height=48;
 const g=el.getContext('2d'),q=g.createRadialGradient(24,24,0,24,24,24);
 for(const [pos,opacity] of [[0,'ff'],[.13,'fb'],[.22,'c8'],[.29,'57'],[.54,'24'],[1,'00']])q.addColorStop(pos,c+opacity);
 g.fillStyle=q;g.fillRect(0,0,48,48);sprites.set(c,el);return el;
}
export function paint(canvas,chapter,D,m,f,angle,mask){
 const ctx=canvas.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return '';
 const small=w<540,s= Math.min(w/800,h/600),ratio=Math.min(2,devicePixelRatio||1);
 const W=800,H=600,mid=400;
 if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
 }
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
 ctx.setTransform(s*ratio,0,0,s*ratio,(w-W*s)*ratio/2,(h-H*s)*ratio/2);
 const disk=(x,y,r,c)=>{ctx.beginPath();ctx.arc(x,y,r,0,2*pi);ctx.fillStyle=c;ctx.fill()};
 const halo=(x,y,r,c,alpha=1)=>{ctx.globalAlpha=alpha;ctx.drawImage(sprite(c),x-r,y-r,r*2,r*2);ctx.globalAlpha=1};
 const ring=(x,y,r,c,d=1.3)=>{ctx.beginPath();ctx.arc(x,y,r,0,2*pi);ctx.strokeStyle=c;ctx.lineWidth=d;ctx.stroke()};
 const rect=(x,y,width,height,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,width,height)};
 const path=(points,c,d=1,fill=false)=>{
  ctx.beginPath();ctx.moveTo(...points[0]);for(let j=1;j<points.length;j++)ctx.lineTo(...points[j]);
  if(fill){ctx.closePath();ctx.fillStyle=c;ctx.fill()}else{ctx.strokeStyle=c;ctx.lineWidth=d;ctx.stroke()}
 };
 const line=(x,y,X,Y,c,d)=>path([[x,y],[X,Y]],c,d);
 function text(t,x,y,size=19,c=ink,align='left',family='Mono',max=760){
  ctx.fillStyle=c;ctx.font=(small?Math.max(size,25):size)+'px '+family+',sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(t,x,y,max)
 }
 const label=(t,x,y,c=soft,align='left',max=760)=>text(t,x,y,18,c,align,'Mono',max);
 const center=(t,y,c=ink,size=27)=>text(t,mid,y,size,c,'center','Lab');
 function legend(parts,y=566){
  const x=760/parts.length;
  for(const [i,[color,name]] of parts.entries()){
   const u=20+x*(i+.5);
   text('● '+name,u,y,18,color,'center','Mono',x-12);
  }
 }
 const cyl=chapter.visual,p=clip(f/.88);
 if(cyl==='volume'||cyl==='timing'||cyl==='synapses'){
  const intro=chapter.id==='one',implant=chapter.id==='implant',timing=cyl==='timing',syn=cyl==='synapses';
  const g=cyl==='volume'?D.layouts[intro?1:m]:D[m],pos=timing||syn?g.xyz:D.xyz;
  const a=angle-.52+(intro?.42:.24)*Math.sin(f*pi),cs=Math.cos(a),sn=Math.sin(a),el=.34,tilt=Math.sin(el),k=Math.cos(el);
  const scale=(intro?.79:.685)/(1+.33*(Math.abs(cs)+Math.abs(sn)-1.25)),cy=intro?303:281;
  function project(x,y,z){
   x-=250;y-=250;z-=250;
   const depth=x*sn+y*cs;
   return [mid+scale*(x*cs-y*sn),cy+scale*(z*k-depth*tilt),depth*k+z*tilt];
  }
  const cube=Array.from({length:8},(_,i)=>project(i&1?500:0,i&2?500:0,i&4?500:0));
  for(let i=0;i<8;i++)for(const h of [1,2,4])if(!(i&h)){
   const v=cube[i],u=cube[i+h];line(v[0],v[1],u[0],u[1],(v[2]+u[2])>0?'#e6d8bb99':'#d5c4a54d',1.25);
  }
  for(let i=1;i<10;i++){
   for(let j=0;j<2;j++){
    const u=j?project(i*50,0,500):project(0,i*50,500),v=j?project(i*50,500,500):project(500,i*50,500);
    line(u[0],u[1],v[0],v[1],'#d5c4a521',1);
   }
  }
  const time=timing?2200*Math.pow(p,2.6):syn?(p<.72?100+790*p:669+(p-.72)*1531/.28):0;
  const scan=500*(.5-.5*Math.cos(f*2*pi));
  if(intro){
   const l=[[0,0],[0,500],[500,500],[500,0],[0,0]].map(([x,y])=>project(x,y,scan));
   path(l,'#ffd1810d',1,true);path(l,'#ffd18199',1.2);
  }
  const loc=i=>project(pos[3*i],pos[3*i+1],pos[3*i+2]);
  const highlights=[];
  for(let i=0;i<pos.length/3;i++){
   const [x,y,d]=loc(i),depth=clip(.5+d/720);
   if(syn){
    const [first,body,tip,status]=g.rows[i],state=first===0||first>time?0:first<=400?1:status===0&&Math.max(body,tip)<=time?2:3;
    const col=[fog,fire,aqua,sun][state];halo(x,y,7+depth*6,col,state?.94:.38);
    if(state&&time-first<18)halo(x,y,22,col,.7);
   }else if(intro){
    const dist=Math.abs(pos[3*i+2]-scan);
    halo(x,y,3.7+depth*5.4,dist<13?sun:ink,dist<13?.93:.14+depth*.49)
   }else{
    if(implant&&g.flag[i]!==0){highlights.push([x,y,g.flag[i]===3?sun:fire]);continue}
    rect(x,y,1.55+depth,1.55+depth,depth>.5?'#82bac459':'#48798957');
   }
  }
  if(cyl==='volume'){
   for(const [x,y] of g.bodies){
    const w=g.width/2,h=g.thickness/2;
    const half=(Y)=>[[x-w,Y,0],[x+w,Y,0],[x+w,Y,400],[x,Y,450],[x-w,Y,400],[x-w,Y,0]].map(v=>project(...v));
    const front=half(y-h),back=half(y+h);
    for(let j=0;j<5;j++)path([back[j],back[j+1],front[j+1],front[j]],j===0?'#ffebc0':'#8b6f43',1,true);
    path(front,'#46433f',1,true);path(front,'#e3c799',1.7);
   }
   for(const [x,y,z] of g.sites){const [u,v]=project(x,y,z);rect(u-1.9,v-2,3.8,4.6,sun);halo(u,v,9,sun,.6)}
   if(intro){
    const [x,y]=loc(6001);
    halo(x,y,43,sun);disk(x,y,5,ink);ring(x,y,12,sun,2.5);ring(x,y,19+7*Math.sin(f*8*pi),sun+'ba');
    const flip=x>400?-1:1,tx=x+flip*187;
    path([[x+flip*11,y-10],[x+flip*64,y-63],[tx,y-63]],sun,2);
    rect(flip<0?tx:tx-144,y-101,144,37,sun);
    text('CELL 6002',tx-flip*72,y-82,22,'#232321','center');
    label('100 µm',24,541,ink);line(24,558,24+100*scale,558,ink,2);
    // The cube side is 500 µm. The independent scale below is 100 µm.
    return 'Cell 6002 responded alone in its single-target trial. The moving plane marks depth.';
   }
   for(const [x,y,c] of highlights)halo(x,y,10,c);
   legend([[fire,fmt(g.overlap+g.unavailable)+' unavailable'],[sun,fmt(g.cuff)+' in sheath'],[ice,fmt(g.near)+' near pad']]);
   return fmt(g.overlap)+' overlaps + '+fmt(g.unavailable)+' assumed losses. '+fmt(g.near)+' available cells within 50 µm of a pad.';
  }
  if(timing){
   const t=g.m;let hit=0,extra=0;
   function reveal(j,tick,c){const [x,y]=loc(j);halo(x,y,time-tick<30?19:11,c);disk(x,y,2.2,c)}
   for(let j=0;j<t.n;j++){
    const code=t.targets[j],when=code&4095;
    if(code<8192&&when<=time){reveal(j+t.offset,when,code<4096?aqua:sun);if(code<4096)hit++}
    else {const [x,y]=loc(j+t.offset);disk(x,y,1.8,'#ffd1818a')}
   }
   for(let j=0;j<t.others.length;j+=2){const when=t.others[j+1]&4095;if(when<=time){reveal(t.others[j],when,fire);extra++}}
   legend([[aqua,fmt(hit)+' hits'],[fire,fmt(extra)+' extra'],[sun,'Other targets']]);
  }else legend([[fire,'Early'],[aqua,'Qualified'],[sun,'Other event']]);
  label((time/100).toFixed(2)+' ms',764,40,ink,'right');
  return timing?fmt(g.extra)+' extra cells across all three cultures. The clock slows near pulse onset.':'Original order, culture A. '+g.rows.filter(q=>q[3]===0).length+' of 1,000 qualify by the end.';
 }
 if(cyl==='commands'){
  const a=D.all[mask],t=15*p*p;
  for(const [n,name] of ['Requested','Observed'].entries()){
   label(name.toUpperCase(),46,63+n*236);
   for(let j=0;j<8;j++){
    const x=90+88*j,y=136+n*236,wanted=!!(mask&(1<<j)),id=D.ids[j],e=a.seen.get(id);
    const event=e?.at<=t*100,ok=n?event&&e.hit:wanted;
    const col=ok?(wanted?aqua:fire):n&&wanted&&p===1?sun:fog;
    if(!n)line(x,y+38,x,y+194,wanted?'#61ae9b8e':grid,1.5);
    if(ok)halo(x,y,76,col,.76);ring(x,y,30,col,2.5);disk(x,y,ok?14:3.5,col);
    text(String(id),x,y+54,18,col,'center','Mono',80);
   }
  }
  label(t.toFixed(2)+' ms',752,63,ink,'right');
  center(a.extra.length?'Additional responses  ·  '+a.extra.join(', '):'No additional responders',514,a.extra.length?fire:soft);
  return (a.exact?'Exact command':'Pattern mismatch')+'  ·  '+Array.from(mask.toString(2)).filter(v=>v==='1').length+' requested  ·  '+a.missed.length+' missed  ·  '+a.extra.length+' extra at 15 ms';
 }
 if(cyl==='raster'){
  const rows=D.filter(r=>r.level===[1.3,1.7,2][m]),x=t=>65+(t+12)*26;
  const end=-12+26*p;
  rect(x(0),70,260,451,'#467e831f');label('LIGHT ON',x(0)+10,42,aqua);
  for(const t of [-10,-5,0,5,10]){line(x(t),70,x(t),521,t?grid:soft);label(t+' ms',x(t),544,soft,'center')}
  rows.forEach((r,i)=>{
   const y=75+34*i;line(67,y+30,743,y+30,grid);label(String(i+1),51,y+15,fog,'right');
   r.spikesUs.forEach((spikes,k)=>{for(const q of spikes){
    const u=q/1000;rect(x(u)-1.6,y+10*k,3.2,9,[aqua,ice,sun][k]+(u<=end?'ff':'55'))
   }});
  });
  line(x(end),70,x(end),521,ink,1.8);legend([[aqua,'Unit A'],[ice,'Unit B'],[sun,'Unit C']],586);
  return 'Post-pulse responses in 13 trials  ·  '+['A','B','C'].map((k,j)=>k+' '+rows.filter(r=>r.post[j]==='1').length).join('   /   ');
 }
 if(cyl==='arbor'){
  const t=24*p,theta=angle+.26*(f-.5),cs=Math.cos(theta),sn=Math.sin(theta);
  let l=Infinity,r=-Infinity,lo=Infinity,hi=-Infinity;
  const all=D.map(n=>n.path.map(([x,y,z])=>{
   const u=cs*x+sn*z,v=-y;l=Math.min(u,l);r=Math.max(u,r);lo=Math.min(lo,v);hi=Math.max(hi,v);return [u,v]
  }));
  const scale=Math.min(690/(r-l),507/(hi-lo));ctx.lineJoin='round';
  const points=all.map(a=>a.map(([x,y])=>[400+(x-(l+r)/2)*scale,278+(y-(hi+lo)/2)*scale]));
  for(let i=0;i<D.length;i++){
   const n=D[i],u=n.arrival[m],v=points[i];
   const on=u>0&&u<=t,recent=on&&u>t-.6;
   path(v,!n.ax?'#658ea2aa':recent?sun:on?aqua:'#81b3cc97',recent?3.6:on?1.9:Math.max(1,n.diameter*scale));
   if(recent)halo(...v.at(-1),11,sun,.8);
  }
  halo(...points[0][0],24,ink);label(t.toFixed(2)+' ms',749,45,ink,'right');
  legend([[ice,'Reconstruction'],[aqua,'Earlier'],[sun,'New arrival']]);
  return m?'A-only command  ·  0 of 73 tips crossed in this simulation.':'Somatic positive control  ·  73 of 73 tips crossed within 24 ms.';
 }
 if(cyl==='design'){
  const sorted=m?D.filter(q=>q.margins).sort((a,b)=>b.worst-a.worst):D;
  const y=v=>104-v*9;
  for(const v of [0,-10,-20,-30,-40]){line(102,y(v),754,y(v),v?grid:aqua);label(String(v),84,y(v),soft,'right')}
  label('CONTRAST  /  mV',100,45);label(m?'9 RETESTED':'324 SCREENED',754,45,ink,'right');
  sorted.forEach((q,i)=>{
   const x=111+(i+.5)*635/sorted.length,h=y(m?q.worst:q.margin);
   const color=i/(sorted.length)<p?(i===0?sun:ice):'#416470';
   if(m){line(x,y(0),x,h,color,16);text(q.id,x,510,17,soft,'center','Mono',63)}
   else {line(x,y(0),x,h,color+'30',1.5);disk(x,h,i?2.4:6,color)}
  });
  center(m?'Best worst-case margin   −3.724 mV':'D200   +0.747 mV at center',565,m?ice:sun);
  return m?'Nine shortlisted layouts, ranked by worst contrast over five placements.':'All designs, ranked by contrast. Higher is better.';
 }
 if(cyl==='sheet'||cyl==='network'){
  const screen=cyl==='sheet',idx=Math.min(39,Math.floor(40*p)),v=screen?null:D.modes[m][idx];
  const left=28,top=94,dx=744,dy=dx*2100/3850;
  rect(left,top,dx,dy,'#12313b80');
  for(let j=0;j<10000;j++){
   const a=screen?D[j]:null,u=screen?a[0]:D.xy[2*j]/38500,z=screen?a[1]:D.xy[2*j+1]/21000;
   const x=left+u*dx,y=top+z*dy;
   if(screen){const ok=a[2]>=(m?2:3);if(u>p)disk(x,y,1.3,'#477889');else disk(x,y,ok?1.8:3.25,ok?'#6ce0c4bf':fire)}
   else{const error=v.mask[j];disk(x,y,error?2.6:1.6,[aqua+'99',sun,fire,'#dfa6ff'][error])}
  }
  if(screen)line(left+p*dx,top,left+p*dx,top+dy,ink,2.2);
  label(screen?'ONE CELL PER DOT':'COMMAND '+(idx+1)+' OF 40',left,53);
  const passed=screen?(m?9905:9412):v.passes;
  label(fmt(passed)+' PASSED',771,53,aqua,'right');
  legend(screen?[[aqua,'Passed'],[fire,'Below criterion']]:[[aqua,'Pass'],[fire,'Extra'],[sun,'Miss'],['#dfa6ff','Both']]);
  return screen?fmt(10000-passed)+' below this criterion. The scan reveals the final classifications.':'Through command '+(idx+1)+'  ·  '+fmt(10000-passed)+' cells have at least one error.';
 }
 if(cyl==='matrix'){
  const a=D.boards[m];
  label('BINARY COMMANDS',46,54);label('ALL 32 TRIALS',755,54,ink,'right');
  a.forEach(({code,ok},j)=>{
   const x=48+(j%8)*90,y=105+Math.floor(j/8)*104,color=j/32<=p?(ok?aqua:fire):fog;
   rect(x,y,74,84,color+'1f');line(x,y,x+74,y,color,2);
   for(const [k,i] of [1,2,4,6,7].entries())disk(x+11+13*k,y+21,(code>>i)&1?5:2.3,(code>>i)&1?ink:fog);
   text(j/32<=p?(ok?'✓':'×'):'·',x+37,y+54,35,color,'center','sans-serif')
  });
  legend([[aqua,'Exact'],[fire,'Mismatch']]);
  return 'Bright dots indicate requested cells. Tiles reveal saved outcomes in mask order.';
 }
 if(cyl==='compare'||cyl==='order'||cyl==='slots'){
  const rows=summaries[cyl][m],n=rows.length;
  const [titles,colors,max,caption]=cyl==='compare'?
   [['Surface array','Eight shanks','Floating rows','3D lattice'],[ice,ice,aqua,ice],300,m?'Passed both numerical grids':'Best screened counts']:
   cyl==='order'?[['Target hits','Unrequested cells','Of those, no soma event'],[aqua,fire,sun],100,'Three cultures · aggregate events']:
   [rows.map((_,j)=>'Pulse '+(j+1)+'   /   '+j+' ms'),[aqua,aqua,aqua,aqua,m?aqua:fire],15000,'Successful targets · 15,000 per row'];
  center(caption,51,ink,29);
  rows.forEach((q,j)=>{
   const h=438/n,top=103+h*j;
   const u=ease((p*(n+2)-j)/2.5);
   text(titles[j],50,top+16,24,soft,'left','Lab');label(fmt(q),748,top+16,colors[j],'right');
   rect(50,top+40,698,20,grid);rect(50,top+40,698*q/max*u,20,colors[j]);
   for(let i=1;i<40;i++)rect(50+698*i/40,top+40,1,20,'#07191e77')
  });
  return cyl==='compare'?'One successful individual command per cell. The total population was 30,000.':
   cyl==='order'?'Target lists are fixed across these schedules. Unrequested cells are scored separately.':'Each target occupied each position once. Only the last group received the fifth pulse.';
 }
 if(cyl==='ribbon'){
  const [sites,width,count,pitch]=summaries.ribbon[m],n=sites/8;
  label('ONE FACE',50,48);label(n+' LEADS  /  '+pitch+' µm PITCH',748,48,sun,'right');
  const x0=94,y0=95,x1=468,y1=471;
  path([[x0,y0],[x1,y0],[x1,y1],[281,537],[x0,y1]],'#21515b',1,true);
  path([[x0,y0],[x1,y0],[x1,y1],[281,537],[x0,y1],[x0,y0]],'#7aabb5',1.5);
  for(let i=0;i<n;i++){
   const s=136/n,side=i%2===0?-1:1,y=456-(i+.5)*344/n,x=281+side*(74+Math.floor((n-i-1)/2)*s*2*.8);
   const col=p>i/n?sun:'#7b7766';
   path([[x,95],[x,y-10],[x-side*10,y],[281,y]],col,s*.68);
   rect(239,y-4,84,8,col);
  }
  for(const [i,[txt,num]] of [['Contacts',sites],['Leads per face',n],['Cells isolated',count]].entries()){
   label(txt,508,126+i*132,soft,'left',254);
   text(String(num),506,181+i*132,50,i===2?aqua:ink,'left','Title')
  }
  label('of 30,000',508,498,soft);center('Routing schematic  ·  dimensions exaggerated',572,soft,22);
  return 'Four ribbons, two faces each. Engineering estimate only. Open the polymer lab for the actual paths.';
 }
 if(cyl==='traces'){
  const {r,v}=D[m],brief=r.duration===3,a=brief?-1:-10,b=brief?13:1010,when=a+p*(b-a),x=q=>56+688*(q-a)/(b-a);
  label((r.amp)+' pA   /   '+r.duration+' ms',52,38);label(when.toFixed(brief?2:1)+' ms',747,38,ink,'right');
  for(const [i,key] of ['recording','original','delay'].entries()){
   const color=[aqua,fire,sun][i],top=94+i*158,y=q=>top+28+(50-q)*.71;
   text(['Recorded cell','Original cable','Fitted cable'][i],55,top,25,color,'left','Lab');
   const N=r.scores[key].events.length;
   label(N+' spike'+(N===1?'':'s'),747,top,color,'right');
   for(const level of [0,-80])line(56,y(level),744,y(level),grid);
   const pts=[];
   for(let j=0;j<v[key].length;j++){
    const t=j*r.sampleMs-r.start;if(t<a||t>b)continue;
    pts.push([x(t),y(v[key][j])])
   }
   path(pts,color+'55',2);ctx.save();ctx.beginPath();ctx.rect(50,top+12,x(when)-50,136);ctx.clip();path(pts,color,2.25);ctx.restore();
   line(x(when),top+18,x(when),top+143,ink,1.2)
  }
  center('Voltage  ·  grid lines at 0 and −80 mV',566,soft,22);
  return 'Test sweep '+r.sweep+'  ·  '+r.scores.delay.matches+' fitted spikes matched within 5 ms. Counts cover the entire scoring window.';
 }
 if(cyl==='next'){
  const labels=[['Other human cells','Test timing and recovery on new recordings.'],['Axons and neighbors','Check which branches respond to a real field.'],['Fabricated arrays','Measure delivered currents and tissue response.'],['Repeated commands','Estimate error and dependence for each pattern.']];
  labels.forEach(([name,sub],j)=>{
   const y=94+136*j,color=p*4>=j?aqua:fog;
   if(j<3)line(75,y,75,y+136,grid,2);
   disk(75,y,24,'#0a2027');ring(75,y,24,color,2);
   text(String(j+1),75,y,22,color,'center');
   text(name,125,y-15,36,ink,'left','Title',610);text(sub,125,y+28,23,soft,'left','Lab',618)
  });
  return 'Open the research map to revisit any test or inspect its methods.';
 }
}
