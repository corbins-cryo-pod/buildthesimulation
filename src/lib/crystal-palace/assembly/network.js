// Electrical teaching rack. All coefficients below are declared, idealized
// fixture values. They are not calibrations of the instruments in the Palace.
// Frequencies are Hz, voltages mV, currents mA, impedances Ω and phases degrees.
import {selected,resistance} from '../foundry/device.js';
import {electrical} from '../foundry/pattern.js';

const tau=2*Math.PI;
const hz=n=>n>=1e6?n/1e6+' MHz':n>=1000?n/1000+' kHz':n+' Hz';
const voltage=n=>Math.abs(n)>=1000?n/1000+' V':n+' mV';
const current=n=>n+' mA';
const dial=(label,values,initial,format=String)=>({label,values,initial,format});
const frequency=dial('Hz',[10,100,1000,10000,100000],2,hz);
const limit=dial('Limit',[.1,.5,1,5,10,20,50],4,current);
const selectors={
  '09-01':[frequency,dial('Plot',['|Z|','Phase'],0)],
  '09-02':[dial('Span',[10,20,50,100,200,500,1000],3,v=>'±'+voltage(v)),limit],
  '09-03':[dial('Source',[-1000,-100,-10,0,10,50,100,500,1000],6,voltage),limit],
  '09-04':[dial('mV/div',[1,2,5,10,20,50,100],4,voltage),dial('ms/div',[.05,.1,.2,.5,1],2,n=>n+' ms')],
  '09-07':[frequency,dial('Trim',['Raw','O/S'],1)],
  '09-08':[dial('Hz',[1e6,10e6,50e6,100e6,250e6,500e6],3,hz),dial('Delay',[0,.5,1,2,5,10],2,n=>n+' ns')],
  '09-09':[dial('Output',[50,100,200,500,1000,2000,3000,5000],3,voltage),dial('Limit',[5,10,20,50,100],2,current)],
  '09-10':[dial('Gain',[1,10,100,1000,10000],2,n=>'×'+n),dial('Input',[.1,.5,1,2,5,10],2,voltage)],
  '09-11':[frequency,dial('Phase',[-180,-135,-90,-45,0,45,90,135,180],4,n=>n+'°')],
  '09-12':[dial('σ',[.25,.5,1,2,4],2,n=>n+' S/m'),dial('Cell',['Device','RC'],0)]
};
export function createMeters(){
  return Object.fromEntries(Object.entries(selectors).map(([id,d])=>[id,{indices:d.map(q=>q.initial),saved:null}]));
}

function indexFor(s,id,i,d){
  const index=s?.assembly?.meters?.[id]?.indices?.[i];
  return Number.isInteger(index)&&index>=0&&index<d.values.length?index:d.initial;
}
function settings(s,id){
  return selectors[id].map((d,i)=>d.values[indexFor(s,id,i,d)]);
}
export function getChannel(s,id){
  if(!Object.hasOwn(selectors,id))return null;
  const prefix='bench:'+id+':';
  const dials=selectors[id].map((d,i)=>{
    const index=indexFor(s,id,i,d);
    return {id:prefix+i,label:d.label,value:d.format(d.values[index]),index,count:d.values.length};
  });
  return {dials,key:{id:prefix+'key',label:'STORE',on:!!s?.assembly?.meters?.[id]?.saved}};
}

const blank=(detail,status='invalid')=>({status,detail,label:'Fixture',value:'—',f:null,mag:null,
  phase:null,ohms:null,mv:null,ma:null,curve:[],xLabel:'',yLabel:'',xLog:false,saved:null});
const lin=(lo,hi,n,fn)=>Array.from({length:n+1},(_,i)=>fn(lo+(hi-lo)*i/n,i));
const logHz=(min,max,fn)=>lin(min,max,(max-min)*12,p=>fn(10**p));
const degree=(x,y)=>Math.abs(y)<1e-13*Math.abs(x)?x<0?-180:0:Math.atan2(y,x)*180/Math.PI;
const compact=n=>Number(n.toPrecision(4)).toString();
const ohms=n=>n==null?'OPEN':n>=1e6?compact(n/1e6)+' MΩ':n>=1e3?compact(n/1000)+' kΩ':compact(n)+' Ω';
const clamp=(x,limit)=>Math.max(-limit,Math.min(limit,x));

