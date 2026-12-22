// Coupled teaching witnesses for the existing silicon cards. Public reference
// dimensions and observations are separated from synthetic transfer laws below.
import {utahReference as U} from './cleanroom-utah-3d.js';
import {gain1k,network} from './physics-ac.js';

const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x));
const hit=(p,key,channel)=>p.targets?.[key]===channel?p[key]:0;
const selected=(p,n,channel)=>Number(p.bank===1?channel>n-384:channel<=384);
const dial=(stage,key,label,unit,nominal,min,max,step,note,local=false)=>
  ({stage,key,label,unit,nominal,min,max,step,note,local});
const defect=(stage,key,label,note)=>dial(stage,key,label,'',0,0,1,1,note,true);
const factor=(stage,key,label,note,nominal=1,min=.4,max=1.6)=>
  dial(stage,key,label,'×',nominal,min,max,.05,note);

function gridControls(compare){
  const rear=compare?2:1,front=rear+2;
  return [
    ...(compare?[
      dial(1,'pitchError','Front pitch error','µm',0,-35,35,1,'Cumulative offset per pitch from the center in X and Y.'),
      dial(1,'floorSlope','Floor drift in X','µm/pitch',0,-50,50,1,'Tilt the floor without changing the tip grade.')
    ]:[]),
    dial(rear,'rearDepth','Rear depth','µm',compare?250:U.rearDepthUm,100,550,5,'Rear opening measured from the glass face.'),
    dial(rear,'rearWidth','Rear kerf','µm',compare?120:U.kerfUm,20,180,5,'Width of the rear isolation slot.'),
    dial(rear+1,'fill','Glass fill','%',100,0,100,5,'Fraction of rear slot occupied, starting at the rear datum.'),
    defect(rear+1,'void','Local fill void','Leave the glass absent along one boundary touching this position.'),
    dial(front,'floor','Front floor','µm',compare?200:U.thicknessUm-U.shankHeightUm,0,550,5,'Thickness left above the rear datum. Zero cuts through the base.'),
    dial(front,'offsetX','X shift','µm',0,-200,200,5,'Front to rear registration across columns.'),
    dial(front,'offsetY','Y shift','µm',0,-200,200,5,'Front to rear registration across rows.'),
    ...(compare?[dial(front+1,'frontWidth','Front kerf','µm',220,20,300,5,'Compare the measured opening to the rear kerf.')]
      :[dial(front+1,'tipDiameter','Tip diameter','µm',U.tipDiameterUm,2,40,1,'Inspect the projected circular crown area.')]),
    defect(front+1,'tipLoss','Broken tip','Remove the crown of one post without changing its base.'),
    defect(front+2,'lostLabel','Missing identity','Suppress a symbolic output under test.')
  ];
}

