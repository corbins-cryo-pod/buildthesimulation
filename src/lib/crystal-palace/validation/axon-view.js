import {context,colors} from './plots.js';
import {names,tracePath,commands,axonIds,axonSchema} from './propagation.js';

const f=(x,d=2)=>Number.isFinite(x)?x.toFixed(d):'—';
const probes=['Soma','P1','P2','P3'];
const state={outward:'Outward sequence',inward:'Inward sequence',silent:'No path crossing',uncertain:'Unresolved path'};
const verdict=e=>e.status==='event'?'1':e.status==='silent'?'0':'?';
export const matchesDefault=(recipe,base,p)=>p.drive===20&&p.gap===10&&
  Object.entries(base.config).every(([key,v])=>recipe.config[key]===v);
export const height=(nodes,gap)=>gap-Math.min(...nodes.flatMap(n=>n.pathUm.map((pt,i)=>pt[2]-n.pathDiameterUm[i]/2)));

export function bundle(models,runs,p,source,config,controls=null){
  if(models.length!==3||runs.length!==3)throw Error('Incomplete three-cell experiment.');
  return {schema:'palace-axon-panel/1',source,protocol:p,controls,cells:runs.map((r,i)=>{
    const m=models[i],path=tracePath(m.nodes);
    if(r.schema!==axonSchema||r.id!==axonIds[i]||m.specimenId!==r.id||r.dx!==p.dx||r.dt!==p.dt||
      r.gap!==p.gap||r.drive!==p.drive||m.dx!==r.dx||r.probes.length!==3||r.sampleMs!==.02||
      Object.entries(config).some(([k,v])=>r.config[k]!==v)||r.terminals!==path.tips.length||
      r.probes.some((v,k)=>v!==path.probes[k])||
      Object.keys(m.sources).some(k=>m.sources[k]!==r.sources[k])||r.cases.length!==5||r.durationMs!==24||
      r.cases.some((c,j)=>c.command!==commands[j]||c.traces.length!==4||c.traces.some(v=>v.length!==1201||!v.every(Number.isFinite))||
        c.arrivals.length!==path.axon.length||c.arrivals.some(t=>t!==null&&t!==-1&&(!Number.isFinite(t)||t<1||t>24))||
        c.readings.length!==4||c.readings.some(e=>!['silent','event','uncertain'].includes(e.status))||!Object.hasOwn(state,c.direction)))
      throw Error('Inconsistent propagation replay. Reload to retry.');
    return {...r,somaHeightUm:height(m.nodes,r.gap)};
  })};
}
function alignment(run,table){
  if(!run.controls)return '';
  const {protocol,rows}=run.controls;
  if(Object.entries(protocol).some(([k,v])=>run.protocol[k]!==v)||rows.length!==3||rows.some((r,i)=>r.id!==run.cells[i].id))
    throw Error('Incorrect clearance controls.');
  const tests=rows.flatMap((r,i)=>{
    const name='ABC'[i];
    return [[name+' · Short, fixed gap',f(r.stubHeight,1),...r.sameGap.map(verdict)],
      [name+' · Short, matched height',f(r.tracedHeight,1),...r.sameHeight.map(verdict)],
      [name+' · Traced',f(r.tracedHeight,1),...run.cells[i].cases.slice(0,4).map(c=>verdict(c.readings[0]))]];
  });
  return '<details><summary>Check the effect of soma height</summary>'+
    '<p>All rows use a 20 µm mesh, a 5 µs step and the same 24 ms detector. With a 10 µm minimum gap, extending B’s axon raises its soma by 11.3 µm. Moving the short model up by this amount changes which commands work. At equal soma height, B alone still evokes an event only in the short model.</p>'+
    table(['Geometry','Soma · µm','Neither','A only','B only','Both'],tests)+'</details>';
}

