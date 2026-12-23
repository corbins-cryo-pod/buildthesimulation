// Process propagation for the flexible, polymer and graphene witnesses.
// Inputs are changes to a virtual lot, never commands to the equipment register.
// Sources and nominal artwork follow the matching native Foundry workspaces.
// Descriptors are grouped by the step that can introduce the change.
const cap=(v,max=1)=>Math.min(max,Math.max(0,v));
const unit=(s,x,d=2)=>x.toFixed(d)+' '+s;
const count=(xs,p)=>xs.reduce((n,x)=>n+Number(!!p(x)),0);
const failed=(stage,message)=>({stage,message});
const flags=(...v)=>v.filter(Boolean);
function control(stage,key,label,unit,min,max,step,nominal,note,local=false){
  return {stage,key,label,unit,min,max,step,nominal,note,local};
}
const binary=(stage,key,label,note,local=false)=>control(stage,key,label,'',0,1,1,0,note,local);
const tear=(stage)=>binary(stage,'sever','Trace break','Interrupt one series path.',true);
const isolation=stage=>control(stage,'breach','Cover breach','%',0,100,10,0,'An exposed lead adds a parallel leakage path.',true);
const bias=stage=>control(stage,'bias','Edge loss','µm',-4,8,.5,0,'Positive values recess both edges. Negative values grow the line toward a neighbor.');
const residue=stage=>control(stage,'residue','Residue','%',0,100,10,0,'Reduce exposed area on the selected contact.',true);
const shift=(stage,max,step=1)=>control(stage,'shift','Window X','µm',-max,max,step,0,'Translate the opening relative to the original contact.');
const list=Object.create(null);
list['04']=[
 control(1,'scale','Field drift','%',-2,2,.1,0,'Radial scale mismatch between the metal and aperture masks.'),
 control(2,'margin','Island recess','µm',0,200,20,0,'Undercut from the protected edge into a 120 µm support allowance.'),
 control(3,'base','Lower PI','µm',3,7,.5,5,'Sets the lower film thickness at the transition and bend.'),
 control(5,'au','Route Au','nm',100,600,25,300,'The continuous metal controls line resistance.'),
 control(6,'plate','Pad plating','µm',0,5,.25,2.5,'Selective Au thickens pad transitions only.'),
 bias(7),
 control(7,'cuts','Cut branches','of 3',0,3,1,0,'Remove individual parallel links at one pad.',true),
 control(8,'top','Upper PI','µm',3,7,.5,5,'Changes neutral-axis offset and insulation capacitance.'),
 control(9,'contour','Outline depth','µm',7,15,.5,10,'The contour must clear both PI layers.'),
 shift(10,500,10),residue(10),
 control(11,'rear','Rear recess','µm',240,320,5,300,'First recess below the flexible field.'),
 control(12,'finish','Final clearance','µm',50,150,5,80,'Remaining silicon mechanically tethers the field.'),
 control(13,'lot','Joint case','',0,3,1,0,'0 ideal, 1–3 low, middle and high reported open counts per bank. Locations are synthetic.'),
 control(13,'joint','Joint shift','µm',0,200,10,0,'Overlap of one 160 µm pad with its ideal matching land.',true),
 isolation(14),
 control(15,'fold','Fold radius','mm',.1,2,.1,1,'Reference trace strain from distance to the neutral plane.'),
 control(15,'returnLoss','Return cuts','of 4',0,4,1,0,'Sever reference wires in bank order, starting with A.'),
 binary(16,'shared','Share return','0 bank-local. 1 pool surviving reference paths across the four banks.')
];
list['10']=[
 control(1,'length','Route length','mm',100,170,5,120,'Representative route length, independent of lattice width.'),
 binary(2,'stuck','Release patch','Retained glass patch blocks transfer at release.'),
 control(3,'base','Base film','µm',3.3,3.9,.1,3.5,'3.5 and 3.7 µm reflect separate source descriptions.'),
 bias(4),
 control(5,'a','First Au','nm',100,400,25,250,'Pass A sheet thickness.'),
 binary(5,'cutA','A interruption','Cut the center span of the first pass.',true),
 control(6,'overlay','Pass B shift','µm',-8,8,.5,0,'An offset can miss A or meet the adjacent 10 µm pitch witness.'),
 control(7,'b','Second Au','nm',100,400,25,250,'Pass B sheet thickness.'),
 control(7,'cutB','B interruption','',0,2,1,0,'0 intact, 1 center, 2 outer span. Offset interruptions can bypass via overlap.',true),
 control(8,'contact','Site shift','µm',0,20,1,0,'Move the 30 µm contact off its route.',true),
 binary(9,'missing','Missing alloy','No alloy at the selected site.',true),
 control(10,'top','Top film','µm',2.5,4,.1,3.1,'Changes nominal insulation capacitance.'),
 shift(11,30),
 control(12,'depth','Via depth','µm',2.5,4,.1,3.1,'Compare polymer depth with cover thickness.'),
 residue(13),binary(14,'peel','Peel tear','Tear both passes on one lead during transfer.',true),
 control(15,'porosity','Dealloy progress','%',0,100,10,100,'Effective area interpolated from alloy to fully accessible nanorods.'),
 control(16,'bond','Epoxy overlap','%',0,100,10,100,'Contact resistance rises as bonded area falls.',true),
 binary(17,'reader','Socket lift','Interrupt the selected logical group of 64 reader connections.',true)
];
list['11']=[
 control(2,'nickel','Ni remnant','nm',0,100,10,0,'A continuous residual layer prevents free release.'),
 control(3,'base','Base SU-8','µm',.25,.75,.05,.45,'Contributes to dielectric loading.'),
 control(4,'au','Lead Au','nm',20,160,10,80,'Changes the sheet resistance around the model reference of 0.42 Ω per square.'),
 bias(4),tear(4),
 control(5,'platinum','Pt offset','µm',-14,14,1,0,'Shift the Pt landing relative to its 3.2 µm conductor.'),
 shift(6,20),isolation(6),
 binary(7,'fracture','Torn rail','Break one rail and both attached leads during release.',true),
 control(8,'zip','ZIF shift','µm',-550,550,25,0,'Translate 100 µm pins over 400 µm pads at 500 µm pitch.'),
 control(8,'seat','Seat fraction','%',0,100,10,100,'Change effective metal contact area under the pins.'),
 binary(8,'flip','Pin reversal','Mirror the 32-position fixture without renumbering the physical pads.')
];
list.passive=[
 control(2,'base','Lower film','µm',1,3,.25,2,'Lower parylene thickness.'),
 control(3,'au','Au cap','nm',0,100,10,50,'Au and Pt conduct in parallel.'),bias(3),tear(3),
 shift(4,10,.5),isolation(4),
 control(5,'polymer','PEDOT coverage','%',0,100,10,100,'Set the fraction of accessible area coated at one site.',true),
 binary(6,'tether','Support held','Keep the passive laminate attached at transfer.')
];
list.oect=[
 control(2,'base','Lower film','µm',1,3,.25,2,'Lower parylene thickness and substrate loading.'),
 control(3,'gap','Terminal gap','µm',0,12,.5,6,'A zero gap forms a metal bypass between source and drain.'),
 tear(3),
 control(4,'polymer','Channel film','nm',0,400,25,200,'Conductance scales with channel cross section.'),
 control(4,'dx','Channel shift','µm',-5,5,.5,0,'The 10 µm polymer strip must land on both metal contacts.'),
 shift(5,8,.5),binary(5,'gateLeak','Gate leak','Increase the leakage conductance at the passivation boundary.'),
 binary(6,'lostGate','Remove gate','Disconnect the gate independently of the S–D path.'),
 control(8,'vg','Gate bias','V',0,.6,.05,.35,'Sweep the empirical p-type transfer curve.'),
 control(8,'vd','Drain bias','V',-.5,0,.05,-.4,'Signed drain bias for the synthetic transfer witness.')
];
list.clear=[
 control(3,'au','Outer Au','nm',50,400,25,200,'Scale the terminal strip resistance.'),
 ...[1,2,3,4].map(i=>binary(i+3,'tear'+i,'Tear layer '+i,'Break one sheet between the common terminals without removing the layer.')),
 control(8,'neck','Carbon loss','µm',0,38,2,0,'Total lost width across the four patterned layers.'),
 shift(9,100,5),binary(10,'tether','Support held','Retaining the silicon blocks flexible transfer.'),
 residue(11),binary(12,'tail','Tail open','Disconnect the tail independently of carbon continuity.')
];
list.delft=[
 control(1,'diameter','Face diameter','µm',10,50,20,10,'Select a reported contact diameter.'),
 control(2,'mo','Route Mo','nm',0,75,5,50,'Mo remaining under the route provides a bypass.'),
 binary(4,'crack','Carbon break','Interrupt route carbon upstream of the contact.'),
 control(6,'outer','Terminal overlap','%',0,100,10,100,'Loss of the terminal junction breaks the dry path.'),
 shift(8,50),binary(9,'chip','Edge chip','Sever the terminal during singulation.'),
 residue(10),
 control(11,'opaque','Residual Mo','%',0,100,10,0,'Occlude part of the contact while leaving the protected route intact.')
];
export function controls(line){
 return list[line.branch]??list[line.id]??[];
}