const npControls=[
  dial(1,'radius','Field radius','mm',0,0,90,5,'Edge fields share a deposition, focus and etch gradient.'),
  factor(2,'isolationDose','Isolation dose','Threshold a blurred 5 µm isolation image.',1,.3,1.8),
  dial(2,'isolationBlur','Isolation blur','µm',.5,.1,2,.05,'Gaussian image spread before field aberration.'),
  factor(3,'trenchEtch','Trench removal','Etch depth is limited by the surviving resist.'),
  dial(3,'siRatio','Si selectivity',':1',6,1,10,.5,'Silicon removed per unit resist loss.'),
  factor(4,'oxide','Oxide overburden','More oxide can leave a residual field film after CMP.'),
  factor(4,'coverage','Trench coverage','Controls bottom fill independently of field thickness.',.85,.2,1),
  factor(5,'polish','CMP removal','Too little leaves residue and too much dishes the fill.'),
  factor(6,'gateDose','Gate dose','Change the printed gate length on the planarized surface.',1,.3,1.8),
  dial(6,'gateBlur','Gate blur','µm',.35,.1,1.5,.05,'Residual oxide adds to the gate image spread.'),
  factor(7,'thermal','Thermal budget','Diffusion scales with the square root of relative budget.',1,.1,2),
  factor(8,'metalWidth','Metal width','Wider lines reduce resistance until adjacent rails meet.'),
  factor(8,'viaCover','Via coverage','Upper metal levels have the poorest recess coverage.',.9,.2,1),
  factor(9,'film','Balance film','Film thickness changes curvature and dielectric clearance.'),
  factor(9,'stress','Stress balance','Change compensating force per width at constant thickness.',1,-1,3),
  factor(10,'viaDose','Contact dose','Print the contact window on the fixed 12 µm land.',1,.3,1.8),
  dial(10,'viaBlur','Contact blur','µm',.65,.15,2,.05,'Gaussian contact image spread.'),
  dial(10,'overlay','Contact shift','µm',0,-14,14,.5,'Offset the contact along the width of its landing pad.'),
  factor(11,'viaEtch','Via removal','Clear the dielectric to establish a dry path.'),
  dial(11,'oxideRatio','Oxide selectivity',':1',5,1,10,.5,'Oxide removed per unit mask loss.'),
  dial(11,'shadow','Local shadow','%',0,0,100,5,'Attenuate the via etch at this physical site.',true),
  factor(12,'tin','TiN thickness','Controls deposited material in the recess.'),
  factor(12,'tinCover','Recess coverage','Thin sites lose active surface and can become discontinuous.',.9,.2,1),
  factor(13,'protection','Protection film','Thicker films need more bond-window removal.'),
  factor(13,'window','Window opening','Compare contact exposure and bond-pad clearance.'),
  factor(14,'frontEtch','Edge removal','Deepen front trenches before backside release.'),
  dial(14,'undercut','Lateral ratio','×',.035,0,.25,.005,'Each trench narrows the shank from one side.'),
  dial(15,'grind','Bulk removal','×',1,.95,1.05,.001,'Changes thickness before the separate back etch.'),
  dial(15,'gradient','Thickness tilt','µm',2,-10,10,.5,'Half-range of the thickness profile.'),
  factor(16,'backEtch','Back removal','Release only when front and back cuts meet across the profile.'),
  dial(16,'uniformity','Back uniformity','×',.98,.5,1,.02,'Scale back removal at the selected field.'),
  dial(17,'obscured','Site occlusion','%',0,0,100,5,'Observe a blocked wet site despite dry continuity.',true),
  factor(18,'bond','Flex contact','Poor contact adds resistance and may disconnect the assembly.',.95,.1,1),
  defect(19,'disabled','Disable address','Lose this site in the readout without breaking the metal.'),
  dial(20,'input','Test amplitude','µV',100,0,500,10,'Estimate input-referred response into the teaching amplifier.')
];

const logicControls=[
  defect(3,'drop','Site dropout','Suppress one tag only if the site is in the allocation.'),
  dial(3,'badShank','Mute shank','',0,0,4,1,'Zero enables all four shanks.'),
  dial(3,'badLane','Mute lane','',0,0,384,1,'Lose the selected output lane in either window. Zero enables all lanes.'),
  defect(4,'swap','Swap adjacent tags','Exchange a pair inside the selected window while preserving packet count.'),
  dial(4,'lostLink','Interrupt link','',0,0,1,1,'Suppress every returned tag in the current selection.')
];

const pixelControls=[
  dial(1,'silicon','Device silicon','µm',30,20,40,1,'Absorption and isolation both depend on this thickness.'),
  dial(2,'gap','Isolation gap','µm',5,2,10,.5,'Wider trenches use collecting area and require more fill.'),
  dial(3,'depth','Trench depth','µm',30,20,40,1,'Compare the trench floor against buried oxide.'),
  dial(4,'liner','Liner thickness','nm',500,0,1000,50,'Sidewall oxide insulates the conducting fill.'),
  dial(4,'poly','Polysilicon','µm',4,1,7,.25,'Conformal fill grows from both walls and covers the field.'),
  dial(5,'cmp','CMP removal','µm',4,0,8,.25,'Residual top fill shades the junctions.'),
  dial(6,'collection','Collection','%',100,0,100,5,'Scale the collected fraction relative to the published coupon.'),
  dial(7,'contact','Contact resistance','kΩ',2,.5,200,.5,'Contributes at each of three series junctions.'),
  dial(8,'arcOxide','Optical oxide','nm',80,0,250,5,'Compare the 60 nm design target with the 80 nm process record.'),
  dial(9,'wire','Link resistance','kΩ',1,0,100,1,'Series resistance of each inter-diode link.'),
  defect(9,'linkOpen','Broken link','Break one series path while retaining the individual photoresponse.'),
  dial(10,'nitride','Silicon nitride','nm',70,0,250,5,'Second layer of the antireflection stack at 880 nm.'),
  dial(10,'shade','Pixel shading','%',0,0,100,5,'Occlude the three junctions of one pixel.',true),
  dial(11,'clear','Gap clearance','%',100,0,100,5,'Remove selected interpixel fill while retaining internal partitions.'),
  defect(11,'residue','Local bridge','Connect one ring pixel to the center through residual conductive material.'),
  dial(12,'coat','Iridium coverage','%',100,0,100,5,'Reduce contact area and raise the terminal resistance.'),
  dial(13,'handle','Handle left','µm',0,0,50,1,'Any remaining handle prevents separation.'),
  dial(13,'power','Power per diode','µW',50,0,100,1,'Equal incident light on three junctions in the virtual optical bench.')
];

