import {useEffect,useRef,useState} from 'preact/hooks';

const cache = new Map();
function geometry(key) {
  if (!cache.has(key)) {
    if (cache.size>=100) cache.delete(cache.keys().next().value);
    cache.set(key, fetch('/cells/geometry/'+key+'.bin').then(async response=>{
      if (!response.ok) throw Error('Drawing unavailable');
      const view = new DataView(await response.arrayBuffer());
      const words = new Uint16Array(view.byteLength/2);
      for (let i=0;i<words.length;i++) words[i]=view.getUint16(i*2,true);
      return words;
    }).catch(error=>{cache.delete(key);throw error;}));
  }
  return cache.get(key);
}

export const initialView = {yaw:0,pitch:0,zoom:1,x:0,y:0,hide:[]};
export const labels = ['Unassigned','Soma','Axon','Dendrite','Apical'];
const span = cell => Math.max(...cell.size);
export const diameter = c => Math.hypot(...c.size);
const nice = n => {
  const order = 10**Math.floor(Math.log10(n));
  return order * (n>=5*order?5:n>=2*order?2:1);
};

function paint(canvas, cell, words, view, shared, detail) {
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if (!w || !h) return;
  const ratio = Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(w*ratio); canvas.height=Math.round(h*ratio);
  const ctx=canvas.getContext('2d');
  ctx.setTransform(ratio,0,0,ratio,0,0);
  const css=getComputedStyle(canvas);
  const color = key => css.getPropertyValue('--'+key).trim();
  const inks = labels.map((_,i)=>color('ca-'+i));
  const cy=Math.cos(view.yaw),sy=Math.sin(view.yaw),cp=Math.cos(view.pitch),sp=Math.sin(view.pitch);
  const [a,b,c]=cell.size.map(n=>n/2);
  const dx=span(cell)/65535, midX=w/2+view.x*w,midY=(h-22)/2+view.y*h;
  // Comparison panels have the same viewport dimensions and orthographic scale.
  const factor=shared ? Math.min(w-24,h-42)/shared :
    detail || !(cell.size[0] || cell.size[1]) ? Math.min(w-24,h-42)/diameter(cell) :
    Math.min((w-24)/cell.size[0],(h-36)/cell.size[1]);
  const scale=factor*view.zoom;
  const project = (x,y,z) => [
    midX+scale*(cy*x+sy*z), midY-scale*(cp*y+sp*(sy*x-cy*z))
  ];
  const strokes = labels.map(()=>new Path2D());
  let n=0;
  while(n<words.length) {
    const role=words[n++], count=words[n++];
    if (role>=strokes.length || !count || n+count*3>words.length) throw Error('Invalid path');
    if(view.hide.includes(role)) { n+=count*3;continue; }
    const path=strokes[role];
    for (let j=0;j<count;j++) {
      const x=words[n++]*dx-a,y=words[n++]*dx-b,z=words[n++]*dx-c;
      const px=midX+scale*(cy*x+sy*z), py=midY-scale*(cp*y+sp*(sy*x-cy*z));
      if (j===0) path.moveTo(px,py); else path.lineTo(px,py);
    }
  }
  ctx.lineJoin='round'; ctx.lineCap='round';
  for (const role of [0,2,3,4,1]) {
    ctx.strokeStyle=inks[role];
    ctx.lineWidth=(detail?1.2:0.88)*(role === 2 ? .85 : 1)*Math.min(2,Math.sqrt(view.zoom));
    ctx.stroke(strokes[role]);
  }
  if(cell.soma && !view.hide.includes(1)){
    const [x,y,z]=cell.soma;
    const p=project(x*dx-a,y*dx-b,z*dx-c);
    ctx.fillStyle=inks[1];ctx.beginPath();ctx.arc(p[0],p[1],detail?3.5:2.3,0,2*Math.PI);ctx.fill();
  }
  const size=nice(Math.min(92,w*.26)/scale);
  ctx.fillStyle=color('text');ctx.font='13px "TeX Gyre Schola", serif';ctx.textAlign='left';
  const value=Number(size.toPrecision(3));
  ctx.fillRect(1,h-9,scale*size,1.5);
  ctx.fillRect(1,h-12,1,7);ctx.fillRect(scale*size,h-12,1,7);
  ctx.fillText(value+' µm',scale*size+8,h-5);
}

