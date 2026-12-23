// Optics here are illustrative transfer functions over the fabricated solids.
// All positions are specimen µm (+Y up). Magnification refers to an ideal
// fixed 9 mm sensor. Setpoints are virtual detents, never machine settings.
import {sample,loaded,capture,isSpecimen} from './session.js';
import {heightAt,fromField} from './specimen.js';

export const field={x:10,y:54,width:480,height:318};

export const items={},leads=[],jacks=[];
export const scopes={
  '12-01':{name:'Stereo',label:'Stereo zoom',dial:'VIEW',steps:['Pair','Left','Right','Relief'],color:0x137775},
  '12-02':{name:'Inverted',label:'Inverted stand',dial:'FILTER',steps:['Bright','Phase','Dark field','False color','11-05 link'],color:0x865520},
  '12-03':{name:'Confocal',label:'Point scanner',dial:'STOP',steps:['1.0 AU','0.5 AU','2.0 AU','Blank'],color:0x206696},
  '12-04':{name:'STED',label:'Depletion head',dial:'PAIR',steps:['Confocal','STED ×1','STED ×3','STED ×8'],color:0x7a415d},
  '12-05':{name:'Spinning disk',label:'Disk scanner',dial:'GATE',steps:['Still','Short','Mid','Long'],color:0x287275},
  '12-06':{name:'Two photon',label:'Deep focus',dial:'DRIVE',steps:['Half','Quarter','Full','Low'],color:0x474f7c},
  '12-07':{name:'Light sheet',label:'Sheet chamber',dial:'TURN',steps:['0°','90°','180°','270°'],color:0x206897},
  '12-08':{name:'Lattice',label:'Lattice sheet',dial:'TIME',steps:['Stable','Fade 1','Fade 2','Fade 4'],color:0x146c73},
  '12-09':{name:'SIM',label:'Pattern head',dial:'PHASE',steps:['Combine','0°','120°','240°','Missing'],color:0x655078},
  '12-10':{name:'Slide scan',label:'Mosaic scanner',dial:'TILES',steps:['2 × 2','3 × 3','4 × 4','Single'],color:0x29656d},
  '12-11':{name:'Microdissection',label:'Digital mask',dial:'REGION',steps:['Box A','Box B','Box C','Marks'],color:0x733b45}
};
export const ids=Object.keys(scopes);
const objectives=[5,10,20,40,80];
const mod=(n,count)=>(n%count+count)%count;
const round=n=>Math.round(n*10000)/10000;
const yes=message=>({ok:true,message}),no=message=>({ok:false,message});
const key=spec=>JSON.stringify(spec.channel?[spec.item,spec.serial,spec.revision,spec.channel]:[spec.item,spec.serial,spec.revision]);
export function initial(){
  return {running:{},register:{},scopes:Object.fromEntries(ids.map(id=>[id,{
    locked:false,fine:false,x:0,y:0,z:0,lens:0,mode:0,marks:[],source:null,last:null
  }]))};
}
export function access(s,item,slot,held,leaving){
  const id=slot.slice(4),m=s.lab.micro.scopes[id];
  if(!isSpecimen(item)||!m||slot!=='img-'+id)return no('Use a specimen stage');
  if(m.locked||s.lab.micro.running[id])return no('Open the stage lock');
  return yes(leaving?'Specimen released':'On stage · close LOCK');
}
export function placed(s,item,from,to){
  const id=to.slice(4),m=s.lab.micro.scopes[id];
  if(!m)return;
  const spec=sample(s,id);
  // Different instruments have independent objective presets, but a physical
  // carrier can be relocated at its last point of interest, including Z.
  const stored=s.lab.micro.register[item];
  m.source=spec?key(spec):null;
  const pose=m.source&&stored?.source===m.source?stored:{x:0,y:0,z:0,marks:[]};
  m.x=pose.x;m.y=pose.y;m.z=pose.z;m.marks=pose.marks.slice();
}
export const pitch=m=>m.fine?1:Math.max(5,Math.round(100/2**m.lens));
export const span=m=>m.marks.length===2?Math.hypot(...m.marks[1].map((v,i)=>v-m.marks[0][i])):null;

