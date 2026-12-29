// Two adjoining perforated regions. Changing this file requires no renderer edits.
export function coupon(){
  const material=(id,rgb,yieldSE,metal)=>({id,name:id,optical:{rgb,roughness:.42,metal,transmission:0,profile:'plain'},
    sem:{yield:yieldSE},electrical:{conductivitySm:null},mechanics:{youngPa:null},evidence:'fixture'});
  const sleeve=(id,x,y,width,height,radius)=>({
    id,name:id,shape:{type:'aperture',radius,width,length:height,height:8},
    faces:{all:'ceramic'},layers:['ceramic'],exposed:['top','bottom','wall'],instances:[{id,at:[x,y,-8]}]
  });
  const well=sleeve('well',14,0,40,40,11);
  const bore=sleeve('bore',-20,0,28,40,8);
  const field=(id,label,caption,center,span,semTilt,focus=0)=>({id,label,caption,center,span,semTilt,optTilt:semTilt,axis:0,na:.74,roll:12,focus,fit:'square'});
  return {
    format:'bts.atlas/1',id:'TEST-01',revision:'asymmetric.1',title:'Test coupon',scope:'Synthetic fixture · open bore and blind well',
    origin:'Top plane near the join',axes:['right','up','outward'],units:'um',pose:{translation:[0,0,0],rotation:[0,0,0]},
    dimensions:{width:68,length:40,thickness:8},limits:[1,160],initial:0,
    materials:[material('ceramic',[.69,.78,.82],89,.12),material('gold',[.85,.48,.12],179,.84),material('carbon',[.06,.07,.08],62,.13)],
    parts:[well,bore,
      {id:'floor',name:'Recessed conductor',shape:{type:'cylinder',radius:11,height:3},faces:{all:'gold'},layers:['gold'],exposed:['top','bottom'],instances:[{id:'disk',at:[14,0,-8]}]},
      {id:'fiber',name:'Fiducial fiber',shape:{type:'cylinder',radius:1.5,height:18},faces:{all:'carbon'},layers:['carbon'],exposed:['top','bottom','wall'],instances:[{id:'fiber',at:[-30,14,1.5],rotation:[0,90,0]}]}],
    openings:[{part:'bore',through:true},{part:'well',through:false,floor:'floor'}],
    sites:[{id:'A',index:0,part:'floor',instance:'disk',terminal:'W',face:'top',center:[14,0,-5],areaUm2:Math.PI*121,wetAreaUm2:null}],
    terminals:[{id:'W',instance:'disk',role:'sense',channel:null}],
    circuit:{kind:'passive',maxChannels:1,references:[],returns:[],routing:null,impedanceOhm:null,conditions:'Floating test conductor. No voltage measurement assigned.'},
    lod:{detailBelowUm:38,coarseBelowPx:10},detailPart:'floor',
    fields:[field('full','Whole','68 µm',[0,0],82,24),field('hole','Bore','16 µm',[-20,0],28,42),
      {...field('contact','Floor','−5 µm',[14,0],33,0,-5),follow:'site'},
      field('rim','Rim','Insulator',[3,0],18,51),field('fiber','Fiber','Ø 3 µm',[-21,14],24,22,2)],
    provenance:[{id:'fixture',status:'synthetic',source:'Design coordinates',note:'Validation artifact. The left hole is open. The right gold disk lies 5 µm below the rim. All properties are illustrative.',uncertainty:null}]
  };
}