// Projection of two equal circular masks translated in the film plane.
function lens(offset,diameter){
 const t=cap(Math.abs(offset)/diameter);
 return 2*(Math.acos(t)-t*Math.sqrt(Math.max(0,1-t*t)))/Math.PI;
}
const overlap=(x,a,b)=>Math.max(0,Math.min(a/2,x+b/2)-Math.max(-a/2,x-b/2));
const parallel=(a,b)=>a*b/(a+b);
const resist=(mm,widthUm,nm,rho=2.44e-8)=>1e12*rho*mm/(Math.max(widthUm,.001)*Math.max(nm,.001));
const stray=(mm,width,top,base,epsilon=3.1)=>8.854e-3*epsilon*mm*width*(1/top+1/base);
const rc=(rctOhm,cdlNf)=>({rctOhm,cdlNf,z1k:rctOhm/Math.hypot(1,2*Math.PI*1e-6*rctOhm*cdlNf)});
const wet=(p,i)=>p.targets.breach===i&&p.breach>0?{leakOhm:1e6/p.breach}:{};
function filmAssumptions(){
 return ['Resistances use ideal sheets. Dielectric loading is the two-face parallel plate estimate with assumed effective permittivity. Width, joint, fracture and leakage controls are scenario values.'];
}

// E001…E124 from the native /simulations/flex-rigid-ecog-foundry/ Fig. 1
// digitization, in mm, with diameter in µm. Bank ordering is reconstructed.
const sites=[
[0.013,-0.015,100],[-0.804,0.003,300],[-0.4,0.693,100],[0.399,0.685,300],[0.796,0.001,100],[0.398,-0.697,300],[-0.395,-0.695,100],[-1.608,-0.002,300],
[-1.209,0.691,500],[-0.815,1.381,100],[0.003,1.379,300],[0.785,1.351,300],[1.201,0.685,500],[1.592,0.002,100],[1.2,-0.696,300],[0.8,-1.39,300],
[0,-1.39,500],[-0.803,-1.39,100],[-1.209,-0.69,300],[-2.806,0.001,500],[-2.208,1.04,100],[-2.009,1.382,300],[-1.411,2.424,500],[-0.194,2.418,100],
[0.198,2.419,300],[1.402,2.41,500],[2,1.376,100],[2.201,1.031,300],[2.797,-0.004,500],[2.196,-1.044,100],[1.998,-1.389,300],[1.399,-2.429,500],
[0.187,-2.429,100],[-0.201,-2.432,300],[-1.41,-2.422,500],[-2.012,-1.377,100],[-2.209,-1.038,300],[-4.005,0,500],[-3.407,1.038,300],[-2.61,2.423,100],
[-1.997,3.44,500],[-0.805,3.466,300],[0.801,3.458,300],[2.013,3.476,500],[2.602,2.411,100],[3.394,1.027,100],[3.996,-0.005,500],[3.393,-1.044,100],
[2.6,-2.431,300],[2,-3.471,500],[0.794,-3.469,100],[-0.813,-3.463,100],[-2.008,-3.463,500],[-2.61,-2.425,300],[-3.409,-1.036,300],[-5.606,0.001,500],
[-4.816,1.378,100],[-4.208,2.423,100],[-3.607,3.466,300],[-2.8,4.85,500],[-1.216,4.85,100],[-0.001,4.845,300],[1.201,4.846,300],[2.798,4.844,500],
[3.598,3.464,100],[4.201,2.416,100],[4.799,1.376,300],[5.599,-0.006,500],[4.798,-1.391,300],[4.198,-2.43,300],[3.603,-3.463,100],[2.797,-4.854,500],
[1.201,-4.858,300],[0.007,-4.857,100],[-1.206,-4.851,100],[-2.809,-4.846,500],[-3.606,-3.463,300],[-4.206,-2.428,300],[-4.813,-1.386,100],[-7.208,0.002,500],
[-6.408,1.383,300],[-5.606,2.773,300],[-5.205,3.463,100],[-4.406,4.845,100],[-3.624,6.258,500],[-2.006,6.235,300],[-0.401,6.191,300],[0.406,6.231,100],
[2.011,6.229,100],[3.599,6.229,500],[4.4,4.843,300],[5.2,3.456,300],[5.594,2.771,100],[6.396,1.383,100],[7.196,-0.006,500],[6.403,-1.391,100],
[5.594,-2.787,100],[5.199,-3.469,300],[4.4,-4.855,300],[3.597,-6.24,500],[2.007,-6.239,100],[0.395,-6.242,100],[-0.398,-6.242,300],[-2.007,-6.234,300],
[-3.607,-6.232,500],[-4.417,-4.83,100],[-5.208,-3.465,100],[-5.606,-2.772,300],[-6.408,-1.386,300],[-0.8,7.7354,100],[-0.4,7.7354,100],[0,7.7354,100],
[0.4,7.7354,100],[0.8,7.7354,100],[-0.6,8.0818,100],[-0.2,8.0818,100],[0.2,8.0818,100],[0.6,8.0818,100],[-0.6,-7.7354,100],[-0.2,-7.7354,100],
[0.2,-7.7354,100],[-0.4,-8.0818,100],[0,-8.0818,100],[0.4,-8.0818,100]
];
// Tolstosheeva et al., doi:10.3390/s150100832 Table 1. Rs (Ω), Rp (Ω), C (nF).
const fit={100:[2600,83.5e6,1.3],300:[1800,4.8e6,10.6],500:[1500,1.3e6,36]};

