import {useEffect, useMemo, useRef} from 'preact/hooks';
import {voltageColor} from '../../lib/biohybrid/colors.js';

export function Scene({geometry,voltages,focus,options,onSelect,onUnavailable,selected,reset}){
 const mount=useRef(null),scene=useRef(null),current=useRef(null);
 current.current={geometry,voltages,focus,options,selected,onSelect,onUnavailable};
 useEffect(()=>{
   let cancelled=false;
   import('../../lib/biohybrid/scene.js').then(m=>{
     if(cancelled)return;
     const api=m.createBiohybridScene(mount.current,{
       onSelect: node=>current.current.onSelect(node),
       onUnavailable: message=>current.current.onUnavailable(message),
     });
     if(!api)return;
     scene.current=api;
     const c=current.current;
     api.setGeometry(c.geometry);
     api.setOptions(c.options);
     if(c.voltages)api.setFrame(c.voltages);
     if(c.focus)api.focus(c.focus);
     api.selectNode(Number.isInteger(c.selected)?c.selected:-1);
   }).catch(e=>{if(!cancelled)current.current.onUnavailable(e.message);});
   return()=>{cancelled=true;scene.current?.dispose();scene.current=null;};
 },[]);
 useEffect(()=>{scene.current?.setGeometry(geometry);},[geometry]);
 useEffect(()=>{if(voltages)scene.current?.setFrame(voltages);},[voltages]);
 useEffect(()=>{scene.current?.focus(focus);},[focus,reset]);
 useEffect(()=>{scene.current?.setOptions(options);},[options]);
 useEffect(()=>{scene.current?.selectNode(Number.isInteger(selected)?selected:-1);},[selected]);
 return <div ref={mount} class="bh-scene" aria-label="Three-dimensional biohybrid anatomy; drag to orbit, right drag to pan, scroll to zoom"/>;
}

const colorTable=Array.from({length:521},(_,i)=>voltageColor(i/4-90));
const colorFor=v=>colorTable[Math.max(0,Math.min(520,Math.round((v+90)*4)))];

function drawProjection(el, {geometry,nodes,voltages,focus,selected,scaffold,axis,labels,thickness}) {
  const {width:w,height:h}=el.getBoundingClientRect();
  if(!w||!h)return null;
  const dpr=Math.min(devicePixelRatio||1,2);
  if(el.width!==Math.round(w*dpr)||el.height!==Math.round(h*dpr)){
    el.width=Math.round(w*dpr);
    el.height=Math.round(h*dpr);
  }
  const c=el.getContext('2d');
  c.setTransform(dpr,0,0,dpr,0,0);
  c.fillStyle='#122123';c.fillRect(0,0,w,h);
  const compact=w<550;
  const line=(x1,y1,x2,y2,color,lw=1)=>{
    c.strokeStyle=color;c.lineWidth=lw;c.beginPath();
    c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
  };
  const text=(s,x,y,color='#c6d7cb',align='left')=>{
    c.fillStyle=color;c.textAlign=align;
    c.font=(compact?'11px':'12px')+' Arial, sans-serif';
    c.fillText(s,x,y);
  };
  const disc=(x,y,r,fill,stroke,lw=1)=>{
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}
  };
  const contacts=focus?[]:geometry.contacts.filter(n=>n.kind!=='return');
  const sc=geometry.scaffold;
  const points=nodes.flatMap(n=>[n.startUm,n.endUm]);
  for(const p of contacts) {
    points.push(p.positionUm.map(v=>v+p.radiusUm),p.positionUm.map(v=>v-p.radiusUm));
  }
  if(!focus)points.push([0,sc.radiusUm,sc.radiusUm],[0,-sc.radiusUm,-sc.radiusUm]);
  const lo=[0,axis].map(k=>Math.min(...points.map(p=>p[k]))-12);
  const hi=[0,axis].map(k=>Math.max(...points.map(p=>p[k]))+12);
  const side=compact?34:52;
  const scale=Math.min((w-2*side)/(hi[0]-lo[0]),(h-112)/(hi[1]-lo[1]));
  if(scale<=0)return null;
  const x=v=>w/2+(v-(hi[0]+lo[0])/2)*scale;
  const y=v=>h/2-(v-(hi[1]+lo[1])/2)*scale;
  const px=p=>x(p[0]),py=p=>y(p[axis]);
  const ruler=[1,2,5,10,20,50,100,200,500,1000,2000].filter(d=>d*scale<Math.min(96,w*.2)).at(-1)??1;
  const grid=ruler*scale;
  c.lineCap='butt';
  if(grid>2){
    for(let i=x(0)%grid;i<w;i+=grid)line(i,0,i,h,'#233436',.75);
    for(let i=y(0)%grid;i<h;i+=grid)line(0,i,w,i,'#233436',.75);
  }
  line(0,y(0),w,y(0),'#344b4d',1);
  if(!focus&&scaffold){
    const left=x(0),width=x(sc.endUm[0])-left,top=y(sc.radiusUm),height=sc.radiusUm*scale*2;
    c.fillStyle='#8db6aa12';c.fillRect(left,top,width,height);
    c.strokeStyle='#8db6aa73';c.lineWidth=1;c.setLineDash([5,4]);c.strokeRect(left,top,width,height);c.setLineDash([]);
    for (const edge of [left,left+width])line(edge,top,edge,top+height,'#8db6aaad',1);
  }
  c.lineCap='round';
  for(const n of nodes){
    const color=colorFor(voltages?.[n.index]??-65);
    if(n.kind==='soma')disc(px(n.centerUm),py(n.centerUm),Math.max(3,n.diameterUm*scale/2),color,'#c6e2d880');
    else line(px(n.startUm),py(n.startUm),px(n.endUm),py(n.endUm),color,Math.max(1.15,n.diameterUm*scale*thickness));
  }
  if(!focus){
    for(const j of geometry.synapses){
      disc(px(j.positionUm),py(j.positionUm),compact?2:3,j.weightUs?'#f0d29e':'#122123','#ecce9b');
    }
    const shown=new Set();
    for(const contact of contacts){
      const p=contact.positionUm, cx=px(p),cy=py(p),stim=contact.kind==='stim';
      const key=cx+'-'+cy;
      if(shown.has(key))continue;
      shown.add(key);
      const metal=stim?'#ffc98a':'#cbd2ec',r=Math.max(4,contact.radiusUm*scale);
      if(axis===1){
        disc(cx,cy,r,metal+'25',metal,1.3);
        disc(cx,cy,r*.55,null,metal+'b0',.8);
      }else{
        line(cx-r,cy,cx+r,cy,metal,2.5);
        line(cx,cy,cx,cy-15,metal,1.6);
      }
      if(labels){
        const label=stim?'STIM':axis===2?'REC 1–3':contact.id.replace('rec-','R');
        const direction=stim?-1:1;
        const inset=stim?44:axis===2?58:27;
        const lx=stim?Math.max(inset,Math.min(cx-r-9,x(lo[0])-3)):Math.min(w-inset,x(hi[0])+2);
        const ly=Math.max(54, Math.min(h-37,cy-(axis===2?27:compact?13:25)));
        line(cx+direction*r*.65,cy-r*.65,lx,ly,metal+'80',.8);
        text(label,lx+direction*3,ly+4,metal,stim?'right':'left');
      }
    }
  }
  const selectedNode=geometry.nodes[selected];
  if(selectedNode&&(!focus||focus===selectedNode.neuronId)){
    const cx=px(selectedNode.centerUm),cy=py(selectedNode.centerUm);
    const r=Math.max(7,selectedNode.diameterUm*scale*.6+2);
    disc(cx,cy,r,null,'#fff3c9',1.6);
    line(cx-r-4,cy,cx-r,cy,'#fff3c9');line(cx+r,cy,cx+r+4,cy,'#fff3c9');
  }
  if(labels){
    const legend=focus?geometry.neurons.find(n=>n.id===focus)?.label:axis===1?'XY  /  PLAN':'XZ  /  ELEVATION';
    text(legend,15,23);
    text(focus?'1 cell':Math.round(sc.endUm[0]).toLocaleString()+' µm tract',w-15,23,'#c6d7cb','right');
    if(!focus&&!compact){
      const fitStart=x(0),fitEnd=x(sc.endUm[0]);
      text('Graft somata',fitStart,45,'#c6d7cb','center');
      text('Host cells',x(sc.endUm[0]+175),45,'#c6d7cb','center');
      if(fitEnd-fitStart>192){
        line(fitStart+53,41,fitEnd-10,41,'#6a8582');
        line(fitEnd-10,38,fitEnd-10,44,'#6a8582');
      }
    }
  }
  line(16,h-20,16+grid,h-20,'#c6d7cb',1.5);
  for(const edge of [16,16+grid])line(edge,h-24,edge,h-16,'#c6d7cb');
  text(ruler+' µm',23+grid,h-16);
  text(focus?'Single cell':'Return omitted',w-15,h-16,'#9eb5b0','right');
  return {px,py,nodes};
}