export function controls(line){
  switch(line.id){
    case '01':case '16':return gridControls(line.id==='16');
    case '02':return npControls;
    case '09':return logicControls;
    case '13':return pixelControls;
    default:return [];
  }
}

function grid(line,p,paths){
  const holds=[], graded=line.branch==='slant', comparison=line.id==='16';
  const frontWidth=comparison?p.frontWidth:U.kerfUm;
  const opening=(shift)=>Math.min(p.rearWidth/2,shift+frontWidth/2)
    - Math.max(-p.rearWidth/2,shift-frontWidth/2);
  const cells=Array.from({length:100},(_,i)=>({
    root:i,size:1,webCount:0,tangent:false,void:false,
    lateralMarginUm:p.rearWidth,depthMarginUm:p.rearDepth,capUm:p.rearDepth,breach:false
  }));
  function root(i){
    while(i!==cells[i].root)i=cells[i].root;
    return i;
  }
  let webs=0,tangent=0,breaches=0;
  // Include parked corner nodes in the graph. A bridge through a corner can
  // still tie two labelled neighbours even when that corner has no output.
  const voids=new Set();
  for(const {cell:[r,c],channel} of paths){
    if(hit(p,'void',channel))voids.add(10*r+Math.min(8,c));
  }
  for(let i=0;i<100;i++){
    const x=i%10, y=Math.floor(i/10);
    for(const axis of [1,10]){
      const across=axis===1?x:y;
      if(across===9)continue;
      const shift=(axis===1?p.offsetX:p.offsetY)+(across-4)*(p.pitchError??0);
      const lateral=opening(shift);
      // X slope sampled across the kerf center or over the full segment.
      const slope=p.floorSlope??0;
      const mid=p.floor+slope*(axis===1?x-4:x-4.5);
      const delta=axis===1?0:Math.abs(slope)/2;
      const low=mid-delta,depth=p.rearDepth-mid-delta;
      const breach=low<=0&&lateral>0;
      const web=lateral<0||depth<0, touch=!web&&(lateral===0||depth===0);
      const voided=(axis===1&&voids.has(i))||p.fill<100;
      const glass=axis===1&&voids.has(i)?0:p.rearDepth*p.fill/100;
      const cap=lateral>0?Math.min(glass,Math.max(0,low)):glass;
      if(web){
        webs++;
        const a=root(i),b=root(i+axis);
        if(a!==b){
          cells[b].root=a;
          cells[a].size+=cells[b].size;
        }
      }
      if(touch)tangent++;
      if(breach)breaches++;
      for(const cell of [cells[i],cells[i+axis]]){
        cell.lateralMarginUm=Math.min(cell.lateralMarginUm,lateral);
        cell.depthMarginUm=Math.min(cell.depthMarginUm,depth);
        cell.capUm=Math.min(cell.capUm,cap);
        cell.webCount+=Number(web);
        cell.tangent||=touch;
        cell.breach||=breach;
        cell.void||=voided;
      }
    }
  }
  if(breaches)holds.push({stage:comparison?4:3,message:'Front cut has breached the rear plane. Restore support before transfer.'});
  const channels=paths.map(({cell:[row,col],channel})=>{
    const index=10*row+col;
    const {webCount,lateralMarginUm,depthMarginUm,capUm,tangent,breach,void:gap}=cells[index];
    const flags=[],missing=Boolean(hit(p,'lostLabel',channel)),broken=hit(p,'tipLoss',channel);
    const componentSize=cells[root(index)].size;
    if(webCount)flags.push('Possible shared silicon path');
    if(breach)flags.push('Rear plane breached');
    if(tangent)flags.push('Tangent cut boundary');
    if(gap)flags.push('Incomplete glass fill');
    if(missing)flags.push('Missing symbolic output');
    if(broken)flags.push('Tip lost');
    const heightUm=broken?0:graded?750+row*750/9:U.shankHeightUm;
    const tipDiameterUm=broken?0:p.tipDiameter??U.tipDiameterUm;
    return {channel,kind:'symbolic',seriesOhm:0,z1k:0,area:broken?0:1,open:missing,flags,
      detail:{heightUm,lateralMarginUm,depthMarginUm,capUm,webCount,componentSize,tipDiameterUm,
        crownAreaUm2:Math.PI*(tipDiameterUm/2)**2,row,col}};
  });
  return {channels,holds,metrics:[
    ['Candidate webs',webs+' / 180'],['Shared outputs',String(channels.filter(x=>x.detail.componentSize>1).length)],
    ['Minimum glass',Math.min(...cells.map(c=>c.capUm)).toFixed(1)+' µm'],
    ['Tangencies',String(tangent)],['Rear breaches',String(breaches)],
    ['Profile',graded?'750–1500 µm':'1500 µm']
  ],assumptions:[
    comparison?'Slant comparison uses 100 positions and 96 symbolic outputs. Graded heights interpolate between study endpoints.':'Utah D00 dimensions. No physical leads or measured impedances are available.',
    'Rectangular cuts. A residual silicon web is a possible shared path in the graph. Glass voids and breaches alone add no edge.'
  ]};
}