function ecog(line,p,items){
 const holds=[];
 const silicon=Math.max(0,380-p.rear-p.finish);
 if(p.contour+1e-8<p.top+p.base)holds.push(failed(9,'PI still bridges the outline. Increase contour depth or reduce cover thickness.'));
 if(silicon>0)holds.push(failed(12,unit('µm',silicon,0)+' silicon remains under the flexible field.'));
 if(p.margin>120)holds.push(failed(12,'The retained island has lost its support margin.'));
 const rigid=line.branch==='rigid', width=Math.max(0,15-2*p.bias);
 const number=(rigid?[0,0,2,3]:[0,15,21,27])[p.lot];
 const defects=new Set();
 for(let k=0;k<4;k++)for(let j=0;j<number;j++)defects.add(k*32+1+(7*j+3*k+5+2)%32);
 const strain=(Math.abs(p.top-p.base)+.001*p.au)/(2*p.fold*1000);
 const channels=items.map(({channel:i,connector,net})=>{
   const ref=net==='reference', bank=connector-1;
   const [x,y,d]=ref?[0,0,0]:sites[net-1];
   const offset=Math.hypot(p.shift+10*x*p.scale,10*y*p.scale);
   const area=ref?1:lens(offset,d)*(1-(p.targets.residue===i?p.residue/100:0));
   const length=ref?27:22+Math.hypot(x,y);
   const branches=3-(p.targets.cuts===i?p.cuts:0);
   const padOverlap=cap(1-(p.targets.joint===i?p.joint:0)/160);
   // A sloped transition is required only at the oxide-backed pad.
   const ramp=rigid?p.base/Math.sin(Math.PI/9):0;
   const rLine=resist(length,width,p.au);
   const rCross=resist(.3+ramp*.001,width,p.au+1000*p.plate)/Math.max(1,branches);
   const joint=defects.has(i)||!padOverlap;
   const cut=ref&&(bank<p.returnLoss||strain>.01);
   const open=!branches||!width||joint||cut;
   const [rs,rct,c]=ref?[0,0,0]:fit[d];
   const leak=wet(p,i);
   return {channel:i,kind:ref?'reference':'electrode',open,area,
     seriesOhm:open?0:rLine+rCross+1/padOverlap+rs,
     ...(ref?{z1k:null}:rc(rct,c)),...leak,
     parasiticPf:stray(length,width,p.top,p.base,3.4),
     flags:flags(!width&&'Etched through',joint&&'Open connector',cut&&'Return severed',
       !branches?'Pad branches open':branches<3&&'Lost pad branch',leak.leakOhm&&'Lead leak',
       !area?'Covered site':area<.9999&&'Reduced aperture'),
     detail:{diameterUm:d,offsetUm:offset,branches,padOverlap,bank:connector,
       ...(!ref?{xUm:x*1000,yUm:y*1000}:{}),widthUm:width,
       goldOhm:width?rLine:0,transitionOhm:branches&&width?rCross:0,accessOhm:rs,foldStrainPct:strain*100}};
 });
 const returns=channels.filter(x=>x.kind==='reference'), wires=count(returns,x=>!x.open);
 for(const row of channels){
   row.detail.referenceWires=wires;
   if(row.kind!=='reference'){
     const lost=p.shared?!wires:returns[row.detail.bank-1].open;
     row.detail.referenceLost=+lost;
     if(lost)row.flags.push('Missing reference');
   }
 }
 return {channels,holds,metrics:[
   ['Return paths',wires+' / 4 · '+(p.shared?'shared':'local')],
   ['Unreferenced',String(count(channels,x=>x.detail.referenceLost))+' of 124'],
   ['Joint opens',String(count(channels,x=>x.flags.includes('Open connector')))],
   ['Fold strain',unit('%',strain*100,3)],['Residual Si',unit('µm',silicon,0)]],
  assumptions:[...filmAssumptions(),
   'Sensors 2015, doi 10.3390/s150100832. Diameter-indexed Table 1 means set the RC circuit. Route lengths and connector order are schematic. No reference impedance was inferred.',
   'Type C oxide pads include a 20° taper. Type B retains PI. The scenario applies reported open-count ranges to synthetic locations. Fold failure at 1% metal strain and the 120 µm margin are assumed.']};
}