// Compliance clamps the source, not the reported current alone. This applies
// to both polarities and to the ideal short and open standards.
export function sourcePoint(ohms,command,limit){
  if(ohms===null)return {mv:command,ma:0,limited:false};
  const limited=Math.abs(command)>limit*ohms;
  return {mv:limited?Math.sign(command)*limit*ohms:command,
    ma:limited?Math.sign(command)*limit:ohms===0?0:command/ohms,limited};
}

// The route and the linked PCB use these exact dial detents and source law.
export function dryPath(meter,ohms){
  const [command,limit]=selectors['09-03'].map((q,i)=>q.values[meter.indices[i]]);
  return {...dc('09-03',ohms,command,limit),command,limit};
}

function dc(id,r,command,limit){
  const power=id==='09-09';
  const q=sourcePoint(r,command,limit);
  const span=Math.abs(command)||100;
  const curve=lin(power?0:-span,span,64,v=>{
    const pt=sourcePoint(r,v,limit);
    return {x:v,y:pt.ma,mv:pt.mv,limited:pt.limited};
  });
  const mode=q.limited?'LIMIT':'CV';
  return {...q,curve,label:power?'Load current':'Resistance',value:power?compact(q.ma)+' mA':ohms(r),
    detail:mode+' · '+compact(q.mv)+' mV · '+compact(q.ma)+' mA',xLabel:'Set mV',yLabel:'mA'};
}

// 1 kHz 100 mVpp sine, 50 Ω source. Scope tip is a compensated 10×
// accessory with 10 MΩ || 10 pF input, gain corrected at display.
function scope(r,vertical,ms){
  const f=1000,omega=tau*f;
  const g=1/1e7+(r===null?0:r===0?0:1/r),a=1+50*g,b=50*omega*1e-11;
  const peak=r===0?0:50/Math.hypot(a,b);
  const phase=r===0?0:degree(a,-b);
  // The trigger tracks the loaded sine, with a rising crossing at sample 40.
  const curve=lin(-2*ms,8*ms,200,x=>({x,y:clamp(peak*Math.sin(x*omega*.001),4*vertical)}));
  const clipped=peak>4*vertical;
  return {curve,f,phase,clipped,mv:peak*2,triggerIndex:peak?40:null,xLabel:'ms',yLabel:'mV',
    yMin:-4*vertical,yMax:4*vertical,label:'CH 1 · 10×',value:compact(2*peak)+' mVpp',
    detail:(clipped?'CLIP':peak?'TRIG ↑':'NO EDGE')+' · 1 kHz · '+vertical+' mV/div'};
}

// A residual 0.25 Ω + 80 nH leads the parallel combination of the DUT and
// 25 pF open-fixture capacitance. Open/short compensation subtracts the series
// impedance and the independently determined open admittance in that order.
export function lcrPoint(r,f,correct=true){
  const b=tau*f*25e-12,x=tau*f*80e-9;
  const g=r===null||r===0?0:1/r;
  const den=g*g+b*b;
  const real=.25+(r===0?0:g/den),imag=x-(r===0?0:b/den);
  const sample=(re,im)=>({re,im,mag:Math.hypot(re,im),phase:degree(re,im)});
  if(!correct)return sample(real,imag);
  const u=real-.25,v=imag-x,den2=u*u+v*v;
  if(!den2)return sample(0,0);
  const gu=u/den2,bv=-v/den2-b;
  if(!gu&&Math.abs(bv)<1e-15)return {re:null,im:null,mag:null,phase:null};
  // Suppress inversion roundoff before the adaptive display magnifies it
  // into a spurious frequency response on a purely resistive standard.
  const re=gu/(gu*gu+bv*bv),im=-bv/(gu*gu+bv*bv);
  return sample(Number(re.toPrecision(11)),Math.abs(im)<1e-12*re?0:im);
}
function lcr(r,f,mode){
  const trim=mode==='O/S',q=lcrPoint(r,f,trim);
  const curve=q.mag===null?[]:logHz(1,5,x=>({x,y:lcrPoint(r,x,trim).mag}));
  return {...q,f,curve,xLog:true,xLabel:'Hz',yLabel:'Ω',label:'|Z| · '+mode,value:ohms(q.mag),
    detail:hz(f)+' · '+(q.phase==null?'out of range':compact(q.phase)+'°')};
}