// The three phases of the ideal reference grating sum to equal illumination.
// With any missing phase we retain the raw preview and decline a reconstruction.
export function illumination(x,phase){
  return 1+.65*Math.cos((x/36+phase/3)*Math.PI*2);
}
// The visual disparity limit is per eye, expressed as a fraction of field
// width. It constrains the headset image independently of gain and lens.
export function eyeSlope(spec,view,slope){
  const relief=spec.kind==='board'?182:spec.kind==='plate'?110:Math.max(1,spec.nm/1000);
  const cap=Math.min(.12,.008*view.fov/(relief+Math.abs(view.z)));
  return Math.max(-cap,Math.min(cap,slope));
}
export function measure(spec,id,m,power=null){
  const k=m.mode,objective=objectives[m.lens];
  const view={x:m.x,y:m.y,z:m.z,fov:9000/objective,aspect:field.width/field.height,mode:'bright',turn:0,
    dof:12/2**m.lens,gain:1,blur:2.4/2**m.lens,noise:.012};
  let area=null,note='',incomplete=false;
  const metrics={objective,x:m.x,y:m.y,z:m.z,fov:view.fov};
  if(span(m)!==null)metrics.distance=round(span(m));
  switch(id){
    case '12-01':{
      // Converged views differ in sign about the focus plane. Report this
      // datum's parallax using independent left and right viewing offsets.
      const h=heightAt(spec,m.x,m.y)??0;
      const slope=eyeSlope(spec,view,.12);
      const offset=round(slope*(h-m.z));
      metrics.parallax=2*offset;
      view.parallax=k===1?slope:k===2?-slope:0;
      if(k===3)view.mode='height';
      note='Δ LR '+metrics.parallax.toFixed(2)+' µm';
      break;
    }
    case '12-02':
      view.mode=['bright','phase','dark','false','bright'][k];
      note='Pitch '+(view.fov/field.width).toFixed(2)+' µm/px';
      if(k===4){
        incomplete=!Number.isFinite(power);
        metrics.illumination=view.gain=incomplete?0:Math.min(2,Math.max(0,power/.075));
        note=incomplete?'Store at 11-05':'Scale ×'+view.gain.toFixed(2);
      }
      break;
    case '12-03':{
      const aperture=[1,.5,2,1][k];
      Object.assign(view,{mode:'confocal',aperture,section:true,thickness:2*aperture,
        blur:view.blur*Math.sqrt(aperture),gain:k===3?0:Math.min(1.5,aperture),noise:k===3?0:.01});
      metrics.aperture=aperture;
      note=k===3?'Blank detector':'Slice '+view.thickness+' µm';
      break;
    }
    case '12-04':{
      const ratio=[0,1,3,8][k];
      view.mode=k?'sted':'confocal';
      view.blur/=Math.sqrt(1+ratio);
      metrics.width=round(2.355*view.blur);
      note='σ '+view.blur.toFixed(2)+' µm · model';
      break;
    }
    case '12-05':{
      // Midpoint of a translating rectangular shutter path, with its second
      // moment incorporated into the synthetic point-spread estimate.
      const travel=[0,6,18,42][k];
      metrics.travel=travel;
      view.x+=travel/2;
      view.blurX=travel/Math.sqrt(12);
      view.mode='confocal';
      note='Sweep '+travel+' µm';
      break;
    }
    case '12-06':{
      const drive=[.5,.25,1,.125][k];
      const depth=Math.max(0,-m.z);
      metrics.drive=drive;
      view.mode='two-photon';view.section=true;view.thickness=4;
      view.gain=drive**2*Math.exp(-depth/24);
      metrics.response=view.gain;
      note='Response '+(100*view.gain).toFixed(1)+'%';
      break;
    }
    case '12-07':
      Object.assign(view,{mode:'sheet',section:true,thickness:3,turn:k});
      metrics.angle=90*k;
      note='Plane '+m.z+' µm';
      break;
    case '12-08':{
      const time=[0,1,2,4][k];
      Object.assign(view,{mode:'lattice',section:true,thickness:2,gain:Math.exp(-time*.4)});
      metrics.response=view.gain;metrics.time=time;
      note='Retained '+(view.gain*100).toFixed(1)+'%';
      break;
    }
    case '12-09':
      view.mode='sim';
      incomplete=k===4;
      metrics.phases=k===0?3:incomplete?2:1;
      metrics.phase=k>=1&&k<=3?k-1:-1;
      if(k>=1&&k<=3)view.fringe=k-1;
      if(!k)view.fringe=-2;
      note=k===0?'3 phases · ideal':incomplete?'Need 3 phases':'Raw fringe';
      break;
    case '12-10':{
      const tiles=[2,3,4,1][k];
      metrics.tiles=tiles**2;
      metrics.tileWidth=view.fov/tiles;
      // The composite uses one stage coordinate system. Shared tile edges
      // are half-open, so a fiducial on a seam always belongs to one tile.
      note=metrics.tiles+' fields';
      break;
    }
    case '12-11':{
      const half=view.fov*[.06,.11,.17,0][k];
      const [a,b]=k===3?m.marks:[[m.x-half,m.y-.7*half],[m.x+half,m.y+.7*half]];
      if(a&&b){
        const x=Math.max(-spec.width/2,Math.min(a[0],b[0])),y=Math.max(-spec.height/2,Math.min(a[1],b[1]));
        const width=round(Math.min(spec.width/2,Math.max(a[0],b[0]))-x);
        const height=round(Math.min(spec.height/2,Math.max(a[1],b[1]))-y);
        if(width>0&&height>0){
          area={x:round(x),y:round(y),width,height};
          metrics.area=round(width*height);
        }
      }
      incomplete=!area;
      note=area?metrics.area.toFixed(1)+' µm²':'Mark corners';
      break;
    }
  }
  return {mode:scopes[id].name+' · '+scopes[id].steps[k],view,metrics,area,note,incomplete};
}