// Threshold of the convolution of a rectangular opening with a normalized
// Gaussian. The error function approximation is A&S 7.1.26.
function erf(x){
  const t=1/(1+.3275911*Math.abs(x));
  return Math.sign(x)*(1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x));
}
function imageWidth(width,sigma,dose){
  const k=Math.SQRT2*sigma;
  const clear=x=>dose*.5*(erf((x+width/2)/k)-erf((x-width/2)/k))>=.5;
  if(!clear(0))return 0;
  let a=0,b=width/2+5*sigma;
  for(let i=0;i<26;i++){
    const mid=(a+b)/2;
    if(clear(mid))a=mid;
    else b=mid;
  }
  return 2*a;
}

function neuropixels(p,paths){
  const holds=[],defects=[];
  const radial=(p.radius/100)**2,rate=1-.07*radial,blur=1+.22*radial;
  const isolation=imageWidth(5,p.isolationBlur*blur,p.isolationDose);
  const trench=isolation?Math.min(1.25*p.trenchEtch*rate,.75*p.siRatio):0;
  const oxide=1.65*p.oxide*rate,removed=1.65*p.polish*rate;
  const residue=Math.max(0,oxide-removed),dishing=Math.max(0,trench-(oxide*p.coverage-.22*removed));
  const gate=imageWidth(2.5,p.gateBlur*blur+.25*residue,p.gateDose);
  const length=gate-2*.18*Math.sqrt(p.thermal*rate);
  const gmRatio=gate?2.14/Math.max(.05,length)*Math.exp(-4*residue):0;
  const isolationArea=clamp(isolation/5)*clamp(trench/1.25)*clamp(1-dishing/1.25);
  const poorIsolation=isolationArea<.5;
  const badGate=length<1.2||residue>.25||gmRatio<.58||gmRatio>1.7;
  if(poorIsolation)defects.push('Weak trench isolation');
  if(badGate)defects.push('Gate drive out of range');
  let routingOhm=0,viaBreak=false;
  for(let level=0;level<6;level++){
    const width=.9*p.metalWidth*(1-.045*level),coverage=p.viaCover*(1-.028*level)*rate;
    viaBreak||=coverage<.45;
    routingOhm+=.027*950/(.42*width*rate)+.3/coverage;
  }
  const bridged=p.metalWidth>1.34;
  if(viaBreak)defects.push('Interconnect via open');
  if(bridged)defects.push('Metal rails touch');
  const film=.6*p.film*rate,imbalance=6-10*film*p.stress;
  const via=imageWidth(10.4,p.viaBlur*blur,p.viaDose);
  const etch=Math.min(1.34*p.viaEtch*rate,.67*p.oxideRatio);
  const dielectric=.98+.3*film;
  const tin=.25*p.tin*p.tinCover*rate;
  const padBlocked=.68*p.window*rate<.55*p.protection;
  const aperture=Math.min(12,11.4*clamp(p.window/p.protection,.15,1.18));
  const overlap=Math.max(0,Math.min(aperture/2,p.overlay+via/2)-Math.max(-aperture/2,p.overlay-via/2));
  if(padBlocked)defects.push('Bond window covered');
  if(tin<.085)defects.push('Discontinuous TiN');
  if(p.bond<.55)defects.push('Flex disconnected');
  const front=29*p.frontEtch*rate,widthUm=70-2*front*p.undercut;
  const thicknessUm=500-466*p.grind+6*radial-10*p.backEtch*p.uniformity*rate;
  const clearance=front-thicknessUm-Math.abs(p.gradient);
  if(clearance<0)holds.push({stage:16,message:'Back etch leaves '+(-clearance).toFixed(2)+' µm of silicon between cuts.'});
  if(thicknessUm<=Math.abs(p.gradient))holds.push({stage:16,message:'Through-cut at the thinnest point. Restore the shank.'});
  // Stoney curvature times L²/2 with 10 mm free length and 160 GPa biaxial modulus.
  const bowUm=3*imbalance*.01**2*1e6/(160e9*(Math.max(1,thicknessUm)*1e-6)**2);
  if(widthUm<62||thicknessUm<18||thicknessUm>29)defects.push('Shank geometry outside witness range');
  if(Math.abs(bowUm)>180)defects.push('High released bow');
  const channels=paths.map(({channel,site})=>{
    const flags=defects.slice(),row=Math.floor(site/2);
    const viaDepthUm=etch*(1-.0064*hit(p,'shadow',channel));
    const viaAreaUm2=viaDepthUm<dielectric?0:overlap*Math.min(aperture,via)*(1-.07*(row/479)**2);
    const area=viaAreaUm2*(1-hit(p,'obscured',channel)/100)/144;
    if(viaDepthUm<dielectric)flags.push('Uncleared via');
    else if(!viaAreaUm2)flags.push('Via misses land');
    else if(area<1/3)flags.push('Limited wet area');
    const disabled=Boolean(hit(p,'disabled',channel));
    const active=selected(p,paths.length,channel);
    if(disabled)flags.push('Address disabled');
    const open=viaBreak||padBlocked||tin<.085||p.bond<.55||!viaAreaUm2;
    const seriesOhm=routingOhm+4/p.bond+(viaAreaUm2?5/(tin*viaAreaUm2):0);
    // Jun et al. (2017), Fig 1e. Anchor the mean nominal opening at
    // 149 kΩ. The shared solver divides this full-land value by actual area.
    // The small quadratic radial loss averages to 0.07/3 across a shank.
    const nominalArea=(10.4/12)**2*(1-.07/3);
    const z1k=149000*nominalArea*clamp(.225/tin,.5,3);
    const leakOhm=1e10*10**(-5*(1-isolationArea));
    const enabled=Number(active&&!disabled&&!open&&!badGate&&area>0);
    const bridge=bridged?{bridgeTo:channel%2?channel+1:channel-1,bridgeOhm:2}:{};
    return {channel,seriesOhm,area,z1k,leakOhm,parasiticPf:3+2*p.metalWidth,open,flags,...bridge,
      detail:{bowUm,viaAreaUm2,gmRatio,site,selected:active,enabled,responseUv:0,widthUm,thicknessUm,
        viaDepthUm,clearanceUm:clearance,gateUm:gate,tinNm:tin*1000,routingOhm}};
  });
  const net=network(channels);
  const live=channels.filter(c=>c.detail.enabled);
  for(const c of live)c.detail.responseUv=p.input*gmRatio*gain1k(net,c.channel);
  return {channels,holds,metrics:[
    ['Active readouts',live.length+' / 384'],
    ['Mean response',(live.reduce((s,c)=>s+c.detail.responseUv,0)/384).toFixed(2)+' µV'],
    ['Shank bow',bowUm.toFixed(1)+' µm'],['Release margin',clearance.toFixed(2)+' µm'],
    ['Shank W × T',widthUm.toFixed(1)+' × '+thicknessUm.toFixed(1)+' µm'],
    ['Effective gate',length.toFixed(3)+' µm'],['Drive ratio',gmRatio.toFixed(2)+'×'],
    ['Trench fill loss',dishing.toFixed(2)+' µm'],['TiN thickness',(tin*1000).toFixed(0)+' nm']
  ],assumptions:[
    'Jun et al. (2017) Fig. 1e anchors the 149 kΩ TiN reference. Surface scaling, transistor response, routing, bow and limits are teaching estimates.',
    'Synthetic 384-site window. Response uses the shared AC fixture at 1 kHz and relative gate drive. No vendor switch wiring or AP/LFP waveform is inferred.'
  ]};
}