// Series insert between matched 50 Ω ports. Reference planes straddle
// equal halves of a lossless line. Open is total reflection, short is thru.
export function twoPort(r,f,ns){
  const phi=-tau*f*ns*1e-9;
  const s21=r===null?0:100/(100+r),s11=1-s21;
  return {s21,s11,phase:s21?degree(Math.cos(phi),Math.sin(phi)):null};
}
function vna(r,f,ns){
  const q=twoPort(r,f,ns);
  const curve=lin(0,500e6,200,x=>({x:x*1e-6,y:twoPort(r,x,ns).phase}));
  return {...q,f,curve:q.s21?curve:[],xLabel:'MHz',yLabel:'°',label:'|S21|',value:compact(q.s21),
    detail:'|S11| '+compact(q.s11)+' · '+(q.phase==null?'no thru':compact(q.phase)+'°')};
}
const divider=r=>r===null?1:r/(r+50);
function preamp(r,gain,drive){
  const f=1000,peak=divider(r)*drive*gain,clipped=peak>1000;
  const curve=lin(0,2,128,x=>({x,y:clamp(peak*Math.sin(tau*x),1000)}));
  return {f,curve,clipped,mv:Math.min(peak,1000),label:'Peak output',value:compact(Math.min(peak,1000))+' mV',
    detail:(clipped?'CLIP ±1 V':'LINEAR')+' · ×'+gain+' · 1 kHz',xLabel:'ms',yLabel:'mV'};
}
function lockIn(r,f,phase){
  // One complete cycle at settled state. The reference is normalized so
  // a sine with 1 mV RMS gives X = 1 mV and Y = 0 at zero degrees.
  const amp=divider(r),phi=phase*Math.PI/180;
  let X=0,Y=0;
  const curve=lin(0,1000/f,128,(x,i)=>{
    const theta=tau*i/128,input=Math.SQRT2*amp*Math.sin(theta+phi);
    if(i<128){
      X+=Math.SQRT2*input*Math.sin(theta)/128;
      Y+=Math.SQRT2*input*Math.cos(theta)/128;
    }
    return {x,y:input};
  });
  if(Math.abs(X)<1e-12)X=0;
  if(Math.abs(Y)<1e-12)Y=0;
  const mv=Math.hypot(X,Y);
  return {X,Y,mv,phase,f,curve,label:'RMS',value:compact(mv)+' mV',xLabel:'ms',yLabel:'mV',
    detail:'X '+compact(X)+' · Y '+compact(Y)+' mV'};
}

const error=message=>({ok:false,message});
export function operateMeter(s,control,step=1,held=[]){
  const [prefix,id,key,other]=control.split(':');
  if(prefix!=='bench'||other!=null||!Object.hasOwn(selectors,id))return error('Unknown meter control');
  const m=s.assembly.meters[id];
  if(key==='key'){
    const live=readMeter(s,id,held);
    if(live.status==='invalid')return error(live.detail);
    const {saved,curve,...record}=live;
    m.saved={...record,revision:live.revision??s.assembly.rev,serial:live.serial??s.assembly.serial,indices:[...m.indices]};
    return {ok:true,message:'Stored · '+live.value};
  }
  if(!['0','1'].includes(key))return error('Unknown dial');
  const i=Number(key),d=selectors[id][i],n=d.values.length;
  m.indices[i]=(m.indices[i]+(step<0?-1:1)+n)%n;
  return {ok:true,message:d.label+' · '+d.format(d.values[m.indices[i]])};
}

function fixture(s,id,held){
  const loc=s.locations;
  if(id==='09-04'&&(held.includes('scopeProbe')||loc.scopeProbe!=='scopeCH1'))
    return blank('Connect the 10× probe to CH 1');
  if(held.includes('hi')||held.includes('lo')||loc.hi==='restHI'||loc.lo==='restLO')
    return blank('Seat HI and LO leads at 09-03');
  const hi=/^(tp|open|short|load)([1-4])$/.exec(loc.hi);
  const lo=/^(tp|open|short|load)([1-4])$/.exec(loc.lo);
  if(!hi||!lo||hi[1]!==lo[1]||hi[2]===lo[2])return blank('Use two terminals of the same fixture');
  const kind=hi[1];
  if(kind==='tp'){
    const a=Number(hi[2])-1,b=Number(lo[2])-1;
    if(loc['rec-probe']==='09-03'&&!held.includes('rec-probe')){
      // Two isolated dry terminal pairs on the carrier. No invented
      // cross-contact impedance or electrode–electrolyte measurement.
      if((a^1)!==b)return blank('Use N1–2 or N3–4 on the probe adapter');
      const p=s.lab.probe,q=selected(s,a>>1),ohms=resistance(q);
      if(!q||q.kind!=='electrode'||ohms==null&&!q.open)return blank('No dry series model on this path');
      return {fixture:'CH '+q.id+' · series Ω',a,b,ohms,serial:p.serial,revision:p.rev,
        probeChannel:q.id,status:q.open?'open':ohms===0?'short':'ok'};
    }
    if(held.includes('board')||loc.board!=='09-03')return blank('Seat the board at 09-03');
    return {...terminalPair(s.assembly,a,b),fixture:'N'+hi[2]+'–N'+lo[2],a,b};
  }
  if(hi[2]>'2'||lo[2]>'2')return blank('Unknown terminals');
  return {status:kind==='load'?'ok':kind,ohms:{open:null,short:0,load:1000}[kind],
    fixture:kind==='load'?'1 kΩ REF':kind.toUpperCase()};
}