function ptnr(line,p,items){
 const holds=[];
 if(p.stuck)holds.push(failed(14,'The film remains bonded to the glass. Release the carrier before transfer.'));
 const width=Math.max(0,4-2*p.bias);
 const pairOverlap=Math.max(0,width-Math.abs(p.overlay));
 const crossed=width>=10-Math.abs(p.overlay);
 const joined=pairOverlap>0, group=Math.floor((p.targets.reader-1)/64);
 const thin=p.depth+1e-9<p.top;
 // Discretize the repeated pass into three spans. Allow ideal exchange between
 // the registered films only at shared nodes. No second routed layer is assumed.
 const channels=items.map(({channel:i})=>{
   const aCut=!!p.cutA&&i===p.targets.cutA;
   const bCut=i===p.targets.cutB?p.cutB:0;
   const peel=!!p.peel&&i===p.targets.peel;
   let wire=0,narrow=false;
   for(let j=0;j<3;j++){
     const hA=aCut&&j===1?0:p.a;
     const hB=!joined||bCut===1&&j===1||bCut===2&&j===0?0:p.b;
     if(!(hA+hB))narrow=true;
     else wire+=resist(p.length/3,width,hA+hB);
   }
   const contact=i===p.targets.contact?p.contact:0;
   const off=contact>=15+width/2;
   const missing=i===p.targets.missing&&p.missing;
   const fraction=i===p.targets.residue?1-p.residue/100:1;
   const area=thin||missing?0:lens(p.shift-contact,30)*fraction;
   const active=.14+.86*p.porosity/100;
   const bond=i===p.targets.bond?p.bond/100:1;
   const noReader=!!p.reader&&Math.floor((i-1)/64)===group;
   const open=!width||narrow||peel||off||!bond||noReader;
   const other=i+(p.overlay<0?-1:1);
   // Each row represents a separate ribbon of parallel traces. The next
   // row starts a new group, so a shift cannot wrap at the right edge.
   const bridge=crossed&&items[other-1]?.row===items[i-1].row;
   const leakTip=Math.abs(contact)>0&&contact+width/2>15;
   return {channel:i,seriesOhm:open?0:wire+550+3/bond,
    area,open,...rc(4e4/active,14*active),parasiticPf:stray(p.length,width,p.top,p.base),
    ...(bridge?{bridgeTo:other,bridgeOhm:Math.max(1,wire/3)}:{}),
    flags:flags(!width&&'Erased trace',!joined&&'B unregistered',crossed&&'Neighbor bridge',
     narrow&&'Interrupted route',peel&&'Transfer tear',off&&'Site off lead',!bond&&'Epoxy open',
     noReader&&'Socket bank lifted',missing&&'Alloy absent',thin&&'Polymer remains',
     !area?'Inaccessible site':area<.999&&'Partial site',p.porosity<100&&'Reduced interface area',
     leakTip&&!off&&'Partial landing'),
    detail:{widthUm:width,passOverlapUm:pairOverlap,
      routeOhm:width&&!narrow?wire:0,dealloyScale:active,readerGroup:Math.floor((i-1)/64)+1,
      spansRestored:+(aCut&&joined&&!narrow&&!peel)}};
 });
 return {channels,holds,metrics:[
   ['Pass overlap',unit('µm',pairOverlap)],['A cuts rescued',String(count(channels,x=>x.detail.spansRestored&&!x.open))],
   ['Aperture',unit('%',100*channels[0].area,1)+' · ID 1'],
   ['Surface factor',unit('×',.14+.86*p.porosity/100)],
   ['1 kHz report',line.branch==='square'?'11 ± 2 kΩ':'No narrow fit']],
  assumptions:[...filmAssumptions(),
   'Tchoe et al., doi 10.1126/scitranslmed.abj1441. Only the square configuration has the cited 11 ± 2 kΩ benchmark. The narrow layout and logical reader groups are illustrative.',
   'Each logical row models a ribbon of 4 µm traces on 10 µm pitch. Three spans use ideal lap joints and Au resistivity 2.44e−8 Ω m. Unregistered B cannot rescue A. Effective area scales the native 40 kΩ and 14 nF reference, without chemical kinetics.']};
}