function routing(p,paths){
  const start=p.bank===1?paths.length-384:0;
  const swap=p.swap?p.targets?.swap-1:-1;
  const exchanging=swap>=start&&swap<start+384;
  const tag=path=>1+8192*(path.shank-1)+path.site;
  let missing=0,wrong=0;
  const channels=paths.map(({channel,site,shank},i)=>{
    const active=selected(p,paths.length,channel);
    const lane=active?channel-start:0;
    const expected=active?tag(paths[i]):0;
    // The two windows are even-aligned. Toggle the low bit of a zero-based
    // index to exchange an adjacent pair without wrapping into a parked site.
    const paired=exchanging&&(i===swap||i===(swap^1));
    const absent=Boolean(active&&(p.lostLink||p.badShank===shank||p.badLane===lane||hit(p,'drop',channel)));
    const observed=absent?0:paired?tag(paths[i^1]):expected;
    const flags=[];
    if(absent){missing++;flags.push('Missing tag');}
    else if(expected!==observed){wrong++;flags.push('Mismatched tag');}
    return {channel,kind:'logic',seriesOhm:0,area:1,z1k:0,flags,
      detail:{shank,site,expected,observed,selected:active,lane}};
  });
  return {channels,holds:[],metrics:[
    ['Correct tags',(384-missing-wrong)+' / 384'],['Packets received',String(384-missing)],
    ['Wrong tags',String(wrong)],['Missing tags',String(missing)]
  ],assumptions:[
    'Digital loopback only. Synthetic first or last 384 sites of four 1280-site shanks. A zero tag means missing or unselected.',
    '18-bit identity tags exercise the allocation. No manufacturing, electrical characterization or hardware switch map is inferred.'
  ]};
}

