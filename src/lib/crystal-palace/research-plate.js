import {atlasCenters} from './neural-atlas-geometry.js';
import {fieldPlane} from './research-model.js';

export const gold='#ffc871',rose='#ff9581',mint='#94d8cc';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function valueAt(trace,times,t){
  let i=1;
  while(i<times.length-1 && times[i]<t)i++;
  const u=clamp((t-times[i-1])/(times[i]-times[i-1]),0,1);
  return trace[i-1]*(1-u)+trace[i]*u;
}

// Signed extracellular potential in the transverse plane during the drive.
// Use a symmetric per-frame scale with a printed numeric bound.
export function potentialMap(result){
  const {n,samples,peak}=fieldPlane(result.setup);
  const plane=document.createElement('canvas');plane.width=plane.height=n;
  const ctx=plane.getContext('2d'),img=ctx.createImageData(n,n);
  samples.forEach((v,i)=>{
    const color=v<0?[51,151,230]:[253,176,76],k=peak?Math.sqrt(Math.abs(v)/peak):0;
    img.data.set([...color,Math.round(k*240)],i*4);
  });
  ctx.putImageData(img,0,0);
  return {plane,peak};
}

export function createSectionPlate(canvas,dispatch){
  const c=canvas.getContext('2d');
  const w=400,h=324;
  canvas.width=w*2;canvas.height=h*2;
  let view,map,fieldSource,drag;
  function point(e){
    const r=canvas.getBoundingClientRect();
    return [(e.clientX-r.left)*w/r.width-w/2,(e.clientY-r.top)*h/r.height-h/2];
  }
  const hitSource=(x,y)=>view.result.contacts[0].path.some(([a,b])=>Math.hypot(a-x,b-y)<7);
  canvas.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return;
    const [x,y]=point(e),nearest=view.result.fibers.find(f=>Math.hypot(x-f.x,y-f.y)<=f.r+1);
    if(hitSource(x,y)){
      canvas.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x,offset:view.result.setup.offset};return;
    }
    if(nearest)dispatch('set',{target:nearest.id});
  };
  canvas.onpointermove=e=>{
    const [x,y]=point(e);
    if(!drag){
      canvas.style.cursor=hitSource(x,y)?'ew-resize':'crosshair';return;
    }
    if(e.pointerId!==drag.id)return;
    const offset=clamp(Math.round(drag.offset+x-drag.x),-20,20);
    if(offset!==view.result.setup.offset)dispatch('set',{offset});
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  function oval(x,y,a,b,fill,edge,line=1,angle=0){
    c.beginPath();c.ellipse(x,y,a,b,angle,0,Math.PI*2);
    if(fill){c.fillStyle=fill;c.fill();}
    if(edge){c.lineWidth=line;c.strokeStyle=edge;c.stroke();}
  }
  function path(points,col,line=1){
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
    c.strokeStyle=col;c.lineWidth=line;c.stroke();
  }
  function label(t,x,y,ink='#d8d7bf',align='left',size=11){
    c.fillStyle=ink;c.textAlign=align;c.font='500 '+size+'px ui-monospace, monospace';c.fillText(t,x,y);
  }
  function draw(t=0){
    const {result:r,layer}=view,{design}=r.setup;
    c.setTransform(2,0,0,2,w,h);
    c.fillStyle='#192725';c.fillRect(-200,-162,400,324);
    for(let i=-200;i<=200;i+=20){
      const ink=i%100===0?'#374743':'#263733';
      path([[i,-162],[i,162]],ink,.65);path([[-200,i],[200,i]],ink,.65);
    }
    const border='#92a692';
    oval(0,0,121,119,'#32443d',border,1.4);
    oval(0,0,116,114,null,'#728578',.5);
    if(design==='microchannel'){
      for(const [x] of atlasCenters(design)){
        c.fillStyle='#182825';c.fillRect(x-21,-50,42,100);
        c.strokeStyle=border;c.lineWidth=1.5;c.strokeRect(x-27,-56,54,112);c.strokeRect(x-21,-50,42,100);
      }
    }else if(design==='sieve'){
      oval(0,0,108,104,'#48564b',border);
      for(const [x,y] of atlasCenters(design))oval(x,y,23,23,'#182825',border);
    }else{
      for(const [i,[x,y]] of atlasCenters(design).entries()){
        oval(x,y,42,37,'#1c2e2b',border,1.8,i*.42-.45);
        oval(x,y,38.4,33.8,null,'#53695c',.8,i*.42-.45);
      }
      if(design==='cuff')oval(0,0,126,126,null,'#957e5e',3.8);
      else path([[-140,-44],[-47,-39],[41,-35]],'#aa9876',6);
    }
    if(layer==='field')c.drawImage(map.plane,-160,-160,320,320);
    const peak=Math.max(r.target.score,r.rival.score);
    for(const f of r.fibers){
      const ink=f===r.target?gold:f===r.rival&&peak?rose:mint;
      const k=layer==='response'?(peak?clamp(valueAt(f.trace,r.times,t)/peak,0,1):0):1;
      if(layer==='response'&&k>.01)oval(f.x,f.y,f.r+k*6,f.r+k*6,ink+'4d');
      oval(f.x,f.y,f.r,f.r,'#15231f',ink,1.25);
      c.globalAlpha=.18+.82*k;
      oval(f.x,f.y,f.r*.59,f.r*.59,ink);c.globalAlpha=1;
    }
    c.lineCap='round';
    for(const item of r.contacts.filter(b=>!b.remote)){
      path(item.path,'#131a17',2*item.r+2);
      path(item.path,item.role==='source'?gold:'#99caff',2*item.r);
    }
    c.lineCap='butt';
    function annotate(f,side,ink,dy){
      const y=clamp(f.y+dy,-105,105);
      path([[f.x+side*6,f.y],[side*125,y],[side*151,y]],ink,.85);
      label(f.id,side*155,y+4,ink,side>0?'left':'right',14);
    }
    annotate(r.target,1,gold,-18);if(peak)annotate(r.rival,-1,rose,18);
    path([[-180,139],[-180,144],[-155,144],[-155,139]],'#eee6d4',1.4);
    label('25 µm',-148,146);
    label(layer==='field'?'±'+map.peak.toPrecision(3)+' mV · √ scale':layer==='response'?t.toFixed(3)+' ms':'z = 0 µm',180,146,'#ded9bf','right');
  }
  return {paint(next){
    view=next;
    if(next.layer==='field' && fieldSource!==next.result){
      map=potentialMap(next.result);fieldSource=next.result;
    }
    draw(next.phase??0);
  },tick(seconds){if(view?.layer==='response'&&view.phase===null)draw(seconds%4/4);}};
}

