const ink='#e9eee2',muted='#aac7c2',colors=['#99f2d4','#f4c286','#d1baff'],line='#39615d';
function plot(canvas,render) {
  const state={};
  const paint=()=>{
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height||!state.data)return;
    const scale=Math.min(devicePixelRatio||1,3);
    canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
    const c=canvas.getContext('2d');
    c.scale(scale,scale);
    c.font=(width<520?11:12)+'px ui-monospace,Consolas,monospace';
    c.textBaseline='middle';
    const stroke=(x,y,x1,y1,col=line)=>{
      c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.strokeStyle=col;c.lineWidth=1;c.stroke();
    };
    const text=(s,x,y,align='left',col=muted)=>{
      c.textAlign=align;c.fillStyle=col;c.fillText(s,x,y);
    };
    state.hit=render({c,width,height,stroke,text},state.data);
  };
  new ResizeObserver(paint).observe(canvas);
  canvas.addEventListener('click',event=>{
    const rect=canvas.getBoundingClientRect();
    state.hit?.(event.clientX-rect.left,event.clientY-rect.top);
  });
  return data=>{state.data=data;paint();};
}

export const eventsPlot=(canvas,choose)=>plot(canvas,({c,width:w,height:h,stroke,text},data)=>{
  const {sweeps,index,selected,full}=data,small=w<500;
  const maxTime=Math.max(...sweeps.flatMap(s=>[s.observedMs,s.predictedMs[4],s.predictedMs[index]]).filter(Number.isFinite));
  const limit=full||maxTime>6?20:6;
  const left=small?47:64, right=w-(small?54:75),top=29,bottom=h-36;
  const row=(bottom-top)/sweeps.length;
  const x=t=>t===null ? w-(small?19:29) : left+t*(right-left)/limit;
  text('pA',left-9,11,'right');text('First spike (ms)',left,11);
  text('None',x(null),11,'center');
  c.fillStyle='#ffce8b18';c.fillRect(left,top,x(3)-left,bottom-top);
  const ticks=limit===6?(small?[0,2,4,6]:[0,1,2,3,4,5,6]):(small?[0,5,10,15,20]:[0,2.5,5,7.5,10,12.5,15,17.5,20]);
  for(const t of ticks){
    stroke(x(t),top,x(t),bottom);
    text(t,x(t),bottom+16,'center');
  }
  stroke((right+x(null))/2,top,(right+x(null))/2,bottom);
  sweeps.forEach((s,i)=>{
    const y=top+(i+.5)*row,dy=Math.min(7,row*.28),r=Math.min(4.3,dy*.48);
    if(i===selected){
      c.fillStyle='#f4f5d715';c.fillRect(0,y-row/2,w,row);
      c.fillStyle=colors[0];c.fillRect(0,y-row/2,3,row);
    }
    stroke(0,y+row/2,w,y+row/2,line);
    text(Math.round(s.incrementPa),left-9,y,'right',i===selected?ink:muted);
    const points=[s.observedMs,s.predictedMs[4],s.predictedMs[index]];
    points.forEach((t,j)=>{
      const cy=y+dy*(j-1),cx=x(t);
      c.fillStyle=colors[j];c.strokeStyle=colors[j];c.lineWidth=1.55;
      if(j===0){c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.fill();}
      if(j===1){c.beginPath();c.moveTo(cx,cy-r-1);c.lineTo(cx+r+1,cy);c.lineTo(cx,cy+r+1);c.lineTo(cx-r-1,cy);c.closePath();c.fill();}
      if(j===2)c.strokeRect(cx-r+.5,cy-r+.5,r*2-1,r*2-1);
    });
  });
  return (_,y)=>choose(Math.max(0,Math.min(sweeps.length-1,Math.floor((y-top)/row))));
});