const instruments={'09-02':dc,'09-03':dc,'09-04':scope,'09-07':lcr,'09-08':vna,'09-09':dc,'09-10':preamp,'09-11':lockIn};
export function readMeter(s,id,held=[]){
  if(!Object.hasOwn(selectors,id))return blank('Unknown instrument');
  const saved=s.assembly?.meters?.[id]?.saved??null;
  if(id==='09-01'||id==='09-12')return {...readCell(s,held),saved};
  const load=fixture(s,id,held);
  if(load.status==='invalid')return {...load,saved};
  const solve=instruments[id],args=settings(s,id);
  const solved=solve===dc?solve(id,load.ohms,...args):solve(load.ohms,...args);
  return {...blank(''),...load,...solved,saved};
}

// Recover the die's multi-terminal response from Phase II two-point reads.
// For each connected component, choose one grounded die pad. Its remaining
// impedance matrix Z_ij=(R_i0 + R_j0 - R_ij)/2 follows from reciprocity.
// Invert Z to retain parallel paths when multiple wires land on the same net.
function inverse(z){
  const n=z.length;
  const rows=z.map((row,i)=>row.concat(row.map((_,j)=>+(i===j))));
  for(let j=0;j<n;j++){
    const pivot=rows[j][j]; // principal pivots of a positive-definite matrix
    if(!(pivot>0))return null;
    for(let k=0;k<2*n;k++)rows[j][k]/=pivot;
    for(let i=0;i<n;i++)if(i!==j){
      const factor=rows[i][j];
      for(let k=0;k<2*n;k++)rows[i][k]-=factor*rows[j][k];
    }
  }
  return rows.map(row=>row.slice(n));
}
function join(g,i,j,y){
  if(!(y>0))return;
  g[i][j]+=y;g[j][i]+=y;
}
function connectDie(g,pattern){
  const R=Array.from({length:4},()=>[0,0,0,0]);
  for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)R[i][j]=R[j][i]=electrical(pattern,i,j).ohms;
  const unseen=new Set([0,1,2,3]);
  for(const ref of unseen){
    const others=Array.from(unseen).filter(i=>i!==ref&&R[ref][i]!==null);
    if(!others.length)continue;
    const y=inverse(others.map(i=>others.map(j=>(R[i][ref]+R[j][ref]-R[i][j])/2)));
    if(!y)return false;
    others.forEach((i,k)=>{
      unseen.delete(i);
      const yr=y[k].reduce((total,q)=>total+q,0);
      if(yr>1e-12)join(g,i,ref,yr);
      for(let j=k+1;j<others.length;j++)if(y[k][j]<-1e-12)join(g,i,others[j],-y[k][j]);
    });
  }
  return true;
}
function reduceToPair(g,a,b){
  for(let i=0;i<g.length;i++){
    if(i===a||i===b)continue;
    const total=g[i].reduce((sum,x)=>sum+x,0);
    if(!total)continue;
    for(let j=0;j<g.length;j++)if(g[i][j]){
      for(let k=j+1;k<g.length;k++)join(g,j,k,g[i][j]*g[i][k]/total);
      g[i][j]=g[j][i]=0;
    }
  }
  return g[a][b]?1/g[a][b]:null;
}