// Piecewise route reconstructed by the native four-mask mesh teaching artwork.
// Use physical pin positions even when only central pads 9–24 are populated.
function meshLength(pin,n){
 const k=pin-1,rail=Math.floor(k/2)-(n===16?4:0);
 const y=((n/2-1)/2-rail)*(n===16?270:142)+(pin%2?3.85:-3.85);
 const lead=-20-k*9.5,pad=22500+k*500;
 return Math.hypot(10,20.15)+(7100-510-(k*7%32)*2000/31)+Math.hypot(5500,lead-y)+pad-12600+(46-lead);
}
const meshAnchor=meshLength(16,32)*.42/3.2+1203;
// The published point is a terminal measurement. De-embed the nominal
// parallel line capacitance before subtracting series metal and contact.
const meshCap=stray(meshLength(16,32)/1000,3.2,.45,.45,3.2);
const meshG=Math.cos(80*Math.PI/180)/1.3e6;
const meshB=Math.sin(80*Math.PI/180)/1.3e6-2*Math.PI*1e-9*meshCap;
const re=meshG/(meshG**2+meshB**2)-meshAnchor,im=-meshB/(meshG**2+meshB**2);
function mesh(line,p,items){
 const holds=[];
 if(p.nickel>0)holds.push(failed(7,'A continuous nickel remnant still attaches the rail network.'));
 const width=Math.max(0,3.2-2*p.bias);
 const slot=Math.round(p.zip/500);
 const lateral=overlap(p.zip-500*slot,100,400)/100;
 const channels=items.map(({channel:i,pin})=>{
   const physical=p.flip?33-pin:pin;
   const mapped=physical+(p.flip?1:-1)*slot;
   const pressure=mapped>0&&mapped<=32?lateral*p.seat/100:0;
   const wrong=mapped!==pin&&pressure>0;
   const cut=i===p.targets.sever&&p.sever;
   const broken=p.fracture&&Math.floor((i-1)/2)===Math.floor((p.targets.fracture-1)/2);
   const widthLost=Math.abs(p.platinum)>=10+width/2;
   const open=!width||!!cut||!!broken||widthLost||!pressure;
   const length=meshLength(pin,items.length);
   const wire=width ? .42*80/p.au*length/width:0;
   const leak=wet(p,i),area=lens(p.shift-p.platinum,20);
   return {channel:i,seriesOhm:open?0:wire+1200+3/pressure,z1k:Math.hypot(re,im),alpha:-Math.atan2(im,re)*2/Math.PI,
    open,area,...leak,parasiticPf:stray(length/1000,width,.45,p.base,3.2),
    ...(width>7.7&&i%2?{bridgeTo:i+1,bridgeOhm:Math.max(1,wire/2)}:{}),
    flags:flags(!width&&'Erased trace',width>7.7&&'Rail bridge',cut&&'Open lead',broken&&'Broken pair rail',
     wrong&&'Reassigned pin',!pressure&&'Lost intended pin',leak.leakOhm&&'Lead leak',
     widthLost&&'Pt misses Au',!area?'Blocked aperture':area<.999&&'Partial aperture'),
    detail:{lengthUm:length,wireOhm:wire,pin,readPin:pressure?mapped:0,
     pinContactPct:100*pressure,contactOhm:pressure?3/pressure:0,rail:1+Math.floor((pin-1)/2)}};
 });
 return {channels,holds,metrics:[
   ['Engagement',unit('%',lateral*p.seat,1)],['Reassigned',String(count(channels,x=>x.flags.includes('Reassigned pin')))],
   ['Pt area',unit('%',channels[0].area*100)],['Route width',unit('µm',width)]],
  assumptions:[...filmAssumptions(),
   'Schuhmann et al., doi 10.1021/acs.nanolett.7b03081 and 10.3791/58003. The native reconstructed route uses 0.42 Ω per square at 80 nm. A series contact of 3 Ω at full overlap is distinct from wet impedance.',
   'One CPE uses the 32-site 1.3 MΩ, −80° benchmark at 1 kHz and nominal pin 16. Reusing it on a 16-site specimen is an extrapolation. Reversal changes physical pin identity.']};
}