// Normal-incidence characteristic matrix for water | SiN | SiO₂ | Si.
// The off-diagonal elements are imaginary. Use their real coefficients here.
function transmission(oxide,nitride){
  const n0=1.33,ns=3.62;
  let a=1,b=0,c=0,d=1;
  for(const [n,t] of [[2,nitride],[1.46,oxide]]){
    const phase=2*Math.PI*n*t/880,co=Math.cos(phase),si=Math.sin(phase);
    [a,b,c,d]=[a*co-b*n*si,a*si/n+b*co,c*co+d*n*si,d*co-c*si/n];
  }
  return 4*n0*ns/((n0*a+ns*d)**2+(n0*ns*b+c)**2);
}

// Seven-node dry isolation witness. Clamp the center to a unit voltage
// and terminate the six ring nodes in 1 GΩ. Each ring node has three edges.
function ringTransfer(conductance,localEdge){
  const n=6;
  const a=Array.from({length:n},(_,i)=>{
    const row=Array(n+1).fill(0);
    const g=conductance+(i===localEdge?1/5e7:0);
    row[i]=1/1e9+2*conductance+g;
    row[(i+1)%n]=row[(i+5)%n]=-conductance;
    row[n]=g;
    return row;
  });
  // Strict diagonal dominance from the positive termination conductance.
  for(let i=0;i<n;i++){
    const pivot=a[i][i];
    for(let k=i;k<=n;k++)a[i][k]/=pivot;
    for(let j=0;j<n;j++){
      if(i===j)continue;
      const scale=a[j][i];
      for(let k=i;k<=n;k++)a[j][k]-=scale*a[i][k];
    }
  }
  return [100,...a.map(row=>100*row[n])];
}

