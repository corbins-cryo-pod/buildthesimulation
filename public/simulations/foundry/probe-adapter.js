// Physical interfaces for instruments that have no built-in specimen chuck.
// These are fixtures on the registered exhibit, never replacement machines.
import {dryConductor} from './physics-ac.js';
import {view} from './physics.js';
import {artwork64D} from './cleanroom-64d-artwork.js';
import {utahReference as utah} from './cleanroom-utah-3d.js';
import {paths} from './probe-checks.js';

const mounts={
  '01-05':'Acquisition dock','02-12':'Reflected-light stage','06-07':'Channel manifold',
  '09-02':'Resistance cartridge','10-13':'Site selector',
  '16-09':'Lamination press','16-13':'Connector jig'
};
export const adapterName=id=>mounts[id];
const num=v=>Number.isFinite(v)?String(+v.toPrecision(4)):'—';

// All screens and the enlarged headset texture share this rendering. Plot
// the actual artwork where present. With incomplete spatial information
// the labelled horizontal axis is path order, never a fabricated site map.
export function paintProbe(line,canvas,panel,s,d,loaded){
  const {info,step,bias,tip,access}=d;
  const {c,model,k,val,ac,hz}=view(line,s);
  const dc=dryConductor(c);
  const q=canvas.getContext('2d');
  const w=canvas.width||768,h=canvas.height||432;
  q.save();q.scale(w/768,h/432);
  const cream='#fff1d0',mint='#82ebc9',amber='#ffc163',red='#ff9376';
  const rect=(x,y,b,v,color)=>{q.fillStyle=color;q.fillRect(x,y,b,v);};
  function label(str,x,y,size=28,color=cream,width=700){
    q.fillStyle=color;q.font='bold '+size+'px Arial';q.textBaseline='middle';q.textAlign='left';
    q.fillText(str,x,y,width);
  }
  rect(0,0,768,432,'#112b34');rect(0,0,768,60,cream);
  label(info.id+'  /  '+line.label,17,32,31,'#17323b',400);
  label(s.serial,433,32,24,'#17323b',314);
  const desk=info.kind==='record',at=loaded&&s.locked;
  const done=s.history.length>s.index;
  const state=desk?'REVIEW':!loaded?'LOAD':!s.locked?'RETURN':s.running?'RUN '+Math.round(100*s.progress)+'%':
    done?'FILED':s.offset?'ALIGN '+s.offset:'LOCKED';
  label(step.title,19,100,35,cream,468);label(state,511,100,31,mint,239);
  rect(18,135,732,6,'#345363');rect(18,135,732*s.progress,6,amber);
  if(info.id==='05-01'&&line.id==='01'){
    const row=c.detail.row;
    label('Row '+(row+1)+'   /   modeled section   ·   '+(d.reverse?'←':'→'),22,169,26,mint);
    const X=um=>27+um*714/utah.widthUm;
    const Y=um=>301-um*104/utah.shankHeightUm;
    rect(27,301,714,5,'#899da2');
    for(const {detail:z} of model.channels){
      if(z.row!==row)continue;
      const mid=utah.widthUm/2+(z.col-4.5)*utah.pitchUm;
      const hw=z.tipDiameterUm/2,base=utah.rootDiameterUm/2;
      if(z.heightUm<=0){rect(X(mid)-7,294,14,9,red);continue;}
      q.fillStyle=z.col===c.detail.col?amber:mint;q.beginPath();
      for(const [x,y] of [[-base,0],[-base,utah.pedestalHeightUm],[-hw,z.heightUm],
          [hw,z.heightUm],[base,utah.pedestalHeightUm],[base,0]])q.lineTo(X(mid+x),Y(y));
      q.closePath();q.fill();
    }
    if(at)rect(X((d.reverse?1-s.progress:s.progress)*utah.widthUm),191,3,120,cream);
    label('CH '+c.channel+'    Height '+c.detail.heightUm+' µm    Crown Ø '+num(c.detail.tipDiameterUm)+' µm',24,329,24);
  }else if(info.id==='05-07'&&panel===0){
    const on=at&&tip.every(Boolean)&&!d.moving;
    const r=on&&dc&&!c.open?c.seriesOhm:null;
    label('DC   /   switched contact pair   ·   '+bias+' mV',20,180,29);
    label(!on?'Lifted':!dc?'No DC path':r==null?'Open':num(r)+' Ω',18,244,50,on?mint:amber,372);
    const ma=v=>d.sourcePoint(r,v,10).ma;
    label(!on?'Use HI and LO, then SWEEP':!dc?'No conductor model':num(r==null?0:ma(bias))+' mA   ·   10 mA limit',22,311,25,cream,355);
    rect(393,242,347,2,'#799a9d');rect(566,166,2,168,'#799a9d');
    if(on&&dc)for(let i=-160;i<=160;i++)rect(565+i,241-(r==null?0:ma(i*.625)*70/Math.max(.001,ma(100))),4,4,amber);
  }else if(panel||['01-05','09-01','09-02','09-03','09-12','10-13','06-07'].includes(info.id)){
    label('CH '+c.channel+'   /   '+model.channels.length+'    ·    '+hz+' Hz',22,180);
    label(c.open?'OPEN':Number.isFinite(ac?.point.impedanceOhm)?num(ac.point.impedanceOhm)+' Ω':
      c.kind||'Geometric path',22,237,45,c.open?red:mint,416);
    label(dc&&!c.open?'Series   '+num(c.seriesOhm)+' Ω':'Series   —',22,299);
    label('Flagged   '+model.alerts,460,173,26,model.alerts?amber:mint,276);
    label('Bridges   '+model.net.edges.length,460,219,26);
    label('Output   '+num(ac?.transferUv)+' µV',460,265,26,cream,270);
    label(done&&access?'Run saved on CH '+access.channel:'Endpoint projection',460,313,25,mint,284);
  }else{
    const n=model.channels.length;
    if(line.id==='03'){
      // Long-axis overview in mask coordinates; use the selected site as
      // a separate magnified inset so individual windows remain legible.
      const a=artwork64D,points=a.outlineUm,x=points.map(p=>p[0]),y=points.map(p=>p[1]);
      const u=Math.min(...y),v=Math.min(...x),sx=665/(Math.max(...y)-u),sy=88/(Math.max(...x)-v);
      q.beginPath();for(const [X,Y] of points)q.lineTo(39+(Y-u)*sx,199+(X-v)*sy);
      q.closePath();q.fillStyle='#487080';q.fill();
      for(const [i,[X,Y]] of a.sitesUm.entries()){
        rect(35+(Y-u)*sx,195+(X-v)*sy,8,8,model.channels[i].open?red:i===c.channel-1?mint:amber);
      }
      label('Reticle   /   64 sites    ·    axes scaled independently',22,166,23,mint);
      label('Site '+c.channel+'   /   exposed '+num(c.detail.exposedUm2)+' µm²',22,316,25);
    }else{
      const layout=paths(line,s.face);
      label('Path index   /   '+layout.length+'    ·    electrical forecast',21,174,26);
      const count=Math.min(176,n);
      for(let i=0;i<count;i++){
        const offset=Math.floor(n*i/count),end=Math.floor(n*(i+1)/count);
        const group=model.channels.slice(offset,end),top=group.some(x=>x.open);
        const selected=c.channel>offset&&c.channel<=end;
        const b=selected?119:top?42:86;
        rect(22+i*720/count,322-b,Math.max(2,720/count-2),b,top?red:selected?amber:mint);
      }
    }
  }
  rect(0,355,768,77,'#24444e');
  label(info.id==='05-07'?'CH '+c.channel+' · selected series path via breakout':
    k.label+'   '+num(val)+' '+(k.unit||''),18,380,25,amber,732);
  label(desk?'Record only · no instrument operation':'Simulation   /   '+(done?'Filed model':'Forecast includes unfinished layers'),18,411,22,mint);
  q.restore();canvas.refresh();
}