export function drawScope(canvas,{result,baseline}){
  const w=332,h=156,c=canvas.getContext('2d');
  canvas.width=w*2;canvas.height=h*2;c.scale(2,2);
  const curves=[[result,result.target,gold],[result,result.rival,rose]];
  if(baseline)curves.unshift([baseline,baseline.target,'#c5d0cb']);
  const samples=curves.flatMap(([,f])=>f.trace);
  const max=Math.max(...samples,0.00001),min=Math.min(...samples,0);
  const x=t=>12+t*(w-24),y=v=>16+110*(max-v)/(max-min);
  c.fillStyle='#172321';c.fillRect(0,0,w,h);
  c.fillStyle='#ffffff0e';c.fillRect(12,12,x(result.setup.width/1000)-12,118);
  for(let i=0;i<=10;i++){
    c.fillStyle='#3c4e47';c.fillRect(x(i/10),12,.65,118);
    if(i%2===0)c.fillRect(12,16+11*i,308,.65);
  }
  c.fillStyle='#84958d';c.fillRect(12,y(0),308,1);
  for(const [r,f,ink] of curves){
    c.strokeStyle=ink;c.lineWidth=1.9;c.setLineDash(r===baseline?[4,3]:[]);
    c.beginPath();f.trace.forEach((v,i)=>c.lineTo(x(r.times[i]),y(v)));c.stroke();
  }
  c.fillStyle='#d6ddce';c.font='11px monospace';c.fillText('0',12,145);c.fillText('0.5',156,145);
  c.fillText('1 ms',292,145);
  c.textAlign='right';c.fillText((Math.max(...samples)||0).toPrecision(3)+' mV',318,12);
}
