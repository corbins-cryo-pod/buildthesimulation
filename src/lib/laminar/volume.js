import { LAYERS } from './population.js';
import { pigments,particles } from './particles.js';

export function createVolume(stage,pop,select) {
  const canvas=stage.querySelector('.tissue'), overlay=stage.querySelector('.overlay');
  const ctx=overlay.getContext('2d');
  const render=particles(canvas,pop);
  const style=getComputedStyle(stage);
  const ink=style.getPropertyValue('--scene-text').trim();
  const muted=style.getPropertyValue('--scene-muted').trim();
  const labelFont=style.getPropertyValue('--font-body').trim();
  let yaw=.45, tilt=.21, zoom=1, slice=0, anchor=[0,pop.height/2,0], drag, changed=true;
  let view, lastId, lastDim;
  function layout(id,dim) {
    const w=stage.clientWidth,h=stage.clientHeight,dpr=Math.min(1.65,window.devicePixelRatio||1);
    if(!w||!h) return;
    for(const el of [canvas,overlay]) {
      if(el.width!==Math.round(w*dpr)||el.height!==Math.round(h*dpr)) {
        el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);changed=true;
      }
    }
    if(lastId!==id || dim!==lastDim) changed=true;
    lastId=id;lastDim=dim;
    const center=zoom>1||slice?anchor:[0,pop.height/2,0];
    const ca=Math.cos(yaw),sa=Math.sin(yaw),cb=Math.cos(tilt),sb=Math.sin(tilt);
    const u=[ca,0,sa],v=[-sa*sb,cb,ca*sb],n=[-sa*cb,-sb,ca*cb];
    const scale=Math.min((h-57)/2290,(w-74)/1820)*zoom;
    function project(x,y,z) {
      x-=center[0];y-=center[1];z-=center[2];
      return [w/2+(x*u[0]+z*u[2])*scale,h/2+(x*v[0]+y*v[1]+z*v[2])*scale,
        x*n[0]+y*n[1]+z*n[2]];
    }
    return {w,h,dpr,center,u,v,scale,project,clip:slice?slice/2:3000,changed,dim};
  }
  function draw({id,pad,probes,active,atlas,evoked,showField}) {
    view=layout(id,atlas ? .10 : 1);
    if(!view)return;
    const {dpr,w,h,project,scale}=view;
    render(view);changed=false;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    const line=(points,stroke,width=1)=>{
      ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.beginPath();
      for (const p of points)ctx.lineTo(p[0],p[1]);
      ctx.stroke();
    };
    const label=(text,x,y,fill=ink,font='13px '+labelFont,align='left')=>{
      ctx.fillStyle=fill;ctx.font=font;ctx.textAlign=align;ctx.fillText(text,x,y);
    };
    if (zoom===1&&!slice) {
      const a=pop.width/2,b=pop.depth/2;
      const corners=y=>[[-a,y,-b],[a,y,-b],[a,y,b],[-a,y,b]].map(q=>project(...q));
      const top=corners(0),bottom=corners(pop.height);
      const left=top.reduce((v,p,i)=>p[0]<top[v][0]?i:v,0);
      for(let i=0;i<4;i++)line([top[i],bottom[i]],'#c3e2e933');
      for (let k=0;k<=6;k++) {
        const level=LAYERS[k]?.top??pop.height,cs=corners(level);
        line([...cs,cs[0]],k===0||k===6?'#c3e2e964':'#c3e2e91e');
        if(k===6)continue;
        const [x,y]=corners((level+LAYERS[k].bottom)/2)[left];
        line([[x-11,y],[x-2,y]],pigments[k]);
        label(LAYERS[k].name,x-15,y+4,pigments[k],'bold 13px '+labelFont,'right');
      }
    }
    const pt=project(pop.x[id],pop.y[id],pop.z[id]);
    if(atlas) {
      const base=[pop.x[id],pop.y[id],pop.z[id]];
      for (const node of atlas.nodes) {
        if(!node.areaUm2)continue;
        const path=node.pathUm.map(([x,y,z])=>project(base[0]+x,base[1]+z,base[2]-y));
        line(path,node.sectionType==='axon'?'#ff9663':'#ffe9b8',Math.max(1.25,node.diameterUm*scale));
      }
    }
    if(showField) {
      const ring=(r,y)=>Array.from({length:41},(_,i)=>project(pad.x+r*Math.cos(i*Math.PI/20),pad.y+y,pad.z+r*Math.sin(i*Math.PI/20)));
      ctx.setLineDash([4,3]);
      for (const y of [0,250])line(ring(250,y),'#f0ae79ad');
      for (const dx of [-250,250])line([project(pad.x+dx,pad.y,pad.z),project(pad.x+dx,pad.y+250,pad.z)],'#f0ae7999');
      ctx.setLineDash([]);
    }
    if(evoked&&!atlas) {
      ctx.fillStyle='#ff8050';
      for (const {id:i} of evoked) {
        if(Math.abs(pop.z[i]-view.center[2])>view.clip)continue;
        const [x,y]=project(pop.x[i],pop.y[i],pop.z[i]);
        ctx.beginPath();ctx.arc(x,y,Math.max(1.7,scale*3),0,2*Math.PI);ctx.fill();
      }
    }
    function electrode(p,color,text,offset) {
      const tip=project(p.x,p.y,p.z),top=project(p.x,-55,p.z);
      const [x,y]=tip;
      line([top,tip],'#071318cc',4);line([top,tip],color,1.4);
      const r=Math.max(3,(p===pad?25:10)*scale);
      ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,r,Math.max(2,r*Math.abs(Math.sin(tilt))),0,0,Math.PI*2);ctx.fill();
      if(x<0||x>w||y<0||y>h)return;
      const lx=x+offset;
      line([tip,[lx,y-14]],color);
      ctx.fillStyle=style.getPropertyValue('--scene-panel');ctx.fillRect(lx-14,y-23,28,17);
      label(text,lx,y-11,color,'bold 11px monospace','center');
    }
    if(atlas)ctx.globalAlpha=.32;
    for(const p of probes)electrode(p,p===active?'#a3f1fa':'#7db2bc','E'+p.number,29);
    electrode(pad,'#ffad6d','S',-28);
    ctx.globalAlpha=1;
    const r=Math.max(8,pop.diameter[id]*scale*.7);
    ctx.beginPath();ctx.arc(pt[0],pt[1],r,0,2*Math.PI);
    ctx.strokeStyle='#172021';ctx.lineWidth=3;ctx.stroke();
    ctx.strokeStyle='#fff0b4';ctx.lineWidth=1.5;ctx.stroke();
    const len=zoom>6?50:zoom>2?100:250;
    line([[16,h-20],[16,h-16],[16+len*scale,h-16],[16+len*scale,h-20]],ink,1.5);
    label(len+' µm',16,h-26);
    label((slice?slice+' µm section  ·  ':'')+zoom.toFixed(1)+'×',w-14,h-16,muted,'13px '+labelFont,'right');
  }
  function pick(x,y) {
    let best=Infinity, id=-1;
    if (!view)return;
    for(let i=0;i<pop.count;i++) {
      if(Math.abs(pop.z[i]-view.center[2])>view.clip)continue;
      const [a,b,z]=view.project(pop.x[i],pop.y[i],pop.z[i]);
      const dist=(a-x)**2+(b-y)**2;
      if(dist>Math.max(8,pop.diameter[i]*view.scale/2)**2)continue;
      const score=dist-.003*z;
      if(score<best){best=score;id=i;}
    }
    if(id>=0)select(id);
  }
  function focus(id) {anchor=[pop.x[id],pop.y[id],pop.z[id]];changed=true;}
  function magnify(factor){zoom=Math.max(1,Math.min(24,zoom*factor));changed=true;}
  overlay.onpointerdown=e=>{
    drag={x:e.clientX,y:e.clientY,yaw,tilt};overlay.setPointerCapture(e.pointerId);
  };
  overlay.onpointermove=e=>{
    if(!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)<4&&!drag.moved)return;
    drag.moved=true;yaw=drag.yaw+.008*dx;tilt=Math.max(-1.22,Math.min(1.22,drag.tilt+.007*dy));changed=true;
  };
  overlay.onpointerup=e=>{
    if(drag&&!drag.moved)pick(e.offsetX,e.offsetY);
    drag=null;
  };
  overlay.onpointercancel=()=>{drag=null;};
  overlay.onwheel=e=>{e.preventDefault();magnify(Math.exp(-.0015*e.deltaY));};
  overlay.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=e.key==='ArrowLeft'?-.1:.1;
    else if(e.key==='+'||e.key==='-')magnify(e.key==='+'?1.3:1/1.3);
    else return;
    e.preventDefault();changed=true;
  };
  return {draw,focus,magnify,setSlice(um){slice=um;changed=true;},
    reset(){zoom=1;yaw=.45;tilt=.21;changed=true;},
    inspect(factor=5){zoom=factor;changed=true;}};
}