function pixels(line,p,paths){
  const holds=[],defects=[];
  const size=Number(line.branch);
  const web=Math.max(0,p.silicon-p.depth);
  const voidUm=Math.max(0,p.gap-2*(p.liner/1000+p.poly));
  const topFilm=Math.max(0,p.poly-p.cmp);
  if(web)defects.push('Silicon isolation web');
  if(voidUm)defects.push('Unfilled trench');
  if(p.liner<100)defects.push('Thin sidewall liner');
  if(topFilm)defects.push('Residual field polysilicon');
  if(p.clear<100)defects.push('Incomplete outer gap');
  if(p.handle)holds.push({stage:13,message:'Support silicon remains. The pixel array cannot be released.'});
  if(p.clear===0)holds.push({stage:11,message:'Outer trenches still filled. Expose the exterior separation gap.'});
  const gapFraction=(1-p.clear/100)**2;
  const linerLeak=(1-clamp(p.liner/500))**2;
  const g=1/1e13+gapFraction/5e7+web/1e5+linerLeak/1e9;
  const edge=p.residue?Math.max(0,p.targets.residue-2):-1;
  const transfer=ringTransfer(g,edge);
  const optical=transmission(p.arcOxide,p.nitride);
  const absorbing=(1-Math.exp(-p.silicon/18))/(1-Math.exp(-30/18));
  const fill=((size-p.gap)/(size-5))**2;
  // Wang et al., J Neural Eng (2012), §3.2, doi:10.1088/1741-2560/9/4/046014.
  // Published single-diode slopes are anchors, NOT a three-diode string output.
  const rho={70:.36,140:.40,280:.33}[size];
  const responsivity=rho*optical/transmission(80,70)*absorbing*fill*Math.exp(-topFilm/2)*p.collection/100;
  const darkPa=8*(size/140)**2*(1+voidUm+50*linerLeak+100*web);
  const saturation=darkPa*1e-12;
  const vt=3*1.5*.02585; // three series junctions, assumed ideality and room-temperature Vt
  const area=p.coat/100;
  const seriesOhm=1e3*(3*p.contact+2*p.wire)+500/Math.max(.01,area);
  const channels=paths.map(({channel},i)=>{
    const flags=defects.slice();
    const shade=hit(p,'shade',channel)/100;
    const open=Boolean(hit(p,'linkOpen',channel)||!area);
    if(open)flags.push('Open series path');
    if(shade)flags.push('Optical obscuration');
    if(edge>=0&&(i===0||i===edge+1))flags.push('Residual bridge');
    if(i>0&&transfer[i]>1)flags.push('High neighbor transfer');
    const oneDiodeUa=p.power*responsivity*(1-shade);
    const photocurrent=oneDiodeUa*1e-6;
    const openCircuitV=open?0:vt*Math.log1p(photocurrent/saturation);
    // At Vterminal=0 solve I*Rs = 3*n*Vt*ln(1+(Iph-I)/Is).
    // Work in voltage form to avoid exponent overflow even for large Rs.
    let lo=0,hi=open?0:photocurrent;
    for(let j=0;j<42;j++){
      const current=(lo+hi)/2;
      if(current*seriesOhm<vt*Math.log1p((photocurrent-current)/saturation))lo=current;
      else hi=current;
    }
    return {channel,kind:'pixel',area,seriesOhm,z1k:0,open,flags,
      detail:{oneDiodeUa,shortCircuitUa:lo*1e6,openCircuitV,transferPct:transfer[i],darkPa,
        transmissionPct:100*optical,webUm:web,voidUm,responsivityAW:responsivity*(1-shade)}};
  });
  return {channels,holds,metrics:[
    ['Single diode',responsivity.toFixed(3)+' A/W'],
    ['Center short current',channels[0].detail.shortCircuitUa.toFixed(2)+' µA'],
    ['Center open voltage',channels[0].detail.openCircuitV.toFixed(3)+' V'],
    ['Peak ring transfer',Math.max(...transfer.slice(1)).toFixed(3)+'%'],
    ['Optical throughput',(100*optical).toFixed(2)+'%'],['Trench web',web.toFixed(2)+' µm']
  ],assumptions:[
    'Wang et al. (2012) §3.2 single-diode response at 880 nm. Relative film transmission uses normal incidence through water and constant indices.',
    'Three equally lit junctions in series. Synthetic dark current, contact loss, absorption and coverage. Terminal values are zero for a detached test path.',
    'Separate dry test with center driven at 100% and 1 GΩ ring loads. Leakage and bridges are hypothetical. No retinal stimulation model.'
  ]};
}

export function simulate(line,p,paths){
  switch(line.id){
    case '01':case '16':return grid(line,p,paths);
    case '02':return neuropixels(p,paths);
    case '09':return routing(p,paths);
    case '13':return pixels(line,p,paths);
    default:throw new Error('Unknown silicon card '+line.id);
  }
}
