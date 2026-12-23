// Freeze the view at the instant the book opens. Changing instruments, picking
// up a plug or paging backwards must never acquire a signal or edit a sample.
import {CanvasTexture,SRGBColorSpace,LinearFilter} from 'three';
import {validateCulture} from '../culture/model.js';
import {imagingGroup,stationAt} from '../imaging/session.js';
import {consumed} from '../assembly/state.js';
import {testsPage,kitPage} from '../reliability/journal.js';
import {filmSnapshot} from './state.js';

const dark='#132e31',paper='#f7f0db',teal='#176859',copper='#a34321',grey='#475e5b';
const value=(n,unit='')=>Number.isFinite(n)?Number(n.toFixed(2))+unit:'—';
const location=(s,id)=>s?.locations[id]?.replace(/^(rec|pr|stg|gal|svc)-/,'')??'—';
const answer=v=>v?'Yes':'No';
const pages=[
  ['specimen','Device history'],['bonds','Package connections'],['electric','Bench readings'],
  ['capture','Signal cartridge'],['bench','Fixture checks'],['inventory','Zone 07 inventory'],['archive','Measurement history'],
  ['locator','Find a specimen'],['images','Recent images'],
  ['tests','Stress and retest'],['tools','References and fixtures']
];
export function inventory(zone){
  if(!validateCulture(zone?.model))return null;
  const vessels=Object.entries(zone.model.vessels);
  const items=vessels.map(([id,v])=>({id,position:location(zone,id),count:v.cells,volume:v.volume}));
  return {items,count:items.reduce((a,v)=>a+v.count,0),volume:items.reduce((a,v)=>a+v.volume,0)};
}
const firstPage=id=>imagingGroup(id)?7:({durability:9,materials:10,register:10,sensory:10,package:1,bond:1,bench:2,record:3,stage:4,flow:4,print:4,service:4,gallery:4,culture:5,biology:5})[id]??0;
const lastValue=r=>{
  if(r.kind==='Device durability')return r.value+' · '+Math.round(r.damage*100)+'%';
  if(r.solver==='CP-SENSE/1')return r.peakDelta!=null?'Δ peak '+value(r.peakDelta):'Prediction '+r.n;
  if(r.model==='CP-REG/1')return r.fit?.ok?value(r.fit.error,' mm check'):'Check landmarks';
  if(r.summary)return r.summary;
  if(r.mode&&r.sample)return 'Image '+r.n+' · '+r.mode;
  if(r.kind==='Image comparison')return r.b?'Compare '+r.a+' / '+r.b:'Review '+r.a;
  if(r.kind==='Model cross-section')return 'Section · '+r.serial;
  if(r.kind==='synthetic replay')return 'Demo '+r.tape+' · frame '+r.frame;
  if(r.value)return String(r.value);
  if(r.masterFit)return r.missing.length+' missing · '+r.unresolved.length+' unresolved';
  if(r.load!=null)return value(r.load,' model units');
  if(r.pressure!=null)return value(r.pressure,' model units');
  if(r.rms!=null&&r.samples)return value(r.rms,' FS rms');
  if(r.rms!=null)return Array.isArray(r.rms)?r.rms.map(n=>value(n)).join(' / '):value(r.rms,' µV rms');
  if(r.net!=null)return (r.net/1000).toFixed(3)+' g';
  if(r.width!=null)return r.width+' mm';
  if(r.state==='Interrupted')return r.state;
  if(r.clearance!=null)return r.clearance+' mm / side';
  if(r.energy!=null)return Math.round(100*r.energy)+' %';
  if(r.lot!=null)return 'Lot '+r.lot+' · '+r.card+'/8';
  if(r.frame!=null)return 'Frame '+r.frame;
  if(r.rate!=null)return r.failed?'Leak':'Pass';
  if(r.wire!=null)return 'P'+(r.wire+1)+(r.broken?' broken':' intact');
  if(r.total!=null)return value(r.total,' model units');
  return 'Stored';
};
const stations={
  'img-refhome':'12-01','img-filmhome':'12-02',nestA:'01-01',nestB:'01-01',
  tray:'04-07',cut:'04-07',socket:'08-04',stock:'08-11',shunt:'09-05',
  chip04:'08-04',chip05:'08-05',mount:'08-12','rec-home':'10-11','rec-dock':'10-11'
};
function locator(s){
  if(!s?.lab)return [['Imaging','Visit Microscopy','12-01','12-01']];
  const items=[['img-ref','Reticle'],['img-film','Film witness'],['a','Wafer A'],['b','Wafer B'],
    ['trainer','Practice wafer'],['die','Cut die'],['pkg','Carrier'],['board','Board'],['pr-plate','Print'],
    ['rec-ref','Array tile'],['img-data','Cartridge']];
  if(s.lab.probe)items.unshift(['rec-probe','Probe']);
  return items.filter(([k])=>!consumed(s,k)).map(([k,label])=>{
    const slot=s.locations[k],id=stations[slot]??stationAt(slot)??slot.replace(/^pr-/,'');
    const desc=({'img-ref':'REF-100','img-film':s.lab.links.film?.serial??'No film linked',
      'pr-plate':s.lab.print.part?'PL-'+s.lab.print.part.serial:'Blank plate',
      'rec-ref':'REF','rec-probe':s.lab.probe?.serial,'img-data':s.lab.archive.saved.length+' saved'})[k]
      ??s.wafers[k]?.serial??s.assembly.serial;
    return [label,desc,'Go to '+id,id,k==='b'?'etch':null];
  });
}
export function makeLogbook(){
  let texture,sheets=[],page=0;
  function paint(){
    const c=texture.image.getContext('2d');
    const rect=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
    const text=(msg,x,y,size=31,color=dark,max=940,face='Arial')=>{
      c.fillStyle=color;c.font='bold '+size+'px '+face;c.textAlign='left';c.textBaseline='middle';
      c.fillText(String(msg),x,y,max);
    };
    const {title,subtitle,rows,clip}=sheets[page];
    texture.image.visitRow=uv=>{
      const i=Math.floor((576*(1-uv.y)-193)/Math.min(56,363/rows.length));
      const row=rows[i];
      return row?.[3]?{station:row[3],preferred:row[4]}:null;
    };
    rect(0,0,1024,576,paper);
    rect(0,0,1024,61,dark);rect(0,61,1024,6,'#c28e50');
    text('CRYSTAL PALACE   /   EXPERIMENT LOG',30,32,27,paper,732);
    text((page+1)+'   /   '+sheets.length,880,32,26,paper,118);
    text(title,30,113,48,dark,942,'Georgia');
    text(subtitle,32,162,27,teal,953);
    if(clip){
      const max=200;
      for(const [i,ch] of clip.channels.entries()){
        const y=231+78*i;
        rect(31,y-36,960,72,i%2?'#e2e7d9':'#ebe6d6');
        text('CH '+(i+1),43,y,26,grey,90);
        text(ch.terminal==null?'—':'N'+(ch.terminal+1),142,y,26,dark,60);
        if(!ch.live){text(ch.status,225,y,27,copper);continue;}
        rect(221,y,484,2,'#a8b6a7');
        c.strokeStyle=teal;c.lineWidth=3;c.beginPath();
        ch.trace.forEach((v,k)=>{
          const x=221+k*484/(ch.trace.length-1),a=y-v*34/max;
          if(k)c.lineTo(x,a);else c.moveTo(x,a);
        });
        c.stroke();text(value(ch.rms,' µV rms'),725,y,25,dark,223);
      }
      text('25.6 ms     /     ±200 µV     /     stored, simulated signal',35,537,24,grey);
    }else{
      const h=Math.min(56,363/rows.length);
      rows.forEach(([name,result,detail],i)=>{
        const y=193+i*h;
        if(i%2===0)rect(20,y,984,h,'#e4e7d9');
        text(name,34,y+h*.51,Math.min(30,h*.68),grey,265);
        text(result,318,y+h*.51,Math.min(31,h*.71),dark,335);
        text(detail??'',682,y+h*.51,Math.min(27,h*.65),teal,304);
      });
    }
    texture.needsUpdate=true;
  }
  function open(s,film,zone,id){
    if(!texture){
      const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=576;
      texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;
      texture.minFilter=LinearFilter;texture.generateMipmaps=false;
    }
    const a=s?.assembly,l=s?.lab,clip=l?.record.clip,links=l?.links,c=film?filmSnapshot(film):links?.film;
    const rows=inventory(zone);
    const pair=[s?.wafers.a,s?.wafers.b].map((w,i)=>[
      i?'B  ·  maskless':'A  ·  contact',w?.serial+'   '+(w?.stage??'') ,w?.design?value(w.design.width,' µm')+'  /  '+value(w.nm,' nm'):'Blank'
    ]);
    const labels=['01','02','03','04','07','08','09','10','11','12'];
    const meters=labels.map(k=>{
      const m=a?.meters['09-'+k]?.saved;
      return ['09-'+k,m?.value??'—',m?'Rev '+m.revision+' · '+(m.fixture??m.label):'No stored reading'];
    });
    const history=s?.history.filter(e=>e.reading).reverse()??[];
    const images=l?.imaging.frames.slice(-8).reverse()??[];
    const book=[
      ['Fabrication and metrology',[
        ['C–01 witness',c?value(c.nm,' nm'):'No deposited film',c?'Rev '+c.revision:'Phase I'],
        ['Step / sheet',value(c?.height,' nm'),value(c?.sheet,' Ω/□')],
        ...(s?pair:[['Foundry','No run','Phase II']]),
        ['Package',a?.source?a.serial:'Awaiting die',a?.source?'From '+a.wafer:'Phase III'],
        ['Board',a?.mounted?'Mounted':'Loose',location(s,'board')],
        ['Station events',s?.history.length??0,'Phases II – VI']
      ]],
      [a?.source?a.serial+'    /    Revision '+a.rev:'Awaiting a package at the dicing saw',[
        ...[0,1,2,3].map(i=>{
          const wire=a?.bonds[i];
          return ['Pad P'+(i+1),wire?'→ N'+(wire.net+1)+'   '+(wire.broken?'BROKEN':'intact'):'No wire',wire?.type??'—'];
        }),
        ['Lid',a?.sealed?'Sealed':'Open',(a?.checks.filter(Boolean).length??0)+' / 4 edges checked'],
        ['Board',a?.routed?'Routed':'Blank',a?.mounted?'Package mounted':'Unpopulated']
      ]],
      ['Latest stored values for this package   /   simulated',meters],
      [clip?clip.serial+'    /    Frame '+clip.n+'    /    S'+(clip.source+1)+'    /    '+90*clip.turn+'°    /    ×'+clip.gain:
        'No recording on the cartridge',[
        ['01   Dock','Reference tile or PCB','10-11'],['02   Clamp','Select the source','10-11'],
        ['03   Patch','Connect N1 to CH 1','10-09'],['04   Capture','Seat the cartridge','10-10'],
        ['05   Analyze','Carry the cartridge','01-05']
      ],clip],
      ['Shared physical references   /   snapshot',[
        ['Isolation',answer(links?.isolated),'16-01'],['Shield',answer(links?.shield),'16-02'],
        ['Contact',value(links?.probe),'10-07'],['Pattern',l?.print.published?'Plate '+l.print.published.serial:'No linked plate',links?.pattern?'Missing '+links.pattern:'—'],
        ['Utility bus',!l?'—':links.service?'Connected':'Off','16-14'],
        ['Tape A',location(s,'gal-blue'),'Synthetic replay'],['Tape B',location(s,'gal-gold'),'Synthetic replay']
      ]],
      [rows?rows.count+' virtual cells   /   '+value(rows.volume,' units')+'   /   inventory balanced':'No verified inventory',
        rows?.items.map(v=>[v.id+'  ·  '+v.position,v.count+' cells',value(v.volume,' units')])??[['—','Unavailable','—']]],
      ['Latest entries first   /   preserves earlier measurements',history.length?history.slice(0,8).map(e=>[
        '#'+e.seq+'   '+(e.id??e.control?.split(':')[1]??'—'),lastValue(e.reading),(e.reading.sample?.serial??e.reading.serial??e.serial)+' / R'+(e.reading.sample?.revision??e.reading.revision??e.rev)
      ]):[['Readings','No results stored','—']]],
      ['Select the middle of a row to visit its bench   /   edges turn pages',locator(s)],
      ['Select a row to visit the instrument   /   write to cartridge at 01-06',images.length?
        images.map(f=>['#'+f.n+'   '+f.id,f.mode,f.sample.serial+'  /  R'+f.sample.revision,f.id]):
        [['No images','Start at the stereo scope','Go to 12-01','12-01']]],
      testsPage(s),kitPage(s)
    ];
    sheets=book.map(([subtitle,rows,clip],i)=>({title:pages[i][1],subtitle,rows,clip}));
    page=firstPage(id);paint();return texture;
  }
  return {open,turn(dir){if(sheets.length){page=(page+dir+sheets.length)%sheets.length;paint();}},
    dispose(){texture?.dispose();sheets=[];}};
}
