import {count,shuffled,slot,byPosition,aggregate,omitted,ribbons,series,num,pct,methods,methodsText} from './model.js';
const teal='#66edc4',salmon='#ff927a',cream='#fff9eb',blue='#85d6ff',pale='#afcbd2',gold='#ffcf86',navy='#081a21',line='#34535d',panel='#102932';
export function paint(canvas,rows,{mode=0,f=1,letter='Pooled'}={}){
 const g=canvas.getContext('2d'),L=rows.length;
 const bar=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const label=(s,x,y,sz=29,c=cream,align='left',font='Lab',weight=400,max=980)=>{
   g.fillStyle=c;g.font=weight+' '+sz+'px '+font;g.textAlign=align;g.fillText(String(s),x,y,max);
 };
 const caption=(a,b)=>{bar(50,1170,980,2,line);label(a,50,1234,31,cream);label(b,50,1290,28,pale)};
 const rect=(x,y,w,h,c)=>{g.lineWidth=3;g.strokeStyle=c;g.strokeRect(x,y,w,h)};
 function heading(a,b){
   label(a,50,162,56,cream,'left','Title');
   label(b,50,222,30,pale);
 }
 function path(pts,c){
   g.strokeStyle=c;g.lineWidth=6;g.beginPath();for(const [x,y]of pts)g.lineTo(x,y);g.stroke();
 }
 g.save();g.setTransform(canvas.width/1080,0,0,canvas.height/1350,0,0);
 bar(0,0,1080,1350,navy);bar(0,0,1080,8,teal);
 label('06 P   /   CONTROL BY TIMING',50,63,24,teal,'left','Mono');
 label(letter.toUpperCase()+'  ·  SIMULATION',1030,63,23,pale,'right','Mono');bar(50,89,980,2,line);
 if(mode<=1){
   const which=mode?'off':'on',step=Math.min(4,Math.floor(f*5)),end=5*1000*L;
   heading(mode?'Switch off synaptic transmission':'Which group fails when it goes last?',num(L*1000)+' requests per box   /   same currents across rotations');
   label('PULSE POSITION',612,309,25,blue,'center','Mono');
   for(let j=0;j<5;j++){
    label(j+' ms',280+165*j,369,33,j===4?gold:cream,'center');
    for(let i=0;i<5;i++){
      const x=202+j*165,y=398+i*111,rot=(i+5-j)%5;
      const v=slot(rows,which,i,j)/(1000*L);
      bar(x,y,155,99,rot>step?panel:v>.9?'#154c47':'#653532');
      if(rot<=step)label((v*100).toFixed(1)+'%',x+78,y+64,37,v>.9?teal:salmon,'center','Lab',700);
      if(rot===step)rect(x+1,y+1,153,97,blue);
      if(!j)label('Group '+(i+1),52,y+61,29,cream);
    }
   }
   label('Order '+(step+1)+' of 5',50,1015,29,blue);
   for(let j=0;j<5;j++)label('G'+(1+(j+step)%5),280+j*165,1016,31,blue,'center','Mono');
   label('Last position across all five orders',50,1114,30,pale);
   label(pct(byPosition(rows,which,4),end,2),1020,1116,52,mode?teal:salmon,'right','Lab',700);
   caption(mode?'With the same fields, most last-position targets now pass.':'Every group loses qualifying hits in the fifth position.',
           'Blue outlines trace the five groups in the current order.');
 }else if(mode===2){
   const results=series.map(key=>aggregate(rows,key)),col=[salmon,blue,teal],den=5000*L;
   heading('Faster pulses recruit more neighbors','Cumulative unintended cells   /   '+num(den)+' outside the request');
   const time=Math.min(220,Math.round(220*f**1.65)),x=i=>140+865*i/220,y=v=>744-409*v/den;
   for(let j=0;j<=4;j++){
    const Y=y(den*j/4);bar(140,Y,865,1.5,line);label(25*j+'%',118,Y+8,24,pale,'right','Mono');
   }
   for(let j=0;j<=20;j+=4)label(j,x(j*10),791,24,pale,'center','Mono');
   label('ms',1025,791,23,pale,'right','Mono');
   for(let j=0;j<3;j++)path(results[j].cumulative.slice(0,time+1).map((v,k)=>[x(k),y(v)]),col[j]);
   bar(x(time),313,2,442,cream);label((time/10).toFixed(1)+' ms',1010,289,27,cream,'right','Mono');
   ['Spacing','Extras so far','Final hit rate','Final extra rate'].forEach((v,i)=>label(v,[54,487,727,1020][i],879,26,pale,i?'right':'left'));
   for(let j=0;j<3;j++){
    const y=944+j*78,v=results[j];bar(54,y-27,22,22,col[j]);label((.5+j*.5).toFixed(1)+' ms',96,y,32,col[j]);
    [num(v.cumulative[time]),pct(v.hits,den),pct(v.extra,den)].forEach((v,i)=>label(v,[487,727,1020][i],y,33,cream,'right','Lab',700));
   }
   caption('The fastest train reaches the most targets.','It also recruits nearly all the cells meant to stay quiet.');
 }else if(mode===3){
   heading('Move only the final pulse','The first four groups always start at 0, 1, 2 and 3 ms.');
   const keys=['last350','on0','last500'],colors=[teal,gold,salmon],n=1000*L;
   for(const [j,v]of ['Hit','Early','Other miss'].entries()){
     const x=54+308*j;bar(x,300,27,24,colors[j]);label(v,x+44,323,29,pale);
   }
   keys.forEach((k,j)=>{
     const start=416+j*244,t=aggregate(rows,k),s=t.slots[4],p=Math.max(0,Math.min(1,f*3-j));
     label('Last onset   '+[3.5,4,5][j]+' ms',54,start,32,cream);
     label(pct(s.hits,n)+' hit',1024,start,36,teal,'right','Lab',700);
     let x=54;
     [s.hits,s.early,s.otherMiss].forEach((v,i)=>{const w=970*v/n;bar(x,start+30,w*p,61,colors[i]);x+=w*p});
     label([num(s.hits)+' hits',num(s.early)+' early',num(s.otherMiss)+' other misses'].join('    /    '),54,start+148,29,pale);
   });
   caption('Only the last group changes its start time.','Early events and incomplete responses are scored separately.');
 }else if(mode===4){
   heading('Mute one source, keep all others','Same '+5*L+' sampled cells tested at both loads   /   connected');
   for(const [j,n]of [1000,5000].entries()){
     const z=omitted(rows,n),sx=58,sy=345+j*413,w=964/z.total;
     label(num(n)+' targets',sx,sy,38,cream,'left','Title');
     label('One square per omitted source',1022,sy,24,pale,'right');
     z.a.forEach((m,i)=>{
       const fg=!m.onHit?'#61717c':m.offAny?salmon:teal;
       bar(sx+i*w,sy+52,w-5,94,(j+i/z.total)/2<=f?fg:panel);
     });
     label(z.silent+' of '+z.original+' original hits went quiet',sx,sy+213,34,teal);
     label('Other cells changed score in '+z.other+' of '+z.total+' tests.',sx,sy+271,30,pale);
   }
   caption('Mint went quiet. Coral still showed an event.','Gray missed originally. These sampled tests cannot prove independence.');
 }else if(mode===6){
   heading('What did the soma miss?','Final position   /   all five orders   /   '+num(5000*L)+' requests');
   const a=byPosition(rows,'on',4,'axonOnly'),b=byPosition(rows,'on',4,'otherMiss');
   label('Misses without an early event',52,343,32,pale);
   label(num(a)+' of '+num(b),50,480,112,teal,'left','Title');
   label('had shaft and later tip signals, with no soma crossing.',52,547,34,cream);
   for(const [i,m]of ['on','off'].entries()){
    const x=58,y=688+220*i,lim=byPosition(rows,m,4,'otherMiss'),ax=byPosition(rows,m,4,'axonOnly');
    label(i?'Synapses off':'Connected',x,y,36,cream);
    label(num(ax)+' / '+num(lim)+' misses',1024,y,33,pale,'right');
    const u=960*Math.min(1,Math.max(0,2*f-i))/b;
    bar(x,y+38,960,66,panel);bar(x,y+38,lim*u,66,salmon);bar(x,y+38,ax*u,66,teal);
   }
   for(const [i,k]of ['No soma, shaft then tip','Other incomplete'].entries()){
      const X=58+i*524;bar(X,1093,26,26,i?salmon:teal);label(k,X+42,1117,29,cream);
   }
   caption('A soma-only readout would miss these axon events.','These crossings alone cannot locate where a spike began.');
 }else if(mode===7){
   const idx=Math.min(3,Math.floor(4*f)),trial=rows[0].ribbons.find(r=>r.n===32&&r.method==='apart');
   const colors=[teal,blue,gold,salmon],code='ABC'[[386721,410317,527119].indexOf(rows[0].seed)];
   heading('Which contacts fire together?','Culture '+code+'   /   128 sites   /   32 targets   /   front and back faces');
   const group=new Map();
   trial.pads.forEach((pads,i)=>pads.forEach(p=>group.set(p,trial.slot[i])));
   const active=[...group.values()].filter(s=>s===idx).length;
   for(let j=0;j<4;j++){
    const x=182+218*j;
    bar(x-10,275,200,70,j===idx?colors[j]:panel);
    label(j+' ms',x+90,322,34,j===idx?navy:colors[j],'center','Lab',700);
    label('Ribbon '+(j+1),x+90,424,32,cream,'center');
    for(let side=0;side<2;side++){
      const cx=x+side*80+15,face=j+4*side;
      bar(cx,458,70,502,'#1b3740');
      for(let i=0;i<16;i++){
        const id=face*32+i*2+1,t=group.get(id),cy=470+30*i;
        if(!j&&!side&&i%3===0)label(95+20*i,148,cy+18,27,pale,'right','Mono');
        if(t===idx)bar(cx+11,cy,48,22,colors[idx]);
        else if(t!==undefined)rect(cx+13,cy+2,44,18,colors[t]);
        else bar(cx+12,cy+1,46,20,line);
      }
    }
   }
   label('µm',148,424,26,pale,'right','Mono');
   label(active+' active contacts for 8 targets',55,1040,41,colors[idx],'left','Title');
   label('Filled now     /     Outline at another onset     /     Gray unused',55,1113,29,pale);
   caption('Each face has 16 sites at 20 µm pitch.','The map shows site depth and timing. Ribbon spacing is schematic.');
 }else if(mode===8){
   const open=rows.flatMap(c=>c.ribbons.filter(v=>v.method.startsWith('shuffle')));
   const apart=rows.flatMap(c=>c.ribbons.filter(v=>v.method==='apart'&&v.n===32));
   const v=shuffled(rows);
   heading('Would random groups work?',v.n+' balanced shuffles   /   same 32 selected targets per culture');
   const max=Math.max(12,...open.concat(apart).map(q=>q.extra)),min=Math.min(24,...open.concat(apart).map(q=>q.hits));
   const x=v=>155+(v-min)/(32-min)*806,y=v=>847-480*v/max;
   for(let j=min;j<=32;j+=2){
     bar(x(j),354,1.5,494,line);label(j,x(j),890,25,pale,'center','Mono');
   }
   for(let j=0;j<=max;j+=2){
     bar(155,y(j),806,1.5,line);label(j,121,y(j)+8,25,pale,'right','Mono');
   }
   label('Unintended cells',73,303,30,pale);
   label('Qualifying hits',960,948,30,pale,'right');
   const cloud=new Map();
   for(const q of open.slice(0,Math.ceil(v.n*Math.min(1,f*1.4)))){
    const k=q.hits+','+q.extra;cloud.set(k,(cloud.get(k)||0)+1);
   }
   for(const [point,n]of cloud){
    const [a,b]=point.split(',').map(Number);
    const r=8*Math.sqrt(n);bar(x(a)-r,y(b)-r,r*2,r*2,blue);
   }
   if(f>.68)for(const a of apart)rect(x(a.hits)-23,y(a.extra)-23,46,46,teal);
   bar(56,1000,22,22,blue);rect(56,1070,22,22,teal);
   label('Random mean',100,1021,31,blue);label('Spread mean',100,1093,31,teal);
   const values=(a,b)=>a.toFixed(2)+' hits    /    '+b.toFixed(2)+' extra';
   label(values(v.hits,v.extra),1018,1021,32,cream,'right');
   label(values(count(apart,'hits')/L,count(apart,'extra')/L),1018,1093,32,cream,'right');
   caption('The lower right favors more hits with fewer extras.','Larger blue squares count repeated outcomes. Each outline is one culture.');
 }else{
   heading('Four groups on polymer ribbons','128 sites   /   '+num(32*L)+' selected targets   /   fixed current templates');
   [teal,salmon].forEach((c,i)=>{bar(54+376*i,295,25,25,c);label(i?'Unintended cells':'Qualifying hits',95+376*i,318,28,pale)});
   methods.forEach((k,j)=>{
     const r=ribbons(rows,128,32,k),y=402+245*j;
     label(methodsText[j],54,y,35,cream);
     const peak=Math.max(32*L,...methods.map(m=>ribbons(rows,128,32,m).extra));
     [r.hits,r.extra].forEach((v,i)=>{
      const w=820*v/peak*Math.max(0,Math.min(1,f*3-j));
      bar(54,y+36+i*68,820,43,panel);bar(54,y+36+i*68,w,43,i?salmon:teal);
      label(num(v),1020,y+72+i*68,36,i?salmon:teal,'right','Lab',700);
     });
   });
   caption('Round robin uses the existing target order.','Spread out favors contacts farther apart within each pulse.');
 }
 g.restore();
}