// The square array and fan-out are a projected teaching layout, not a mask file.
function passive(line,p,items){
 const width=Math.max(0,3-2*p.bias),bridge=width>=8;
 const channels=items.map(({channel:i})=>{
   const x=(i-1)%16,y=Math.floor((i-1)/16);
   const length=8+.03*(15-y+Math.abs(x-7.5));
   const pt=resist(length,width,150,1.06e-7);
   const wire=p.au?parallel(pt,resist(length,width,p.au)):pt;
   const area=cap(1-Math.abs(p.shift)/10)*(p.targets.polymer===i?p.polymer/100:1);
   const leak=wet(p,i),cut=!!p.sever&&p.targets.sever===i;
   const open=!width||cut;
   return {channel:i,seriesOhm:open?0:wire+1200,area,open,...rc(410000,1.8),...leak,
    parasiticPf:stray(length,width,2,p.base),
    ...(bridge&&i%2?{bridgeTo:i+1,bridgeOhm:Math.max(1,wire/2)}:{}),
    flags:flags(!width&&'Erased trace',bridge&&'Paired leads touch',cut&&'Trace break',
     leak.leakOhm&&'Lead leak',!area?'Inactive site':area<.999&&'Partial PEDOT area'),
    detail:{widthUm:width,wireOhm:width?wire:0,activeUm2:100*area,xUm:30*x,yUm:30*y}};
 });
 const holds=p.tether?[failed(6,'The passive grid is still attached to its support.')]:[];
 return {channels,holds,metrics:[
   ['PEDOT area',unit('µm²',channels[p.targets.polymer-1].detail.activeUm2,1)+' · ID '+p.targets.polymer],
   ['Trace',unit('µm',width,1)],['Full contact',unit('kΩ',channels[0].z1k/1000,1)]],
  assumptions:[...filmAssumptions(),
   'NeuroGrid, doi 10.1038/nn.3905. The projected 16 × 16 array uses 10 µm square sites. The 3 µm routes on 8 µm pitch are assumed. Pt and Au conduct together and Ti is ignored.',
   'The native 410 kΩ, 1.8 nF teaching circuit describes PEDOT only. Bare regions are treated as inactive and the 1.2 kΩ access term is lumped.']};
}

