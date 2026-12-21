// Paint on changes only. Native 16:9 LCDs can be enlarged by touching them.
import {bands,periods,widths,exposures,gain,camera,array,photometry,edges,pupilPattern,names} from './optics.js';
import {drawImage,toField} from './specimen.js';

const ink='#0c202a',paper='#fcf1d9',dim='#a5c2cc',green='#89edbe',yellow='#ffd07a',hot='#ff978a';
const hues=['#75bfff','#7eebad','#ff9283'];
const val=n=>n.toFixed(3);
export function opticsDisplay(canvas,id){
  const c=canvas.getContext('2d');
  function label(str,x,y,size=30,color=paper,width=710){
    c.fillStyle=color;c.font='bold '+size+'px Arial';c.fillText(str,x,y,width);
  }
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function line(x1,y1,x2,y2,color,width=3){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
  }
  function circle(x,y,r,color,fill=false){
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.strokeStyle=c.fillStyle=color;c.lineWidth=3;
    if(fill)c.fill();else c.stroke();
  }
  function stats(rows,x=456,y=107,step=65){
    for(const [i,[a,b,col=paper]] of rows.entries()){
      label(a,x,y+step*i,25,dim,120);
      label(b,x+131,y+step*i,30,col,746-x-131);
    }
  }
  function baseline(){
    rect(25,84,403,241,'#07161e');
    for(let j=0;j<5;j++)line(26,90+j*57,428,90+j*57,'#264150',2);
    for(let j=0;j<11;j++)line(26+j*40,90,26+j*40,318,'#264150',2);
  }
  function bars(values,colors,max=1){
    baseline();
    const step=400/values.length;
    values.forEach((v,i)=>{
      const h=226*Math.min(v/max,1);
      rect(26+step*(i+.16),318-h,step*.68,h,colors[i]??green);
    });
  }
  function pulses(o,amplitude,col){
    baseline();
    const xs=40/periods[o.period];
    const y=318-220*amplitude;
    if(!o.pulse){line(26,y,426,y,col,5);return;}
    for(const [a,b] of edges(o)){
      const x=26+a*xs,end=26+b*xs;
      line(x,318,x,y,col);line(x,y,end,y,col);line(end,y,end,318,col);line(end,318,x+40,318,col);
    }
  }
  function image(spec,view){
    const w=400,h=225;
    drawImage(c,spec,19,78,w,h,view);
    const [u,v]=toField([view.beam.x,view.beam.y],view,w,h);
    if(u>8&&v>8&&u<w-8&&v<h-8){
      circle(19+u,78+v,7,yellow);
      line(19+u-9,78+v,19+u+9,78+v,yellow,2);
      line(19+u,78+v-9,19+u,78+v+9,yellow,2);
    }
  }
  return (o,p,spec)=>{
    const color=hues[p.band];
    rect(0,0,768,432,ink);rect(0,0,768,60,'#1b3846');
    label(id+'    '+names[id].toUpperCase(),20,42,34,paper,522);
    label('SIM  /  REL',564,42,29,yellow,186);
    let status=p.message,active=p.power>0;
    if(id==='11-06'){
      const arrows=[['IN',p.fiber],['LENS',p.lens?p.fiber:p.fiber*.25],
        ['FILTER',p.power],['SAMPLE',o.lock?p.target:0]];
      arrows.forEach(([name,n],i)=>{
        const x=88+i*187;
        circle(x,181,43,dim);
        if(n)circle(x,181,38*Math.sqrt(n),color,true);
        if(i<3){line(x+46,181,x+139,181,n?color:dim,4);
          line(x+127,170,x+139,181,dim);line(x+127,192,x+139,181,dim);}
        label(name,x-49,109,29,paper,119);label(val(n),x-48,269,32,n?color:dim,119);
      });
      label('X '+p.beam.x+'    Y '+p.beam.y+' µm     /    Rail '+p.spacing+' mm',27,331,31,dim);
      status+='   /   '+(spec?spec.serial+(o.lock?' clamped':' loose'):'No specimen');
    }else if(id==='11-01'||id==='11-02'){
      const led=id==='11-01',gate=led?o.led:o.diode,source=led?o.level:o.flux,band=led?o.band:o.color;
      active=gate&&(!led||!o.diode);
      pulses(o,gate?source/8:0,hues[band]);
      stats([['Band',bands[band],hues[band]],['Peak',val(gate?source/8:0)],['Duty',Number((100*p.gate).toFixed(1))+'%'],
        ['Mean',val(active?p.gate*source/8:0)]]);
      status=active?'Selected   /   '+(led?'LED reference':'Sealed diode reference'):
        led&&o.led?'Overridden by 11-02':'Reference disabled';
    }else if(id==='11-03'){
      pulses(o,1,green);
      const period=periods[o.period];
      stats([['Period',period+' t'],['Width',widths[o.width]+' t'],['Edges',o.pulse?'20':'0'],['Mean',val(p.gate)]]);
      status=o.pulse?'10 cycles   /   '+period*10+' clock ticks':'Constant reference · engage gate for pulses';
      active=true;
    }else if(id==='11-07'){
      bars(p.spectrum,hues);
      stats([['Band',bands[p.band],color],['In',val(p.peak)],['Link',100*p.coupling+'%'],['Out',val(p.fiber)]]);
      active=!!p.fiber;status=o.linked?'Connected   /   peak spectrum':'Connector withdrawn';
    }else if(id==='11-05'){
      const match=p.band===o.cal;
      label(p.corrected.toFixed(5),18,182,94,match?green:yellow,408);
      rect(28,220,379,25,'#27434c');rect(28,220,Math.min(1,p.corrected/.14)*379,25,color);
      label('SAVED    '+(o.last?.value??'—'),24,316,31,dim,399);
      stats([['Input',bands[p.band],color],['Band',bands[o.cal],match?paper:yellow],['Offset',o.tap],['Zero',o.bias?'Set':'Open']]);
      status=!match?'Spectral mismatch':!o.bias?'Dark offset · block the path to zero':'Corrected tap   /   10% pickoff';
      active=match&&o.bias>0;
    }else if(id==='11-09'){
      const values=p.diffract??pupilPattern(0,7);
      bars(values,values.map((_,i)=>i===8+o.ramp&&o.grating?yellow:color));
      stats([['Order',o.grating?o.ramp:'Bypass'],['Pupil',2*o.pupil+3],['Main',val(p.target)],['Other',val(p.spread)]]);
      status=o.grating?'Far field   /   ±8 bins   /   peak sent to carrier':'Bypass   /   flat reference';
    }else if(!spec){
      active=false;
      label('Awaiting specimen',37,195,50,yellow);
      label(id==='11-10'?'Seat a carrier in the array jig':'Seat a carrier on the breadboard',37,268,34,dim);
      status=id==='11-10'?'Local dock   /   11-10':'Remote input   /   11-06';
    }else if(id==='11-10'){
      const {view,metrics:m}=array(o,spec);
      image(spec,view);
      stats([['Site',m.site],['X',m.x+' µm'],['Y',m.y+' µm'],['Flux',val(m.flux)]]);
      active=o.power;
      status=spec.serial+'   /   '+(o.power?o.thermal?'Heat proxy · relative':'Emitter footprint':'Lifted · lower to map');
    }else if(!o.lock){
      label(spec.serial,28,170,52,green);
      label('Awaiting clamp at 11-06',28,250,39);
      active=false;status='Loose carrier · acquisition paused';
    }else if(id==='11-04'){
      const m=photometry(o,p,spec);
      bars([m.a,m.b,m.value],[color,yellow,m.clipped?hot:green]);
      stats([['A',val(m.a)],['B',val(m.b)],['A : B',o.ratio+' : '+(4-o.ratio)],['Sum',val(m.value),m.clipped?hot:green]]);
      status=spec.serial+'   /   ×'+gain[o.amp]+'   /   '+(m.clipped?'Clipped':o.subtract?'Dark removed':'Background included');
    }else{
      const {view,metrics:m}=camera(o,p,spec);
      image(spec,view);
      stats([['Open',exposures[o.exposure]+' t'],['Gain','×'+gain[o.gain]],['Delay',o.phase+' t'],['Mean',val(m.mean),m.clip?hot:green]]);
      status=spec.serial+'   /   '+m.ticks+' lit ticks   /   '+(m.clip?m.clip+' clipped':'Saved × '+o.frames);
      active=m.ticks>0&&p.power>0;
    }
    rect(0,362,768,70,'#163440');
    label(status,21,407,31,active?green:yellow);
    canvas.refresh();
  };
}
