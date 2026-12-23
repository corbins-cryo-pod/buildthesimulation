import {sample} from './session.js';
import {drawImage,toField} from './specimen.js';
import {measure,scopes,pitch,field,eyeSlope} from './micro.js';

const paper='#ffefd3',ice='#acd9e3',amber='#ffc483',mint='#89f1ce',ink='#081a22';
const {width:w,height:h,x:x0,y:y0}=field;
function scale(fov){
  return [500,200,100,50,25,10,5,2,1].find(n=>n<=.31*fov);
}
function annotation(ctx){
  const text=(msg,x,y,size=24,color=paper,max=256)=>{
    ctx.fillStyle=color;ctx.font='bold '+size+'px Arial';ctx.fillText(String(msg),x,y,max);
  };
  function box(x,y,u,v,col){
    ctx.fillStyle=col;ctx.fillRect(x,y,u,v);
  }
  const point=(xy,r)=>toField(xy,r.view,w,h);
  function reticle(m,r){
    const {area,metrics,view}=r;
    ctx.save();ctx.translate(x0,y0);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    if(area){
      const [x,y]=point([area.x,area.y+area.height],r);
      ctx.strokeStyle=amber;ctx.lineWidth=3;
      ctx.strokeRect(x,y,area.width*w/view.fov,area.height*w/view.fov);
    }
    if(metrics.tiles>1){
      for(let i=1;i<Math.sqrt(metrics.tiles);i++){
        box(i*w/Math.sqrt(metrics.tiles),0,1,h,'#afffee99');
        box(0,i*h/Math.sqrt(metrics.tiles),w,1,'#afffee99');
      }
    }
    const [cx,cy]=point([m.x,m.y],r);
    for(const d of [-1,1]){
      const edge=d>0?5:-21;
      box(cx+edge,cy-1,16,2,mint);box(cx-1,cy+edge,2,16,mint);
    }
    const marks=m.marks.map(xy=>point(xy,r));
    ctx.strokeStyle=amber;ctx.lineWidth=2;
    if(marks.length===2){
      ctx.beginPath();ctx.moveTo(...marks[0]);ctx.lineTo(...marks[1]);ctx.stroke();
    }
    marks.forEach(([x,y],i)=>{
      ctx.beginPath();ctx.arc(x,y,8,0,2*Math.PI);ctx.stroke();
      box(x+8,y-26,19,24,ink);text(i?'B':'A',x+10,y-7,21,amber);
    });
    const bar=scale(view.fov),len=w*bar/view.fov;
    box(0,h-37,len+117,37,'#061922d9');
    box(9,h-21,len,4,paper);
    text(bar+' µm',len+18,h-10,23,paper,94);
    ctx.restore();
  }
  return {text,box,reticle};
}
export function monitor(api,p,id){
  const c=api.screen(p,id+' · '+scopes[id].label,0,0,.004,.319,.1795);
  c.palaceScope=id;
  const ctx=c.getContext('2d');
  const {text,box,reticle}=annotation(ctx);
  // Cache the acquired plane; only the shutter/progress layer moves while
  // scanning. The inactive instruments never resample the entire specimen.
  let cache,previousKey='',step,prevSpec;
  return (s,held)=>{
    const lab=s.lab.micro,m=lab.scopes[id],scope=scopes[id],task=lab.running[id];
    const power=task?task.power:s.lab.optics?.last?.corrected??null;
    const k=[m.locked,m.x,m.y,m.z,m.lens,m.mode,m.fine,m.marks.length,m.last?.mode,power,held.join(','),s.history?.length].join('|');
    const progress=task?Math.floor(task.progress*18):-1;
    if(k===previousKey&&step===progress&&prevSpec===lab)return;
    previousKey=k;step=progress;prevSpec=lab;
    c.paintEye=null;
    c.eyeKey=null;
    const spec=task?.spec??sample(s,id,held);
    ctx.textAlign='left';ctx.textBaseline='alphabetic';
    box(0,0,768,432,ink);box(0,0,768,46,'#173241');
    text(id+'   /   '+scope.name,14,32,29,paper,400);
    text(spec?spec.serial+'   ·   R'+spec.revision+(spec.channel?'   /   '+spec.channel:''):'EMPTY',440,31,26,ice,305);
    box(10,54,w,h,'#142934');
    if(!spec||!m.locked){
      text(spec?'Close the stage lock':'Load a carrier',35,135,34,paper,430);
      text(spec?'Pull LOCK to register the field':'Grip a device and release on stage',35,180,25,mint,433);
      text('MODEL   /   '+scope.label.toUpperCase(),30,313,24,ice,430);
      text('X Y    Stage',515,116,27);
      text('Z        Focus',515,171,27);
      text('Lens   Field',515,226,27);
      text(scope.dial+'   Adjust',515,281,27);
      text('Scan   Record',515,336,27);
      text(spec?.fidelity??(m.last?'Last capture   /   '+m.last.serial+'   ·   '+m.last.mode:'Synthetic optical reference'),15,413,26,ice,737);
      c.refresh();return;
    }
    const r=measure(spec,id,m,power),v=r.view;
    const imageKey=JSON.stringify([spec,v]);
    if(cache?.key!==imageKey){
      const plane=cache?.plane??document.createElement('canvas');
      plane.width=w;plane.height=h;
      const brush=plane.getContext('2d');
      if(v.gain>0)drawImage(brush,spec,0,0,w,h,v);
      else {brush.fillStyle='#03090d';brush.fillRect(0,0,w,h);}
      cache={key:imageKey,plane};
    }
    ctx.drawImage(cache.plane,x0,y0,w,h);
    if(task){
      if(r.metrics.tiles){
        const n=Math.sqrt(r.metrics.tiles);
        for(let j=Math.floor(task.progress*n*n);j<n*n;j++){
          const row=Math.floor(j/n),col=row%2?n-1-j%n:j%n;
          box(x0+col*w/n,y0+row*h/n,w/n,h/n,'#04151ccc');
        }
      }else{
        const y=y0+h*task.progress;
        box(x0,y,w,h*(1-task.progress),'#05101ea0');box(x0,y,w,3,mint);
      }
    }
    reticle(m,r);
    const x=507;
    text(r.metrics.objective+'×   '+v.fov+' µm',x,85,29,mint,247);
    text('X   '+m.x+'    Y   '+m.y,x,125,26);
    text('Z   '+m.z+' µm',x,162,26);
    text((m.fine?'FINE':'STEP')+'   '+pitch(m)+' µm',x,197,23,ice);
    box(x,215,241,1,'#45748a');
    text(scope.dial+'   /   '+scope.steps[m.mode],x,252,25);
    text(r.note,x,290,24,r.incomplete?amber:ice,246);
    text(m.marks.length===2?'AB   '+r.metrics.distance.toFixed(2)+' µm':m.marks.length?'A fixed · mark B':'Mark A, then B',x,355,25,amber,245);
    const status=task?'SCANNING   /   '+Math.round(100*task.progress)+'%   ·   SCAN to stop':
      r.incomplete?r.note:m.last?'LAST   /   '+m.last.serial+'   ·   '+m.last.mode:'Enlarge · tap field to center   /   SCAN to record';
    text(status,14,412,25,r.incomplete?amber:mint,733);
    // The physical display shows the common reference plane. In a headset
    // only the enlarged paired view has distinct ray projections per eye.
    if(id==='12-01'&&!task&&m.mode===0){
      c.eyeKey=imageKey+JSON.stringify([m.marks,m.fine,m.last]);
      c.paintEye=(dest,parallax)=>{
        const eye=dest.getContext('2d');
        eye.drawImage(c,0,0);
        drawImage(eye,spec,x0,y0,w,h,{...v,parallax:eyeSlope(spec,v,parallax)});
        annotation(eye).reticle(m,r);
      };
    }
    c.refresh();
  };
}