// Keep the full gallery searchable and the scroll height stable. Only nearby
// plates need a canvas, decoded coordinates and a ResizeObserver.
const plates = new WeakMap();
let viewport;
export function Projection(props) {
  const plate = useRef();
  const detail = !!props.setView;
  const [near,setNear] = useState(false);
  useEffect(()=>{
    if (detail) return;
    if (!window.IntersectionObserver) { setNear(true); return; }
    viewport ??= new IntersectionObserver(entries=>{
      for (const entry of entries) plates.get(entry.target)?.(entry.isIntersecting);
    },{rootMargin:'900px 0px'});
    const el = plate.current;
    plates.set(el,setNear);
    viewport.observe(el);
    return ()=>{viewport.unobserve(el); plates.delete(el);};
  },[detail]);
  return <div ref={plate} class={'ca-plate'+(detail?' ca-interactive':'')}>
    {(detail || near) && <Drawing {...props}/>}
  </div>;
}

function Drawing({cell,view=initialView,setView,shared,theme}) {
  const ref=useRef(), drag=useRef();
  const [data,update]=useState(null),[retry,again]=useState(0);
  const detail=!!setView;
  useEffect(()=>{
    let alive=true;
    geometry(cell.key).then(words=>{if(alive)update({key:cell.key,words});})
      .catch(()=>{if(alive)update({key:cell.key,error:true});});
    return ()=>{alive=false;};
  },[cell.key,retry]);
  const words=data?.key===cell.key && data.words;
  useEffect(()=>{
    const el=ref.current;
    if(!words) { el.width=el.width; return; }
    const draw=()=>paint(el,cell,words,view,shared,detail);
    draw();
    const ro=new ResizeObserver(draw);
    ro.observe(el);
    return ()=>ro.disconnect();
  },[cell,words,view,theme,shared,detail]);
  function down(e) {
    if (!detail || e.button!==0) return;
    const el=ref.current;el.setPointerCapture(e.pointerId);
    drag.current={x:e.clientX,y:e.clientY,id:e.pointerId,view,pan:e.shiftKey||view.pan};
  }
  function move(e) {
    const start=drag.current;
    if(!start || e.pointerId!==start.id) return;
    const dx=(e.clientX-start.x)/ref.current.clientWidth,dy=(e.clientY-start.y)/ref.current.clientHeight;
    const v=start.view;
    setView(start.pan ? {...v,x:v.x+dx,y:v.y+dy} :
      {...v,yaw:v.yaw+dx*Math.PI,pitch:v.pitch+dy*Math.PI});
  }
  function key(e) {
    const steps = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
    if (!detail || !steps[e.key]) return;
    e.preventDefault();
    const [dx,dy]=steps[e.key];
    setView(view.pan?{...view,x:view.x+.04*dx,y:view.y+.04*dy}:
      {...view,yaw:view.yaw+.13*dx,pitch:view.pitch+.13*dy});
  }
  const error=data?.key===cell.key && data.error;
  return <>
    <canvas ref={ref} aria-label={cell.type+' · '+cell.accession+(detail?'. Drag or use arrow keys to move.':' · XY projection')}
      tabIndex={detail?0:undefined} onPointerDown={down} onPointerMove={move} onLostPointerCapture={()=>drag.current=null}
      onKeyDown={key} style={detail?{cursor:view.pan?'move':'grab'}:{}} />
    {!words && <span class="ca-placeholder">{error ? detail ?
      <button onClick={()=>{update(null);again(retry+1);}}>Retry drawing</button> : 'Inspect to retry' : 'Drawing…'}</span>}
  </>;
}
