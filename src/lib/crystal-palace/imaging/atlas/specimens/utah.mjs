import {dimensions,grid,measure,tipProfile,radius,beam,response,recordingChannel} from './utah-physics.mjs';

// Revolve an ordered meridian. Each shell is a closed oriented solid. Duplicate
// vertices at seams keep the normals on the mask and on the flank independent.
function turn(paths,n){
  const xyz=[],indices=[];
  let topEnd;
  for(const section of paths){
    let last;
    for(const [z,r] of section){
      const row=xyz.length/3;
      if(!r)xyz.push(0,0,z);
      else for(let j=0;j<n;j++){
        const a=2*Math.PI*j/n;
        xyz.push(Math.cos(a)*r,Math.sin(a)*r,z);
      }
      if(last!==undefined)for(let i=0;i<n;i++){
        const j=(i+1)%n;
        if(row-last===1)indices.push(last,row+j,row+i);
        else if(!r)indices.push(last+i,last+j,row);
        else indices.push(last+i,last+j,row+j,last+i,row+j,row+i);
      }
      last=row;
    }
    topEnd??=indices.length;
  }
  return {xyz,indices,topEnd,wallEnd:indices.length};
}
function revolved(paths,p){
  const pts=paths.flat(),zs=pts.map(q=>q[0]);
  const bounds=[Math.max(...pts.map(q=>q[1]))+.001,Math.min(...zs),Math.max(...zs)];
  return {type:'mesh',bounds,...turn(paths,p.segments),draft:turn(paths,p.draft),detail:turn(paths,p.detail)};
}
function lamina(outside,inside){
  const paths=[outside];
  if(outside.at(-1)[1]!==0)paths.push([outside.at(-1),inside.at(-1)]);
  paths.push([...inside].reverse(),[inside[0],outside[0]]);
  return paths;
}
function rectangular(w,h,depth){
  return {type:'prism',height:depth,xy:[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]]};
}
function inset(profile,d){
  return profile.map(([z,r])=>{
    const t=Math.max(0,(z-1497.5)/2.5);
    return [z-d*t,r*(1-d/Math.max(3.18,r))];
  });
}
export function cap(p,e,n=p.segments){
  const outside=tipProfile(p,e);
  return turn(lamina(outside,inset(outside,p.Pt)),n);
}
function material(id,name,rgb,metal,roughness,transmission,yieldSE,evidence,youngPa=null){
  return {id,name,optical:{rgb,colorSpace:'srgb',metal,roughness,transmission,profile:'plain'},sem:{yield:yieldSE},
    mechanics:{youngPa},electrical:{conductivitySm:null},evidence};
}
export const sources=[
 ['BR','Manufacturer · Specs & FAQ','https://blackrockneurotech.com/products/utah-array/','4 × 4 × 0.2 mm substrate, 400 µm pitch. Selected length 1.5 mm. No unit-specific drawing.'],
 ['F','SEM · Fernández et al., Fig. 1A','https://www.frontiersin.org/journals/neuroengineering/articles/10.3389/fneng.2014.00024/full','100 silicon needles. Scaled front-row contour with a circular section assumption. The bright apex does not locate the mask.'],
 ['W','Process analogue · Bhandari et al., §§2.1–2.4','https://www.academia.edu/101436180/Wafer_scale_fabrication_of_penetrating_neural_microelectrode_arrays','Glass isolation, square rear pads and Pt/TiW/Pt thicknesses. Kerf width and relief are estimates.'],
 ['M','Pt control · Materials and methods, Fig. 14','https://pmc.ncbi.nlm.nih.gov/articles/PMC4721275/','10 nm Ti, 500 nm Pt, 3 µm Parylene C and 50 µm exposure in a published research process. Control 131.9 kΩ at 1 kHz.'],
 ['Z','Pt bench · Transducers 2011, pp. 2196–98','https://engineering.purdue.edu/oxidemems/conferences/transducers2011/PDFs/Papers/04-072.pdf','Unroughened Ti/Pt control in PBS, 492 kΩ at 1 kHz. Different process, used as a magnitude anchor only.'],
 ['N','Separate example · LB-0612, p. 8','https://blackrockneurotech.com/wp-content/uploads/2023/04/LB-0612_NeuroPort_Array_IFU.pdf','NeuroPort 4383 has 96 connected electrodes out of 100. No pin assignment transferred.'],
 ['E','Silicon · Hopcroft et al., orientation tables','https://micromachine.stanford.edu/~hopcroft/Publications/Hopcroft_Youngs_Modulus_Silicon.pdf','130 GPa for a <100> load axis. Crystal orientation assumed.'],
 ['A','Assumptions','Illustrative reconstruction','Dry, unwired die. Poses, surface response, circular sections, fillet, buried metal extent and mask rim are illustrative. This is a research composite.']
].map(([id,status,source,note])=>({id,status,source,note,uncertainty:null}));
export function utah(exposure=dimensions.exposure){
  if(!Number.isInteger(exposure)||exposure<dimensions.range[0]||exposure>dimensions.range[1])throw RangeError('exposure outside study');
  const p=structuredClone(dimensions),nominal=p.exposure;
  p.exposure=exposure;
  const gridSites=grid(p),edge=p.height-exposure,parts=[];
  const repeated=(id,z=0)=>gridSites.map(a=>({id:id+'-'+a.id,siteId:a.id,at:[a.center[0],a.center[1],z]}));
  function add(id,name,m,shape,instances=repeated(id)){
    parts.push({id,name,shape,faces:{all:m},layers:[m],exposed:id==='contact'?['top']:[],instances});
  }
  const tile=p.pitch-p.kerf;
  add('island','Isolated silicon island','Si',rectangular(tile,tile,p.base),repeated('island',-p.base));
  // Diced boundary cuts leave a half kerf at each edge. Horizontal strips
  // terminate against the continuous vertical strips, including the corners.
  for(const end of [false,true]){
    const w=end?p.kerf/2:p.kerf,xs=[],ys=[];
    for(let i=0;i<=p.columns;i++){
      if((i===0||i===p.columns)!==end)continue;
      const u=-p.width/2+i*p.pitch+(end?(i?-1:1)*w/2:0);
      xs.push({id:'kerf-x-'+i,at:[u,0,-p.base]});
      for(let j=0;j<p.columns;j++)ys.push({id:'kerf-y-'+i+'-'+j,at:[gridSites[j].center[0],u,-p.base]});
    }
    const k=end?'edge':'inner';
    add('glass-x-'+k,'Glass divider X '+k,'glass',rectangular(w,p.width,p.base+p.glassRelief),xs);
    add('glass-y-'+k,'Glass divider Y '+k,'glass',rectangular(tile,w,p.base+p.glassRelief),ys);
  }
  let padZ=-p.base;
  for(const [i,d] of p.padStack.entries()){
    padZ-=d;
    const id=['ohmic','barrier','bond'][i];
    add(id,['Ohmic platinum','TiW barrier','Platinum bond pad'][i],i===1?'TiW':'Pt',rectangular(p.pad,p.pad,d),repeated(id,padZ));
  }
  const lower=p.profile.filter(q=>q[0]<=p.metalStart);
  const metal=p.profile.filter(q=>q[0]>=p.metalStart);
  const core=inset(metal,p.Ti+p.Pt),ti=inset(metal,p.Pt);
  const silicon=lower.slice(0,-1).concat([[p.metalStart-1,lower.at(-1)[1]]],core);
  add('core','Etched silicon','Si',revolved([silicon,[[0,0],silicon[0]]],p));
  add('adhesion','Titanium adhesion film','Ti',revolved(lamina(ti,core),p));
  const tip=tipProfile(p,exposure),buried=metal.filter(q=>q[0]<edge).concat([tip[0]]);
  add('buried','Buried platinum','Pt',revolved(lamina(buried,inset(buried,p.Pt)),p));
  const inner=lower.slice(0,-1).concat([[p.metalStart-1,lower.at(-1)[1]],core[0],buried[0]],buried.slice(1));
  const coat=lower.slice(0,-1).concat(buried).map(([z,r])=>[z,r+p.coating]);
  add('sheath','Parylene C sleeve','Parylene',revolved(lamina(coat,inner),p));
  const contact=revolved(lamina(tip,inset(tip,p.Pt)),p);
  add('contact','Exposed platinum','Pt',contact);
  const {wet,projected}=measure(contact);
  p.nominalWetUm2=measure(cap(p,nominal)).wet;
  const sites=gridSites.map(a=>({...a,part:'contact',instance:'contact-'+a.id,terminal:'T-'+a.id,face:'top',
    mask:{part:'contact',indexStart:0,indexCount:contact.topEnd,minimumZUm:edge,surface:'outer Pt only'},
    areaUm2:projected,wetAreaUm2:wet,effectiveAreaUm2:null}));
  const terminals=sites.map(a=>({id:a.terminal,instance:a.instance,pad:'bond-'+a.id,role:'sense',channel:null,connected:false}));
  const field=(id,label,caption,span,pivotUm,angle,axis,na,focus=0)=>({
    id,label,caption,span,pivotUm,semTilt:angle,optTilt:angle,axis,roll:-90-axis,na,focus,
    focusRange:Math.max(25,span*.32),center:[0,0],fit:'square',follow:'site'});
  return {
    id:'BTSD-0001',title:'Utah Array · 1.5 mm',format:'bts.atlas/1',revision:'UEA-Pt.3.0-e'+exposure,
    scope:'Unwired research die · 100 needles · reconstructed Pt variant',units:'um',parameters:p,
    origin:'Grid centre on the tissue-facing Si plane',axes:['columns +X','rows +Y','apex +Z'],
    pose:{translation:[0,0,0],rotation:[0,0,0]},dimensions:{width:p.width,length:p.width,thickness:p.base},
    materials:[
      material('Si','Silicon',[.245,.284,.338],.34,.43,0,91,'F',p.EPa),
      material('glass','Isolation glass',[.44,.49,.49],.08,.24,.25,151,'W'),
      material('Pt','Platinum',[.79,.78,.72],.76,.24,0,150,'M'),
      material('Ti','Titanium',[.41,.43,.47],.65,.33,0,128,'M'),
      material('TiW','Titanium tungsten',[.31,.33,.4],.62,.37,0,130,'W'),
      material('Parylene','Parylene C on silicon',[.283,.336,.393],.075,.41,.24,98,'M')],
    parts,openings:[],sites,terminals,eyepiece:false,initial:0,limits:[5,24000],
    detailPart:'contact',detailGroup:['island','ohmic','barrier','bond','core','adhesion','buried','sheath','contact'],
    lod:{detailBelowUm:180,coarseBelowPx:5,policy:'16 sectors during motion, 48 settled, 96 detail GLB'},
    circuit:{kind:'passive',maxChannels:0,conditions:'All terminals float. Site analysis uses a virtual bath probe.',references:[],returns:[],impedanceOhm:null,routing:null},
    fields:[
      field('corner','Corner','Oblique',2210,-620,54,34,.18,355),
      {...field('row','Three shafts','400 µm',1190,-320,64,86,.22,132),shift:-400},
      field('edge','Mask edge','Parylene',126,-exposure+8,69,67,.48,14),
      field('tip','Apex','Platinum',54,-14,68,58,.75,6),
      field('root','Fillet','Silicon',425,-1430,70,57,.3,64),
      {...field('full','Array','10 × 10',5950,650,63,53,.15),follow:undefined}
    ],provenance:structuredClone(sources)
  };
}
export function readout(spec,i){
  const a=spec.sites[i],p=spec.parameters,calc=phase=>response(a.wetAreaUm2,p.nominalWetUm2,p,phase),z=calc(-75),b=beam(p);
  const k=n=>(n/1000).toFixed(1)+' kΩ';
  return {heading:'Platinum · '+a.id,subtitle:a.center.join(', ')+' µm  /  '+a.terminal+'  /  '+(recordingChannel(spec,i)??'unwired')+' · 0 recording channels',
   rows:[['Mask height',a.mask.minimumZUm+' µm'],['Projected area',a.areaUm2.toFixed(1)+' µm²'],['Wetted surface',a.wetAreaUm2.toFixed(1)+' µm²'],
    ['Effective area','Unknown'],['1 kHz · tip to bath',k(z.magnitudeOhm)+' / '+z.phaseDeg.toFixed(1)+'°'],
    ['Interface · real, imaginary',k(z.interfaceReOhm)+', '+k(z.interfaceImOhm)],['Access + conductor',k(z.accessOhm)+' + '+k(z.conductorOhm)],
    ['Interface phase −90° to 0°',[calc(-90),calc(0)].map(q=>q.magnitudeOhm/1000).sort((x,y)=>x-y).map(x=>x.toFixed(1)).join('–')+' kΩ'],
    ['Stiffness X / Y',b.kxNperM.toFixed(2)+' / '+b.kyNperM.toFixed(2)+' N/m'],
    ['Deflection at 1 µN',b.dxNm.toFixed(1)+' nm']],
   limits:'Trial copy. A remote PBS reference and −75° interface phase are assumed. Magnitude is anchored at 492 kΩ for 50 µm. The silicon beam is clamped at the die and loaded 10 µm from the apex. Applying updates this session and its downloads.'};
}
