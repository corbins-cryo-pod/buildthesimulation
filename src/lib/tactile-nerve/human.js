// Replay published spike times in a separate time domain. No synthesized voltage.
window.humanPanel=function humanPanel(examples,fingertip){
  const el=id=>document.getElementById('tn-'+id);
  const cv=el('realplot'),ctx=cv.getContext('2d'),sel=el('realunit'),view=el('realview');
  const seek=el('realseek'),play=el('realplay'),prev=el('realprev'),next=el('realnext');
  el('realisi').style.cssText='flex:0 1 368px;min-height:1.3em';
  let tip,source,records,ms,rows,active=0,time=0,frame=0,last=0,left,right,pitch,top;
  const key=r=>tip?r.gesture:r.unit;
  const gap=(r,i)=>i>0?r.spikesMs[i]-r.spikesMs[i-1]:null;
  const rowName=r=>tip?r.type:r.gesture;
  function choose(finger){
    tip=finger; source=tip?fingertip:examples; records=source.records; ms=source.durationMs;
    el('tip').setAttribute('aria-pressed',String(tip));
    el('arm').setAttribute('aria-pressed',String(!tip));
    el('unitlabel').textContent=tip?'Plate':'Unit';
    el('realintro').textContent=tip
      ?'A glass plate presses against a fingertip, slides, then reverses. Compare two human median nerve recordings from different fingers and separate trials.'
      :'Compare tapping, stroking and holding in three separate recordings from one human radial nerve fiber serving the forearm.';
    sel.replaceChildren();
    const keys=new Set();
    for(const r of records){
      if(!keys.has(key(r)))sel.add(new Option(tip?r.gesture:r.type+'  ·  '+r.unit,key(r)));
      keys.add(key(r));
    }
    seek.max=ms; seek.step=tip?1:.1;
    const credit=el('credit');
    credit.replaceChildren(document.createTextNode(source.credit+' '));
    for(const [url,title] of [[source.doi,'Data'],[source.paper,'Study'],[source.licenseURL,source.license]]){
      const link=document.createElement('a');link.href=url;link.textContent=title;
      credit.append('  ·  ',link);
    }
    change();
  }
  function change(){
    pause(); active=0;time=0;
    rows=records.filter(r=>key(r)===sel.value);
    if(tip)rows.sort((a,b)=>a.type===b.type?0:a.type==='SA-I'?-1:1);
    cv.style.height=tip?'358px':'310px';
    el('realn').textContent='Measured · '+(ms/1000)+' s';
    const hold=r=>r.spikesMs.filter(t=>t>=800&&t<1700).length;
    const note=tip
      ?'Between 0.8 and 1.7 seconds, before the plate moved, the middle finger SA-I unit fired '+hold(rows[0])+' times. The index finger FA-I unit '+(hold(rows[1])?'fired '+hold(rows[1])+' times':'stayed silent')+'. Shading tracks plate movement. Local slip can begin at a different time. The coating reduces friction.'
      :'Each row starts at its first retained spike. Contact onset is unknown, so these rows cannot establish onset latency. The source labels describe individual examples. The study excluded SA-I from its classification analysis.';
    el('realnote').textContent=note+' The ticks show spike times. Rate is the reciprocal of the preceding interval. Neither view contains voltage samples.';
    cv.setAttribute('aria-label',rows.map(r=>rowName(r)+' '+r.unit+', trial '+r.trial+', '+r.count+' spikes.').join(' '));
    draw();
  }
  function draw(){
    const w=cv.clientWidth,h=cv.clientHeight,dpr=Math.min(3,window.devicePixelRatio||1);
    if(!w||!h)return;
    if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){
      cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const small=w<580,dark=document.documentElement.dataset.theme==='dark';
    const legend=tip?(dark?'White':'Dark')+' line · Normal force  /  Blue line · Tangential force':'Time from first retained spike';
    if(el('reallegend').textContent!==legend)el('reallegend').textContent=legend;
    const [paper,ink,muted,grid,accent,sa,fa]=dark?
      ['#1d2021','#f8f2df','#cecabd','#555650','#8cbcf1','#ff9878','#69d6bd']:
      ['#fbf8f0','#242522','#625e56','#dcd6c9','#43668a','#a04126','#17655f'];
    const rate=view.value==='isi';
    const line=(x1,y1,x2,y2,col,lw=1)=>{
      ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineWidth=lw;ctx.strokeStyle=col;ctx.stroke();
    };
    const rect=(x,y,ww,hh,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,ww,hh)};
    const text=(s,x,y,c=ink,align='left',font=small?'11px monospace':'12px monospace')=>{
      ctx.font=font;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=c;ctx.fillText(s,x,y);
    };
    left=small?82:148; right=w-(small?17:32);top=tip?28:14;pitch=(h-top-31)/rows.length;
    const X=t=>left+t/ms*(right-left);
    const limit=Math.ceil(Math.max(...rows.flatMap(r=>r.spikesMs.map((_,i)=>gap(r,i)?1000/gap(r,i):0)))/50)*50;
    rect(0,0,w,h,paper);
    if(tip){
      text('Force · N',10,15,muted);
      text(small?'Slide':'Plate advances',X((rows[0].forwardMs+rows[0].forwardEndMs)/2),15,ink,'center');
      text(small?'Return':'Plate returns',X((rows[0].backwardMs+rows[0].backwardEndMs)/2),15,ink,'center');
    }
    const tick=small?2000:1000;
    for(let t=0;t<=ms;t+=tick){
      if(t>0&&t<ms&&X(ms)-X(t)<40)continue;
      line(X(t),top,X(t),h-31,grid);
      if(t<ms)text(String(t/1000),X(t),h-15,muted,'center');
    }
    text(ms/1000+' s',right+8,h-15,muted,'right');
    text('Time',10,h-15,muted);
    rows.forEach((r,j)=>{
      const y=top+j*pitch,b=y+pitch-11,c=r.type==='FA-I'?fa:r.type==='SA-I'?sa:[sa,fa,accent][j];
      const maxBar=tip?46:pitch-23;
      if(j===active){rect(0,y,left,pitch,c+'0f');rect(0,y,3,pitch,c);}
      line(0,y,w,y,grid);
      text(rowName(r),10,y+19,c,'left',small?'bold 15px Georgia':'bold 18px Georgia');
      if(tip){
        text(r.finger,10,y+38,ink);text(r.unit,10,y+54,muted);
        text('Trial '+r.trial,10,y+70,muted);
        const fy=f=>y+11+(7-f)*8;
        for(const [a,d] of [[r.forwardMs,r.forwardEndMs],[r.backwardMs,r.backwardEndMs]]){
          rect(X(a),y,X(d)-X(a),pitch,accent+'16');
        }
        for(const value of [0,4]){
          line(left,fy(value),right,fy(value),value?grid:muted,.7);
          text(String(value),left-5,fy(value),muted,'right');
        }
        for(const [a,col] of [[r.normalN,ink],[r.tangentialN,accent]]){
          ctx.beginPath();ctx.strokeStyle=col;ctx.lineWidth=1.5;
          a.forEach((v,i)=>ctx.lineTo(X(i*source.forceStepMs),fy(v)));ctx.stroke();
        }
      }else text('Trial '+r.trial,10,y+39,muted);
      text(r.count+' spikes',10,b-22,c);
      text(rate?limit+' Hz ↑':(r.count*1000/ms).toFixed(1)+' /s',10,b-6,muted);
      line(left,b,right,b,grid);
      if(rate)line(left,b-maxBar,right,b-maxBar,grid,.6);
      r.spikesMs.forEach((t,i)=>{
        if(rate&&!i)return;
        const height=rate?1000/gap(r,i)/limit*maxBar:maxBar*.8;
        const local=j===active&&Math.abs(time-t)<.08;
        line(X(t),b,X(t),b-height,local?ink:c,local?2.8:small?1:1.5);
        if(rate||local)rect(X(t)-1.4,b-height-1.5,3,3,local?ink:c);
      });
    });
    line(0,h-31,w,h-31,grid);
    ctx.setLineDash([4,3]);line(X(time),top,X(time),h-31,ink,1.4);ctx.setLineDash([]);
    const r=rows[active],i=r.spikesMs.findLastIndex(t=>t<=time),delta=gap(r,i);
    seek.value=time;
    el('realt').textContent=(time/1000).toFixed(3)+' s';
    el('realisi').textContent=rowName(r)+' '+(i<0?'· No spike yet':'#'+(i+1)+' · '+r.spikesMs[i]+' ms'+(delta?' · Δ'+Number(delta.toFixed(2))+' ms · '+(1000/delta).toFixed(1)+' Hz':''));
    prev.disabled=!r.spikesMs.some(t=>t<time);next.disabled=!r.spikesMs.some(t=>t>time);
  }
  function pause(){cancelAnimationFrame(frame);frame=0;play.textContent='Play'}
  function tick(now){
    time=Math.min(ms,time+Math.max(0,now-last)); last=now;draw();
    if(time<ms)frame=requestAnimationFrame(tick);else pause();
  }
  function step(direction){
    pause();
    const spikes=rows[active].spikesMs;
    const t=direction<0?spikes.findLast(s=>s<time):spikes.find(s=>s>time);
    if(t!==undefined)time=t;
    draw();
  }
  cv.onclick=e=>{
    pause(); const box=cv.getBoundingClientRect();
    active=Math.max(0,Math.min(rows.length-1,Math.floor((e.clientY-box.top-top)/pitch)));
    if(e.clientX-box.left>=left){
      const hit=(e.clientX-box.left-left)/(right-left)*ms;
      time=rows[active].spikesMs.reduce((a,b)=>Math.abs(a-hit)<=Math.abs(b-hit)?a:b);
    }
    draw();
  };
  cv.onkeydown=e=>{
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      active=(active+rows.length+(e.key==='ArrowDown'?1:-1))%rows.length;draw();
    }else step(e.key==='ArrowLeft'?-1:1);
  };
  sel.onchange=change;view.onchange=draw;
  prev.onclick=()=>step(-1); next.onclick=()=>step(1);
  seek.oninput=()=>{pause();time=Number(seek.value);draw()};
  play.onclick=()=>{
    if(frame){pause();return;}
    if(time>=ms)time=0;
    last=performance.now();play.textContent='Pause';frame=requestAnimationFrame(tick);
  };
  el('tip').onclick=()=>choose(true);el('arm').onclick=()=>choose(false);
  el('savehuman').onclick=()=>{
    const data=[['event','unit_type','unit_id','trial','gesture','time_ms','interval_ms','normal_N','tangential_N','data_url','license_url','attribution']];
    for(const r of rows){
      const add=(event,t,interval='',n='',s='')=>data.push([event,r.type,r.unit,r.trial,r.gesture,t,interval,n,s,source.doi,source.licenseURL,source.credit]);
      r.spikesMs.forEach((t,i)=>add('spike',t,i?Number(gap(r,i).toFixed(4)):''));
      if(tip){
        for(const marker of ['contact','forward','forwardEnd','backward','backwardEnd','release'])add(marker,r[marker+'Ms']);
        r.normalN.forEach((v,i)=>add('force',source.forceStepMs*i,'',v,r.tangentialN[i]));
      }
    }
    const csv=data.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    a.download='human-'+(tip?'fingertip':'forearm')+'-'+sel.value.replace(/[^a-z0-9]+/ig,'-')+'.csv';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
  const available=Boolean(fingertip?.records?.length);
  el('tip').hidden=!available; el('arm').hidden=!available;
  choose(available);
  new ResizeObserver(draw).observe(cv);
  new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
};
