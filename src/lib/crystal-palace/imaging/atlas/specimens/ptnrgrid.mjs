// BTSD-ACAD-0051. Native µm. Flat reconstruction, recording face up.
// r0-c0 at lower left. The board is not part of the recording boundary.
export const gridId='BTSD-ACAD-0051';
export const paper='https://iebl.ucsd.edu/sites/default/files/iebl/2022-05/Human%20Brain%20Mapping%20with%20Multi%20Thousand%20Channels_0.pdf';
export const dim={n:32,pitch:1000,diameter:30,depth:2,perfusion:500,lower:3.5,upper:3.1,
  cr:.01,au:.25,line:4,gap:6,pad:36,landingRadius:16.65,tail:100000,fan:12000,board:150000,boardWidth:34000,
  boardHeight:1200,epoxy:40,landHeight:12,landRadius:258,landPitch:800,grain:.078};
const seq=n=>Array.from({length:n},(_,i)=>i);
const rectangle=(x,y,X,Y)=>[[x,y],[X,y],[X,Y],[x,Y]];
const box=(x,y,X,Y,height)=>({type:'prism',xy:rectangle(x,y,X,Y),height});
const disk=(radius,height,segments=96)=>({type:'cylinder',radius,height,segments});
function block(id,name,mat,shape,instances,registryPart='body'){
  return {id,name,shape,instances,faces:{all:mat},layers:[mat],exposed:[],registryPart};
}
function one(id,name,mat,g,x,y,z,group){
  return block(id,name,mat,g,[{id,at:[x,y,z]}],group);
}
// Closed, faceted solids. Separate wall and cap normals prevent specular bleed.
// Each polygon is convex and CCW. Adjoining cells share only boundary planes.
function extrude(polys,h){
  const xyz=[],indices=[];
  function face(points){
    const k=xyz.length/3;
    points.forEach(p=>xyz.push(...p));
    for(let i=2;i<points.length;i++)indices.push(k,k+i-1,k+i);
  }
  for(const p of polys){
    face(p.map(q=>[...q,h]));face(p.map(q=>[...q,0]).reverse());
    for(let i=0;i<p.length;i++){
      const a=p[i],b=p[(i+1)%p.length];
      face([[...a,0],[...b,0],[...b,h],[...a,h]]);
    }
  }
  return {type:'mesh',xyz,indices};
}
export function positions(d=dim){
  return seq(d.n*d.n).map(index=>{
    const r=Math.floor(index/d.n),c=index%d.n,id='r'+r+'-c'+c;
    return {id,index,r,c,part:'pt',instance:'bed-'+id,terminal:'T-'+id,face:'top',
      center:[(c-15.5)*d.pitch,(r-15.5)*d.pitch,-d.depth],areaUm2:Math.PI*(d.diameter/2)**2,
      wetAreaUm2:null,effectiveAreaUm2:null};
  });
}
export function route(site,d=dim){
  const [x,y]=site.center,step=d.line+d.gap;
  const lane=40+(31-site.c)*step,exit=y+lane,tail=(site.r*32+31-site.c-511.5)*step;
  return {lane,exit,tail,lengthUm:lane+16000-x+Math.hypot(d.fan,tail-exit)+d.tail-d.fan,
    endUm:[16000+d.tail,tail],lead:'L-'+site.id};
}
export function ptnrgrid(changes={}){
  const d={...dim,...changes},sites=positions(d),rows=seq(32),parts=[],terminals=[];
  if(!(d.depth>=0&&d.depth<d.upper))throw RangeError('Bed outside upper film');
  const metal=2*(d.au+d.cr),M=-d.upper-metal,B=M-d.lower,A=d.pad/2,H=d.line/2;
  const stack=[['Cr',d.cr],['Au',d.au],['Cr',d.cr],['Au',d.au]];
  const mat=(id,name,rgb,roughness,metal,transmission,yieldSE,evidence,grainUm)=>({
    id,name,evidence,optical:{rgb,roughness,metal,transmission,profile:grainUm?'porous':'plain',grainUm},
    sem:{yield:yieldSE},mechanics:{youngPa:null},electrical:{conductivitySm:id==='Au'?1/2.44e-8:null}});
  const materials=[
    mat('PC','Parylene C',[.66,.74,.77],.26,.015,.69,157,'poly'),
    mat('wall','Parylene C · etched wall',[.43,.51,.57],.58,.01,.13,69,'sem'),
    mat('Au','Gold',[.98,.61,.14],.31,.75,0,181,'stack'),
    mat('Cr','Chromium',[.44,.41,.37],.39,.72,0,141,'stack'),
    mat('Pt','Pt nanorods',[.205,.235,.255],.84,.32,0,100,'sem',d.grain),
    mat('board','Extender · green solder mask',[.032,.245,.142],.48,.04,0,90,'board'),
    mat('bond','Silver epoxy',[.53,.56,.55],.68,.34,0,134,'board'),
    mat('land','LGA land · assumed gold finish',[.93,.65,.24],.28,.7,0,192,'board')];
  function multi(list,prefix,name,polys,items,cover=true){
    let z=M;
    for(const [i,[id,h]] of stack.entries()){
      const tag=prefix+'-'+id+i;
      list.push(block(tag,name+' · '+id+' '+(1+(i>>1)),id,extrude(polys,h),items(tag,z),'routes'));z+=h;
    }
    if(cover)list.push(block(prefix+'-cover',name+' · cover','PC',extrude(polys,d.upper),items(prefix+'-cover',-d.upper)));
  }
  const at=(who,dy=0)=>(tag,z)=>who.map(s=>({id:tag+'-'+s.id,at:[s.center[0],s.center[1]+dy,z]}));
  // The same central 72 µm square is used for every local detail export.
  function core(list,who,detail=false){
    const items=at(who),n=detail?160:96;
    // A clipped chord meets the 4 µm trace. The dielectric follows the step.
    const outer=d.landingRadius,neck=Math.sqrt(outer**2-H**2);
    const ring=seq(n).map(i=>{
      const a=2*Math.PI*i/n,x=Math.cos(a),y=Math.sin(a),t=A/Math.max(Math.abs(x),Math.abs(y));
      const j=i-n/4,m=detail?3:2;
      if(Math.abs(j)<=m)return [[-j*H/m,neck],[-j*H/m,A]];
      return [[x*outer,y*outer],[x*t,y*t]];
    });
    const contour=ring.map(p=>p[0]),delta=[];
    for(let i=0;i<n;i++){
      const [p,q]=ring[i],[r,s]=ring[(i+1)%n];
      if(p[1]===neck&&r[1]===neck)continue;
      delta.push([p,q,s,r]);
    }
    list.push(block('collar','Surrounding film','PC',extrude(delta,d.upper),items('collar',M)));
    multi(list,'neck','Via neck',[rectangle(-H,neck,H,A)],items);

    list.push(block('lip','Via wall and lip','PC',{type:'aperture',radius:d.diameter/2,width:d.pad,length:d.pad,height:d.upper,segments:n,contour},items('lip',-d.upper)));
    list.at(-1).faces={all:'PC',wall:'wall'};
    const bed=block('pt','PtNR floor','Pt',disk(d.diameter/2,d.upper-d.depth,n),items('bed',-d.upper),'contacts');
    bed.exposed=['top'];list.push(bed);
    multi(list,'pad','Buried landing',[contour],items,false);
    if(detail){
      list.push(block('base','Lower film','PC',box(-36,-36,36,36,d.lower),items('base',B)));
      const gaps=[rectangle(-36,-36,36,-A),rectangle(-36,-A,-A,A),rectangle(A,-A,36,A),
        rectangle(-36,A,-H,36),rectangle(H,A,36,36)];
      list.push(block('fill','Upper film','PC',extrude(gaps,d.upper),items('fill',M)));
      multi(list,'stem','Trace entering pad',[rectangle(-H,A,H,36)],items);
    }
  }
  core(parts,sites);
  const detailStack={width:72,parts:[]};
  core(detailStack.parts,[{center:[0,0],id:'cut'}],true);
  parts.push(block('drain','Perfusion opening','PC',{type:'aperture',width:1000,length:550,radius:d.perfusion/2,
    height:d.lower+d.upper,segments:48},at(sites,-325)('drain',B),'perfusion'));
  parts.push(block('base','Lower film','PC',box(-500,-50,500,400,d.lower),at(sites)('base',B)));
  for(const s of sites){
    const wire=route(s,d);
    terminals.push({id:s.terminal,instance:s.instance,role:'sense',channel:null,site:s.id,...wire,
      connection:'model to flex edge only',hardwarePin:null,hardwareContinuity:null});
  }
  // In each column a new lead joins below all incoming lanes. No crossing.
  // Partition the full cover into raised strips and the intervening polymer.
  for(const c of rows){
    const group=sites.filter(s=>s.c===c),items=at(group),k=route(group[0],d).lane;
    const track=[rectangle(-H,A,H,k-H),rectangle(-H,k-H,500,k+H)];
    const voids=[rectangle(-500,-50,500,-A),rectangle(-500,-A,-A,A),rectangle(A,-A,500,A),
      rectangle(-500,A,-H,k+H),rectangle(H,A,500,k-H)];
    for(let l=0;l<c;l++){
      const y=k+l*(d.gap+d.line);
      voids.push(rectangle(-500,y+H,500,y+H+d.gap));
      track.push(rectangle(-500,y+H+d.gap,500,y+H+d.gap+d.line));
    }
    voids.push(rectangle(-500,350+H,500,400));
    multi(parts,'bus'+c,'Row bus '+c,track,items);
    parts.push(block('fill'+c,'Conformal fill '+c,'PC',extrude(voids,d.upper),items('fill'+c,M)));
  }
  const stationary=(tag,z)=>[{id:tag,at:[0,0,z]}];
  // Fan and ribbon. Width and pitch are transverse Y projections at the taper.
  // Separate the lanes in physical space, leaving the PCB pin permutation unknown.
  const X=16000,F=X+d.fan,E=X+d.tail,R=E+d.board;
  const fan=[],ribbon=[],vf=[],vr=[];
  const band=(a,b,y0,y1,Y0,Y1)=>[[a,y0],[b,Y0],[b,Y1],[a,y1]];
  let u=-16100,v=-5300;
  for(const link of [...terminals].sort((a,b)=>a.tail-b.tail)){
    const {exit:y,tail:t}=link;
    vf.push(band(X,F,u,y-H,v,t-H));vr.push(rectangle(F,v,E,t-H));
    fan.push(band(X,F,y-H,y+H,t-H,t+H));ribbon.push(rectangle(F,t-H,E,t+H));
    u=y+H;v=t+H;
  }
  vf.push(band(X,F,u,15900,v,5300));vr.push(rectangle(F,v,E,5300));
  parts.push(one('backing','Fan and ribbon backing','PC',extrude([band(X,F,-16100,15900,-5300,5300),rectangle(F,-5300,E,5300)],d.lower),0,0,B,'flex'));
  for(const [id,rows,gaps] of [['fan',fan,vf],['tail',ribbon,vr]]){
    multi(parts,id,'Lead '+id,rows,stationary);
    parts.push(one(id+'-fill','Flex insulation','PC',extrude(gaps,d.upper),0,0,M,'flex'));
  }
  // Registration marks on an inferred margin. The mark material is uncertain.
  const margins=[rectangle(-17500,-17600,-16000,17400),rectangle(-16000,15900,16000,17400),rectangle(-16000,-17600,16000,-16100)];
  parts.push(one('edge','Film margin','PC',extrude(margins,d.lower+d.upper),0,0,B));
  const markPolys=[];
  for(const sign of [-1,1]){

    for(const t of [-1,1]){
      const y=t>0?16300:-17100;
      markPolys.push(rectangle(sign>0?12200:-17100,y,sign>0?16000:-12200,y+500));
      if(sign>0)markPolys.push(rectangle(15500,t>0?15900:-16600,16000,t>0?16300:-16100));
      if(sign<0)markPolys.push(rectangle(-17100,t>0?12500:-16600,-16600,t>0?16300:-12500));
    }
  }
  parts.push(one('fid','Corner registration marks','Au',extrude(markPolys,metal),0,0,-metal,'marks'));
  parts.push(block('dot','Margin dots','Au',disk(290,metal,32),[[0,16650],[0,-16850],[-16800,0]].map(([x,y],i)=>({id:'dot'+i,at:[x,y,-metal]})),'marks'));
  const W=d.boardWidth/2,r=1350;
  const outline=[];
  for(const [x,y,start] of [[R-r,W-r,0],[E+r,W-r,90],[E+r,-W+r,180],[R-r,-W+r,270]]){
    for(let i=0;i<=8;i++){
      const a=(start+90*i/8)*Math.PI/180;
      outline.push([x+r*Math.cos(a),y+r*Math.sin(a)]);
    }
  }
  const top=d.epoxy+d.landHeight*2+d.boardHeight;
  parts.push(one('extender','Rounded PCB envelope','board',{type:'prism',xy:outline,height:d.boardHeight},0,0,top-d.boardHeight,'pcb'));
  parts.push(one('tab','Bond end film','PC',box(E,-16600,E+33200,16600,d.lower+d.upper),0,0,B,'flex'));
  const lands=[];
  for(let i=0;i<40;i++)for(let j=0;j<40;j++){
    if(i>=8&&i<32&&j>=8&&j<32)continue;
    lands.push({id:i+'-'+j,x:(i-19.5)*d.landPitch,y:(j-19.5)*d.landPitch});
  }
  for(const [id,name,material,x,z,h,rad] of [
    ['tab-pad','Bond landing','Au',E+16600,-metal,d.landHeight+metal,d.landRadius],
    ['silver','Silver epoxy bump','bond',E+16600,d.landHeight,d.epoxy,210],
    ['pcb-pad','PCB input pad','land',E+16600,d.landHeight+d.epoxy,d.landHeight,d.landRadius],
    ['LGA','Socket land','land',R-16600,top,d.landHeight,d.landRadius]]){
    parts.push(block(id,name,material,disk(rad,h,16),lands.map(l=>({id:id+'-'+l.id,at:[x+l.x,l.y,z]})),'lands'));
  }
  // Skin masks affect only transparent rendering. The closed solids remain
  // available to the axial detector. Keep all outer faces of the local cut.
  for(const group of [parts,detailStack.parts])for(const p of group){
    const cut=group===parts?0:36;
    if(p.id==='collar'||p.id.startsWith('fill')||p.id.endsWith('-fill'))p.skin={face:'front',cut};
    if(p.id==='base'||p.id==='backing')p.skin={face:'back',cut};
    if(p.id==='drain')p.skin={face:'bore'};
    if(p.id.endsWith('-cover')||p.id==='lip')
      p.skin={face:'relief',cut,step:metal,height:d.upper,inner:p.id==='lip'?d.depth:0};
  }
  const fields=[
    ['contact','Well','Ø 30 µm',75,24,{follow:'site'}],
    ['corner','Corner','perfusion',5100,12,{center:[-15000,15000],fit:'square'}],
    ['pair','Pair','1 mm pitch',1540,10,{follow:'site',shift:-500}],
    ['rim','Rim','2 µm step',13,47,{follow:'site',shift:15,focusOffset:2}],
    ['bed','Bed','PtNR',3.8,12,{follow:'site'}],
    ['array','Grid','32 × 32',37200,13,{fit:'square'}],
    ['full','Assembly','flat pose',309000,8,{center:[124250,0],axis:90}]
  ].map(([id,label,caption,span,semTilt,other])=>({id,label,caption,span,semTilt,optTilt:id==='contact'?12:0,roll:0,axis:90,na:.85,center:[0,0],...other}));
  const cite=(id,status,p,note)=>({id,status,source:paper+'#page='+p,note,uncertainty:null});
  return {format:'bts.atlas/1',id:gridId,title:'PtNRGrid · 1,024',units:'um',revision:'1C.3.0',
    dimensions:{width:R+17500,length:35000,thickness:top+d.landHeight-B},parameters:d,
    scope:'Fig. 1C · flat film and extender reconstruction. Routing, margins and lands are illustrative.',
    origin:'Grid center at lip height',axes:['toward PCB','rows','recording normal'],pose:{translation:[0,0,0],rotation:[0,0,0]},
    mergeCoplanar:true,showBuried:true,readXYZ:true,eyepiece:false,limits:[1,480000],lod:{detailBelowUm:90,coarseBelowPx:4},
    detailPart:'pt',detailStack,initial:495,fields,materials,parts,sites,terminals,
    openings:[{part:'lip',through:false,floor:'pt'},{part:'drain',through:true}],
    circuit:{kind:'recording',maxChannels:1024,returns:[],references:[],routing:null,impedanceOhm:11000,sdOhm:2000,
      frequencyHz:1000,phaseDeg:null,conditions:'Fig. 1F–G, 11 ± 2 kΩ at 1 kHz. External Pt needle in PBS for the §2.1 bench case. Pin map unknown.'},
    provenance:[cite('poly','Reported · Fig. 1C',2,'1 mm grid, 30 µm wells, 500 µm perfusion. 3.5 + 3.1 µm polymer. Supplement §1.1 gives 3.7 µm for the lower layer.'),
      cite('stack','Reported · §1.1',15,'Two 10/250 nm Cr/Au passes. 4 µm leads with 6 µm gaps.'),
      cite('sem','Approximate · Fig. S2',37,'Recess about 2 µm. Statistical Pt grain in SEM only. No wet area inferred.'),
      cite('board','Reconstructed · Fig. S5',40,'Extender outline and land fields follow both faces. Pattern, splits, color and pose assumed.'),
      cite('circuit','Measured system · Fig. 1',2,'The 1 kHz distribution includes series terms. Phase and isolated interface unknown.'),
      cite('bench','Illustrative · §2.1',21,'Bench values are assumptions. The adjacent-line plots in Figs. S8–S10 are separate measurements.')]};
}

