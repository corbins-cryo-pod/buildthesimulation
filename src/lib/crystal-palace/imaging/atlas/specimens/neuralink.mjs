import {n1,address} from './n1-physics.mjs';
import {housing,fan,terminal,ticks} from './n1-shapes.mjs';

export function neuralink(){
  const prime='https://neuralink.com/updates/prime-study-progress-update/';
  const seo='https://lexfridman.com/elon-musk-and-neuralink-team-transcript/';
  const source=(id,status,url,note)=>({id,status,source:url,note,uncertainty:null});
  const provenance=[
    source('prime','Reported · April 2024',prime,'What we’ve built, Fig 01. 64 leads and 1,024 electrodes. The drawing gives the assembly order.'),
    source('array','Reported · 02:03:33',seo,'16 positions per lead, 200 µm pitch. Fifteen intervals give 3.0 mm along the neutral line.'),
    source('stack','Reported · 02:08:58, 02:11:42, 02:12:48',seo,'16–84 µm width. 2 µm PI / 0.4 µm Ti–Pt–Au–Pt–Ti stack / 2 µm PI through a trace. Nominal line width 2 µm. Exact routing unknown.'),
    source('sites','Reported · 02:14:57',seo,'Exposed iridium oxide. Paired triangles mark positions on the film. No pad, loop, trace layout or active area is reconstructed.'),
    source('readout','Reported · 02:03:33–02:05:00',seo,'Simultaneous recording just below 20 kS/s, 10-bit conversion, on-chip detection and Bluetooth. Exact bandwidth, gain, reference and impedance unknown.'),
    source('pose','Assumed · drawing and interview',prime,'24 × 9 mm nominal barrel. Unfurled fan, local taper, bends, margins, shell contours, internal volumes, colors and contrast are illustrative. The middle layer represents a thickness budget.'),
    source('photo','Visual check · May 2025','https://neuralink.com/updates/building-safe-implantable-devices/','Exterior comparison only. This image does not establish the recording array revision.')
  ];
  const m=(id,name,rgb,roughness,metal,transmission,y,evidence='pose')=>({id,name,
    optical:{rgb,roughness,metal,transmission,profile:'plain'},sem:{yield:y},evidence,
    electrical:{conductivitySm:null},mechanics:{youngPa:null}});
  const materials=[
    m('glass','Translucent flange',[.27,.365,.43],.31,.23,.08,150),
    m('rim','Enclosure seam',[.27,.34,.37],.32,.67,0,137),
    m('body','Shield and skirt',[.052,.068,.085],.36,.38,0,92),
    m('window','Recessed cap',[.009,.018,.026],.28,.22,0,114),
    m('trim','Pale ring',[.64,.56,.41],.32,.72,0,182),
    m('board','Electronics envelope',[.135,.23,.24],.51,.24,0,87),
    m('copper','Inductive winding volume',[.56,.29,.12],.37,.66,0,162),
    m('flex','Proximal thin film',[.73,.53,.28],.38,.25,.09,124),
    m('pi','Polyimide cover',[.96,.68,.29],.33,.08,.09,132,'stack'),
    m('base','Polyimide base',[.72,.403,.14],.37,.08,.07,112,'stack'),
    m('budget','Unresolved trace plane',[.56,.35,.135],.45,.14,0,102,'stack'),
    m('index','PI position marks · annotation',[.09,.134,.16],.33,.08,0,69,'sites')
  ];
  const parts=[],sites=[],terminals=[];
  const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  function add(id,mat,shape,instances=[{id,at:[0,0,0]}],registryPart='housing'){
    parts.push({id,name:id,instances,shape,registryPart:id==='transition'?'tab':registryPart,
      faces:{all:mat},layers:[mat],exposed:id==='cover-film'?['top']:[],annotation:mat==='index'});
  }
  housing(add);
  function group(id){return list(n1.threads,i=>({id:'T'+i+'.'+id,at:[(i-31.5)*n1.fan,n1.originY,0],detailGroup:'T'+i}))}
  for(let i=0;i<n1.threads;i++){
    add('thread-'+i,'flex',fan(i),[{id:'thread-'+i,at:[0,0,0]}],'threads');
    for(let j=0;j<n1.count;j++){
      const site=address(i,j);sites.push(site);
      terminals.push({id:site.terminal,instance:site.instance,site:site.id,role:'sense',channel:null,electricalFace:null});
    }
  }
  const h=n1.stack/2,c=n1.core/2;
  add('base-film','base',terminal(-h,-c),group('lower'),'threads');
  add('trace-plane','budget',terminal(-c,c),group('plane'),'threads');
  add('cover-film','pi',terminal(c,h,true),group('upper'),'threads');
  for(let j=0;j<n1.count;j++)add('index-'+j,'index',ticks(j*n1.pitch),
    group('tick').map((o,i)=>({...o,id:sites[i*n1.count+j].marker,marks:sites[i*n1.count+j].id})),'contacts');
  const field=(id,label,caption,span,roll,optTilt,semTilt,opts={})=>({
    id,label,caption,center:[0,21800],span,roll,axis:0,na:.56,optTilt,semTilt,
    follow:'site',pivot:true,isolate:true,...opts});
  return {id:n1.id,revision:n1.revision,format:'bts.atlas/1',title:'Neuralink N1 · 2024',
    scope:'64 × 16 PRIME · paired ticks mark locations only · illustrated pose',units:'um',
    axes:['across the fan','toward the tips','toward the lid'],origin:'Housing axis at the height of the film face at s = 1600 µm',
    pose:{translation:[0,0,0],rotation:[0,0,0]},eyepiece:false,limits:[3,105000],initial:520,
    dimensions:{width:25480,length:36300,thickness:9160},lod:{detailBelowUm:4200,coarseBelowPx:1},
    parts,materials,sites,terminals,provenance,parameters:n1,detailPart:'cover-film',
    openings:[],meshOpenings:[{part:'mount',through:true,count:4,radiusUm:n1.hole}],
    circuit:{kind:'recording',maxChannels:1024,references:[],returns:[],routing:null,impedanceOhm:null,
      impedancePhaseDeg:null,channelMap:null,referenceLocation:null,bandwidthHz:null,sampleRateHz:null,
      bits:10,amplifierNoiseVrms:null,electrodeNoiseVrms:null,conditions:'Idealized continuity only. Recording reference and routing are undisclosed.'},
    fields:[
      field('tip','Terminal','One ribbon',546,72,6,32,{fit:'ribbon'}),
      field('group','Fan','220 µm grid',1910,14,4,22,{isolate:false}),
      field('contact','Sites','Index only',452,69,5,29,{fit:'ribbon'}),
      field('edge','Edge','4.4 µm',64,12,42,69,{edge:true,na:.8}),
      field('bend','Bend','R 4.6 mm',2150,82,23,72,{fit:'ribbon'}),
      field('full','Assembly','24 mm body',46200,90,36,36,{follow:null,center:[0,5200],isolate:false,pivot:false,cz:3350,fit:'package'})
    ]};
}
