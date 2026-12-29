// Connexus CM, circular package. Distances in µm. All geometry is in the
// face frame including the illustrative flexible lead. No ASIC artwork.
const paper='https://www.biorxiv.org/content/10.1101/2025.09.30.679683v1.full.pdf';
const product='https://paradromics.com/connexus/';
const photo='https://paradromics.com/blog/neurotech-that-lasts/';
const sfn='https://paradromics.com/blog/paradromics-sfn-part-2/';
export const cmDimensions=Object.freeze({
  diameter:10000,arrayDiameter:7000,pitch:300,sites:421,insertion:1500,
  length:1500,wireDiameter:40,maskR2:130,
  bodyDepth:2300,faceRadius:3900,shelf:-240,rimRadius:4670,
  jacket:2,tipSpan:100,rootFlare:4,leadEndX:10000,leadRadius:360
});
export function cmSites(){
  const d=cmDimensions,sites=[],n=Math.floor(Math.sqrt(d.maskR2));
  for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
    if(i*i+j*j>d.maskR2)continue;
    const index=sites.length,x=i*d.pitch,y=j*d.pitch;
    sites.push({index,id:'site-'+index,instance:'end-'+index,part:'end',terminal:'T'+index,
      face:'top',rootUm:[x,y,0],center:[x,y,d.length],latticeIndex:[i,j],
      positionMeaning:'apex, reconstructed mask',areaUm2:null,wetAreaUm2:null,effectiveAreaUm2:null});
  }
  return sites;
}
// Revolve the meridian from the axis out across the bottom, then upward.
// Duplicate normal seams only, no cap across an annulus. A star marks a
// crease at a profile station. The terminal mask excludes the basal join.
function lathe(profile,n=192,contact=false){
  const xyz=[],front=[],back=[];
  function ring([r,h]){
    const base=xyz.length/3;
    for(let k=0;k<(r?n:1);k++){
      const a=2*Math.PI*k/n;xyz.push(r*Math.cos(a),r*Math.sin(a),h);
    }
    return k=>base+(r?k%n:0);
  }
  let a=ring(profile[0]);
  for(let j=1;j<profile.length;j++){
    const p=profile[j-1],q=profile[j],b=ring(q),tri=contact&&j===1?back:front;
    for(let k=0;k<n;k++){
      if(p[0])tri.push(a(k),a(k+1),b(k+1));
      if(q[0])tri.push(a(k),b(k+1),b(k));
    }
    a=q[2]&&j<profile.length-1?ring(q):b;
  }
  return {type:'mesh',xyz,indices:front.concat(back),topEnd:front.length,wallEnd:front.length};
}
// Elliptical, tapered lead relief. Fit the first ring to the same faceted
// wall as the case. Sweep the free tail with a slight downward bend.
function lead(d){
  const xyz=[],indices=[],R=d.diameter/2,r=d.leadRadius;
  // Include each shared case meridian so no chord crosses a case edge.
  const uHalf=Array.from({length:33},(_,i)=>i*Math.PI/32);
  for(let i=1;i<=6;i++){
    const u=Math.acos(R*Math.sin(i*2*Math.PI/192)/1050);
    uHalf.push(u,Math.PI-u);
  }
  uHalf.sort((a,b)=>a-b);
  const angles=uHalf.concat(uHalf.slice(1,-1).reverse().map(u=>2*Math.PI-u)),n=angles.length;
  const stations=[[0,1050,470],[150,1040,474],[530,970,464],[980,840,444],[1320,650,420],[1540,470,390],[1690,385,368],[1850,r,r]];
  for(let i=1;i<=24;i++)stations.push([1850+(d.leadEndX-R-1850)*i/24,r,r]);
  function wall(y){
    const dt=2*Math.PI/192,k=Math.floor(Math.asin(y/R)/dt);
    return (R*Math.cos(dt/2)-y*Math.sin((k+.5)*dt))/Math.cos((k+.5)*dt);
  }
  for(const [x,w,h] of stations){
    const t=Math.max(0,(x-1850)/(d.leadEndX-R-1850));
    for(let k=0;k<n;k++){
      const u=angles[k],y=w*Math.cos(u);
      xyz.push(x?R+x:wall(y),y-760*t*t,-1480-120*t*t+h*Math.sin(u));
    }
  }
  for(let i=0;i<stations.length-1;i++)for(let k=0;k<n;k++){
    const a=i*n+k,b=i*n+(k+1)%n;indices.push(a,b,b+n,a,b+n,a+n);
  }
  // Concave mating face uses transverse strips to avoid cutting into case.
  // A crease at each cap prevents face normals from bleeding onto the lead.
  const start=xyz.length/3;
  xyz.push(...xyz.slice(0,n*3));
  for(let j=0;j<n/2;j++){
    const a=j,b=j+1,c=(n-j-1)%n,e=(n-j)%n;
    if(a!==e)indices.push(start+a,start+e,start+c);
    if(b!==c)indices.push(start+a,start+c,start+b);
  }
  const last=xyz.length/3;
  xyz.push(...xyz.slice(3*(stations.length-1)*n,3*stations.length*n));
  for(let k=1;k<n-1;k++)indices.push(last,last+k,last+k+1);
  return {type:'mesh',xyz,indices};
}
export function connexus(){
  const d=cmDimensions,sites=cmSites(),R=d.diameter/2,H=d.bodyDepth,F=d.faceRadius,
    S=d.shelf,B=d.rimRadius,L=d.length,A=d.wireDiameter/2,C=A-d.jacket,T=L-d.tipSpan;
  const parts=[];
  function part(id,name,material,shape,registryPart,repeated=false,z=0){
    const instances=repeated?sites.map(({index,center:[x,y]})=>({id:id+'-'+index,at:[x,y,z],siteIndex:index})):[{id:id+'-0',at:[0,0,0]}];
    parts.push({id,name,layers:[material],faces:{all:material},shape,instances,registryPart,exposed:id==='end'?['top']:[]});
  }
  part('case','Case · radiused back and shoulder','titanium',lathe([
    [0,-H],[R-240,-H],[R-156,-H+15],[R-87,-H+55],[R-35,-H+113],[R-8,-H+180],[R,-H+242],
    [R,-335],[R-9,-271],[R-35,-208],[R-83,-159],[R-145,-125],[R-214,-113,1],[R-264,-113,1],
    [R-269,-165,1],[R-284,-165,1],[R-289,-113,1],[B,-113,1],[B,S,1],[0,S]
  ]),'housing');
  part('deck','Dark support · face datum','ceramic',lathe([
    [0,S],[F,S,1],[F,-22],[F-5,-9],[F-17,0],[0,0]
  ]),'face');
  part('band','Perimeter · curved seal envelope','band',lathe([
    [F,S],[B,S,1],[B,-92],[B-16,-60],[B-52,-35],[B-102,-26],[B-150,-25,1],
    [B-169,-43,1],[B-202,-43,1],[B-220,-25,1],[F+222,-25],[F+162,-20],[F+107,-3],[F+65,9],
    [F+36,10],[F+10,-1],[F,-22],[F,S]
  ]),'face');
  part('flex','Integrated lead · illustrative crop','flex',lead(d),'lead');
  part('core','Pt–Ir core','core',lathe([[0,0],[C,0,1],[C,T,1],[0,T]],48),'wires',true);
  part('coat','Parylene C · root and insulation edge','coat',lathe([
    [C,0],[A+d.rootFlare,0,1],[A+2.2,.65],[A+.9,1.8],[A+.22,3.4],[A,6],
    [A,T-1],[A-.18,T-.42],[A-.62,T],[C,T,1],[C,0]
  ],48),'wires',true);
  part('end','Deinsulated Pt–Ir · assumed contour','end',lathe([
    [0,0],[C,0,1],[C,.06*d.tipSpan],[C*.93,.21*d.tipSpan],[C*.77,.43*d.tipSpan],
    [C*.42,.76*d.tipSpan],[C*.18,.95*d.tipSpan],[C*.11,.989*d.tipSpan],[C*.065,.998*d.tipSpan],[0,d.tipSpan]
  ],48,true),'contacts',true,T);
  // The image detector takes display tones. glTF consumes linear reflectance.
  // Keep independent illustrative PBR colors instead of treating sRGB as linear.
  const linear={titanium:[.47,.50,.53],ceramic:[.028,.035,.042],band:[.72,.394,.151],
    flex:[.53,.386,.187],core:[.23,.245,.27],coat:[.086,.104,.132],end:[.58,.60,.62]};
  // Normalize trig roundoff across browser and Node engines at 0.0001 nm.
  for(const p of parts)p.shape.xyz=p.shape.xyz.map(x=>Math.round(x*1e7)/1e7);
  function material(id,name,rgb,metal,roughness,transmission,y,evidence='hardware'){
    return {id,name,evidence,optical:{rgb,linearRGB:linear[id],metal,roughness,transmission,profile:'plain'},sem:{yield:y},
      electrical:{conductivitySm:null},mechanics:{youngPa:null}};
  }
  const materials=[
    material('titanium','Titanium alloy · case',[.61,.64,.67],.84,.245,0,147),
    material('ceramic','Metal–ceramic support · dark finish',[.18,.19,.215],.16,.59,0,69),
    material('band','Warm perimeter · unspecified finish',[.86,.55,.29],.72,.33,0,146,'photo'),
    material('flex','Lead envelope · optical proxy',[.73,.62,.40],.16,.35,.16,110,'photo'),
    material('core','Pt–Ir · conductor',[.49,.5,.55],.75,.36,0,156),
    material('coat','Parylene C · sheath',[.405,.43,.48],.12,.38,.20,94),
    material('end','Pt–Ir · deinsulated end',[.76,.77,.79],.8,.26,0,160)
  ];
  const terminals=sites.map(t=>({id:t.terminal,site:t.id,instance:t.instance,role:'sense',channel:null,face:t.face}));
  terminals.push({id:'CASE',instance:'case-0',role:'reference',channel:null,extent:null});
  const circuit={kind:'recording',maxChannels:421,physicalWires:421,documentedInputs:421,usableCount:null,
    acquiredInSONIC:421,simultaneousAperture:null,sfnAnalysis:420,leadWires:8,references:['CASE'],returns:[],
    routing:null,impedanceOhm:null,phaseDeg:null,sampleRateHz:5200,analogBandHz:[10,2200],electrodeNoiseVrms:null,
    amplifierNoiseVrms:null,conditions:'Ovine SONIC recording, case reference, then digital spike filtering and common average. The bench samples ideal point voltages before filtering.'};
  const field=(id,label,caption,span,tilt,na,pivot,extra={})=>({id,label,caption,center:[0,0],span,
    pivot,semTilt:tilt,optTilt:tilt,axis:75,roll:15,na,fit:'square',...extra});
  const fields=[
    field('edge','Edge','Tip focus',2330,71,.15,[0,0,-775],{follow:'site'}),
    field('array','Array','300 µm',1700,7,.16,[0,0,L],{focusOffset:[0,0,0]}),
    field('pair','Pair','Two tips',565,54,.22,[150,0,-106],{follow:'site'}),
    field('tip','End','Pt–Ir',153,68,.32,[0,0,-49],{follow:'site'}),
    field('root','Root','Face',192,58,.24,[0,0,-L+29],{follow:'site',focusOffset:[0,-22,-29]}),
    field('full','Module','10 mm',13800,57,.15,[1550,0,-340],{axis:90,roll:0,focusOffset:[0,0,340]})
  ];
  const provenance=[
    ['hardware','Reported · SONIC §6.7',paper+'#page=13','10 mm case, 7 mm array, 421 Pt–Ir electrodes, 40 µm diameter, 1.5 mm length and 300 µm pitch. Parylene C, bare tips, sealed titanium alloy, metal–ceramic support and eight-wire lead.'],
    ['acquisition','Reported · SONIC §6.3',paper+'#page=11','All 421 potentials were measured against the case. The study used an approximately 10–2,200 Hz analog passband and 5.2 kHz sampling.'],
    ['depth','Reported · product overview',product,'The 1.5 mm insertion depth is separate from free bending length.'],
    ['drop','Reported · SfN Fig. 3',sfn,'The electrode-dropping analysis ends at 420. Individual usable channels and sampling skew are unspecified.'],
    ['photo','Approximate · manufacturer photograph',photo,'Circular silhouette, dark support, warm perimeter and lead emergence. Colors, reflectance, transmission and detector yields are illustrative.'],
    ['shape','Assumed · exterior study',photo,'The square grid crop, 2.30 mm body, edge profiles, lead crop, 2 µm radial jacket within a 40 µm envelope and final 100 µm tip contour are reconstructions. No exposed area was measured.'],
    ['legacy','Earlier revision · slide 71','https://www.bis.gov/media/documents/brain-computer-interface-export-controls-bci-day-1-.pdf#page=71','The 9 mm presentation drawing and sub-40 µm description concern a different package.']
  ].map(([id,status,source,note])=>({id,status,source,note,uncertainty:null}));
  return {format:'bts.atlas/1',id:'BTSD-IMBCI-0010',revision:'CM421.r3',title:'Connexus · 421',
    scope:'Circular module with cropped lead • reconstructed mask',units:'um',origin:'Centre of tissue-facing support at z = 0',
    axes:['lead exit','row','insertion'],pose:{rotation:[0,0,0],translation:[0,0,0]},
    dimensions:{...d,width:R+d.leadEndX,length:d.length,thickness:H+d.length,footprintY:d.diameter},
    limits:[5,52000],lod:{detailBelowUm:350,coarseBelowPx:1,fixedProfiles:true},materials,parts,sites,terminals,circuit,
    fields,openings:[],initial:0,detailPart:'end',detailParts:['core','coat','end'],provenance};
}