// A single OECT, not two independent electrode sites. Differentiate the
// series-loaded p-type transfer curve analytically at the applied bias.
function oect(line,p,items){
 const bypass=!p.gap;
 const left=cap((5-p.gap/2-p.dx)/2),right=cap((5-p.gap/2+p.dx)/2);
 const aperture=bypass?0:overlap(p.shift,p.gap,p.gap)/p.gap;
 const scaled=p.gap?p.polymer/200*6/p.gap:0;
 const gated=!p.lostGate&&aperture>0&&!bypass;
 const terminals=[left,right].map((fraction,j)=>{
   const cut=!!p.sever&&p.targets.sever===j+1;
   const open=cut||(!bypass&&(!fraction||!p.polymer));
   const r=open?0:resist(8,5,100)+(bypass?0:50/fraction);
   return {fraction,r,open,cut};
 });
 const connected=terminals.every(t=>!t.open);
 const rs=terminals[0].r+terminals[1].r;
 const effectiveV=gated?p.vg*aperture:0;
 const f=1/(1+Math.exp((effectiveV-.33)/.073));
 const g=!connected?0:bypass?1350:(20+320*f)*scaled;
 const load=1+rs*g*1e-6;
 const drainUa=g?p.vd*g/load:0;
 const gmUs=connected&&gated&&p.vd?-p.vd*aperture*320*scaled*f*(1-f)/.073/(load*load):0;
 const gateNa=p.lostGate?0:p.vg*(p.gateLeak?560:5*aperture);
 const channels=items.map(({channel:i})=>{
   const {fraction,r,open,cut}=terminals[i-1];
   return {kind:'transistor',channel:i,open,seriesOhm:r,z1k:null,area:aperture,
    parasiticPf:stray(8,5,2,p.base),
    ...(bypass&&i===1?{bridgeTo:2,bridgeOhm:1e6/1350}:{}),
    flags:flags(cut&&'Terminal break',!connected&&'No drain path',bypass&&'Metal bypass',
     !bypass&&!fraction&&'Contact missed',!p.polymer&&!bypass&&'No polymer',
     p.lostGate&&'Gate disconnected',!p.lostGate&&p.gateLeak&&'Gate leakage',
     !bypass&&!aperture?'Gate covered':!bypass&&aperture<1&&'Partial gate'),
    detail:{drainUa,gmUs,gateNa,gateV:p.vg,drainV:p.vd,contactPct:100*fraction,loadedUs:g/load}};
 });
 return {channels,holds:[],metrics:[
   ['Transconductance',unit('µS',gmUs)],['Drain current',unit('µA',drainUa)],
   ['Gate current',unit('nA',gateNa)],['Gate exposure',unit('%',aperture*100)]],
  assumptions:[...filmAssumptions(),
   'OECT witness, doi 10.1038/ncomms2573. Both terminals belong to one transistor. A 10 µm polymer strip spans the gap. Contacts scale inversely with overlap and a complete miss opens the circuit.',
   'The native empirical p-type sigmoid scales with film thickness and inverse gap. Aperture scales effective gate bias. Gate current uses an assumed shunt. This is a static synthetic transfer curve.']};
}