export function createAdapter(T,frame,api,box,part){
  const bronze=0xd3a252,base=0x234854,steel=0xaab6be;
  const rack=part(frame,'Interchangeable specimen dock',0,1.095,-.702);
  box(rack,.236,.026,.223,0,-.014,0,base);
  box(rack,.207,.006,.197,0,0,0,0x253037);
  box(rack,.068,.186,.082,0,-.12,-.04,steel);
  box(rack,.243,.019,.29,0,-.211,-.027,base);
  const carriage=part(rack,'Lead screw',0,.006,0);
  const jaws=[],probes=[],ports=[];
  for(const side of [-1,1]){
    box(rack,.014,.016,.219,.116*side,0,0,steel);
    const finger=part(carriage,'Keyed jaw',side*.096,0,0);
    box(finger,.008,.016,.052,0,.004,0,bronze);
    jaws.push(finger);
    const arm=part(rack,'Contact beam',side*.052,0,-.083);
    box(arm,.009,.012,.092,0,0,.046,steel);
    box(arm,.002,.027,.002,0,-.015,.09,bronze);
    probes.push(arm);
    const port=part(rack,'Manifold coupling',side*.09,0,0);
    box(port,.025,.026,.085,0,.011,0,0x567889);
    for(let i=-3;i<=3;i++)box(port,.013,.004,.005,-side*.016,.004,i*.01,bronze);
    ports.push(port);
  }
  const lid=part(rack,'Pressure platen');
  box(lid,.18,.012,.142,0,0,0,steel);box(lid,.134,.008,.111,0,-.009,0,base);
  const lens=part(rack,'Inspection objective',0,0,-.014);
  for(const [r,y,h] of [[.027,.06,.09],[.021,.008,.02],[.014,-.006,.01]]){
    const barrel=new T.Mesh(new T.CylinderGeometry(r,r,h,24),new T.MeshStandardMaterial({color:y<0?0x5fbdcc:steel,metalness:.55}));
    barrel.position.y=y;lens.add(barrel);
  }
  const top=part(rack,'Vertical slide');
  box(top,.172,.02,.021,0,.162,-.108,steel);
  for(const x of [-.081,.081])box(top,.014,.165,.014,x,.081,-.108,steel);
  const head=box(top,.028,.02,.114,0,.159,-.049,base);
  const lever=part(rack,'Clamp lever',-.102,-.017,.128);
  box(lever,.018,.027,.059,0,0,.014,bronze);
  api.control(lever,'tool/lock','Seat or release part',0,0,.025,.047,.049,.064,'lever');
  const start=box(rack,.041,.024,.016,.084,-.016,.121,0x52ac92);
  api.control(start,'tool/start','Run on this serial',0,0,0,.058,.045,.045);
  return (s,d,article)=>{
    const id=d.info.id;
    rack.visible=!!mounts[id]&&d.info.kind==='fixture'&&!d.phase;
    if(!rack.visible)return null;
    const u=d.insertion,locked=s.locked&&u===1;
    const pulse=s.running?Math.sin(Math.PI*s.progress):0;
    const height=article.userData.height||.003,width=article.userData.width||.06;
    const optical=id==='02-12',press=id==='16-09',flow=id==='06-07';
    const depth=locked?Math.max(0,1-(s.offset?1:0)):0;
    for(const [i,dir] of [-1,1].entries()){
      const span=Math.min(.105,width/2+.005);
      jaws[i].position.x=dir*(.111-(.111-span)*Math.max(0,10*u-9));
      ports[i].visible=flow;ports[i].position.x=dir*(span+.016-.01*pulse);
      probes[i].visible=!(flow||press||optical);
      probes[i].position.set(dir*Math.min(.055,width*.27),height+.031+.065*(1-depth),-.089);
    }
    lid.visible=press;lens.visible=optical;top.visible=press||optical;
    lid.position.y=height+.014+.093*(1-pulse);
    lens.position.set(.042*(1-depth),.137-.08*depth,.031*Math.sin(2*Math.PI*s.progress));
    head.position.x=lens.position.x;head.visible=optical;
    carriage.position.x=s.offset*.0005;
    lever.rotation.x=.75-1.5*u;start.position.z=s.running?.115:.121;
    return carriage;
  };
}
