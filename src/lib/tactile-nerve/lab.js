window.startTactileLab=function startTactileLab(section,examples,fingertip){
  'use strict';
  const root=document.getElementById('tactile-lab');
  const $=k=>document.getElementById('tn-'+k), put=(id,text)=>{$(id).textContent=text};
  const model=window.NerveModel, keys=Object.keys(model.types), tau=2*Math.PI;
  const short={SA1:'Merkel',FA1:'Meissner',SA2:'Stretch',FA2:'Pacinian'};
  const demo={SA1:'press',FA1:'flutter',SA2:'stretch',FA2:'vibration'};
  const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
  const fmt=n=>n.toLocaleString('en-US');
  const norm=window.makeChannels.template;
  const color=type=>document.documentElement.dataset.theme==='dark'?({SA1:'#ff9873',FA1:'#72e0ca',SA2:'#efca64',FA2:'#b9adff'})[type]:model.types[type].color;
  let trial,id=1,t=195,raf=0,last=0,view='cut',mode='units',cx=.5,cy=.5,pins=[],rows=[],plotInfo;
  let ink,muted,hair,pane,playing=false,needsPaint=true;
  const nerve=window.makeNerve($('nerve'),section,select);
  const channels=window.makeChannels(select);
  const selected=()=>trial.fibers[id-1];
  const pressed=(group,prop,value)=>$(group).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[prop]===value)));
  const canvasBuffer=document.createElement('canvas');
  function canvas(cv,ref=cv){
    const w=ref.clientWidth,h=ref.clientHeight,k=Math.min(2,window.devicePixelRatio||1);
    if(cv.width!==Math.round(w*k)||cv.height!==Math.round(h*k)){cv.width=Math.round(w*k);cv.height=Math.round(h*k)}
    const c=cv.getContext('2d');c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,w,h);
    return {c,w,h};
  }
  function theme(){
    const style=getComputedStyle(root);
    ink=style.color;muted=style.getPropertyValue('--muted').trim();hair=document.documentElement.dataset.theme==='dark'?'#e1d7bd36':'#54463235';
    pane=document.documentElement.dataset.theme==='dark'?'#ffffff0c':'#4538200d';
  }
  function text(c,x,y,s,col=ink,align='left',sz=12){
    c.textAlign=align;c.fillStyle=col;c.font=sz+'px "Liberation Mono",monospace';c.fillText(s,x,y);
  }
  function line(c,x,y,u,v,col=hair,width=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=width;c.stroke();
  }
  function circle(c,x,y,r,col,stroke=false){
    c.beginPath();c.arc(x,y,r,0,tau);
    if(stroke){c.strokeStyle=col;c.lineWidth=1.3;c.stroke()}else{c.fillStyle=col;c.fill()}
  }
  function events(c,f,xmap,y,sz,asTicks=false){
    const col=color(f.type);
    c.beginPath();c.strokeStyle=col;c.lineWidth=asTicks?1:1.25;
    for(const ti of f.spikes){
      const x=xmap(ti);
      if(asTicks){c.moveTo(x,y-sz);c.lineTo(x,y+sz)}
      else{
        c.moveTo(x-1.3,y);c.lineTo(x-.3,y+sz);c.lineTo(x+.6,y-sz*.49);c.lineTo(x+1.4,y);
      }
    }
    c.stroke();
  }
  function drawDetail(c,top,bottom,x0,x1){
    const f=selected(),span=Math.max(10,Math.ceil(f.delay+3)),start=clamp(t-span/2,0,trial.duration-span);
    const X=v=>x0+(x1-x0)*(v-start)/span;
    const mid=(top+bottom)/2;
    for(let i=0;i<=span;i++){
      const a=X(start+i);
      line(c,a,top,a,bottom,hair);
      if(!(i%(span>12?4:2)))text(c,a,bottom+18,(start+i).toFixed(1),muted,'center',10);
    }
    for(let [i,times] of [f.emitted,f.spikes].entries()){
      const y=top+(bottom-top)*(i?.66:.16),s=(bottom-top)*.24;
      text(c,9,y-10,i?'Arrival':'Origin',ink,'left',11);
      text(c,9,y+6,i?'+'+f.delay.toFixed(2)+' ms':'#'+id,muted,'left',10);
      line(c,x0,y,x1,y);line(c,x0,y+s,x1,y+s);
      c.save();c.beginPath();c.rect(x0,top,x1-x0,bottom-top);c.clip();c.beginPath();
      const local=times.filter(v=>v>start-2&&v<start+span+2);
      for(let a=0;a<=(x1-x0)*2;a++){
        const ti=start+span*a/(2*(x1-x0));
        let v=0;for(const ev of local)v+=norm(ti-ev);
        c.lineTo(x0+a/2,y-s*v);
      }
      c.strokeStyle=color(f.type);c.lineWidth=1.65;c.stroke();c.restore();
    }
    line(c,0,mid,x1,mid);
    text(c,x0,19,span+' ms window · relative amplitude',muted,'left',11);
    return {start,end:start+span,x0,x1};
  }
  function paintPlot(){
    needsPaint=false;
    const {c,w,h}=canvas(canvasBuffer,$('plot'));
    const sm=w<440,l=sm?68:88,r=w-(sm?17:26),y0=52,y1=h-29;
    if(mode==='zoom'){plotInfo=drawDetail(c,29,y1,l,r);return}
    const X=v=>l+(r-l)*v/trial.duration;
    plotInfo={start:0,end:trial.duration,x0:l,x1:r,y0,y1};
    for(let i=0;i<=8;i++){
      let v=150*i,x=X(v);
      line(c,x,9,x,y1,hair,i%2?.6:1);
      if(!(i%2))text(c,x,h-10,v===1200?'1.2 s':v===0?'0':v+'',muted,'center',11);
    }
    text(c,10,h-10,'ms',muted,'left',11);
    text(c,10,29,'Input',muted);
    line(c,l,28,r,28);
    c.beginPath();
    for(let j=0;j<=2400;j++){
      const s=trial.stimulusAt(j/2),v=trial.stimulus==='edge'?s.envelope*Math.exp(-((s.x-selected().x)**2+(s.y-selected().y)**2)/.065):s.value;
      c.lineTo(X(j/2),29-v*12);
    }
    c.strokeStyle=ink;c.lineWidth=1.3;c.stroke();line(c,0,y0,w,y0);
    if(mode==='units'){
      rows=Array.from(new Set([id,...pins,1,2,3,4,...trial.fibers.filter(f=>f.spikes.length).map(f=>f.id),5,6])).slice(0,6);
      const rh=(y1-y0)/rows.length;
      rows.forEach((no,i)=>{
        const f=trial.fibers[no-1],col=color(f.type),y=y0+rh*i;
        if(no===id){c.fillStyle=pane;c.fillRect(0,y,w,rh);c.fillStyle=col;c.fillRect(0,y,3,rh)}
        line(c,0,y+rh,w,y+rh);
        text(c,10,y+rh*.5-3,(pins.includes(no)?'•':'')+'#'+no,col,'left',sm?11:12);
        text(c,10,y+rh*.5+12,f.type+' · '+f.spikes.length,muted,'left',sm?10:11);
        line(c,l,y+rh*.45,r,y+rh*.45,col+'69',1);
        events(c,f,X,y+rh*.45,rh*.39);
      });
    }else{
      const rh=(y1-y0)/trial.count;
      for(const f of trial.fibers){
        const y=y0+(f.id-.5)*rh;
        if(f.id===id)line(c,l,y,r,y,ink,1);
        c.globalAlpha=trial.count>512?.52:.87;events(c,f,X,y,Math.max(.42,rh*.4),true);
      }
      c.globalAlpha=1;
      for(const i of [0,1,2,3,4])text(c,l-8,y0+3+(y1-y0-6)*i/4,i?String(trial.count*i/4):'1',muted,'right',11);
      line(c,0,y1,w,y1);
    }
  }
  function plot(){
    if(needsPaint||mode==='zoom')paintPlot();
    const {c,w,h}=canvas($('plot'));
    if(!w||!h)return;
    const {start,end,x0,x1}=plotInfo;
    c.drawImage(canvasBuffer,0,0,w,h);
    const cursor=x0+(t-start)/(end-start)*(x1-x0);
    line(c,cursor,5,cursor,h-29,ink,1.15);
    circle(c,cursor,6,3,ink);
    if(mode==='units'){
      const {y0,y1}=plotInfo;
      rows.forEach((no,i)=>{
        const f=trial.fibers[no-1],y=y0+(i+.45)*(y1-y0)/rows.length;
        if(f.spikes.some(v=>t>=v&&t-v<20))circle(c,cursor,y,3.3,color(f.type));
      });
    }
  }
  function field(){
    const f=selected(),s=trial.stimulusAt(t),col=color(f.type),{c,w,h}=canvas($('pad'));
    c.fillStyle=pane;c.fillRect(0,0,w,h);
    for(let j=1;j<5;j++){line(c,w*j/5,0,w*j/5,h);line(c,0,h*j/5,w,h*j/5)}
    for(const other of trial.fibers)circle(c,other.x*w,other.y*h,.9,hair);
    circle(c,f.x*w,f.y*h,f.radius*w,col+'2e');circle(c,f.x*w,f.y*h,f.radius*w,col,true);
    for(const pt of f.subfields)circle(c,pt.x*w,pt.y*h,2,col);
    if(f.type==='SA2')line(c,f.x*w,f.y*h,(f.x+Math.cos(f.preferred)*f.radius)*w,(f.y+Math.sin(f.preferred)*f.radius)*h,col,2);
    const x=s.x*w,y=s.y*h;
    c.globalAlpha=.22+.45*Math.abs(s.value);
    if(trial.stimulus==='edge'){
      c.save();c.translate(x,y);c.rotate(s.angle);line(c,0,-h,0,h,ink,s.radius*w*2);c.restore();
    }else circle(c,x,y,s.radius*w,ink);
    c.globalAlpha=1;
    line(c,trial.cx*w-6,trial.cy*h,trial.cx*w+6,trial.cy*h,ink,1.5);
    line(c,trial.cx*w,trial.cy*h-6,trial.cx*w,trial.cy*h+6,ink,1.5);
    const u=canvas($('single')),X=ms=>3+ms/trial.duration*(u.w-6);
    line(u.c,3,34,u.w-3,34,col+'aa');events(u.c,f,X,34,20);
    line(u.c,X(t),4,X(t),56,ink);
    text(u.c,3,71,'0 ms',muted,'left',11);text(u.c,u.w-3,71,'1200 ms',muted,'right',11);
  }
  function draw(){
    if(!trial||!root.clientWidth)return;
    nerve.render(t);plot();field();channels.render(t);
    $('clock').value=t;put('t',t.toFixed(1)+' ms');
    const f=selected(),i=f.spikes.findLastIndex(v=>v<=t);
    const delta=i>0?f.spikes[i]-f.spikes[i-1]:null;
    const s=mode==='zoom'?(i<0?'No arrival yet':('Spike '+(i+1)+' · '+f.spikes[i].toFixed(2)+' ms'+(delta?' · '+(1000/delta).toFixed(1)+' Hz':'')))
      :mode==='raster'?'All '+fmt(trial.count)+' axons · One tick per arrival':'Select a row · Class and spike count';
    put('plotdesc',s);
  }
  function jump(time){pause();t=clamp(time,0,trial.duration);draw()}
  function pause(){
    playing=false;cancelAnimationFrame(raf);raf=0;put('play','Play');
  }
  function play(){
    if(playing){pause();return}
    if(t>=trial.duration)t=0;
    playing=true;last=performance.now();put('play','Pause');
    function tick(now){
      if(!playing)return;
      t=Math.min(trial.duration,t+(now-last)*Number($('playrate').value));last=now;draw();
      if(t<trial.duration)raf=requestAnimationFrame(tick);else pause();
    }
    raf=requestAnimationFrame(tick);
  }
  function next(sign){
    const times=selected().spikes;
    if(!times.length)return;
    let ev=sign>0?times.find(v=>v>t+.001)??times[0]:times.findLast(v=>v<t-.001)??times.at(-1);
    jump(ev);
  }
  function focus(){
    const f=selected(),info=model.types[f.type];
    $('id').value=id;$('fasc').value=f.bundle;
    put('ending',f.type+' · '+short[f.type]);put('diameter',f.diameter.toFixed(1)+' µm');put('vel',f.velocity.toFixed(1)+' m/s');
    put('delay',f.delay.toFixed(2)+' ms');put('spikes',f.spikes.length);put('rate',f.rate.toFixed(1)+' Hz');
    put('name',info.ending);put('bio',info.name+'. '+info.description);
    put('fieldinfo','Tap the patch to move the stimulus. The colored circle marks #'+id+' and its '+f.subfields.length+' modeled '+(f.subfields.length===1?'site.':'sites, all sharing one axon.'));
    put('singleinfo','#'+id+' · '+f.spikes.length+' spikes · '+f.rate.toFixed(1)+' Hz mean');
    put('demo','Try '+model.stimuli.find(q=>q.id===demo[f.type]).name.toLowerCase());
    put('pin',pins.includes(id)?'Unpin #'+id:'Pin #'+id);
    $('pin').hidden=mode!=='units';$('next').disabled=$('prev').disabled=!f.spikes.length;
    $('skin').innerHTML=window.skinPlate(f.type);
    for(let group of ['legend','types'])pressed(group,'type',f.type);
    channels.update(trial,id);
    needsPaint=true;
  }
  function select(no,follow=true){
    id=clamp(Math.trunc(+no)||1,1,trial.count);
    nerve.select(id);
    focus();
    if(follow&&!playing&&selected().spikes.length&&mode==='zoom')t=selected().spikes.reduce((a,b)=>Math.abs(a-t)<Math.abs(b-t)?a:b);
    draw();
  }
  function pickType(type){
    const region=selected().bundle;
    const candidates=trial.fibers.filter(f=>f.type===type);
    let sub=candidates.filter(f=>f.bundle===region&&f.spikes.length);
    if(!sub.length)sub=candidates;
    select(sub.reduce((a,b)=>a.spikes.length>=b.spikes.length?a:b).id);
  }
  function regenerate(){
    const count=+$('count').value,stimulus=$('stim').value;
    trial=model.run({count,stimulus,amplitude:+$('amp').value,speed:+$('speed').value,distance:+$('dist').value,angle:parseInt($('dir').value,10),cx,cy});
    id=Math.min(id,count);pins=pins.filter(n=>n<=count);
    $('id').max=count;
    nerve.init(trial,id,draw);
    put('modeled',fmt(count)+' tactile axons');put('profiles',section.fascicles.length+' fascicle profiles');
    put('av',trial.amplitude.toFixed(2));put('speedlabel',trial.frequency?'Frequency':'Speed');put('sv',trial.frequency?trial.frequency+' Hz':trial.speed.toFixed(2)+'×');
    $('dirbox').hidden=!['stretch','edge'].includes(stimulus);
    const active=trial.fibers.filter(f=>f.spikes.length).length;
    put('trialcount',fmt(active)+' of '+fmt(count)+' axons fired');
    put('help',model.stimuli.find(s=>s.id===stimulus).description+' Colors mark fiber types. Counts show firing / sampled.');
    $('legend').innerHTML=keys.map(type=>{
      const arr=trial.fibers.filter(f=>f.type===type);
      return '<button data-type="'+type+'" style="--c:'+color(type)+'"><i></i>'+type+' · '+short[type]+'<em>'+arr.filter(f=>f.spikes.length).length+' / '+arr.length+'</em></button>';
    }).join('');
    $('fasc').innerHTML=section.fascicles.map(p=>'<option value="'+p.id+'">F'+p.id+'</option>').join('');
    family();focus();draw();
  }
  function setView(v){
    view=v;nerve.view(v);pressed('views','view',v);
    $('in').disabled=$('out').disabled=v==='axon';
    if(v==='axon'){
      $('playrate').value='.005';
      setMode('zoom');
      if(selected().emitted.length)jump(Math.max(0,selected().emitted.find(e=>e>=t)??selected().emitted[0])+.45*selected().delay);
    }else if($('playrate').value==='.005'){
      $('playrate').value='.1';setMode('units');
    }
    draw();
  }
  function setMode(m){
    mode=m;pressed('modes','mode',m);$('pin').hidden=m!=='units';needsPaint=true;
    if(m==='zoom'&&selected().spikes.length){
      jump(selected().spikes.reduce((a,b)=>Math.abs(a-t)<Math.abs(b-t)?a:b));
    }else draw();
  }
  function preset(stimulus,keep=false){
    $('stim').value=stimulus;
    if(keep){cx=selected().x;cy=selected().y;$('dir').selectedIndex=Math.round(selected().preferred*4/Math.PI)%8}
    if(keep){$('speed').value=1;$('amp').value=1}
    regenerate();jump(selected().spikes[0]??trial.fibers.find(f=>f.spikes.length)?.spikes[0]??195);
  }
  function family(){
    const list=[['Aα',16,100,'Motor and spindle inputs'],['Aβ',10,56,'Touch and pressure'],['Aγ',5,25,'Motor to muscle spindles'],['Aδ',3,18,'Cold and fast pain'],['B',2,9,'Preganglionic autonomic'],['C',1,1,'Warmth, slow pain and some touch']];
    $('familyrows').innerHTML=list.map(([name,d,v,s])=>'<div><svg width="58" height="58" viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="'+d*1.65+'" fill="currentColor"/><circle cx="29" cy="29" r="'+(name==='C'?d*1.65:d*1.06)+'" fill="#cf9366"/></svg><span>'+name+' · '+s+'<br><small>'+d+' µm · '+v+' m/s · '+(trial.distance/v).toFixed(2)+' ms over '+trial.distance+' mm</small></span></div>').join('');
  }
  function toggleFull(){
    const v=document.getElementById('pathway').classList.toggle('tn-full');put('expand',v?'Close ×':'Expand ↗');
    $('expand').setAttribute('aria-expanded',String(v));
    needsPaint=true;draw();
  }
  function start(){
    theme();
    model.stimuli.forEach(s=>$('stim').add(new Option(s.name,s.id)));
    $('types').innerHTML=keys.map(k=>'<button data-type="'+k+'">'+k+'</button>').join('');
    $('references').innerHTML='<p>Seed 42 · 1 ms integration for ramp stimuli · 2.4 ms refractory period · conduction range 36–73 m/s · 30 Hz flutter and 200 Hz vibration at default speed. The first four axons are near the center for comparison. Unit traces widen spikes to stay legible. Detail shows the template on its own time scale.</p>'+model.sources.map(s=>'<a href="'+s.url+'">'+s.title+' ↗</a>').join('');
    $('stim').onchange=e=>preset(e.target.value);
    for(const k of ['amp','speed','dir','count','dist'])$(k).oninput=regenerate;
    $('id').onchange=e=>select(e.target.value);
    $('id').onkeydown=e=>{if(e.key==='Enter')select(e.target.value)};
    $('fasc').onchange=e=>{
      const units=trial.fibers.filter(f=>f.bundle===Number(e.target.value));
      select(units.reduce((a,b)=>a.spikes.length>=b.spikes.length?a:b).id);setView('bundle');
    };
    $('views').onclick=e=>{if(e.target.dataset.view)setView(e.target.dataset.view)};
    $('modes').onclick=e=>{if(e.target.dataset.mode)setMode(e.target.dataset.mode)};
    $('pin').onclick=()=>{pins=pins.includes(id)?pins.filter(q=>q!==id):[id,...pins].slice(0,5);focus();draw()};
    $('legend').onclick=$('types').onclick=$('skin').onclick=e=>{const k=e.target.closest('[data-type]');if(k)pickType(k.dataset.type)};
    $('skin').onkeydown=e=>{
      const k=e.target.closest('[data-type]');
      if(k&&(e.key==='Enter'||e.key===' ')){e.preventDefault();pickType(k.dataset.type);$('skin').querySelector('[data-type="'+selected().type+'"]').focus()}
    };
    $('plot').onclick=e=>{
      const r=$('plot').getBoundingClientRect(),{start,end,x0,x1,y0,y1}=plotInfo,x=e.clientX-r.left,y=e.clientY-r.top;
      if(mode!=='zoom'&&y>=y0&&y<y1){
        const v=(y-y0)/(y1-y0);
        select(mode==='units'?rows[Math.floor(rows.length*v)]:1+Math.floor(trial.count*v),false);
      }
      if(x>=x0&&x<=x1)jump(start+(x-x0)/(x1-x0)*(end-start));
    };
    $('nerve').onkeydown=$('plot').onkeydown=e=>{
      if(['ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();select(id+(['ArrowDown','ArrowRight'].includes(e.key)?1:-1))}
    };
    $('in').onclick=()=>{nerve.zoom(1);draw()};$('out').onclick=()=>{nerve.zoom(-1);draw()};$('home').onclick=()=>{nerve.zoom(0);draw()};
    $('play').onclick=play;$('prev').onclick=()=>next(-1);$('next').onclick=()=>next(1);$('clock').oninput=e=>jump(+e.target.value);$('rewind').onclick=()=>jump(0);
    $('expand').onclick=toggleFull;
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('pathway').classList.contains('tn-full'))toggleFull()});
    $('target').onclick=()=>{cx=selected().x;cy=selected().y;regenerate()};
    $('center').onclick=()=>{cx=cy=.5;regenerate()};
    $('demo').onclick=()=>{preset(demo[selected().type],true);play()};
    $('pad').onclick=e=>{const r=e.currentTarget.getBoundingClientRect();cx=clamp((e.clientX-r.left)/r.width);cy=clamp((e.clientY-r.top)/r.height);regenerate()};
    $('pad').onkeydown=e=>{
      if(!e.key.startsWith('Arrow'))return;e.preventDefault();
      cx=clamp(cx+.05*((e.key==='ArrowRight')-(e.key==='ArrowLeft')));cy=clamp(cy+.05*((e.key==='ArrowDown')-(e.key==='ArrowUp')));regenerate();
    };
    $('reset').onclick=()=>{
      pins=[];id=1;cx=cy=.5;$('count').value=512;$('speed').value=1;$('amp').value=1;$('dir').selectedIndex=0;$('dist').value=200;
      $('playrate').value='.1';$('nchan').value='32';setView('cut');setMode('units');preset('press');jump(195);
    };
    $('save').onclick=()=>{
      const {stimulus,count,amplitude,speed,distance,angle,duration,frequency,seed}=trial;
      const data={format:'tactile-nerve/1',provenance:'Synthetic tactile events. No human recordings.',units:{time:'ms',velocity:'m/s',diameter:'µm',distance:'mm',px:'µm',py:'µm',angle:'degrees',preferred:'radians',x:'normalized',y:'normalized',rate:'Hz'},stimulus,count,amplitude,speed,distance,angle,duration,frequency,seed,cx,cy,selected:id,time:t,section:section.source,fibers:trial.fibers};
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download='Tactile-'+stimulus+'-'+count+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    };
    $('load').hidden=true;
    regenerate();
    window.humanPanel(examples,fingertip);
    const ro=new ResizeObserver(()=>{needsPaint=true;draw()});
    for(const k of ['nerve','plot','pad','single'])ro.observe($(k));
    new MutationObserver(()=>{theme();regenerate()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
    if(location.hash){const sectionEl=document.getElementById(location.hash.slice(1));if(root.contains(sectionEl))sectionEl.scrollIntoView()}
  }
  start();
};
