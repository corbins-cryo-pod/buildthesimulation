import {fixtures,settings,elapsed,loaded,device,continuity,exposure,strain} from './durability.js';

const ink='#0b1c23',well='#12323b',sea='#1e4a54',paper='#f7ecd8',cyan='#97d5f2',
  muted='#accaCE',mint='#89ecc1',gold='#ffc679',red='#ff9377';
const fmt=(n,p=1)=>String(+n.toFixed(p));
const ohms=r=>r==null?'OPEN':fmt(r,3)+' Ω';
const net=i=>i==null?'—':'N'+(1+i);
const terminals=pair=>pair.map(net).join(' / ');
const percent=d=>d===1?'100%':fmt(Math.min(99.9,d*100))+'%';
const tracePoint=p=>{
  const {dx,dy,design:d}=p.pattern;
  return 'X '+(120+dx+(p.attach?.x??0))+'   Y '+(d.spacing/2+d.bend+d.offset+dy+(p.attach?.y??0))+' µm';
};
// A time-compressed cycle is shown as four phase-locked samples of motion
// on the long runs. The actual exposure count always comes from the clock.
export function stroke(id,progress,count,hours=0){
  return id==='14-11'?1-Math.exp(-(hours+count*progress)/4):Math.sin(Math.PI*progress*Math.min(count,4))**2;
}
export function display(api,base,id){
  const f=fixtures[id],bend=id==='14-10',bath=id==='14-11',unit=bath?'h':'cycles';
  const lcd=api.screen(base,id+' · '+f.name,0,0,0,.318,.179);
  const c=lcd.getContext('2d');
  const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  function text(label,x,y,size,col=paper,width=360){
    c.fillStyle=col;c.textAlign='left';c.textBaseline='middle';
    c.font='bold '+size+'px Arial';c.fillText(label,x,y,width);
  }
  function chart(x,y,width,height,part,count,color,hours){
    box(x,y,width,height,well);
    for(let i=1;i<4;i++)box(x,y+(height*i/4),width,1,sea);
    for(let i=1;i<8;i++)box(x+width*i/8,y,1,height,sea);
    const path=(end,shade,w)=>{
      c.beginPath();
      for(let i=0;i<=160;i++){
        const u=i/160*end,a=x+u*width,b=y+height-9-stroke(id,u,count,hours)*(height-18);
        if(i)c.lineTo(a,b);else c.moveTo(a,b);
      }
      c.lineWidth=w;c.strokeStyle=shade;c.stroke();
    };
    path(1,'#628693',3);
    if(part>0)path(part,color,5);
    if(part>0&&part<1){
      const u=x+width*part,v=y+height-9-stroke(id,part,count,hours)*(height-18);
      box(u-1,y,2,height,paper);
      c.beginPath();c.arc(u,v,7,0,2*Math.PI);c.fillStyle=paper;c.fill();
    }
  }
  let previous,cache='';
  return (s,held)=>{
    const d=s.lab.durability,t=d.stations[id],job=d.running[id],item=loaded(s,id,held);
    const k=[s.history?.length,item,t.locked,t.mode,t.level,t.count,job?Math.floor(job.progress*72):'-'].join('/');
    if(cache===k&&d===previous)return;
    cache=k;previous=d;
    const p=device(s,item),{level,count}=settings(id,t);
    const probe=item==='rec-probe';
    const last=t.last,report=p&&last?.serial===p.serial&&(!probe||last.probeChannel===p.channel)&&last.revision===p.rev&&last.level===level&&
      last.requested===count&&!job&&!t.mode?last:null;
    const seeded=job?.seeded??report?.seeded??t.mode;
    const part=job?.progress??(report?report.delivered/report.requested:0);
    const n=job?elapsed(id,job):report?.delivered??count;
    const status=job?'RUN':report?.stopped?'STOP':report?'LAST':t.locked?'READY':'SET';
    const accent=seeded?gold:mint;
    box(0,0,768,432,ink);
    box(0,0,768,51,well);
    text(id+'   /   '+f.name.toUpperCase(),18,27,29,paper,417);
    text(p?p.serial+'   R'+p.rev:'NO BOARD',455,27,25,cyan,200);
    text(status,660,27,25,accent,100);
    text(f.dial+'  '+level+f.unit,18,84,28,paper,194);
    text((job||report?fmt(n)+' / ':'')+count+' '+unit,235,84,27,accent,199);
    const hours=job?.hours??report?.hours??p?.durability?.hours??0;
    chart(18,114,416,106,part,count,accent,hours);
    const param=bend?Math.round(strain(level)*1e6)+' µε peak':bath?fmt(100*stroke(id,job||report?part:1,count,hours))+'% fill':'ΔT '+level+' K';
    text(bath?'Barrier uptake':'Cycle strobe',18,244,24,muted,205);
    text(param,235,244,25,paper,198);
    let footer;
    if(p){
      const now=continuity(p,s);
      const control=job?.control??p.durability?.control??now;
      const start=job?.start??report?.start??p.durability?.damage??0;
      const total=report?report.damage:Math.min(1,start+(seeded?exposure(p,id,level,n):0));
      const projected=seeded&&!job&&!report;
      text((projected?'Projected damage':'Damage')+'   '+percent(total),18,286,28,total>=1?red:accent,418);
      box(18,311,416,16,sea);
      if(total>0)box(18,311,416*total,16,total>=1?red:accent);
      if(start>0)box(16+416*start,306,3,26,paper);
      const width=probe?+p.widthUm.toPrecision(4):p.pattern.design.width+p.pattern.bias;
      text(width+' µm track    /    '+(probe?p.thicknessNm:p.pattern.nm)+' nm film',18,356,24,cyan,420);
      box(453,64,297,307,well);
      text(probe?'Path '+p.channel+'  /  N1–2':terminals(now.pair)+'     ·     P1–P2',469,90,24,paper,268);
      box(468,109,266,2,sea);
      const pair=(a,b,y,col=paper)=>{
        text(a,468,y,22,muted,111);text(b,585,y,24,col,155);
      };
      pair('Twin',ohms(control.ohms),139);
      pair('Before',ohms((job?.before??report?.before??now).ohms),180);
      pair(job?'Pred.':'Now',ohms(job&&total>=1?null:now.ohms),221,total>=1||now.ohms===null?red:mint);
      pair(probe?'N3–4':'P3–P4',ohms(now.other.ohms),262);
      box(468,285,266,2,sea);
      text((report?'LAST   /   ':'')+(seeded?'SEED':'PROOF'),468,311,25,accent,267);
      const row=probe?'Selected trace model':p.durability?.failed?tracePoint(p):p.coated?'Coated package':p.seam>=0?'Seam defect':'Uncoated';
      text(row,468,347,22,p.durability?.failed?red:cyan,267);
      footer=job?'RUN stops · partial exposure is recorded':!t.locked?'Close LOCK to engage the fixture':
        p.durability?.failed?(probe?'OPEN · 09-03 N1–2':'P2 OPEN   /   Inspect 12-01 · verify 09-03'):
        t.mode?'SEED    /    RUN can break the device':
        report?'Release LOCK or pull SEED to expose again':'RUN for proof · pull SEED to allow damage';
    }else{
      box(453,64,297,307,well);
      text('LOAD',471,106,27,mint);
      text(d.reference.serial,471,153,40,paper,263);
      text('at 14-10',471,191,25,muted);
      text('or bring your',471,247,25,muted);
      text('mounted PCB',471,285,33,paper,261);
      text('from 08-12',471,328,25,muted);
      text('PROOF   /   no lasting change',18,300,26,mint);
      text('SEED   /   permanent damage',18,346,26,gold);
      footer=last?'Last   /   '+last.serial+'   R'+last.revision+'   ·   '+last.value:'Load the board between the jaws';
    }
    box(0,384,768,48,seeded?'#553327':well);
    text(footer,18,409,26,accent,738);
    lcd.refresh();
  };
}