export function Anatomy2D({geometry,voltages,focus,onSelect,selected,scaffold=true,axis=1,labels=true,thickness=2}){
  const canvas=useRef(null), transform=useRef(null), state=useRef(null);
  const nodes=useMemo(()=>geometry.nodes.filter(n=>n.areaUm2>0&&(!focus||n.neuronId===focus)),[geometry,focus]);
  state.current={geometry,nodes,voltages,focus,selected,scaffold,axis,labels,thickness};
  useEffect(()=>{
    const element=canvas.current;
    const observer=new ResizeObserver(()=>{transform.current=drawProjection(element,state.current);});
    observer.observe(element);return()=>observer.disconnect();
  },[]);
  useEffect(()=>{transform.current=drawProjection(canvas.current,state.current);},[geometry,voltages,focus,selected,scaffold,axis,labels,thickness]);
  const key=e=>{
    if(!nodes.length)return;
    if(e.key==='Escape'){onSelect({index:-1,node:null});return;}
    if(!['ArrowLeft','ArrowRight','Enter'].includes(e.key))return;
    e.preventDefault();
    const i=nodes.findIndex(n=>n.index===selected),d=e.key==='ArrowLeft'?-1:1;
    const n=nodes[i<0?(d<0?nodes.length-1:0):(i+d+nodes.length)%nodes.length];
    onSelect({index:n.index,node:n});
  };
  const pick=e=>{
    const b=transform.current;if(!b)return;
    const r=e.currentTarget.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    let best=null,distance=17;
    for(const n of b.nodes){
      const ax=b.px(n.startUm), ay=b.py(n.startUm),dx=b.px(n.endUm)-ax,dy=b.py(n.endUm)-ay;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
      const d=Math.hypot(ax+t*dx-x,ay+t*dy-y);
      if(d<distance){distance=d;best=n;}
    }
    if(best)onSelect({index:best.index,node:best});
  };
  return <canvas ref={canvas} class="bh-anatomy-2d" role="img" tabIndex="0"
    aria-label="Two-dimensional anatomical projection of calculated membrane voltage. Click a compartment or use left and right arrow keys to inspect. Escape clears the selection."
    onKeyDown={key} onClick={pick}/>;
}