export const voltagePlot=(canvas,choose)=>plot(canvas,({c,width:w,height:h,stroke,text},data)=>{
  const {curves,cursor,max,recording=false}=data,first=recording?1:0;
  const left=w<500?40:51,right=w-14,top=26,bottom=h-32;
  const peak=recording?Math.max(...curves.flatMap(a=>a.slice(0,max).map(Math.abs))):0;
  const min=recording?-Math.max(.01,Math.ceil(peak*10)/10):Math.min(-100,Math.floor(Math.min(...curves.flatMap(a=>a.slice(0,max+1)))/20)*20);
  const high=recording?-min:Math.max(40,Math.ceil(Math.max(...curves.flatMap(a=>a.slice(0,max+1)))/20)*20);
  const x=i=>left+(right-left)*i/max, y=v=>bottom-(bottom-top)*(v-min)/(high-min);
  c.fillStyle='#ffd39119';c.fillRect(x(8),top,x(48)-x(8),bottom-top);
  text(recording?'µV':'mV',left-7,9,'right');text('Pulse',x(8),9,'left','#efc68d');
  for(let i=0;i<=max;i+=max===160?40:80){
    stroke(x(i),top,x(i),bottom);
    text(i*.025,x(i),bottom+15,'center');
  }
  text('Time (ms)',right,9,'right');
  const decimals=high<1?3:high<20?2:1;
  for(let i=0;i<=4;i++){
    const v=min+i*(high-min)/4;
    stroke(left,y(v),right,y(v));
    text(recording?+v.toFixed(decimals):v,left-6,y(v),'right');
  }
  c.save();c.beginPath();c.rect(left,top,right-left,bottom-top);c.clip();
  for(const [k,a] of curves.entries()){
    c.lineWidth=k===0?2.6:1.65;c.lineJoin='round';c.strokeStyle=colors[k];
    c.setLineDash([[],[7,4],[2.5,3.5]][k]);c.beginPath();
    for(let i=first;i<=max;i++){
      const v=a[i-first];if(i===first)c.moveTo(x(i),y(v));else c.lineTo(x(i),y(v));
    }
    c.stroke();
  }
  c.restore();
  if(cursor!=null){
    stroke(x(cursor),top,x(cursor),bottom,'#edead5a0');
    curves.forEach((a,i)=>{
      c.fillStyle=colors[i];c.beginPath();c.arc(x(cursor),y(a[cursor-first]),3.2-i*.65,0,2*Math.PI);c.fill();
    });
  }
  if(choose)return px=>choose(Math.max(first,Math.min(max,Math.round((px-left)*max/(right-left)))));
});

// Traces are averages of disjoint 100 µs intervals. Use the bin center as x.
// Native event times are reported separately and never recomputed here.
export const clampPlot=(canvas,select)=>plot(canvas,({c,width:w,height:h,stroke,text},data)=>{
  const {row,model,k,wide}=data;
  const left=44,right=w-12,top=30,bottom=h-34;
  const start=wide?-20:-2,end=wide?30:10;
  const X=t=>left+(t-start)*(right-left)/(end-start);
  const Y=v=>bottom-(v+120)*(bottom-top)/180;
  const t=i=>-20+(i+.5)/10;
  text('mV',left-8,10,'right');text('3 ms step',X(0),10,'left','#ffce8b');
  text('Time (ms)',right,10,'right');
  c.fillStyle='#ffd39119';c.fillRect(X(0),top,X(3)-X(0),bottom-top);
  for(let v=-120;v<=60;v+=30){
    stroke(left,Y(v),right,Y(v));text(v,left-8,Y(v),'right');
  }
  for(let at=start;at<=end;at+=wide?10:2){
    stroke(X(at),top,X(at),bottom);
    text(at,X(at),bottom+16,'center');
  }
  c.save();c.beginPath();c.rect(left,top,right-left,bottom-top);c.clip();
  const inputs=[row.recordedMv,row[model],row.controlMv];
  const inks=[colors[0],model==='originalMv'?colors[1]:colors[2],'#ffb0ad'];
  for(const i of [2,1,0]){
    c.beginPath();c.strokeStyle=inks[i];c.lineWidth=[2.2,1.9,1.5][i];
    c.setLineDash([[],[7,3],[2,3.5]][i]);
    inputs[i].forEach((v,j)=>j===0?c.moveTo(X(t(j)),Y(v)):c.lineTo(X(t(j)),Y(v)));
    c.stroke();
  }
  c.restore();
  stroke(X(t(k)),top,X(t(k)),bottom,'#edead586');
  inputs.forEach((a,i)=>{
    c.fillStyle=inks[i];c.beginPath();c.arc(X(t(k)),Y(a[k]),3.3-i*.5,0,Math.PI*2);c.fill();
  });
  return px=>select(Math.floor(10*(20+start+(px-left)*(end-start)/(right-left))));
});