function graphene(line,p,items){
 const holds=[],clear=line.branch==='clear';
 const diameter=clear?100:p.diameter;
 const area=lens(p.shift,diameter)*(1-p.residue/100);
 let sheetOhm,wireOhm,contactOhm,open,defects,extra,assumptions;
 if(clear){
   if(p.tether)holds.push(failed(10,'The flexible transfer stack remains attached to silicon.'));
   const intact=4-p.tear1-p.tear2-p.tear3-p.tear4;
   const width=38-p.neck;
   open=!intact||!width||!!p.tail;
   // Four deposited layers remain optically present even if one is broken.
   sheetOhm=intact?304/intact:0;
   wireOhm=width?sheetOhm*552/width:0;
   contactOhm=resist(.38,38,p.au);
   extra={intact,widthUm:width};
   defects=flags(!intact?'All layers severed':intact<4&&'Sheet interruption',!width&&'Ribbon lost',p.tail&&'Tail disconnected');
   assumptions=['CLEAR, doi 10.1038/ncomms6258. Four transferred sheets share the full-stack 76 Ω per square equally. A tear blocks one end-to-end path. This differs from removing a layer. The Au tail is ten assumed squares.',
    'The optical index weights a 90% reference by the clear fraction of the intended aperture. The four-layer optical witness remains even with electrical tears.'];
 }else{
   const carbon=120,mo=p.mo?1.06*50/p.mo:0;
   sheetOhm=p.crack?mo:mo?parallel(carbon,mo):carbon;
   wireOhm=sheetOhm*(552-diameter/2)/12;
   contactOhm=p.outer?carbon*(diameter/2+20)/12+.45*100/p.outer:0;
   open=!sheetOhm||!p.outer||!!p.chip;
   extra={moSheetOhm:mo,occludedPct:p.opaque};
   defects=flags(p.crack&&(mo?'Mo bypass active':'Route interrupted'),!mo&&!p.crack&&'Carbon-only route',
    !p.outer&&'Lost terminal',p.chip&&'Dicing fracture',p.opaque&&'Mo over face');
   assumptions=['Delft, doi 10.1002/advs.202517524. Protected Mo and graphene are parallel conductors upstream of the exposed carbon end. Ideal sheet contact and edge geometry are assumed. The glass support stays in place.',
    'The optical index weights a separate 47.5% reference at 550 nm by usable aperture. Residual face Mo is assumed opaque. No spectral, electrochemical or growth prediction is implied.'];
 }
 const transmissionPct=area*(clear?90:47.5*(1-p.opaque/100));
 const channels=items.map(({channel})=>({channel,kind:'optical',seriesOhm:open?0:wireOhm+contactOhm,
   area,z1k:null,open,flags:[...defects,...flags(!area?'Obstructed face':area<.999&&'Partial face')],
   detail:{sheetOhm,wireOhm,contactOhm,diameterUm:diameter,transmissionPct,...extra}}));
 return {channels,holds,metrics:[
  ['Dry path',open?'Open':unit('Ω',wireOhm+contactOhm,1)],
  ['Optical index',unit('%',transmissionPct,1)],
  ['Route sheet',sheetOhm?unit('Ω/□',sheetOhm):'Interrupted'],
  [clear?'Intact layers':'Clear face',clear?extra.intact+' / 4':unit('%',100-p.opaque)]],assumptions};
}

const models={'04':ecog,'10':ptnr,'11':mesh,'15':(line,p,items)=>line.branch==='oect'?oect(line,p,items):passive(line,p,items),'17':graphene};
export function simulate(line,params,paths){
 const p={targets:{}};
 for(const c of controls(line)){
   const x=Number.isFinite(params?.[c.key])?params[c.key]:c.nominal;
   p[c.key]=+(c.min+Math.round(cap(x-c.min,c.max-c.min)/c.step)*c.step).toFixed(8);
   if(c.local){
     const target=params?.targets?.[c.key];
     p.targets[c.key]=Number.isInteger(target)&&target>0&&target<=paths.length?target:1;
   }
 }
 return models[line.id](line,p,paths);
}
