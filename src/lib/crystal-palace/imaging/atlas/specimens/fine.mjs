import {D,half,outside,source,figure,locations,posed,movePoint} from './fine-data.mjs';
import {shell,couponWall,lathe,cable} from './fine-solids.mjs';
function material(id,name,rgb,metal,roughness,transmission,yieldSE){
 return {id,name,evidence:'design',optical:{rgb,metal,roughness,transmission,gltfTransmission:transmission,profile:'plain'},
  sem:{yield:yieldSE},mechanics:{youngPa:null},electrical:{conductivitySm:null}};
}
const materials=[
 material('silicone','Moulded silicone',[.68,.775,.81],.015,.49,.32,98),
 material('ptir','Platinum–iridium',[.91,.848,.72],.79,.32,0,178),
 material('steel','Stranded stainless steel · equivalent core',[.44,.49,.53],.76,.38,0,142),
 material('teflon','Teflon insulation',[.82,.82,.73],0,.39,.38,118),
 material('tube','Elastomer jacket',[.51,.66,.70],0,.43,.53,108)];
const evidence=[
 {id:'design',source,status:'Reported · §§2.2–2.3',uncertainty:null,note:'Schiefer et al. (2013). Eight independent Pt/Ir contacts and two groups of four insulated steel leads. The chosen opening measures 10 × 1.5 mm over a 7 mm depth. Each recessed window is 0.5 mm wide.'},
 {id:'photo',source:figure,status:'Estimated · Fig. 1',uncertainty:null,note:'The visible diamond pads alternate along the nerve. Their axial offsets, hidden row, wall, corner radii, snap fit, recess depth and cable dimensions are estimates. The two tails end at model cuts.'},
 {id:'poses',source:figure,status:'Illustrative opening',uncertainty:null,note:'The jaws rotate 13° each for the pair and open views. One aperture removes the opposing jaw for inspection. The field calculation always uses the closed cuff.'},
 {id:'limits',source,status:'Unknown',uncertainty:null,note:'No calibrated surface finish, lead resistance, SEM yield, impedance spectrum or loaded deformation for this specimen. Illustrative contrast. The 2016 PEEK frame is a separate device.'}
];
export function fine(deg=0,isolated=0){
 const original=locations(),sites=original.map(a=>posed(a,deg));
 const parts=[],openings=[];
 function add(id,name,shape,mat,instances,group='body',exposed=[]){
   parts.push({id,name,shape,faces:{all:mat},layers:[mat],exposed,group,instances});
 }
 const instance=(id,side,at=[0,0,0],rotation=[0,0,0])=>({id,side,at,rotation});
 const pos=(s,depth)=>movePoint([s.center[0],s.side*(half+D.recess+depth),s.center[2]],s.side,deg);
 const active=original.filter(a=>!isolated||isolated===a.side);
 add('floors','Exposed floor',{type:'cylinder',radius:D.diameter/2,height:D.foil},'ptir',
   active.map(s=>instance(s.instance,s.side,pos(s,D.foil),[s.side*90,0,s.side*deg])),'contacts',['top']);
 const diamond=D.diamond/Math.SQRT2;
 add('lands','Buried Pt/Ir lands',{type:'prism',height:D.back,xy:[[diamond,0],[0,diamond],[-diamond,0],[0,-diamond]]},'ptir',
   active.map(s=>instance('land-'+s.key,s.side,pos(s,D.foil+D.back),[s.side*90,0,s.side*deg])),'lands');
 for(const side of [1,-1]){
   if(isolated&&isolated!==side)continue;
   const tag=side>0?'U':'L',row=original.filter(a=>a.side===side);
   const single=(id,name,shape,mat,group='body',p=[0,0,0],rot=[0,0,0])=>add(id+tag,name,shape,mat,[instance(id+tag,side,p,rot)],group);
   single('jaw-','Moulded wall '+tag,shell(row,side,deg),'silicone');
   if(side>0)single('stud-','Integral snap',lathe([[475,0],[D.shaft,75],[D.shaft,1520],[680,1600],[D.head,1680],[D.head,1930],[680,2050],[550,D.tip]]),'silicone','snap',movePoint([D.snapX,0,0],1,deg),[90,0,deg]);
   const c=cable(side,deg,row);
   single('boot-','Integral strain relief',c.relief,'silicone','relief');
   single('jacket-','Four-wire tube',c.tube,'tube','relief');
   for(const wire of c.wires){
     for(const [id,name,shape,mat,group] of [['wire-','Core',wire.metal,'steel','leads'],['coat-','Insulation',wire.coat,'teflon','insulation']]){
       const key=id+wire.id;add(key,name+' '+wire.id,shape,mat,[instance(key,side)],group);
     }
   }
 }
 const field=(id,label,caption,span,tilt,axis,center,na,focus,opts={})=>({id,label,caption,center,span,na,roll:0,axis,semTilt:tilt,optTilt:tilt,focus,...opts});
 return {format:'bts.atlas/1',id:D.id,revision:D.revision,title:'FINE · 2013',units:'um',parameters:D,
   axes:['+X to snap','+Y to upper wall','+Z along nerve'],origin:'Unloaded lumen midpoint',
   scope:'Schiefer 2013 · eight-contact cuff with cropped leads',pose:{translation:[0,0,0],rotation:[0,0,0]},
   dimensions:{width:D.right-D.left,length:D.depth,thickness:outside*2},limits:[120,47000],
   lod:{detailBelowUm:2000,coarseBelowPx:2},materials,parts,openings,detailPart:'floors',provenance:evidence,
   wells:sites.map(s=>({id:'well-'+s.key,part:'jaw-'+s.key[0],floor:s.instance,depthUm:D.recess,diameterUm:D.diameter})),
   sites,terminals:sites.map(s=>({id:s.terminal,instance:s.instance,lead:s.lead,channel:null,role:'drive'})),
   circuit:{kind:'stimulation',maxChannels:1,conditions:'One selected bench drive. Optional opposing sink or grounded end planes. The study used a remote needle.',references:[],returns:[],impedanceOhm:null,routing:null},
   initial:2,openingDeg:deg,isolated,
   fields:[
    field('end','Closed end','Through the lip',17300,17,90,[-250,400],.055,1620,{roll:-7,rangeUm:3300}),
    field('pair','Interior pair','Opened · 26°',7400,62,180,[-50,0],.05,3900,{open:true,roll:0,rangeUm:4700}),
    field('wall','Opposed wall','Through the gap',3310,26,90,[1500,1480],.065,1780,{roll:0,rangeUm:2300}),
    field('contact','One aperture','Section · one jaw',1240,67,90,[0,0],.18,0,{follow:'site',section:true,rangeUm:280}),
    field('open','Open cuff','Illustrative pose',21400,44,180,[-2150,0],.05,1200,{open:true,roll:8,rangeUm:8000}),
    field('full','Assembly','Closed · leads',22600,24,-66,[-1700,0],.06,2800,{roll:-8,rangeUm:4500})
   ]};
}
export function fineDetail(spec,chosen){
 const s=spec.sites[chosen],parts=spec.parts.slice(0,2).map(p=>({...p,instances:p.instances.filter(a=>a.id.endsWith(s.key))}));
 parts.push({id:'section',name:'Silicone section · cut sides',shape:couponWall(),faces:{all:'silicone'},layers:['silicone'],exposed:[],
   instances:[{at:s.center,id:'well-'+s.key,rotation:[90*s.side,0,0]}]});
 return {...spec,parts,detailOrigin:s.center};
}
const views=new WeakMap();
export function fineView(base,field,index){
 if(!views.has(base))views.set(base,{});
 const cache=views.get(base),f=base.fields.find(o=>o.id===field);
 if(f?.open)return cache.open??=fine(D.opening);
 if(f?.section){
   const side=base.sites[index].side;
   return cache[side]??={...base,hiddenSide:-side};
 }
 return base;
}
export function finePreset(spec,f,index,aspect,eye){
 const site=spec.sites[index],tilt=f.optTilt,axis=f.section?site.side*90:f.axis;
 const [x,y,z]=f.section?site.center:[...f.center,0],a=tilt*Math.PI/180,m=axis*Math.PI/180;
 const span=f.span*Math.max(1,aspect*(f.section?.83:f.open?.6:f.id==='end'?.46:.56))*(eye?Math.max(1.16,aspect):1);
 return {span,cx:x+z*Math.tan(a)*Math.cos(m),cy:y+z*Math.tan(a)*Math.sin(m),axis,na:f.na,roll:f.roll,tilt,
  focus:f.section?z/Math.cos(a):f.focus,anchorZ:z,rangeUm:f.rangeUm,gain:1,detector:1,eye};
}
export function fineReadout(spec,index){
 const s=spec.sites[index];return s.id+' · '+s.key+' / '+s.terminal;
}
