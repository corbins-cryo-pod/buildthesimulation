// Dong et al., doi:10.1038/s41563-024-01886-0 Fig. 4c data from the
// native cuff workspace. Hz, mean ohms, SD, phase magnitude. Negative phase
// here is an assumed capacitive sign. Use the uncycled reference only.
const cuffZ=[[10,131411.21791,49395.2672,78.84097],[12.58925,105872.08175,38516.33069,78.88426],[15.84893,85388.15712,29982.83173,78.81301],[19.95262,68817.66555,23348.12337,78.54665],[25.11886,55730.24621,18161.87991,78.22105],[31.62278,44957.90594,14048.5695,77.76303],[39.81072,36378.06067,10898.97664,77.12422],[50.11872,29352.54114,8414.35914,76.1444],[63.09573,23768.95042,6559.12367,74.78041],[79.43282,19238.75979,5079.76783,73.08918],[100,15649.50954,3950.27966,70.85973],[125.89254,12789.23627,3073.82018,68.11354],[158.48932,10536.52527,2395.57418,64.71453],[199.52623,8769.06914,1870.56565,60.65781],[251.18864,7406.17029,1460.01406,55.97811],[316.22775,6370.8833,1139.1412,50.82406],[398.10718,5600.07523,895.96804,45.41565],[501.18723,5033.14468,713.38112,40.0594],[630.95734,4623.91168,577.44248,35.02098],[794.32825,4318.47233,483.05918,30.56808],[1000,4092.57529,412.51418,26.82575],[1258.92542,3915.64528,363.43139,23.66785],[1584.89319,3769.14218,324.15481,21.14464],[1995.26233,3638.29023,293.88557,19.12238],[2511.88647,3520.43475,269.70902,17.52247],[3162.27759,3409.12744,247.91126,16.23129],[3981.07178,3302.1927,230.06333,15.15982],[5011.87256,3201.47895,215.89917,14.2763],[6309.57324,3106.66198,204.34812,13.47972],[7943.28223,3017.21943,194.66802,12.80335],[10000,2931.25706,185.49005,12.22387],[12589.25391,2851.74247,177.84807,11.68925],[15848.93164,2776.46601,168.81832,11.20043],[19952.62305,2706.34584,162.34685,10.77982],[25118.86523,2641.7001,154.94221,10.42638],[31622.77734,2580.2904,149.3828,10.13316],[39810.71875,2523.98744,144.99178,9.87861],[50118.72266,2462.56209,143.01766,9.85101],[63095.73438,2409.23743,141.68643,9.74158],[79432.82031,2358.71497,140.34758,9.71819],[100000,2321.83052,140.32843,9.68623]];
export function referenceCuff(hz){
  const i=Math.max(1,cuffZ.findIndex(x=>x[0]>=Math.min(1e5,hz)));
  const a=cuffZ[i-1],b=cuffZ[i],t=Math.log(Math.min(1e5,Math.max(10,hz))/a[0])/Math.log(b[0]/a[0]);
  return {ohms:a[1]*(b[1]/a[1])**t,deg:-(a[3]+(b[3]-a[3])*t),sd:a[2]+(b[2]-a[2])*t};
}
const c=(stage,key,label,unit,nominal,min,max,step,note,local=false)=>({stage,key,label,unit,nominal,min,max,step,note,local});
const clamp=x=>Math.max(0,Math.min(1,x));
const k=x=>x.toFixed(2);
const group=(channels,metrics,holds,...notes)=>({channels,metrics,holds,assumptions:notes});
const trace=(rho,length,width,thickness)=>width>0?rho*length*1e9/(width*thickness):0; // µm, µm, nm
const bond=(stage)=>c(stage,'joint','Lost joint area','%',0,0,100,5,'Constriction resistance grows with inverse contact radius. At full loss the joint is open.',true);
const nick=(stage)=>c(stage,'nick','Local neck loss','%',0,0,100,5,'Loss of metal cross-section over a short trace segment. Full loss opens one path.',true);
const target=(p,name,i)=>p.targets[name]===i?p[name]:0;
const joint=(p,i)=>target(p,'joint',i);
const split=(p,i)=>target(p,'nick',i);
const lift=(stage)=>c(stage,'tether','Retained support','%',0,0,100,10,'A remaining tether prevents a free transfer. Reduce the residual before filing.');
const hold=(p,stage)=>p.tether?[{stage,message:'Support remains attached · clear tether'}]:[];
const insulation=(stage)=>c(stage,'leak','Insulation leak','µS',0,0,20,.5,'Parallel conductance to the bath or grounded test frame.',true);
const leak=(p,i)=>target(p,'leak',i)?1e6/p.leak:undefined;
const wire=(p,i,ohms)=>ohms*(.98+.02/Math.max(.001,1-split(p,i)/100));
const contact=(fraction,r0)=>r0/Math.sqrt(Math.max(.0001,fraction));
const series=(p,i,ohms,r0=4)=>wire(p,i,ohms)+contact(1-joint(p,i)/100,r0);
function base(p,i,seriesOhm,area,z1k,detail,flags=[],other={}){
 const open=split(p,i)>=100||joint(p,i)>=100||!!other.open;
 if(split(p,i))flags.push(split(p,i)===100?'Severed trace':'Neck loss');
 if(joint(p,i))flags.push(joint(p,i)===100?'Detached joint':'Reduced joint');
 if(leak(p,i))flags.push('Insulation leak');
 return {channel:i,area,z1k,leakOhm:leak(p,i),seriesOhm:open?0:seriesOhm,detail,flags,...other,open};
}

