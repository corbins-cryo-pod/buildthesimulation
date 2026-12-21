// GPU comparison is an inverse pose transform over the *saved* rasters.
// Repainting from today's instrument or the currently mounted device would
// silently apply a different focus, gain, orientation or revision.
import {toField} from './specimen.js';
import {frames,hasData,loaded,sample} from './session.js';
import {
  readable,missing,pose,sameSample,source,nas,gpu,cpu,frameLabel,compare,profile,
  solver,capacity,detectorPlane,traceChange,tracePair
} from './archive.js';

const ink='#0c1c27',slate='#1a3544',cream='#fff2d3',jade='#75ecc7',
  gold='#ffc36b',coral='#ffa18f',sky='#8ecce0';
const precision=(n,p=1)=>Number.isFinite(n)?Number(n.toFixed(p)).toString():'—';
const lab=f=>f.sample.serial+'  /  r'+f.sample.revision;
const metrics=f=>{
  const v=f.volume,m=f.metrics??{};
  if(v)return 'Z '+(v.index+1)+' / '+v.planes+'   ·   '+precision(v.z,2)+' µm';
  if(m.distance!=null)return 'Marks   '+precision(m.distance,2)+' µm';
  if(m.area!=null)return 'Area   '+precision(m.area,2)+' µm²';
  return 'Field   '+precision(f.view.fov)+' µm';
};
function plane(f){
  if(!readable(f)||missing(f)||typeof document==='undefined')return null;
  const plane=document.createElement('canvas');
  const raster=detectorPlane(f);
  plane.width=raster.width;plane.height=raster.height;
  const c=plane.getContext('2d');
  if(!c)return null;
  const im=c.createImageData(plane.width,plane.height);
  if(!im?.data)return null;
  if(f.volume){
    for(let i=0;i<raster.pixels.length;i++){
      const color=raster.pixels[i];
      im.data[4*i]=im.data[4*i+1]=im.data[4*i+2]=color;
      im.data[4*i+3]=255;
    }
  }else im.data.set(raster.pixels);
  c.putImageData(im,0,0);
  return plane;
}
export function archiveDisplay(screen,id){
  const ctx=screen.getContext('2d');
  const bar=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  function text(str,x,y,size=26,color=cream,w=722,align='left'){
    ctx.fillStyle=color;ctx.textBaseline='middle';ctx.textAlign=align;
    ctx.font='bold '+size+'px Arial, sans-serif';ctx.fillText(str,x,y,w);
  }
  function path(points,color,width=2){
    ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;
    let lift=true;
    for(const pair of points){
      if(!pair){lift=true;continue;}
      if(lift)ctx.moveTo(...pair);else ctx.lineTo(...pair);
      lift=false;
    }
    ctx.stroke();
  }
  function header(label,status){
    bar(0,0,768,432,ink);bar(0,0,768,56,slate);
    text(label,18,29,28,cream,443);
    text(status,748,29,25,gold,275,'right');
  }
  function footer(msg,color=jade){
    bar(0,379,768,53,slate);
    text(msg,18,406,26,color,732);
  }
  function message(title,sub){
    text(title,384,180,50,jade,702,'center');
    text(sub,384,254,32,cream,713,'center');
  }
  // Only keep the last pair of images in each console. Switching a dial
  // through the entire cartridge cannot retain dozens of canvas textures.
  const images=new Map();
  function image(f){
    if(images.has(f))return images.get(f);
    if(images.size>=2)images.delete(images.keys().next().value);
    const i=plane(f);
    images.set(f,i);
    return i;
  }
  function replay(f,x,y,w,h){
    bar(x,y,w,h,'#061018');
    if(missing(f)||!readable(f)){
      text(missing(f)?'Missing plane':'Unknown solver',x+w/2,y+h/2,28,coral,w-12,'center');
      return;
    }
    const img=image(f);
    if(!img)return;
    const k=Math.min(w/img.width,h/img.height);
    const width=k*img.width,height=k*img.height;
    const X=x+(w-width)/2,Y=y+(h-height)/2;
    ctx.drawImage(img,X,Y,width,height);
    ctx.save();ctx.beginPath();ctx.rect(X,Y,width,height);ctx.clip();
    const px=p=>toField(p,f.view,width,height).map((v,i)=>v+(i?Y:X));
    if(f.marks){
      const point=f.marks.map(px);
      if(point.length>1)path(point,cream,2);
      for(const [u,v] of point){
        bar(u-8,v-1,16,2,gold);bar(u-1,v-8,2,16,gold);
      }
    }
    if(f.area){
      const {x:a,y:b,width:c,height:d}=f.area;
      path([[a,b],[a+c,b],[a+c,b+d],[a,b+d],[a,b]].map(px),gold,2);
    }
    if(f.view.beam){
      const [u,v]=px([f.view.beam.x,f.view.beam.y]);
      bar(u-9,v-1,18,2,gold);bar(u-1,v-9,2,18,gold);
    }
    if(f.volume){
      const [u,v]=px([f.volume.x,f.volume.y]);
      bar(u-10,v-1,20,2,jade);bar(u-1,v-10,2,20,jade);
    }
    ctx.restore();
  }
  function wipe(first,second,reg,split,trace){
    if(reg.error){message('Cannot register',reg.error);return;}
    const k=Math.min(732/reg.width,251/reg.height),w=k*reg.width,h=k*reg.height;
    const X=384-w/2,Y=225-h/2,x=X+w*split/10;
    bar(16,95,736,259,'#050f17');
    for(const [i,f] of [first,second].entries()){
      const im=image(f);if(!im)continue;
      const v=pose(f),dx=((v.x??0)-reg.x)*k,dy=(reg.y-(v.y??0))*k;
      const width=v.fov*k,height=width/(v.aspect||16/9);
      ctx.save();ctx.beginPath();
      ctx.rect(i?x:X,Y,i?X+w-x:x-X,h);ctx.clip();
      ctx.translate(384+dx,225+dy);ctx.rotate(-Math.PI/2*(v.turn??0));
      if(trace)ctx.imageSmoothingEnabled=false;
      ctx.drawImage(im,-width/2,-height/2,width,height);
      ctx.restore();
    }
    bar(x-1,Y,2,h,cream);bar(x-9,Y-2,18,5,gold);bar(x-9,Y+h-3,18,5,gold);
    if(trace){
      // Brackets locate the measured edges on the fixed substrate even
      // when WIPE reveals the intact earlier image underneath.
      const [left,right]=trace.after.edges.map(p=>384+(p-reg.x)*k);
      const y=225+(reg.y-trace.y)*k;
      if(left!==undefined){
        for(const u of [left,right])for(const d of [-1,1]){
          const marker=[[u-6,y+d*21],[u,y+d*14],[u+6,y+d*21]];
          path(marker,ink,7);path(marker,coral,4);
        }
      }
      text('Trace Y '+precision(trace.y)+' µm    /    Native pitch  '+precision(trace.before.pitch,2)+'  ·  '+
        precision(trace.after.pitch,2)+' µm per pixel',384,365,21,sky,715,'center');
    }else text(precision(reg.width)+' × '+precision(reg.height)+' µm common field',384,365,21,sky,715,'center');
  }
  function durability(a,first,last){
    const paired=traceChange(first,last);
    header('01-03   /   BEFORE AND AFTER',first.sample.serial+'  ·  '+a.split*10+'%');
    if(paired.error){
      message('Trace unavailable',paired.error);
      footer('Check A and B or change VIEW',gold);
      return;
    }
    const {trace:t,registration:r}=paired;
    const marked=a.comparison?.trace&&a.comparison.a===first.n&&a.comparison.b===last.n;
    const width=Math.min(r.width,240),height=Math.min(r.height,82);
    const fit=(center,goal,d)=>Math.max(center-d/2,Math.min(center+d/2,goal));
    const crop={width,height,x:fit(r.x,t.x,r.width-width),y:fit(r.y,t.y,r.height-height)};
    for(const [i,q] of [t.before,t.after].entries()){
      const n=i?last.n:first.n;
      text((i?'B':'A')+'   #'+n+'   /   r'+q.revision+'   ·   gap '+precision(q.gap)+' µm',
        18+372*i,77,24,i?gold:jade,355);
    }
    wipe(first,last,crop,a.split,t);
    const resistance=q=>q.ohms==null?'OPEN':precision(q.ohms,2)+' Ω';
    footer('P1–P2 model   '+resistance(t.before)+'  →  '+resistance(t.after)+
      '    /    Δ gap '+precision(t.delta)+' µm    ·    '+(marked?'Stored':'MARK'),t.delta>0?coral:jade);
  }
  function storage(s,a){
    const q=frames(s),f=a.running[nas]?.pending??source(s);
    header('01-06   /   IMAGE ARCHIVE',a.saved.length+' / '+capacity+'   ·   '+solver);
    if(!f){
      message(q.length?'Frame expired':'Queue empty',q.length?'Turn SOURCE to choose a frame':'Capture a field at an imaging instrument');
      footer('Live buffer    /    '+q.length+' frames');
      return;
    }
    const archived=a.saved.some(k=>k.n===f.n);
    text(a.source===null?'AUTO  /  NEWEST':'SOURCE  /  PINNED',22,87,25,jade,346);
    text(q.length+' in buffer',748,87,24,sky,356,'right');
    // NAS shows a read-only preview of a pending write.
    text(frameLabel(f),22,141,40,cream,716);
    text(lab(f)+'    ·    '+metrics(f),22,192,29,sky);
    bar(18,238,732,3,slate);
    text('Last saved',22,276,23,sky);
    text(a.saved.length?frameLabel(a.saved.at(-1)):'—',192,276,27,cream,553);
    for(let i=0;i<capacity;i++)bar(22+i*11.3,310,8,35,i<a.saved.length?jade:slate);
    if(a.running[nas]){
      const v=a.running[nas].progress;
      footer('Writing   '+Math.round(100*v)+'%',gold);bar(196,398,538*v,13,gold);
    }else footer(archived?'Saved   /   Turn SOURCE or release LATCH':'Press WRITE to freeze the selected frame');
  }
  function graphics(a){
    const first=a.saved[a.a],second=a.saved[a.b];
    if(a.display===3)return durability(a,first,second);
    const reg=compare(first,second);
    header(['01-03   /   PAIRED REPLAY','01-03   /   REGISTERED XY','01-03   /   REPLAY A'][a.display],solver+'   ·   '+(a.display===1?a.split*10+'%':'FROZEN'));
    if(a.display===2){
      replay(first,16,68,736,267);
      text(frameLabel(first),18,358,23,jade,730);
      footer(lab(first)+'    /    '+metrics(first)+(a.comparison?.a===first.n&&a.comparison.b===null?'    ·    Marked':''));
      return;
    }
    for(const [i,f] of [first,second].entries()){
      const x=18+372*i;
      text((i?'B':'A')+'  '+frameLabel(f),x,78,24,i?gold:jade,355);
      if(a.display===0){
        replay(f,x,98,358,197);
        text(lab(f),x,319,24,cream,348);
        text(metrics(f),x,353,22,sky,348);
      }
    }
    if(a.display===1)wipe(first,second,reg,a.split);
    if(a.display===0&&tracePair(a)){
      footer('VIEW    /    Compare revisions of '+first.sample.serial+' at P1–P2',gold);
      return;
    }
    const stored=a.comparison?.a===first.n&&a.comparison?.b===second.n;
    const note=stored&&a.comparison.spanDelta!=null?'Δ span  '+precision(a.comparison.spanDelta,2)+' µm':stored?'Marked':'A → B';
    footer(reg.error??(first.n===second.n?'One frame   /   select a second source':
      'ΔX  '+precision(reg.dx)+' µm     ΔY  '+precision(reg.dy)+' µm     '+note),reg.error?gold:jade);
  }
  function graph(values,x,y,w,h,low,high,color){
    bar(x,y,w,h,'#07151f');
    for(let i=1;i<8;i++)bar(x+i*w/8,y,1,h,slate);
    for(let i=1;i<4;i++)bar(x,y+i*h/4,w,1,slate);
    const pos=v=>y+h-4-(h-8)*(v-low)/(high-low||1);
    if(low<0&&high>0)bar(x,pos(0),w,1,sky);
    path(values.map((v,i)=>Number.isFinite(v)?[x+i*w/(values.length-1),pos(v)]:null),color,2.6);
  }
  function compute(s,a,held){
    const f=a.saved[a.frame],r=a.result;
    const test=loaded(s,cpu,held),match=!test||sameSample(sample(s,cpu,held),f.sample);
    const badge=test?match?'MATCHED':'MISMATCH':'FROZEN';
    header('01-02   /   SURFACE MODEL',badge+'   ·   '+solver);
    if(!readable(f)||missing(f)){
      message('Unavailable plane','Select a different archive frame');
      footer('No computed result',coral);return;
    }
    const q=f.sample,section=profile(f,a.line);
    const selected=r?.frame===f.n&&r.y===section.y&&
      (a.signal?r.signal?.channel===a.channel+1:!r.signal);
    text('#'+f.n+'   '+lab(f),18,84,25,cream,375);
    text('Y   '+precision(section.y,2)+' µm',748,84,26,jade,350,'right');
    const h=section.h.filter(Number.isFinite);
    text('Relief   /   '+precision(section.range,4)+' µm',20,116,22,sky,425);
    text('Span  '+precision(q.width)+' µm',748,116,21,sky,269,'right');
    graph(section.h,20,133,728,93,Math.min(...h,0),Math.max(...h,.0001),jade);
    if(a.signal&&f.signal){
      const ch=f.signal.channels[a.channel];
      text('IV   /   #'+f.signal.n+'   CH '+(a.channel+1)+'    '+ch.status,20,252,24,gold,337);
      text(ch.live?precision(ch.rms,2)+' µV RMS  ·  25.6 ms':'No trace',748,252,24,cream,381,'right');
      graph(ch.trace,20,272,728,91,-200,200,gold);
    }else if(selected&&q.pattern){
      text('Die P1–P2   /   1 mV model',20,264,25,sky,388);
      text(r.bridge?'Cross-net short':'No cross-net short',748,264,23,r.bridge?coral:jade,324,'right');
      text(r.ohms==null?'OPEN':precision(r.ohms,3)+' Ω   ·   '+precision(r.microwatts,4)+' µW',20,322,34,cream,404);
      text('Design   '+precision(r.nominal,3)+' Ω',748,322,25,gold,310,'right');
    }else if(selected&&r.film){
      const m=r.film;
      text('Phase I   /   Stylus    '+precision(m.stylus,2)+' nm',20,266,27,cream,390);
      text('Δ step    '+precision(m.deltaNm,2)+' nm',748,266,25,jade,296,'right');
      text('Four-point sheet    '+precision(m.sheet,4)+' Ω/□',20,321,30,sky);
    }else if(selected&&r.plate){
      const m=r.plate;
      text('Phase IV   /   '+m.id+'   ·   '+m.gridUm+' µm per model unit',20,266,27,sky);
      text('Missing   '+(m.missing.join(', ')||'none'),20,320,28,m.missing.length?coral:cream,333);
      text('Merged   '+(m.merged.join(', ')||'none'),748,320,28,m.merged.length?gold:cream,340,'right');
    }else if(selected&&r.pitch){
      text('Reticle pitch    '+r.pitch+' µm',20,264,31,sky);
      text('Reference relief    '+precision(q.nm/1000,3)+' µm',20,318,31,cream);
    }else{
      text('Frame   /   '+f.mode,20,267,27,cream,708);
      text(q.pattern?'SOLVE compares die resistance with the drawing':
        'SOLVE records the predicted section and relief',20,318,26,sky);
    }
    const job=a.running[cpu];
    footer(!match?'Remove mismatched carrier for frozen replay':job?'Solving   '+Math.round(100*job.progress)+'%':
      (selected?'Stored':'Preview')+'    /    '+(f.signal?'Phase IV signal on TRACE':'No linked Phase IV recording'),match?jade:coral);
  }
  const old={};
  return (s,held)=>{
    const a=s.lab.archive,present=hasData(s,id,held),engaged=present&&a.locked[id];
    const q=frames(s);
    const key=[present,engaged,a.saved.length,a.source,a.a,a.b,a.split,a.display,a.frame,a.signal,
      a.channel,a.line,q.at(-1)?.n,loaded(s,id,held),Math.floor((a.running[id]?.progress??-1)*40)].join('/');
    if(old.a===a&&key===old.key&&old.compare===a.comparison&&old.result===a.result)return;
    Object.assign(old,{a,key,compare:a.comparison,result:a.result});
    if(!engaged||id!==nas&&!a.saved.length){
      header(({[nas]:'01-06   /   IMAGE ARCHIVE',[gpu]:'01-03   /   COMPARE',[cpu]:'01-02   /   SURFACE MODEL'})[id],solver);
      const text=!present?'Insert cartridge':!engaged?'Drive ready':'Cartridge empty';
      const prompt=!present?'Bring the image drive from 01-06':!engaged?'Pull LATCH to connect':'Archive a frame at 01-06';
      message(text,prompt);
      footer(({[nas]:'SOURCE    /    Select a capture to save',[gpu]:'A + B    /    Registered comparison',[cpu]:'LINE    /    Compare a physical device'})[id]);
    }else if(id===nas)storage(s,a);
    else if(id===gpu)graphics(a);
    else compute(s,a,held);
    screen.refresh();
  };
}
