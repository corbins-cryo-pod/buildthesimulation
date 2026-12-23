import {checkCleanroomFit} from './cleanroom-models.js';
import {stageForLab} from './cleanroom-data.js';
import {cards,register,phases} from './probe-register.js';
import {gaps,crossChecks} from './probe-gaps.js';
export {crossChecks,register};

const names={
 '01':'Rear datum|Flush fill|Front posts|Tip profile|Face labels',
 '02':'SOI field|Isolation print|Trench|Fill|Planarity|Gate image|Thermal model|Interconnects|Stress balance|Via overlay|Clear vias|TiN sites|Protection|Front trenches|Back grind|Release|Wafer sort|Die support|Select bank|AP / LFP',
 '03':'Reticle|Lower dielectric|Ti / Au / Ti|Pattern traces|Insulate|Align windows|Open sites|Shank outline|Flip & support|Handle clear|BOX clear|Release check|Board attach|Wire bonds|Encapsulation|Plate witness|Map 64 paths|Acquisition',
 '04':'Assign field|Back mask|Lower PI|Pad windows|Metal stack|Local plating|Isolate nets|Upper PI|Outer contour|Open pads|Island recess|Breakthrough|4 connectors|Protect bases|Fold reference|Path check',
 '05':'Plan buses|Parylene|Transfer metal|Insulate|Open contacts|PEDOT sites|Free strip|Join flex|Actuator film|Check paths|Cylinder fit',
 '06':'Receive lattice|Count discs|Wire welds|Mount discs|Route leads|Mandrel sweep|Trace leads|Review',
 '07':'Define leads|Carrier|Base PI|Conductors|PI cover|Etch windows|Interface film|Separate|Fold over|Ceramic link|Terminate|Strain relief|Dry mapping',
 '09':'Identify revision|Allocate|Select fault|Loopback|Review output',
 '10':'Panel choice|Release layer|Base parylene|Pattern A|Metal A|Pattern B|Metal B|Site mask|Pt–Ag stack|Passivation|Titanium mask|Open windows|Clear titanium|Release|Dealloy|Extender|Mate reader|Trace paths|Impedance',
 '11':'Register mesh|Temporary Ni|M1 rails|M2 leads|M3 sites|M4 cover|Release|ZIF fixture|Pin check|Interface test',
 '12':'Layout|Base|Surface|Wall film|Expose|Develop|Lid film|Lid surface|Laminate|Free lid|Transfer|Wind|Add wires|Check channels',
 '13':'SOI supply|Mask|Trenches|Liner|Planarize|Junctions|Implant model|Thermal film|Metals|Dielectric|Isolate|Contact coat|Thin & release',
 '15':'Site map|Base film|Conductor|Windows|PEDOT:PSS|Release|Continuity|Passive RC',
 oect:'Assign terminals|Base film|Source & drain|Channel film|Passivation|Test fixture|Terminal check|Bias response',
 '16':'Datum|Rear groove|Glass|Front cut|Depth margin|Check faults',
 clear:'Si carrier|Parylene|Cr / Au|Transfer 1|Transfer 2|Transfer 3|Transfer 4|Pattern stack|Passivate|Release|Clear oxide|Optical / dry',
 delft:'Silica|Mo catalyst|Prepare|Direct growth|Sacrificial cap|Route|Passivation|Open sites|Singulate|Clear cap|Clear catalyst|Optical / dry'
};
const options={
 '04':[['rigid','C · rigid island',124],['poly','B · polymer',124]],
 '05':[['3','3 sites',3],['28','28 sites',28]],
 '09':[['np2m','2.0 multi-shank • reference',5120]],
 '10':[['square','32 × 32',1024],['narrow','16 × 64',1024]],
 '11':[['32','32 sites',32],['16','16 populated',16]],
 '12':[['wire150','59 lumens · 8 wires',8],['g100','84 lumens',0],['g150','59 lumens',0],['g50','143 lumens',0],['open50','143 open grooves',0],['counter84','84 + 8 wires · hypothetical',8]],
 '13':[['140','140 µm',7],['70','70 µm',7],['280','280 µm',7]],
 '15':[['passive','Passive grid',256],['oect','OECT coupon',2]],
 '16':[['flat','Uniform',100],['slant','Graded',100]],
 '17':[['clear','CLEAR · transfer',1],['delft','Delft · direct growth',1]]
};
export const modes={external:'Outside handoff',reference:'Reference replay',review:'Review only',model:'Teaching fixture'};
function classify(id,x,tool){
  if(/Type B material retention|Evidence review/i.test(x.machine))return 'review';
  if(!tool&&/Inert cylindrical|Passive continuity|Rear dielectric fill/i.test(x.machine))return 'reference';
  if(!tool||/external (?:foundry|200|specialist)|external capability|external (?:microflex|selective)/i.test(x.machine))return 'external';
  if(x.nonphysical||id==='09'||x.kind==='handoff'||tool[1].startsWith('Support'))return 'review';
  if(id==='02'||tool[1]!=='Bounded teaching model'||/external|class\)|compatibility pending|analogy|placement only/i.test(x.machine))return 'reference';
  return 'model';
}
function recipe(id,branch,slug,count){
  const titles=(['oect','clear','delft'].includes(branch)?names[branch]:names[id]).split('|');
  const keys=id==='12'?phases[branch]:Array(count).fill(null);
  return keys.map((phaseId,i)=>{
    const index=phaseId?phases.wire150.indexOf(phaseId):i;
    const title=index<0?'Open strip QC':id==='04'&&branch==='poly'&&i===3?'Retain polymer':titles[index];
    const x=stageForLab(slug,i,{branch,phaseId});
    const tool=register[x.equipmentId], mode=classify(id,x,tool);
    const limit=tool?.[2]||(mode==='external'?'No matched process tool. An outside record is needed to proceed beyond this simulation.':'Desk comparison only. There is no matched tool operation here.');
    const station=mode==='external'||!x.equipmentId?'01-01':x.equipmentId;
    // Never assume the instrument's own nominal wafer for a device with no dimensions.
    const bare=checkCleanroomFit(x.equipmentId,{shape:x.workpieceShape,sizeMm:x.sizeMm,allowMotion:x.allowModelMotion});
    // Two routed wafer sizes now travel in the 150 mm drawer on a labelled
    // locating plate. Keep the original incompatibility in the passport.
    const plate=station==='02-01'&&x.workpieceShape==='wafer'&&x.allowModelMotion!==false&&
      ((id==='04'&&x.sizeMm===101.6&&(i===1||i===6))||(id==='11'&&x.sizeMm===76.2&&(i===2||i===5)));
    const fit=plate?{...bare,status:'adapted',bare,
      reason:x.sizeMm+' mm wafer on a modeled 150 mm locating plate. Dry placement only.'}:bare;
    return {...x,title,phaseId,tool,mode,limit,fit,station,ordinal:i+1};
  });
}
export const lines=Object.keys(cards).sort().flatMap(id=>{
  const [slug,name,count]=cards[id], gap=gaps[slug];
  return (options[id]??[['','',gap.sites]]).map(([branch,version,sites])=>{
    const steps=recipe(id,branch,slug,count);
    const key=id+(branch?'-'+branch:'');
    return {id,key,branch,slug,name,sites,label:name+(version?' · '+version:''),version,gap,steps,total:steps.length,
      hypothetical:branch==='counter84',comparison:['09','16'].includes(id)};
  });
});
export function resolve(key){
  return lines.find(x=>x.key===key||x.id===key||x.slug===key)??lines.find(x=>x.id==='03');
}
export function solidSpec(line,index){
  const {slug,branch,total,label,sites}=line;
  return {slug,branch,total,label,sites,index,finished:index===total};
}
export function counts(line){
  return Object.fromEntries(Object.keys(modes).map(k=>[k,line.steps.filter(x=>x.mode===k).length]));
}
