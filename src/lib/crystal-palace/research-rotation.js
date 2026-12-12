import {angles,angleIndex,solveAngle,angleSummary,angleCsv} from './research-angles.js';
import {geometryFor} from './research-model.js';
import {atlasCenters} from './neural-atlas-geometry.js';

const signed=n=>(n>0?'+':'')+Number(n.toPrecision(4));
const degrees=n=>signed(n)+'°';
const rad=n=>n*Math.PI/180;
const gold='#ffcf80',mint='#90ddc5',rose='#ff9e84',paper='#f7eedb';

function dial(canvas,setup,rows,index){
  const ctx=canvas.getContext('2d');
  ctx.setTransform(2,0,0,2,540,494);
  ctx.fillStyle='#172724';ctx.fillRect(-270,-247,540,494);
  const stroke=(points,color,width)=>{
    ctx.beginPath();
    for(const [x,y] of points)ctx.lineTo(x,y);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  };
  const xy=(a,r)=>[Math.cos(rad(a))*r,Math.sin(rad(a))*r];
  const ring=(x,y,r,edge,fill,line=1)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=line;ctx.stroke();}
  };
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='15px system-ui';
  for(const radius of [108,164,220])ring(0,0,radius,radius===164?'#d4c5a1':'#50655f');
  for(let a=-180;a<180;a+=5){
    const major=a%45===0;
    stroke([xy(a,220),xy(a,major?227:223)],'#87968c',1);
    if(!major)continue;
    const [x,y]=xy(a,237);
    ctx.fillStyle=paper;ctx.fillText(a===-180?'±180°':degrees(a),x,y);
  }
  const peak=Math.max(0,...rows.filter(r=>!r.overlaps.length).map(r=>Math.abs(r.margin)));
  for(const r of rows){
    const blocked=r.overlaps.length>0;
    const len=blocked?0:peak?54*r.margin/peak:0;
    stroke([xy(r.angle,164),xy(r.angle,164+len)],len>0?mint:rose,7);
    if(blocked){
      const [x,y]=xy(r.angle,164);
      stroke([[x-3,y-3],[x+3,y+3]],paper,1.4);
      stroke([[x-3,y+3],[x+3,y-3]],paper,1.4);
    }
  }
  const angle=angles[index], selected=rows[index];
  stroke([xy(angle,99),xy(angle,221)],gold,1.8);
  ring(...xy(angle,220),4,gold,gold);
  ring(0,0,90,'#958467','#30433d',3);
  // The dial reads rotation relative to the original cuff. Its center
  // shows both actual contact arcs, whose starting positions are oblique.
  const g=geometryFor({...setup,angle});
  for(const [x,y] of atlasCenters('cuff'))ring(x*.69,y*.69,26,'#849e92','#192925');
  for(const f of g.fibers){
    const ink=f.id===setup.target?gold:f.id===selected?.otherId?rose:mint;
    ring(f.x*.69,f.y*.69,f.r*.69,ink,'#15241e');
    ring(f.x*.69,f.y*.69,f.r*.39,null,ink);
  }
  ctx.lineCap='round';
  for(const c of g.contacts)stroke(c.path.map(([x,y])=>[x*.69,y*.69]),c.id==='C1'?gold:'#a2ccff',c.r*1.38);
  ctx.lineCap='butt';
  return peak;
}

