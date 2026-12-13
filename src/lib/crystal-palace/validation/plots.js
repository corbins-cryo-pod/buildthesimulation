export const colors=['#ffbd70','#cab4ff','#7ef1d8','#ff95ad'];
export function context(canvas){
  const w=canvas.clientWidth||720,h=canvas.clientHeight||290;
  const ratio=Math.min(2,window.devicePixelRatio||1);
  canvas.width=w*ratio;canvas.height=h*ratio;
  const ctx=canvas.getContext('2d');
  ctx.scale(ratio,ratio);
  return {ctx,w,h};
}
export function graph(ctx,w,h,series,p,cursor=null,font=12){
  const left=font*3.9,right=w-font*1.4,bottom=h-font*2.3,top=font*2;
  const n=series.find(s=>s.v)?.v.length;
  const total=(n-1)*p.sampleMs;
  const min=Math.floor(Math.min(-90,...series.map(s=>s.v?Math.min(...s.v):0))/20)*20;
  const max=Math.ceil(Math.max(20,...series.map(s=>s.v?Math.max(...s.v):0))/20)*20;
  const X=t=>left+(right-left)*t/total,Y=v=>bottom-(bottom-top)*(v-min)/(max-min);
  ctx.fillStyle='#102d30';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#1a393a';ctx.fillRect(X(p.start),top,X(p.start+p.duration)-X(p.start),bottom-top);
  function line(a,b,x,y,color='#355254'){
    ctx.strokeStyle=color;ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(x,y);ctx.stroke();
  }
  ctx.fillStyle='#bbd1ce';ctx.font=font+'px monospace';ctx.textAlign='right';
  const step=max-min>190?50:max-min>125?40:20;
  for(let v=Math.ceil(min/step)*step;v<=max;v+=step){
    line(left,Y(v),right,Y(v));ctx.fillText(v,left-8,Y(v)+4);
  }
  ctx.fillText('mV',left-8,font*1.25);
  const count=w<480?4:6;
  ctx.textAlign='center';
  for(let i=0;i<=count;i++){
    const t=i*total/count;
    line(X(t),top,X(t),bottom);ctx.fillText(+t.toFixed(1),X(t),bottom+font*1.45);
  }
  ctx.fillText('ms',left*.45,bottom+font*1.45);
  ctx.strokeStyle='#9bb7b2';ctx.lineWidth=1;ctx.beginPath();
  const t=p.start,end=t+p.duration,base=font,down=1.55*font,up=.45*font;
  const stepY=p.amp>0?up:down;
  const cmd=!p.amp?[[0,base],[total,base]]:p.biphasic?
    [[0,base],[t,base],[t,down],[t+.2,down],[t+.2,base],[t+.3,base],[t+.3,up],[end,up],[end,base],[total,base]]:
    [[0,base],[t,base],[t,stepY],[end,stepY],[end,base],[total,base]];
  for(const [x,y] of cmd)ctx.lineTo(X(x),y);
  ctx.stroke();
  for(const i of [0,3,2,1]){
    const s=series[i];if(!s?.v||s.off)continue;
    ctx.strokeStyle=colors[i];ctx.lineWidth=font*(i===1 ? .13 : .16);
    if(i===1)ctx.setLineDash([6,6]);
    ctx.beginPath();
    s.v.forEach((v,k)=>ctx.lineTo(X(k*p.sampleMs),Y(v)));
    ctx.stroke();ctx.setLineDash([]);
  }
  if(cursor!==null){
    const x=X(cursor*p.sampleMs);line(x,top,x,bottom,'#ffefba');
    series.forEach((s,i)=>{if(!s.v||s.off)return;ctx.fillStyle=colors[i];ctx.beginPath();ctx.arc(x,Y(s.v[cursor]),4,0,2*Math.PI);ctx.fill();});
  }
  return {left,right,n};
}
export function anatomy(canvas,nodes,angle){
  const {ctx,w,h}=context(canvas);
  const rotate=([x,y,z])=>[x*Math.cos(angle)-z*Math.sin(angle),-y];
  const paths=nodes.map(n=>n.pathUm.map(rotate)), all=paths.flat();
  const xs=all.map(q=>q[0]),ys=all.map(q=>q[1]);
  const x=Math.min(...xs),y=Math.min(...ys),width=Math.max(...xs)-x,height=Math.max(...ys)-y;
  const scale=Math.min((w-30)/width,(h-28)/height);
  ctx.translate((w-width*scale)/2-x*scale,(h-height*scale)/2-y*scale);
  for(const [i,n] of nodes.entries()){
    if(!n.areaUm2)continue;
    ctx.strokeStyle=n.sectionType==='axon'?'#d26832':n.sectionType==='apic'?'#187162':'#173e3c';
    ctx.lineWidth=Math.max(.85,scale*n.diameterUm);ctx.lineCap='round';
    ctx.beginPath();for(const point of paths[i])ctx.lineTo(point[0]*scale,point[1]*scale);
    ctx.stroke();
  }
  ctx.fillStyle='#bd592b';ctx.beginPath();ctx.arc(0,0,Math.max(3,scale*7),0,2*Math.PI);ctx.fill();
  ctx.setTransform(1,0,0,1,0,0);
}