// Only transfer the selected intact cell while the entire field, including
// the tilted depth extent, fits inside it. Fall back to the complete record
// for large fields, grazing views or a pan across a tile boundary.
const windows=new WeakMap();
export function gridWindow(spec,p,index){
  const site=spec.sites[index],theta=p.tilt*Math.PI/180;
  const reach=Math.hypot(p.span/2,p.span*p.h/(2*p.w))+8*Math.abs(Math.sin(theta));
  const r=reach/Math.max(1e-9,Math.abs(Math.cos(theta)));
  if(Math.abs(Math.cos(theta))<.2||Math.abs(site.center[0]-p.cx)+r>=495||Math.abs(site.center[1]-p.cy)+r>=395)return spec;
  const saved=windows.get(spec);
  if(saved?.index===index)return saved.record;
  const parts=[];let start=0;
  for(const part of spec.parts){
    const instances=[];
    for(let j=0;j<part.instances.length;j++){
      const o=part.instances[j];if(o.id.endsWith('-'+site.id))instances.push({...o,grainSeed:start+j});
    }
    if(instances.length)parts.push({...part,instances});
    start+=part.instances.length;
  }
  const record={...spec,parts,initial:0,sites:[{...site,index:0}],terminals:[spec.terminals[index]],detailStack:undefined};
  windows.set(spec,{index,record});return record;
}
