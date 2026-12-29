// All dimensions in µm. Site index follows the archived geometric ordering.
export function neuropixels(){
  const d={length:10000,width:70,thickness:24,taper:175,size:12,rows:480,
    rowPitch:20,columnPitch:16,first:200,grooves:6,spacing:1.79,
    slotWidth:.302,slotLength:9.05,relief:.24,depth:.14,radius:.44};
  const w=d.width/2;
  const src='https://1d1204a4-e092-4bd5-ab7d-6d350a74299f.filesusr.com/ugd/328966_c5e4d31e8a974962b5eb8ec975408c9f.pdf#page=2';
  const archive='https://buildthesimulation.com/models/neuropixels-engineering/';
  const contacts=Array.from({length:d.rows*2},(_,i)=>{
    const row=Math.floor(i/2);
    return {id:'S'+String(i).padStart(3,'0'),at:[((row%2)+2*(i%2)-1.5)*d.columnPitch,d.first+row*d.rowPitch,0]};
  });
  const mat=(id,name,rgb,metal,roughness,se,profile)=>({id,name,
    optical:{rgb,metal,roughness,transmission:0,profile},sem:{yield:se},
    mechanics:{youngPa:null},electrical:{conductivitySm:null},evidence:'appearance'});
  const station=contacts.map(({id,at},index)=>({id,index,part:'sites',instance:id,terminal:'T'+id,face:'top',
    center:[at[0],at[1],d.relief],areaUm2:d.size**2-(4-Math.PI)*d.radius**2,wetAreaUm2:null}));
  const field=(id,label,caption,center,span,na,roll,semTilt,optTilt,extra={})=>({
    id,label,caption,center,span,na,roll,semTilt,optTilt,axis:0,...extra
  });
  return {
    format:'bts.atlas/1',id:'BTSD-0004',revision:'BTS-NPX1-R1-micro.1',title:'Neuropixels 1.0',
    scope:'Recording shank · reconstructed relief',units:'um',origin:'Distal apex at recording face',axes:['across','toward base','outward'],
    pose:{translation:[0,0,0],rotation:[0,0,0]},dimensions:d,limits:[2.4,12000],initial:1,
    materials:[mat('nitride','Silicon nitride',[.61,.59,.58],.32,.38,109,'thinFilm'),
      mat('silicon','Silicon sidewall',[.24,.25,.26],.38,.44,67,'etched'),
      mat('oxide','Silicon dioxide',[.52,.51,.50],.24,.37,132,'dielectric'),
      mat('tin','Porous titanium nitride',[.33,.31,.28],.62,.61,170,'porous')],
    parts:[
      {id:'shank',name:'Recording shank',shape:{type:'prism',xy:[[0,0],[w,d.taper],[w,d.length],[-w,d.length],[-w,d.taper]],height:d.thickness},
       faces:{top:'nitride',wall:'silicon',bottom:'oxide'},instances:[{id:'body',at:[0,0,-d.thickness]}],layers:['oxide','silicon','nitride'],
       surface:{type:'film',edge:w,taper:d.taper,limit:d.length,row:d.rowPitch,col:d.columnPitch,first:d.first,rows:d.rows},exposed:['top','wall','bottom']},
      {id:'reference',name:'Tip reference',shape:{type:'prism',xy:[[0,27],[27,169],[-27,169]],height:.18},faces:{all:'tin'},instances:[{id:'tip-ref',at:[0,0,0]}],layers:['tin'],surface:{type:'banded'},exposed:['top','wall']},
      {id:'margins',name:'Passivation margin',shape:{type:'prism',xy:[[-.3,0],[.3,0],[.3,9740],[-.3,9740]],height:.03},faces:{all:'oxide'},instances:[{id:'L',at:[-32,180,0]},{id:'R',at:[32,180,0]}],layers:['oxide'],exposed:['top','wall']},
      {id:'sites',name:'TiN contact',shape:{type:'grooved',...d},faces:{all:'tin'},layers:['tin'],instances:contacts,exposed:['top','wall']}
    ],
    openings:[],sites:station,
    terminals:[...station.map(s=>({id:s.terminal,instance:s.instance,role:'sense',channel:null})),{id:'REF',instance:'tip-ref',role:'reference',channel:null}],
    circuit:{maxChannels:384,kind:'recording',references:['REF'],returns:[],routing:null,
      impedanceOhm:null,conditions:'Channel assignments and electrochemical test conditions unavailable. Index is spatial only.'},
    lod:{detailBelowUm:26,coarseBelowPx:9},detailPart:'sites',
    fields:[field('tip','Tip','175 µm',[-3,136],384,.28,50,39,2,{fit:'diagonal',axis:33}),
      field('array','Array','960 sites',[0,247],94,.60,27,29,2,{fit:'strip',follow:'row',range:[247,9720]}),
      field('contact','Contact','12 µm',[0,0],16.6,.86,13,4,0,{fit:'square',follow:'site'}),
      field('grain','Grain','Porous TiN',[0,0],4.6,.93,20,14,0,{fit:'grain',follow:'site',shift:1.87}),
      field('wall','Sidewall','24 µm',[-43,214],48,.34,43,54,54,{fit:'wall',follow:'row',range:[208,9774],dy:6}),
      field('full','Full','10 mm',[0,5000],10900,.2,90,25,0,{fit:'long'})],
    provenance:[
      {id:'dimensions',status:'reported',source:src,note:'imec pp. 2–3. Production section, taper, stagger, site count, pitch and nominal side. No manufacturing tolerances supplied.',uncertainty:null},
      {id:'origin',status:'reconstructed',source:archive+'specification.json',note:'BTS-NPX1-R1. First row, reference triangle, margins and site order. This model uses the face as z = 0. Add 12 µm for the archive mid-plane origin.',uncertainty:null},
      {id:'appearance',status:'illustrative',source:src,note:'Six grooves interpreted from Fig. 2. Depth, grain, banding, colors, edge rounding and relief are estimates. The archived mesh has five grooves.',uncertainty:null},
      {id:'light',status:'illustrative',source:'https://www.protocols.io/view/painting-neuropixels-probes-and-other-silicon-prob-wxqffmw.pdf#page=3',note:'Liu, Janelia (2019), p. 3. Optical contrast only. Hardware revision uncertain.',uncertainty:null}
    ],assembly:archive+'neuropixels-3d-viewer.html'
  };
}