const pad=i=>Number.isInteger(i)&&i>=0&&i<=3;
const intact=b=>b&&!b.broken&&pad(b.pad)&&pad(b.net);
export function wireOhms(b){
  // Piecewise-linear loop, 25 µm diameter, two 15 mΩ joints and a
  // 20 mΩ feedthrough. Geometry is illustrative, independent of VR scale.
  const dx=(b.pad%2?1:-1)*.4-(b.net%2?1:-1)*1.5;
  const dy=(b.pad<2?1:-1)*.12-(b.net<2?1:-1)*.65;
  const length=Math.hypot(dx,dy,.3*(b.height??2))*.001;
  return .05+2.44e-8*length/(Math.PI*(12.5e-6)**2);
}
export function terminalPair(p,a,b){
  if(!pad(a)||!pad(b)||a===b||!p?.mounted||!p.attached||!p.pattern||!p.routed)
    return blank('Mount the bonded package on a routed board');
  const bonds=p.bonds.filter(intact);
  const open={status:'open',ohms:null};
  if(!bonds.some(w=>w.net===a)||!bonds.some(w=>w.net===b))return open;
  let ohms;
  // One wire per terminal means exactly two series contributions. Other
  // external pins float. A miswire can exchange or bridge the intended nets.
  if(new Set(bonds.map(w=>w.net)).size===bonds.length){
    const u=bonds.find(w=>w.net===a),v=bonds.find(w=>w.net===b);
    const die=electrical(p.pattern,u.pad,v.pad).ohms;
    if(die===null)return open;
    ohms=die+wireOhms(u)+wireOhms(v);
  }else{
    const g=Array.from({length:8},()=>Array(8).fill(0));
    if(!connectDie(g,p.pattern))return blank('Singular die response');
    for(const w of bonds)join(g,w.pad,w.net+4,1/wireOhms(w));
    ohms=reduceToPair(g,a+4,b+4);
    if(ohms===null)return open;
  }
  return {status:(a<2)!==(b<2)?'short':'ok',ohms};
}

// Analytic passive reference. Series resistance includes leads and solution.
// The parallel branch represents charge transfer and interfacial capacitance.
// No diffusion, nonlinear kinetics, tissue or instrument calibration is implied.
export function impedance(f,series,resistance,capacitance){
  const x=tau*f*resistance*capacitance;
  const parallel=resistance/(1+x*x);
  const re=series+parallel,im=-x*parallel;
  return {re,im,mag:Math.hypot(re,im),phase:degree(re,im)};
}
export function readCell(s,held=[]){
  const p=s.assembly,c=p.cell;
  if(!c.re)return blank('Connect the reference lead');
  if(!c.we||!c.ce)return blank('Connect working and counter leads');
  if(!c.down)return blank('Lower the cell holder');
  const [f,plot]=settings(s,'09-01'),[sigma,cell]=settings(s,'09-12');
  let series=0,resistance=1000,capacitance=1e-6,solution=0;
  if(cell==='Device'){
    if(s.locations.board!=='09-12'||held.includes('board'))return blank('Seat the board at 09-12');
    if(!p.attached||!p.mounted||!p.routed||!p.pattern)return blank('Mount the package first');
    const w=p.bonds.find(q=>intact(q)&&q.pad===0&&q.net===0);
    if(!w)return blank('Open working lead · check P1 to N1');
    const m=p.pattern,d=m.design;
    if(!(m.nm>0&&d.width+m.bias>0&&64+m.bias>0))return blank('Open working contact');
    if(Math.max(Math.abs(m.dx),Math.abs(m.dy))>=90+m.bias/2)return blank('P1 missed the landing');
    // A 1 mm slab over 100 mm² gives 10 Ω at 1 S/m. Effective area is
    // relative to a 64 µm circular contact. Only the P1 branch drives this
    // isolated working contact. The P2 break site lies beyond its center.
    solution=.001/(sigma*.0001);
    const area=((64+m.bias)/64)**2*(d.shape==='square'?4/Math.PI:1);
    const length=240+Math.hypot(160,d.spacing/2+d.bend+d.offset-120);
    series=solution+wireOhms(w)+(100/m.nm)*length/(d.width+m.bias);
    resistance=12000/area;capacitance=8.2e-9*area;
  }
  const q=impedance(f,series,resistance,capacitance);
  const phase=plot==='Phase';
  const curve=logHz(1,5,x=>{
    const z=impedance(x,series,resistance,capacitance);
    return {x,y:phase?z.phase:z.mag,mag:z.mag,phase:z.phase};
  });
  return {...blank(''),...q,status:'ok',ohms:series,solution,series,resistance,capacitance,f,sigma,fixture:cell,
    label:plot+' · '+hz(f),value:phase?compact(q.phase)+'°':ohms(q.mag),curve,xLog:true,xLabel:'Hz',yLabel:phase?'°':'Ω',
    detail:cell==='RC'?'Reference · 1 kΩ || 1 µF':'Rs '+compact(series)+' Ω · '+compact(q.phase)+'°'};
}