export function describe(run,index,command,table,original){
  const m=run.cells[index],r=m.cases[command],control=command===4;
  const rows=run.cells.map(s=>s.cases[command]),speed=r.speed?' · '+f(r.speed,3)+' m/s*':'';
  const name='ABC'[index],path=state[r.direction]+speed;
  const title='Cell '+name+'  /  '+names[command];
  const subtitle=control?'2 nA soma injection  ·  3 ms':(command?m.drive:0)+' µA per active site  ·  '+m.gap+' µm gap';
  const comparison=table(['Cell','Soma','Axon path','Tip events','Unresolved tips','Soma height'],rows.map((q,j)=>[
    '<button data-axon-index="'+j+'" aria-pressed="'+(index===j)+'">'+'ABC'[j]+' · '+run.cells[j].id+'</button>',
    verdict(q.readings[0]),state[q.direction],q.tips+' / '+run.cells[j].terminals,q.unknownTips,f(run.cells[j].somaHeightUm,1)+' µm']));
  const readings=table(['Probe','Arc · µm','First crossing · ms','First peak · mV','Status'],
    r.readings.map((e,j)=>[probes[j],j?f(m.distance[j-1],1):'—',f(e.time,3),f(e.peak,1),
      e.multiple?'Repeated crossings':e.status==='uncertain'?'Unresolved':e.status==='event'?'Event':'No crossing']));
  const matched=original&&command<4;
  const result=rows.map(q=>verdict(q.readings[0])).join('');
  const summary=control?'Control only · Each cell receives a separate soma injection. The array is off.':
    'Requested ABC '+commands[command]+'0 · Traced model soma '+result+(matched?' · Short model soma '+original.cases[command].pattern:'');
  const note=matched?'<p>The short model uses a 40 µm mesh, a 15 ms window and a synthetic 60 µm axon. The traced test uses 24 ms and a new minimum-height alignment. Differences cannot be attributed to axon shape alone.</p>':'';
  return {title,subtitle,summary,path,description:'Cell '+name+' · '+path+' · '+r.tips+' / '+m.terminals+' tips',
    html:'<h3>'+summary+'</h3>'+comparison+'<p>Soma codes show a qualified event (1), no crossing (0) or an unresolved crossing (?). Tip counts only cover the reconstructed endpoints.</p>'+note+alignment(run,table)+
      '<h3>Cell '+name+' · '+path+'</h3>'+
      (r.speed?'<p class="nv-error">* Speed depends on mesh size. In the cell A soma check, changing the mesh from 20 to 10 µm raised the estimate by 30%. Use the sequence to assess timing order. Absolute speed remains uncertain.</p>':'')+readings+
      '<p>Distances follow the axon from its attachment at '+(m.attachment.startsWith('dend')?'a dendrite':'the soma')+'. Longest path '+f(m.pathLengthUm,0)+' µm · Total traced axon '+f(m.axonLengthUm/1000,2)+' mm. Times are relative to the recording start. The command begins at 1 ms.</p>',
    series:probes.map((name,j)=>({name,v:r.traces[j]})),
    protocol:{sampleMs:m.sampleMs,start:1,duration:control?3:.5,amp:control?2:command?m.drive:0,biphasic:!control}};
}

export function csv(cell,command){
  const c=cell.cases[command];
  const lines=['specimen,command,time_ms,soma_mV,P1_mV,P2_mV,P3_mV'];
  c.traces[0].forEach((_,i)=>lines.push([cell.id,names[command],f(i*cell.sampleMs,2),...c.traces.map(v=>v[i])].join(',')));
  return lines.join('\n');
}

// Cache projected paths separately from the time cursor. All paths come
// from the original SWC polylines, including fine collateral branches.
export function arborMap(canvas){
  let cache;
  function layout(model,yaw,width,height){
    const {nodes}=model,cs=Math.cos(yaw),sn=Math.sin(yaw);
    const flat=([x,y,z])=>[x*cs-z*sn,-y];
    const points=nodes.flatMap(n=>n.pathUm.map(flat));
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const minX=Math.min(...xs),minY=Math.min(...ys),dx=Math.max(...xs)-minX,dy=Math.max(...ys)-minY;
    const scale=Math.min((width-46)/dx,(height-36)/dy);
    function point(v){
      const [x,y]=flat(v);
      return [(width-dx*scale)/2+(x-minX)*scale,(height-dy*scale)/2+(y-minY)*scale];
    }
    const tree=tracePath(nodes),routes=new Set(tree.route);
    const bg=new Path2D(),axons=new Path2D(),route=new Path2D();
    const paths=nodes.map((n,i)=>{
      if(!n.areaUm2)return;
      const line=new Path2D();
      n.pathUm.forEach((v,k)=>k?line.lineTo(...point(v)):line.moveTo(...point(v)));
      (n.sectionType==='axon'?axons:bg).addPath(line);
      if(routes.has(i))route.addPath(line);
      return line;
    });
    return {width,height,model,yaw,tree,paths,axons,bg,route,scale,point};
  }
  return (model,row,time,angle)=>{
    if(!model||!row||!canvas.clientWidth)return;
    const {ctx:c,w,h}=context(canvas);
    if(cache?.model!==model||cache.yaw!==angle||cache.width!==w||cache.height!==h)cache=layout(model,angle,w,h);
    const {tree,paths,axons,bg,route,scale,point}=cache;
    c.fillStyle='#102d30';c.fillRect(0,0,w,h);
    c.lineJoin=c.lineCap='round';
    function stroke(path,color,width){
      c.strokeStyle=color;c.lineWidth=width;c.stroke(path);
    }
    stroke(bg,'#739797',.95);stroke(axons,'#83b3ac',1);stroke(route,'#ecf3df',1.8);
    const seen=new Path2D(),front=new Path2D(),unsure=new Path2D();
    row.arrivals.forEach((t,k)=>{
      if(t===null)return;
      if(t===-1){unsure.addPath(paths[tree.axon[k]]);return;}
      if(t<=time)(time-t<.55?front:seen).addPath(paths[tree.axon[k]]);
    });
    stroke(unsure,'#e195a5',1.25);stroke(seen,'#49debe',1.55);stroke(front,'#ffd66a',3.4);
    c.font='bold 11px system-ui';c.textAlign='center';c.textBaseline='middle';
    [0,...tree.probes].forEach((i,j)=>{
      const [x,y]=point(model.nodes[i].centerUm);
      c.beginPath();c.arc(x,y,8,0,2*Math.PI);c.fillStyle=colors[j];c.fill();
      c.fillStyle='#102d30';c.fillText(j||'S',x,y);
    });
    const bar=scale*100>95?50:100;
    c.fillStyle='#f2e8ce';c.font='11px monospace';c.textAlign='left';
    c.fillRect(12,h-11,scale*bar,2);c.fillText(bar+' µm',12,h-22);
  };
}
