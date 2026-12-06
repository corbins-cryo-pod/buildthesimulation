import {browserApps} from './browser-apps.js';
import {bookmarks, sources} from './workstation-web.js';

const ink='#202d2b', green='#25483c', paper='#f3ebd8', gold='#c3a574';
function linesOf(ctx,text,width) {
  const lines=[];
  for(const para of text.split(/\n+/).filter(Boolean)){
    let line='';
    for(const word of para.trim().split(/\s+/)){
      const next=line?line+' '+word:word;
      if(line && ctx.measureText(next).width>width){lines.push(line);line=word;} else line=next;
    }
    if(line)lines.push(line,'');
  }
  return lines;
}

export function createWorkstationDisplay() {
  const canvas=document.createElement('canvas');
  canvas.width=1000;canvas.height=600;
  const c=canvas.getContext('2d');
  let hits=[];
  function fill(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function label(value,x,y,size,color=ink,width=930,serif=false) {
    c.fillStyle=color;c.font=serif?`${size}px "TeX Gyre Schola", Georgia, serif`:`600 ${size}px "Twentieth Century", Arial, sans-serif`;
    c.fillText(value,x,y,width);
  }
  function button(x,y,w,h,title,fn,selected=false) {
    fill(x,y,w,h,selected?green:'#e4d9be');
    c.strokeStyle=selected?green:'#a99c7f';c.lineWidth=1.8;c.strokeRect(x+1,y+1,w-2,h-2);
    label(title,x+12,y+h/2+9,26,selected?'#fff6db':ink,w-24);
    hits.push({x,y,w,h,fn});
  }
  function globe(cx,cy,r) {
    c.save();c.translate(cx,cy);c.rotate(-.20);
    c.lineWidth=2;c.strokeStyle=gold;
    for(const a of [.28,.66,1]){c.beginPath();c.ellipse(0,0,r*a,r,0,0,2*Math.PI);c.stroke();}
    for(const v of [-.55,0,.55]){c.beginPath();c.ellipse(0,r*v,r*Math.sqrt(1-v*v),.15*r,0,0,2*Math.PI);c.stroke();}
    c.restore();
  }
  function render(s,a){
    hits=[];fill(0,0,1000,600,paper);fill(0,0,1000,62,ink);
    label('BUILD THE SIMULATION   /   CRYSTAL PALACE',25,41,24,'#f2e6c8',725);
    if(!s.active){
      fill(0,62,1000,538,green);globe(806,282,125);
      label('Internet',46,236,91,paper,580,true);label('workstation',46,335,91,paper,590,true);
      fill(48,406,893,2,gold);label('Select the monitor to browse',48,489,37,paper);
      return;
    }
    button(843,7,141,48,'Close',a.close);
    if(s.edit){
      label(s.draft.slice(-57)||'Search or enter an address',24,116,33,ink,950);
      const entries=Object.entries(sources);
      entries.forEach(([key,name],i)=>button(22+i*324,143,310,52,name,()=>a.mode(key),s.mode===key));
      const rows=s.symbols?['1234567890','/:.?&=#%+@','-_~!$*(),;']:['qwertyuiop','asdfghjkl','zxcvbnm'];
      rows.forEach((row,j)=>Array.from(row).forEach((key,i)=>{
        const value=s.upper?key.toUpperCase():key;
        button(22+(10-row.length)*48+i*96,213+j*75,88,66,value,()=>a.key(value));
      }));
      const keys=[['ABC / 123',a.symbols],['Shift',a.shift],['Space',()=>a.key(' ')],['Delete',a.erase],['Clear',a.clear]];
      keys.forEach(([v,f],i)=>button(22+i*193,440,184,55,v,f));
      button(22,517,270,60,'Cancel',a.editOff);button(306,517,669,60,'Go',a.submit,true);
      return;
    }
    button(18,76,123,50,'Back',a.back);button(150,76,130,50,'Home',a.home);
    button(289,76,692,50,'Search or enter address',a.editOn,true);
    const p=s.page;
    if(p.kind==='home'){
      label('Internet workstation',28,218,61,ink,925,true);
      label('Open in headset browser',29,263,25,green);
      Object.entries(browserApps).forEach(([id,app],i)=>button(26+i*319,277,305,55,app.label+' ↗',()=>a.openApp(id)));
      label('Reference shelf',29,374,25,green);
      bookmarks.forEach((b,i)=>button(26,386+i*66,948,58,b.label,()=>a.visit(b.route())));
      return;
    }
    label(p.source || (p.url ? new URL(p.url).hostname : 'Workstation'),24,166,23,green,946);
    label(p.title,24,223,45,ink,946,true);
    const listMode=p.kind==='results'||(s.links&&p.items?.length);
    let count=1;
    if(listMode){
      const items=p.items || [];
      count=Math.max(1,Math.ceil(items.length/4));
      items.slice(s.offset*4,s.offset*4+4).forEach((v,i)=>button(23,246+i*65,951,58,v.label,()=>a.visit(v.route)));
      if(!items.length) label('No results. Try another search.',25,306,31);
    } else {
      c.font='30px Georgia, serif';
      const lines=linesOf(c,p.body || '',940);
      count=Math.max(1,Math.ceil(lines.length/6));
      c.fillStyle=ink;
      lines.slice(s.offset*6,s.offset*6+6).forEach((line,i)=>c.fillText(line,26,276+i*39,945));
    }
    let left=22;
    if(count>1){
      button(left,523,95,56,'Prev',()=>a.scroll(-1,count));left+=104;
      label((s.offset+1)+' / '+count,left,560,24,ink,90);left+=90;
      button(left,523,103,56,'Next',()=>a.scroll(1,count));left+=112;
    }
    if(p.kind==='article' && p.items?.length){button(left,523,110,56,s.links?'Text':'Links',a.toggleLinks);left+=119;}
    if(p.reader){button(left,523,221,56,'Read via Jina',a.reader);left+=230;}
    if(p.kind==='error'){button(left,523,124,56,'Retry',a.retry);left+=132;}
    if(p.url)button(left,523,Math.min(410,953-left),56,p.kind==='results'?'DuckDuckGo · leave VR':'Full site · leave VR',a.full);
  }
  return {canvas,render,select(point){const hit=hits.find(h=>point.x>=h.x && point.x<=h.x+h.w && point.y>=h.y && point.y<=h.y+h.h);hit?.fn();}};
}