export function controls(line){
 if(line.id==='05')return [
  c(2,'base','Parylene','µm',2,1,4,.25,'2 µm parylene / 4 µm actuator is the reference pair. Other thicknesses use a stiffness proxy.'),
  c(3,'width','Au track width','µm',8,3,16,.5,'Reconstructed trace width on the 10.7 mm strip.'),
  c(3,'gold','Au film','nm',100,20,200,5,'Reference 100 nm Au. The model omits parallel conduction in Ti.'),nick(3),
  c(4,'trim','Edge incursion','µm',0,0,165,5,'When the edge reaches a route, dry continuity is lost.'),
  c(5,'shift','Window X','µm',0,-40,40,2,'Window displacement at strip center. Rotation varies displacement down the strip.'),
  c(5,'tilt','Mask rotation','°',0,-.4,.4,.025,'Rotation about the center of a 10.7 mm strip.'),
  c(6,'drive','PPy coverage','%',100,0,100,5,'Drives actuator curvature only. No tissue pressure is inferred.'),
  lift(7),c(8,'ffc','FFC offset','µm',0,-120,120,5,'A 100 µm terminal pitch is assumed. Overlap with another terminal risks a short.'),
  c(8,'skew','End skew','µm',0,-45,45,5,'Opposite end offsets across the connector bank.'),
  c(9,'coverage','PEDOT coverage','%',100,0,100,5,'Separate polymer access from the underlying bare gold contact.',true),
  c(11,'mandrel','Mandrel diameter','mm',1.4,.6,3,.1,'Geometric comparison with a rigid cylinder.')];
 if(line.id==='06')return [
  c(2,'cover','Covered disc','%',0,0,100,5,'A covered disc can still have an intact wire.',true),bond(3),
  c(4,'shift','Crossover slip','µm',0,-500,500,25,'Illustrative overlap of a disc with its 750 µm landing region.',true),
  insulation(5),nick(5),
  c(6,'diameter','Mandrel diameter','mm',4,1.5,5,.1,'Helical wire length on an inert diameter sweep. Nominal reference here is 4 mm.'),
  c(6,'slack','Wire allowance','%',12,0,35,1,'Strain begins only after all excess wire length is exhausted.')];
 if(line.id==='07')return [
  c(3,'thick','Total stack','µm',12,4,40,2,'Illustrative outer-fiber strain, with the neutral plane at mid thickness.'),
  c(4,'pt','Pt thickness','nm',200,40,400,10,'Synthetic film thickness on a 10 µm route.'),nick(4),
  c(6,'offset','Aperture offset','µm',0,-100,100,5,'Overlap between equal 80 µm circles.'),
  c(6,'blocked','Return holes lost','holes',0,0,109,1,'Select a channel on the A or B face to obstruct its local grouped return.',true),
  c(7,'finish','IrOx coverage','%',100,0,100,5,'Relative coating access for the active sites only.'),
  lift(8),c(9,'radius','Fold radius','mm',1,.15,5,.05,'Outer-fiber strain t / 2R is an upper envelope. Cracks are separately imposed.'),
  c(9,'crack','Fold crack depth','%',0,0,100,5,'Fraction lost through a selected conductor at the hinge.',true),
  bond(10),insulation(12)];
 const channel=[
  c(4,'height','Wall height','µm',100,40,150,5,'SU-8 height controls the hydraulic cross-section.'),
  c(5,'bias','Wall encroachment','µm',0,-8,30,1,'Lateral wall growth per edge. Opposing walls consume twice this amount.'),
  c(6,'residue','Floor residue','µm',0,0,100,5,'Residual film reduces clear groove height.',true)];
 if(line.branch==='open50')return channel;
 channel.push(c(9,'sag','Roof deflection','µm',0,0,70,2,'Deflection reduces clear height without changing wall width.'),
    c(12,'squeeze','Radial compaction','%',0,0,45,1,'Uniform height loss in the wound stack.'));
 if(line.sites)channel.push(c(13,'wire','Wire diameter','µm',60,30,100,5,'Insulated envelope. The metal core is modeled separately.'),nick(13),insulation(13));
 return [...channel,c(line.total,'plug','Plug fraction','%',0,0,100,5,'Area loss for the selected passage. Wired configurations address the eight wire-bearing lumens.',true),
  c(line.total,'pressure','Dry fixture ΔP','Pa',100,0,250,10,'Water-like calibration fluid. Ideal rigid duct, steady laminar flow.')];
}
function cuff(line,p,paths){
 const n=line.sites;
 const rows=paths.map(({channel:i})=>{
  const f=(i-1)/n-.5,x=10700*f;
  const error=p.shift+Math.sin(p.tilt*Math.PI/180)*x;
  const drive=i>n,area=drive?1:clamp(1-Math.abs(error)/44);
  const gap=p.ffc+2*p.skew*f;
  const ov=clamp(1-Math.abs(gap)/65);
  const neighbor=i+Math.sign(gap);
  const adjacent=neighbor>0&&neighbor<=n+1&&Math.abs(Math.abs(gap)-100)<65;
  const flags=[];
  const sever=p.trim>=40+(n+1-i)*20;
  const coverage=p.targets.coverage===i?p.coverage:100;
  const scale=1/(coverage/100+(1-coverage/100)/12);
  if(!drive&&area<.999)flags.push(area?'Clipped window':'Covered window');
  if(!drive&&coverage<100)flags.push('Incomplete coating');
  if(sever)flags.push('Trim cut');
  if(!ov)flags.push(adjacent?'Wrong terminal':'Connector miss');
  if(adjacent&&ov)flags.push('FFC bridge');
  return base(p,i,wire(p,i,trace(2.44e-8,10700-x,p.width,p.gold))+contact(ov,4),area,drive?0:4092.57529*scale,
   {overlapPct:100*ov,windowShiftUm:error,coatingPct:coverage},flags,
   {kind:drive?'actuator':'electrode',open:!ov||sever,bridgeTo:adjacent&&ov?neighbor:undefined,bridgeOhm:10,
    cuffFactor:scale,parasiticPf:6*2/p.base});
 });
 const a=rows.at(-1);
 const functional=!p.tether&&!a.open&&!a.bridgeTo&&!rows.some(r=>r.bridgeTo===a.channel);
 const curvature=functional?p.drive/100*(2/p.base)**2/.47333:0;
 const r=curvature?1/curvature:null;
 a.detail={freeRadiusMm:r,curvaturePerMm:curvature,...a.detail};
 if(!curvature)a.flags.push('No bend');
 return group(rows,[['Free radius',r?k(r)+' mm':'Flat'],['Mandrel',!r?'No drive':r<=p.mandrel/2?'Wrap possible':'Gap'],
 ['Actuator',functional?'Connected':'Isolated'],['Diameter',k(p.mandrel)+' mm']],hold(p,7),
 'Dong et al. doi:10.1038/s41563-024-01886-0 Figs 3h and 4c. At 0.4 V the 2/4 µm reference free radius is 0.47333 mm. Film scaling is illustrative.',
 '44 µm window, 65 µm connector pads, bulk Au and 12× bare-contact impedance are assumptions. Published cuff impedance is used as an interface proxy, with the modeled track added separately.');
}
function scaffold(line,p,paths){
 const length=d=>Math.hypot(Math.PI*d*1.5,20);
 const strain=Math.max(0,length(p.diameter)/length(4)/(1+p.slack/100)-1);
 const rows=paths.map(({channel:i})=>{
   const slip=Math.abs(target(p,'shift',i));
   const area=(1-target(p,'cover',i)/100)*clamp(1-slip/750);
   const r=series(p,i,5.6e-8*length(4)*1e-3/(Math.PI*(15e-6)**2)*(1+strain)**2,1);
   const flags=[];
   if(area<1)flags.push('Disc shadow');
   if(strain>0)flags.push('Taut lead');
   return base(p,i,r,area,8500,{strainPct:strain*100,areaMm2:Math.PI*.375**2*area,slipUm:slip},flags);
 });
 return group(rows,[['Lead strain',k(100*strain)+'%'],['Helix length',k(length(p.diameter))+' mm'],['Disc area',k(Math.PI*.375**2)+' mm²'],['Frame','Independent']],[],
 'Oxley scaffold reconstruction, eight 750 µm disc coupons. A 20 mm helix with 1.5 turns, effective resistivity 56 nΩ m, 30 µm core, 8.5 kΩ baseline and grounded frame leakage test are illustrative. No joint life or vessel response is modeled.');
}
function time(line,p,paths){
 const z=Math.min(1,Math.abs(p.offset)/80),overlap=2/Math.PI*(Math.acos(z)-z*Math.sqrt(1-z*z));
 const strain=p.thick/(2000*p.radius);
 const rows=paths.map(({channel:i,face,net})=>{
  const ret=i%8===0,holes=ret?109-(face===(p.targets.blocked<=8?'A':'B')?p.blocked:0):1;
  const area=overlap*holes/(ret?109:1);
  const crack=target(p,'crack',i);
  const r=series(p,i,trace(1.06e-7,12000+(i-1)%8*750,10,p.pt)*(1+strain)**2);
  const flags=[];
  if(crack)flags.push('Fold crack');
  if(area<.999)flags.push(area?'Partial aperture':'No aperture');
  const row=base(p,i,r*(.99+.01/Math.max(.001,1-crack/100)),area,ret?120000/109:120000/(1+4*p.finish/100),
    {strainPct:strain*100,accessUm2:overlap*holes*Math.PI*40**2,holes,face,net},flags,{open:crack===100});
  return row;
 });
 for(const row of rows)if(row.channel%8){
   const ground=rows[row.channel<8?7:15];
   row.returnChannel=ground.channel;
   if(!ground.area||ground.open){row.flags.push('Return lost');row.detail.referenceLost=true;}
 }
 return group(rows,[['Outer strain',k(100*strain)+'%'],['Overlap',k(100*overlap)+'%'],['A return',rows[7].detail.holes+'/109'],['B return',rows[15].detail.holes+'/109']],hold(p,8),
  'TIME-4H geometry per Sensors 21, 7219, 2021. Seven actives and a common 109-aperture return per face. Local return impedance is included for isolated single-channel excitation.',
  'Illustrative route dimensions, homogeneous strain, 120 kΩ bare contact and fivefold fully coated admittance. Crack depth is an independent input, not an inferred fracture threshold.');
}
function rolled(line,p,paths){
 const open=line.branch==='open50',width=({g50:50,open50:50,g100:100,counter84:100})[line.branch]||150;
 const n=({50:143,100:84,150:59})[width],wired=line.sites===8;
 const w=Math.max(0,width-2*p.bias);
 const rows=paths.map(({channel:i})=>{
  const lumen=wired?1+Math.floor(n*(i-.5)/8):i;
  const h=Math.max(0,(p.height-(p.sag||0)-target(p,'residue',i))*(1-(p.squeeze||0)/100));
  const wireD=p.wire||0,collision=wireD>Math.min(h,w);
  const free=Math.max(0,w*h-Math.PI*wireD**2/4)*(1-target(p,'plug',i)/100);
  const small=Math.min(w,h),large=Math.max(w,h);
  let sum=0;for(let j=1;j<=19&&small;j+=2)sum+=Math.tanh(j*Math.PI*large/(2*small))/j**5;
  const correction=small?1-192*small/(Math.PI**5*large)*sum:0;
  const flow=open?null:collision||!free?0:p.pressure*large*small**3*correction/(12*.001*3000)*1e-6*(free/(w*h))**2;
  const flags=[];
  if(!free)flags.push('Occluded');
  if(collision)flags.push('Wire interference');
  if(p.bias<=-8)flags.push('Thin partition');
  const detail={lumen,heightUm:h,widthUm:w,freeUm2:free,flowNlS:flow};
  const r=wired?wire(p,i,trace(7.2e-7,3000,Math.PI*(wireD*.8)**2/4,1000)):0;
  return base(p,i,r,1,0,detail,flags,{kind:wired?'wire':'duct'});
 });
 const holds=rows.some(x=>x.flags.includes('Wire interference'))?[{stage:13,message:'Wire too large for the duct · reduce diameter'}]:[];
 return group(rows,[['Clear width',k(w)+' µm'],[open?'Open grooves':'Lumens',String(n)],['Wires',String(line.sites)],
  ['Sum over tracked IDs',open?'Open strip':k(rows.reduce((a,x)=>a+x.detail.flowNlS,0))+' nL/s']],holds,
  'Gore et al. doi:10.1016/j.biomaterials.2014.11.035. Rigid rectangular duct series with a squared free-area correction for obstructions, water-like viscosity 1 mPa s and length 3 mm. Open strips have no confined-flow result.',
  'Ordered wire placement is illustrative. A 304 stainless core at 80% of the insulated diameter is assumed. Only eight assigned lumens are tracked on wired variants. No exposed-wire interface is assumed.');
}
export function simulate(line,p,paths){
 return ({'05':cuff,'06':scaffold,'07':time,'12':rolled})[line.id](line,p,paths);
}