export function operate(s,control,dir=1,held=[]){
  const [group,id,op,...rest]=control.split(':'),lab=s.lab.micro,m=lab.scopes[id];
  if(group!=='micro'||!ids.includes(id)||!op||rest.length!==(op==='target'?2:0)||![1,-1].includes(dir))
    return no('Unknown microscope control');
  if(lab.running[id]){
    if(op!=='scan')return no('Scanning · press SCAN to abort');
    delete lab.running[id];return yes('Aborted · previous frames retained');
  }
  const spec=sample(s,id,held);
  if(!spec&&!(op==='lock'&&m.locked))return no('Seat a prepared carrier');
  if(op==='lock'){
    m.locked=!m.locked;
    return yes(m.locked?'Registered · stage locked':'Stage open · lift the carrier');
  }
  if(!m.locked)return no('Close the stage lock');
  switch(op){
    case 'target':{
      // Hits come from the enlarged monitor. Resolve the ray to specimen
      // coordinates only after undoing this camera's actual field rotation.
      if(rest.some(n=>!/^\d{1,3}$/.test(n)))return no('Aim inside the field');
      const u=Number(rest[0])-field.x,v=Number(rest[1])-field.y;
      if(u<0||v<0||u>=field.width||v>=field.height)return no('Aim inside the field');
      const {view}=measure(spec,id,m,s.lab.optics?.last?.corrected);
      const [x,y]=fromField([u,v],view,field.width,field.height);
      const relief=view.parallax?(heightAt(spec,x,y)??view.z)-view.z:0;
      const bound=(value,size)=>round(Math.min(size/2,Math.max(-size/2,value)));
      m.x=bound(x-(view.parallax??0)*relief,spec.width);
      m.y=bound(y,spec.height);
      break;
    }
    case 'x':case 'y':case 'z':{
      const target=round(m[op]+dir*(op==='z'?(m.fine?.2:4):pitch(m)));
      const limit=op==='x'?spec.width/2:op==='y'?spec.height/2:target<0?40:180;
      if(Math.abs(target)>limit)return no('Stage limit · reverse travel');
      m[op]=target;
      break;
    }
    case 'revolve':if(['12-02','12-05','12-07','12-08','12-10'].includes(id))return no('Use LENS at the console');
      // fall through
    case 'lens':m.lens=mod(m.lens+dir,objectives.length);return yes(objectives[m.lens]+'× · '+9000/objectives[m.lens]+' µm field');
    case 'fine':m.fine=!m.fine;return yes('XY '+pitch(m)+' µm · Z '+(m.fine?.2:4)+' µm');
    case 'mode':m.mode=mod(m.mode+dir,scopes[id].steps.length);return yes(scopes[id].steps[m.mode]);
    case 'home':m.x=0;m.y=0;m.z=0;m.marks=[];break;
    case 'mark':if(m.marks.length===2)m.marks=[];m.marks.push([m.x,m.y]);break;
    case 'scan':{
      const power=s.lab.optics?.last?.corrected??null;
      const r=measure(spec,id,m,power);
      if(r.incomplete)return no(r.note);
      const duration=id==='12-10'?1+.11*r.metrics.tiles:id==='12-09'?1.8:1.25;
      lab.running[id]={progress:0,duration,spec,power};
      return yes('Scanning · SCAN again aborts');
    }
    default:return no('Unknown microscope control');
  }
  lab.register[spec.item]={source:key(spec),x:m.x,y:m.y,z:m.z,marks:m.marks.slice()};
  if(op==='mark')return yes(m.marks.length===1?'A set · move to B and mark':'A–B '+span(m).toFixed(2)+' µm');
  return yes(m.x+' / '+m.y+' / '+m.z+' µm');
}

export function complete(s,id){
  const lab=s.lab.micro,m=lab.scopes[id],spec=lab.running[id].spec;
  const {mode,view,metrics,area}=measure(spec,id,m,lab.running[id].power);
  const r=capture(s,id,[],{mode,view,metrics,item:spec.item,sample:spec,marks:m.marks.map(p=>p.slice()),...(area?{area}:{})});
  if(r.ok)m.last={mode,serial:spec.serial,revision:spec.revision};
  return r.reading;
}
export function hint(s,id,held=[]){
  const lab=s.lab.micro,m=lab.scopes[id];
  if(lab.running[id])return 'Scanning · SCAN again aborts';
  if(!loaded(s,id,held))return id==='12-01'?'Seat REF or a device on the stage':id==='12-02'?'Seat a carrier or linked FILM':'Carry a slide or device to the stage';
  if(!m.locked)return 'Close LOCK to register the carrier';
  if(!m.marks.length&&!m.last&&!m.mode)return 'Enlarge · tap field to center';
  if(id==='12-09'&&m.mode===4)return 'Return PHASE to Combine';
  if(id==='12-11'&&m.mode===3&&m.marks.length<2)return 'Mark two opposing corners';
  return 'Move XY · focus Z · MARK twice or SCAN';
}