export function createRotation({host,dispatch,saveFile,back}){
  host.innerHTML=`<div class="rr-layout">
    <div class="rr-plate">
      <canvas width="1080" height="988" aria-label="Cuff rotation and signed peak difference. Use the angle slider to inspect individual samples."></canvas>
      <div class="rr-key"><span>Target leads</span><span>Other leads</span><span>× Overlap</span></div>
    </div>
    <div class="rr-controls">
      <small>Surface cuff &nbsp; / &nbsp; 5° intervals</small>
      <h3>Which fiber leads as the cuff turns?</h3>
      <p data-rr="setup"></p>
      <p data-rr="summary" role="status"></p>
      <label>Preview angle <output></output>
        <input aria-label="Preview cuff angle" type="range" min="0" max="71" step="1">
      </label>
      <div class="rd-results"></div>
      <p data-rr="margin"></p>
      <div class="rd-row">
        <button type="button" data-rr="best">Largest margin</button>
        <button type="button" data-rr="apply" class="rd-primary">Apply angle</button>
        <button type="button" data-rr="csv">Export CSV</button>
      </div>
      <p data-rr="legend"></p>
      <p>Tap the ring or use the slider. Positive angles turn both contacts clockwise. Apply the preview to change the workbench. A larger passive peak cannot establish firing.</p>
    </div></div>`;
  const get=id=>host.querySelector('[data-rr="'+id+'"]');
  const canvas=host.querySelector('canvas'),slider=host.querySelector('input');
  let job,timer,rows=[],setup,key,index,summary;
  function stop(){job?.terminate();job=null;clearTimeout(timer);timer=null;}
  function inspect(i){
    index=i;slider.value=String(i);
    const peak=dial(canvas,setup,rows,i);
    const r=rows[i];
    host.querySelector('output').textContent=degrees(angles[i]);
    get('apply').disabled=!r||!!r.overlaps.length||i===angleIndex(setup.angle)&&setup.angle%5===0;
    get('legend').textContent='The brass circle marks a tie. Bars extend outward when the target leads and inward when another fiber leads. Full scale ±'+Number(peak.toPrecision(4))+' mV.';
    const metrics=host.querySelector('.rd-results');
    metrics.innerHTML=r?[[setup.target,r.target],[r.otherId||'Tie',r.other]].map(([id,n],j)=>
      `<div><small>${j?'Strongest other':'Target'}</small><strong>${id}</strong> ${Number(n.toPrecision(4))} mV</div>`).join(''):'';
    get('margin').textContent=!r?'Calculating this angle…':r.overlaps.length?
      'C1 overlaps '+r.overlaps.join(', ')+'. Excluded from the ranking.':
      'Target minus strongest other at '+degrees(r.angle)+' is '+signed(r.margin)+' mV.';
  }
  function refresh(next){
    rows=next;
    const complete=rows.length===angles.length;
    summary=complete?angleSummary(rows):null;
    get('csv').disabled=!complete;
    get('best').disabled=!summary?.best||!setup.drive;
    get('summary').textContent=complete?(setup.drive?
      setup.target+' has the largest passive peak at '+summary.leads+' of '+summary.eligible+' eligible angles. '+
        (72-summary.eligible)+' excluded for overlap.':'At zero drive all 21 fibers tie across the full turn.'):
      'Evaluating '+rows.length+' of 72 angles…';
    inspect(index);
    if(complete)stop();
  }
  function paint({result}){
    if(result.setup.design!=='cuff'){stop();return;}
    const s=result.setup;
    const next=[s.target,s.offset,s.drive,s.width,s.conductivity].join('/');
    if(next!==key||s.angle!==setup?.angle)index=angleIndex(s.angle);
    setup=s;
    get('setup').textContent='Workbench · '+s.target+' at '+degrees(s.angle)+' · C1 shift '+s.offset+' µm · '+s.drive+' µA · '+s.width+' µs · '+s.conductivity+' S/m';
    if(next!==key){stop();key=next;rows=[];}
    refresh(rows);
    if(summary||job||timer!=null)return;
    function fallback(){
      job?.terminate();job=null;
      const step=()=>{
        timer=null;
        rows.push(solveAngle(setup,angles[rows.length]));
        if(rows.length%6===0)refresh(rows);
        if(!summary)timer=setTimeout(step,0);
      };
      timer=setTimeout(step,0);
    }
    try{
      const worker=new Worker(new URL('./research-angles-worker.js',import.meta.url),{type:'module'});
      job=worker;
      worker.onmessage=e=>{if(job===worker)refresh(e.data);};
      worker.onerror=e=>{e.preventDefault();if(job===worker)fallback();};
      worker.postMessage({...setup});
    }catch{fallback();}
  }
  function preview(e){
    const box=canvas.getBoundingClientRect(),x=(e.clientX-box.left)/box.width-.5,y=(e.clientY-box.top)/box.height-.5;
    if(Math.hypot(x,y)<.13)return;
    inspect(angleIndex(Math.atan2(y*494,x*540)*180/Math.PI));
  }
  canvas.onpointerdown=e=>{if(e.isPrimary&&e.button===0){canvas.setPointerCapture(e.pointerId);preview(e);}};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))preview(e);};
  slider.oninput=()=>inspect(Number(slider.value));
  get('best').onclick=()=>{if(summary?.best)inspect(angleIndex(summary.best.angle));};
  get('apply').onclick=()=>{if(dispatch('set',{angle:angles[index]}))back();};
  get('csv').onclick=()=>saveFile(angleCsv(setup,rows),'cuff-rotation-'+setup.target+'.csv','text/csv');
  return {paint,stop:()=>{stop();timer=null;if(!summary)key=null;}};
}
