import {depthTrace,features,thresholds,wellTrace} from './record.js';

const bg='#081d2a',grid='#214558',neutral='#e6efea',dim='#9ab6bd',accent='#ffd081',danger='#ff947a';
const colors=['#ff9981','#74dec9','#f8cf69','#71bffa'];
const short=x=>x.toFixed(1);
const angle=Math.PI*2;
const labels={
  '10-11':'FIELD REGISTRATION','10-09':'PATCH MATRIX','10-10':'ACQUISITION','01-05':'FEATURE REVIEW',
  '10-12':'SIX FIELDS','10-13':'NP 1.0  /  SITE REPLAY','10-14':'CLEARANCE','10-15':'PASSIVE LEGENDS'
};
const has=(s,k,slot,held)=>s.locations[k]===slot&&!held.includes(k);
export function panel(id,canvas){
  const c=canvas.getContext('2d');
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  function text(msg,x,y,size=29,col=neutral,width=700,align='left'){
    c.fillStyle=col;c.font='bold '+size+'px Arial';c.textAlign=align;c.textBaseline='middle';
    c.fillText(String(msg),x,y,width);
  }
  const dot=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,angle);c.fill();};
  function path(points,col,w=2){
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    c.stroke();
  }
  function lines(x,y,w,h,nx,ny){
    for(let i=0;i<=nx;i++)rect(x+i*w/nx,y,1.5,h,grid);
    for(let j=0;j<=ny;j++)rect(x,y+j*h/ny,w,1.5,grid);
  }
  function signal(trace,x,y,w,scale,color){
    if(!trace.length)return;
    c.beginPath();c.lineWidth=3.2;c.strokeStyle=color;
    for(let i=0;i<trace.length;i++){
      const px=x+w*i/(trace.length-1),py=y-trace[i]*scale;
      if(i)c.lineTo(px,py);else c.moveTo(px,py);
    }
    c.stroke();
  }
  function tail(msg,col=accent){
    rect(0,371,768,61,'#153343');text(msg,26,402,30,col,716);
  }
  function empty(msg,why){
    text(msg,384,184,45,accent,680,'center');
    text(why,384,256,32,dim,690,'center');
  }
  function field(q){
    const [u,v]=q.origin;
    // Zoom out with the widest as-cut designs. The source and the footprints
    // always share one projection, including after a quarter turn.
    const extent=Math.max(150,...q.pads.flatMap(p=>p.xy?p.xy.map(Math.abs):[]));
    const scale=125/extent;
    const fx=184+u*scale,fy=204-v*scale;
    for(let x=28;x<=340;x+=12)for(let y=60;y<=348;y+=12){
      const d=((x+5-fx)**2+(y+5-fy)**2)/(86*scale)**2;
      const t=1/(1+d);
      rect(x,y,10,10,'rgb('+Math.round(11+t*218)+','+Math.round(48+t*109)+','+Math.round(75+t*26)+')');
    }
    path([[fx-28,fy],[fx+28,fy]],neutral);
    path([[fx,fy-28],[fx,fy+28]],neutral);
    const locations=new Set();
    q.pads.forEach((p,i)=>{
      if(p.xy&&!locations.has(p.site)){
        const x=184+p.xy[0]*scale,y=204-p.xy[1]*scale;
        if(p.shape==='square'){
          rect(x-18,y-18,36,36,neutral);rect(x-15,y-15,30,30,bg);
        }else{
          dot(x,y,18,neutral);dot(x,y,15,bg);
        }
        text(p.status==='MASK'?'×':p.site+1,x,y,22,colors[i],30,'center');
        locations.add(p.site);
      }
    });
    text(q.serial+'   /   '+q.turn*90+'°',381,87,35,neutral,355);
    text('S'+(q.source+1)+'    '+u+', '+v+' µm',381,135,29,accent,360);
    q.pads.forEach((p,i)=>{
      const y=189+i*46;
      text('N'+(i+1),381,y,28,colors[i]);
      if(p.xy&&p.status!=='MASK'){
        rect(447,y-10,144,20,grid);
        const amplitude=p.amplitude*q.drive;
        rect(447,y-10,144*Math.min(1,amplitude/112),20,colors[i]);
        text(p.status==='BRIDGE'?'BRIDGE':short(amplitude)+' µV',737,y,26,neutral,131,'right');
      }else text(p.status,447,y,28,dim);
    });
    if(q.probeChannel){
      tail('N1 = path '+q.probeChannel+'   ·   1 kHz gain   ·   '+(q.locked?'LOCKED · patch at 10-09':'Turn PATH, then clamp'));
      return;
    }
    tail(q.aux?'Tip link  /  10-07   ·   '+Math.round(100*q.drive)+'% drive'+(q.locked?'  ·  LOCKED':'  ·  UNLOCKED'):q.serial==='EMPTY'?'Place dry REF or mounted PCB in dock':
      !q.locked?'Clamp to connect  /  map preview':q.serial==='REF'?'Locked  ·  4 test sites  /  patch at 10-09':'Locked  ·  2 tracks  /  4 terminal ends');
  }
  function patch(q){
    for(let i=0;i<4;i++){
      const y=94+74*i;
      text('N'+(i+1),28,y,33,colors[i]);dot(103,y,8,colors[i]);
      dot(369,y,8,neutral);
      const ch=q.channels[i],n=ch.terminal;
      text('CH '+(i+1),404,y,30,neutral);
      text(ch.live&&ch.status==='OK'?short(ch.rms)+' RMS':ch.status,740,y,31,ch.live?colors[i]:dim,224,'right');
      if(n!=null){
        const y0=94+74*n;
        const pts=[[103,y0],[160,y0],[305,y],[369,y]];
        path(pts,bg,13);path(pts,colors[n],5);
      }
    }
    tail('Left  /  terminal     ·     Right  /  input  (µV)');
  }
  function acquire(q,r,phase){
    lines(112,61,517,304,10,8);
    q.channels.forEach((ch,i)=>{
      const y=99+76*i;
      text('CH '+(i+1),22,y,27,colors[i]);
      if(ch.live){
        signal(ch.trace,112,y,517,.178,colors[i]);
        text(ch.clipped?'CLIP':short(ch.peak),741,y,28,ch.clipped?danger:neutral,95,'right');
      }else text(ch.status,125,y,27,dim);
    });
    if(q.channels.some(ch=>ch.live))rect(112+phase*517,61,2,304,neutral);
    tail('25.6 ms   ·   ×'+q.gain+'   ·   '+(q.filter?'HP':'RAW')+'   ·   peak µV   ·   frame '+r.count);
  }
  function analyze(s,r,held){
    if(!has(s,'rec-reel','rec-reader',held)||!r.clip){
      empty('Insert signal cartridge','Capture synthetic data at 10-10');
      tail('Read-only review   /   256 samples');return;
    }
    const ch=r.clip.channels[r.channel],threshold=thresholds[r.threshold];
    text(r.clip.serial+'  /  F'+r.clip.n+'  /  CH '+(r.channel+1),22,83,32,colors[r.channel],427);
    text('−'+threshold+' µV',741,83,33,accent,255,'right');
    if(!ch.live){
      empty('No captured signal',ch.status);tail('Select another stored channel');return;
    }
    lines(25,113,718,190,12,4);
    signal(ch.trace,25,208,718,.46,colors[r.channel]);
    rect(25,208+threshold*.46,718,2,accent);
    const f=features(ch.trace,threshold);
    for(const i of f.crossings){
      const x=25+718*i/255;
      dot(x,208-ch.trace[i]*.46,6,accent);rect(x-1,113,3,11,accent);
    }
    text('RMS '+short(f.rms)+' µV   ·   Peak '+short(f.peak)+' µV   ·   '+f.events+' events',24,339,29,neutral,579);
    text(ch.clipped?'CLIP':'×'+r.clip.gain+(r.clip.filter?' HP':' RAW'),741,339,26,ch.clipped?danger:dim,118,'right');
    const onset=f.first==null?'No events':'Onset '+short(f.first/10)+' ms';
    tail(onset+'   /   '+(r.review?.index===r.channel&&r.review.threshold===threshold?'Stored F'+r.review.n+' · '+r.review.events+' crossings':'ANALYZE to store'));
  }
  function array(s,r,held){
    if(!has(s,'rec-array','rec-arrayDock',held)){
      empty('Load the six-field tile','Independent synthetic references');
      tail('Field 6 is the silent control');return;
    }
    for(let i=0;i<6;i++){
      const x=19+247*(i%3),y=62+153*Math.floor(i/3);
      rect(x,y,234,140,i===r.well?'#285666':'#102d40');
      text('W'+(i+1),x+12,y+25,28,i===r.well?accent:neutral);
      const trace=wellTrace({well:i});
      signal(trace,x+10,y+83,214,.48,colors[i%4]);
      text(features(trace).events+' events',x+218,y+25,22,dim,138,'right');
    }
    tail('Selected W'+(r.well+1)+'   /   '+(r.well===5?'silent control':'synthetic replay')+'   /   25.6 ms');
  }
  function depth(r){
    const m=depthTrace(r);
    for(let j=0;j<32;j++){
      const x=45+41*((j%2)*2+Math.floor(j/2)%2),y=350-18.6*Math.floor(j/2);
      rect(x-7,y-7,14,14,j===r.site?accent:'#407f87');
      if(j===r.site)path([[208,y],[245,y]],accent,4);
    }
    text(m.id.toUpperCase(),260,94,39,accent);
    text('x '+m.x+' µm    /    '+m.depth+' µm from tip',260,146,30,neutral,475);
    lines(260,190,470,152,8,4);
    signal(m.trace,260,263,470,.58,colors[1]);
    tail('Page '+(r.bank+1)+' / 30    ·    site map    ·    no hardware routing');
  }
  function fit(s,r,held){
    const present=has(s,'rec-gauge','rec-cradle',held),x=381+50*r.offset;
    const a=381-36*r.gap,b=381+36*r.gap;
    lines(52,75,664,232,14,6);
    rect(a-39,107,35,166,dim);rect(b+4,107,35,166,dim);
    if(present){
      rect(x-71,136,142,108,colors[1]);
      rect(x-3,115,6,150,bg);
    }
    const hit=present&&Math.abs(r.offset)*50+71>r.gap*36;
    text('Gap '+r.gap+' div     /     Offset '+r.offset+' div',384,339,31,neutral,680,'center');
    tail(!present?'Load the dry gauge':hit?'Off axis   /   open jaws':r.gap===2?'Contact   /   open jaws before removal':'Clearance   /   dry gauge only',hit?danger:accent);
  }
  function legends(r){
    for(const i of [0,1]){
      const v=i?r.key:r.shape,x=38+i*371,y=206;
      text(i?'SELECTED':'REFERENCE',x,96,30,i?colors[1]:accent);
      lines(x,132,319,149,6,4);
      const a=v%2?-46:46;
      const pts=[[x,y],[x+52,y],[x+52,y+a],[x+138,y+a],[x+138,y]];
      if(v>1)pts.push([x+138,y-a],[x+224,y-a],[x+224,y]);
      pts.push([x+319,y]);path(pts,i?colors[1]:accent,5);
    }
    text('UNPOWERED   /   SHAPE CARDS ONLY',384,331,27,dim,680,'center');
    tail(r.match===null?'Match the two legends   ·   press CHECK':r.match?'Legends match   /   no output':'Mismatch   /   turn the right dial');
  }
  return function render(s,held,q,phase){
    const r=s.lab.record;
    rect(0,0,768,432,bg);
    text(labels[id],23,28,30,neutral,475);text('SYNTHETIC',743,28,27,accent,229,'right');
    rect(20,50,728,2,grid);
    if(id==='10-11')field(q);
    else if(id==='10-09')patch(q);
    else if(id==='10-10')acquire(q,r,phase);
    else if(id==='01-05')analyze(s,r,held);
    else if(id==='10-12')array(s,r,held);
    else if(id==='10-13')depth(r);
    else if(id==='10-14')fit(s,r,held);
    else legends(r);
    canvas.refresh();
  };
}
