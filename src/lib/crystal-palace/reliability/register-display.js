// Point overlays, motion trails and the section viewport use a single
// right-handed stage coordinate system. Only the measured inverse can
// compensate a detector plane. Bad fits are shown in the raw frame.
import {manual,tracks,series,settings,modes,seated,hint,phantom} from './register.js';
import {markers,witness,lobes,pose,transform,inverse,count,drive,imagePlane,width,height,pitch} from './register-model.js';

const ink='#0a1c27',well='#102a39',white='#fff2d5',jade='#8bf0c8',amber='#ffc277',pale='#abd1e1',red='#ff887a';
const x0=248,y0=202,scale=2.78;
function drawing(c){
  function box(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
  function text(msg,x,y,size=24,color=white,w=235){
    c.textAlign='left';c.textBaseline='middle';c.font='bold '+size+'px Arial';
    c.fillStyle=color;c.fillText(String(msg),x,y,w);
  }
  function line(x,y,u,v,color,width=2){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function ellipse(x,y,a,b,color,edge=false,angle=0){
    c.beginPath();c.ellipse(x,y,a,b,angle,0,Math.PI*2);
    if(edge){c.lineWidth=2;c.strokeStyle=color;c.stroke();}
    else{c.fillStyle=color;c.fill();}
  }
  function grid(){
    box(8,55,480,322,well);
    for(let i=-7;i<=7;i++)box(x0+i*10*scale,55,i?1:2,322,i?'#244554':'#386273');
    for(let i=-4;i<=4;i++)box(8,y0+i*10*scale,480,i?1:2,i?'#244554':'#386273');
  }
  return {c,box,text,line,ellipse,grid};
}
function tile(c,image,id,frame,sc){
  if(!image.valid||typeof document==='undefined')return;
  let tile=transfer.get(image);
  if(!tile){
    tile=document.createElement('canvas');
    tile.width=width;tile.height=height;
    const ctx=tile.getContext('2d'),data=ctx?.createImageData?.(width,height);
    if(!data?.data)return;
    for(let i=0;i<image.pixels.length;i++){
      const v=image.pixels[i],k=i*4,out=data.data;
      if(id==='15-08'&&v>82){
        out[k]=2.5*v;out[k+1]=1.6*v-85;out[k+2]=28;
      }else if(id==='15-09'){
        out[k]=2.1*v-18;out[k+1]=1.5*v-65;out[k+2]=Math.min(v*2,130)-v*.4;
      }else{
        out[k]=v*.96;out[k+1]=v*1.05;out[k+2]=v*1.12;
      }
      out[k+3]=255;
    }
    ctx.putImageData(data,0,0);transfer.set(image,tile);
  }
  // Canvas Y points down. Correct both basis vectors before rotating.
  c.save();c.translate(x0,y0);
  if(frame){
    const {r,t}=frame;
    c.transform(r[0][0],-r[1][0],-r[0][1],r[1][1],sc*t[0],-sc*t[1]);
  }
  c.imageSmoothingEnabled=false;
  c.drawImage(tile,-width*pitch*sc/2,-height*pitch*sc/2,width*pitch*sc,height*pitch*sc);
  c.restore();
}
const transfer=new WeakMap();
function section(ui,id,d,frame,sc){
  const {c,text,box,line}=ui;
  const r=d.result,im=imagePlane(r,d.index),insert=r.insert;
  if(!im.valid){
    box(8,56,480,320,'#301d20');
    for(let x=-270;x<490;x+=26)line(x,56,x+320,376,'#563238',3);
    box(27,174,444,90,ink);
    text('SECTION '+(d.index+1)+' MISSING',58,202,35,red,390);
    text('No interpolation',115,241,27,white,355);
    return;
  }
  tile(c,im,id,frame,sc);
  box(11,332,475,43,'#051521e9');
  if(insert){
    text('×'+(48000/(insert.volume.pitch*insert.volume.width)).toFixed(1)+' XY',21,355,22,amber,126);
    text(insert.sample.serial+'   R'+insert.sample.revision+'   Z '+Number(im.z.toFixed(4))+' µm',157,355,23,white,317);
  }else{
    box(21,352,sc*20,4,white);text('20 mm',95,355,21);
    text('Z '+im.z+' mm   ·   '+im.mean.toFixed(3)+' rel.',212,355,21,white,259);
  }
}
function chart(ui,r,d,i){
  const {box,line,text,ellipse}=ui;
  const series=d.corrected?r.path.local:r.path.samples;
  const speed=d.mode===3,top=speed?42:30;
  const x=t=>34+425*t/(count-1),y=v=>speed?322-v*178/top:222-v*99/top;
  line(x(0),y(0),x(count-1),y(0),white);
  const values=series.map((p,i)=>{
    if(!p)return null;
    if(speed){
      const q=series[i-1];
      return q?Math.hypot(...q.map((v,k)=>p[k]-v))/r.path.dt:null;
    }
    return p[d.mode-1];
  });
  values.forEach((v,k)=>{
    if(v===null)return;
    if(k&&values[k-1]!==null)line(x(k-1),y(values[k-1]),x(k),y(v),jade,3);
    ellipse(x(k),y(v),4,4,white);
  });
  const v=values[i],unit=speed?'mm/s':'mm';
  box(x(i)-1,103,3,219,v===null?red:amber);
  text((i*r.path.dt).toFixed(1)+' s',32,79,24,pale);
  text(v===null?'No sample':v.toFixed(2)+' '+unit,234,79,24,v===null?red:jade);
  text('0',30,349,23);text('2.4 s',410,349,23);
}
function field(ui,id,d,t,eye=0){
  const {c,line,box,ellipse,text}=ui;
  const manualMode=manual(id),motion=tracks(id),r=d.result;
  const m=pose(settings(id,d)),frame=d.corrected&&r?.fit.ok?inverse(r.fit):null;
  const point=p=>frame?transform(frame,p):p;
  const oblique=id==='15-02'&&d.mode===2;
  const active=manualMode?Math.min(4,d.marks.length):0;
  const zoom=id==='15-02'&&d.mode===1;
  const target=markers[active]??witness;
  const sc=zoom?2*scale:scale;
  // The base plate is the zero-disparity plane. Limit each eye to
  // four pixels of horizontal shift even at high magnification.
  const xy=([x,y,z])=>[x0+sc*(x-(zoom?target[0]:0))+Math.max(-4,Math.min(4,sc*eye*z)),
    y0-sc*((y-(zoom?target[1]:0))*(oblique?.68:1)+(oblique?.71*z:0))];
  const mapped=p=>xy(point(p));
  const ref=p=>mapped(transform(m,p));
  const index=t!==null?Math.round((count-1)*t):d.index;
  if(id==='15-04'&&d.mode&&r?.path){chart(ui,r,d,index);return;}
  if(series(id)&&r){
    section(ui,id,d,frame,sc);
    if(r.insert?.volume.missing===d.index)return;
  }
  if(!series(id)||!r){
    const yaw=frame?0:-d.yaw*Math.PI/180;
    const oval=(p,a,b,color,edge=false)=>ellipse(...ref(p),a*sc,b*sc*(oblique?.72:1),color,edge,yaw);
    oval([0,0,0],36,28,'#284d60');oval([0,0,0],36,28,'#6ca8b3',true);
    for(const [i,l] of lobes.entries()){
      oval(l.slice(0,3),l[3],l[4],i%2?'#5b899b':'#64899a');
      oval(l.slice(0,3),l[3],l[4],'#b5dae0',true);
    }
    box(13,335,151,36,ink);box(20,353,sc*10,4,white);
    text('10 mm',zoom?89:61,354,20,white,75);
  }
  const targets=[...markers,witness];
  for(let i=0;i<targets.length;i++){
    const mark=targets[i],fixed=i===4;
    const [u,v]=xy(mark);
    const got=r?(fixed?r.check:r.points[i]):d.marks[i];
    const [x,y]=got?mapped(got):ref(mark);
    line(u-9,v,u+9,v,pale,1.5);line(u,v-9,u,v+9,pale,1.5);
    if(got)line(u,v,x,y,pale,1);
    const color=fixed?amber:got?jade:white;
    ellipse(x,y,got?6:4,got?6:4,color);
    ellipse(x,y,9,9,ink,true);
    if(manualMode&&i===active&&!r)ellipse(x,y,15,15,amber,true);
    if(!motion||i!==4)text('ABCDE'[i],x+11,y+(y<72?12:-4),21,color,24);
  }
  if(motion){
    const path=r?.path?.samples??(id==='15-03'?Array.from({length:count},(_,j)=>
      (d.mode===2&&j===12)?null:transform(m,drive(d.mode,j))):null);
    if(!path)return;
    const pos=p=>{const [x,y]=mapped(p);return [x0+2*(x-x0),y0+2*(y-y0)];};
    for(let k=1;k<path.length;k++)if(path[k-1]&&path[k]){
      line(...pos(path[k-1]),...pos(path[k]),k<=index?amber:white,4);
    }
    if(path[index])ellipse(...pos(path[index]),9,9,jade);
    else text('GAP',222,205,25,red,71);
    box(11,337,355,37,ink);text('Centre track   /   2×',24,356,22,amber,309);
  }
  if(t!==null){
    if(series(id))box(8,55+318*t,480,3,jade);
    else if(manualMode){
      const [x,y]=ref(targets[Math.floor(4*t)]);
      line(x-16,y,x+16,y,amber);line(x,y-16,x,y+16,amber);
    }
  }
}

export function monitor(api,h,p,id){
  const [title,setting,levels]=modes[id];
  const x=.115,y=.438,z=.047,w=.327;
  h.box(p,h.dark,x,y,z-.021,w+.028,.214,.04,.009);
  h.box(p,h.black,x,y,z-.004,w+.011,.195,.009,.004);
  h.box(p,h.steel,x,.308,z-.079,.04,.267,.032);
  h.box(p,h.band,x,.435,z-.061,.08,.088,.063,.009);
  const panel=api.screen(p,id+' · '+title,x,y,z+.001,w,w*9/16);
  const ui=drawing(panel.getContext('2d'));
  const {c,box,text,grid}=ui;
  let previous,model;
  return (s,held)=>{
    const lab=s.lab.register,d=lab.stations[id],job=lab.running[id],fit=d.result?.fit;
    const loaded=seated(s,id,held),cast=s.locations[phantom];
    const tick=job?Math.min(24,Math.floor(job.progress*25)):null;
    const key=[cast,loaded,d.locked,d.x,d.y,d.yaw,d.mode,d.index,d.corrected,d.marks.length,tick,
      d.result?.n,lab.track?.n,lab.reference?.n,held.includes(phantom)].join('|');
    if(key===previous&&model===lab)return;
    previous=key;model=lab;
    panel.paintEye=null;panel.eyeKey=null;
    box(0,0,768,432,ink);box(0,0,768,48,'#203f4a');
    text(id+'   /   '+title,15,25,29,white,446);
    text('SYNTHETIC  ·  mm',501,26,24,pale,249);
    grid();
    if(!loaded||!d.locked){
      text(loaded?'Cast in cradle':'Fiducial cast',33,119,40,white,412);
      text(loaded?'Pull LOCK to engage':'Grip and move to the stage',33,176,28,jade,428);
      text(manual(id)?'Pick A to D, then check E':tracks(id)?'Track the moving carriage':'Align to the same five beads',33,249,26,pale,415);
      text('CAST-01   /   rigid body',33,322,26,amber,420);
      text('X  Y   ·   Shift',508,95,26);
      text('YAW   ·   Rotate',508,149,26);
      text(setting+'   ·   Mode',508,203,26);
      text(manual(id)?'MARK   ·   Pick':tracks(id)?'FRAME   ·   Time':'Z   ·   Section',508,256,26);
      text('RUN   ·   Capture',508,312,26);
      text('VIEW   ·   Align',508,358,26);
    }else{
      c.save();c.beginPath();c.rect(8,55,480,322);c.clip();
      field(ui,id,d,tick===null?null:tick/24);c.restore();
      if(id==='15-02'&&!job){
        panel.eyeKey='CAST-01 / '+key;
        panel.paintEye=(dest,offset)=>{
          const eye=dest.getContext('2d'),pair=drawing(eye);
          eye.drawImage(panel,0,0);
          eye.save();eye.beginPath();eye.rect(8,55,480,322);eye.clip();
          pair.grid();field(pair,id,d,null,offset);eye.restore();
        };
      }
      const x=501;
      text(d.corrected?'CAST   /   ALIGNED':'STAGE   /   RAW',x,77,23,d.corrected?jade:pale,252);
      text('X '+d.x+'   Y '+d.y+'   '+d.yaw+'°',x,116,26);
      text(setting+'   '+levels[d.mode],x,155,23,amber,253);
      box(x,178,251,1,'#467284');
      if(!fit||job){
        text(job?'RUNNING':manual(id)?'A–D   '+d.marks.length+' / 4':'AUTO MARKS',x,208,26,jade);
        text(manual(id)?'E held out':tracks(id)?'Frame '+((tick??d.index)+1)+' / 25':'Z '+((job?Math.floor(job.progress*17):d.index)+1)+' / 17',x,252,25);
        text(job?Math.floor(job.progress*100)+' %':'0.05 mm grid',x,296,25,pale);
        text(id==='15-04'?'Replay · 15-03':manual(id)?'Rigid fit':'Synthetic',x,345,25);
      }else{
        const r=d.result;
        text('RMS   '+fit.rms.toFixed(3),x,205,26,fit.ok?jade:red);
        text('E err   '+fit.error.toFixed(3),x,244,26,fit.ok?jade:red);
        if(!fit.ok){
          text('REJECTED',x,296,27,red);text('Check bead D',x,340,25);
        }else if(r.path){
          text('F'+(d.index+1)+'   '+r.path.speed.toFixed(1)+' mm/s',x,293,24);
          text('Track #'+r.path.source+'  '+r.path.seconds.toFixed(1)+' s',x,341,23,pale,248);
        }else if(series(id)){
          text('Slice '+(d.index+1)+' / 17',x,291,25);
          text(r.insert?'Stack #'+r.insert.n:r.reference?'Frame #'+r.reference.n:'Local fit',x,343,24,pale);
        }else{
          text('Fit   '+fit.yaw.toFixed(2)+'°',x,292,26);
          text('X '+fit.t[0].toFixed(2)+'  Y '+fit.t[1].toFixed(2),x,338,23,pale,248);
        }
      }
    }
    const note=hint(s,id,held);
    if(job)box(9,375,749*job.progress,5,jade);
    text(note,15,405,27,fit&&!fit.ok?red:jade,739);
    panel.refresh();
  };
}
