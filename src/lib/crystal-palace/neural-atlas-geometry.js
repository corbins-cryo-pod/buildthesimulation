// Design Atlas | editable, intentionally idealized transverse sections.
// Coordinates below are micrometres in one synthetic nerve, not measurements of a
// named device, histological probabilities, electrical fields or neural responses.
const P = Object.freeze({
  ground: '#292824', ground2: '#302e29', line: '#716859', grid: '#38352e',
  ink: '#f4ecd9', dim: '#c0b598', tissue: '#5a4d40', tissueEdge: '#9a846a',
  lining: '#a39278', liningInner: '#645748', fascicle: '#423c34', matrix: '#756858',
  fiber: '#d1c3a1', myelin: '#817661', lumen: '#292822', select: '#fff2cd',
  drive: '#ffbd68', return: '#a8cecf', spare: '#efb7ce',
});
const nativeCenters = [[-58,-42],[46,-48],[7,58]];
const seven = [[-20,-15],[3,-22],[22,-8],[-4,0],[-22,11],[4,20],[22,14]];
const channelCenters = [[-67,0],[0,0],[67,0]];
const channelArrangement = [[-10,-40],[7,-28],[-11,-12],[8,1],[-7,17],[9,32],[-9,44]];
const poreCenters = [[-65,-51],[0,-69],[65,-48],[-78,19],[0,0],[77,25],[0,71]];
const poreWithin = [[-8,-6],[8,-5],[0,9]];
const sizes = [6.3,7.0,5.6,6.4,5.7,7.2,6.0];
export const AXON_IDS = Object.freeze(Array.from({length:21},(_,n)=>'A'+String(n+1).padStart(2,'0')));
const fiberIndex = id => AXON_IDS.includes(id) ? AXON_IDS.indexOf(id) : 8;
const cut = (v,low,high) => Math.min(high, Math.max(low, v));
const families = new Set(['cuff','intrafascicular','sieve','microchannel','retinal','epiretinal','cortical','cortical-surface','biohybrid']);
const arch = {
  cuff: 'Extraneural cuff', intrafascicular: 'Intrafascicular contact', sieve:'Regenerative sieve',
  microchannel:'Longitudinal microchannels', cortical:'Penetrating cortical array', retinal:'Retinal interface', epiretinal:'Epiretinal array', 'cortical-surface':'Cortical surface array', biohybrid:'Living neural interface'
};
function coords(kind,i) {
  const group=Math.floor(i/7), sub=i%7;
  if(kind==='sieve') {
    const p=poreCenters[Math.floor(i/3)], q=poreWithin[i%3];
    return [p[0]+q[0],p[1]+q[1]];
  }
  if(kind==='microchannel') {
    const p=channelCenters[group], q=channelArrangement[sub];
    return [p[0]+q[0],p[1]+q[1]];
  }
  const p=nativeCenters[group], q=seven[sub];
  return [p[0]+q[0],p[1]+q[1]];
}
// Shared transverse geometry. A wall contact in a drawing has no assigned
// polarity. A separate experiment must declare the source and return.
export function atlasCenters(design) {
  const centers=design==='microchannel'?channelCenters:design==='sieve'?poreCenters:nativeCenters;
  return centers.map(point=>point.slice());
}
export function atlasFibers(design) {
  return AXON_IDS.map((id,i)=>{
    const [x,y]=coords(design,i);
    return {id,x,y,r:sizes[i%7]};
  });
}
export function atlasContact(design,id='C1') {
  if(design==='microchannel'){
    const side=id==='C2'?21:-21;
    return {line:[side,-16,side,14],r:2.5};
  }
  if(design==='intrafascicular')return {line:[35,-36.8,53,-35.1],r:2};
  if(design==='sieve')return {arc:[0,-69,23.6,.75,4.92],r:2};
  return id==='R'?{arc:[0,0,120,3,3.72],r:3.5}:{arc:[0,0,119,5.44,5.98],r:3.5};
}
export function contactDistance(stroke,x,y) {
  return stroke.arc?toArc(x,y,...stroke.arc,stroke.r):toSegment(x,y,...stroke.line,stroke.r);
}
// Distances in the *drawn* toy geometry. Measure from axon centers to
// exposed contact strokes, including their round end-caps. The C1 comparison
// is with the closest *other* axon to that same contact, not an activation
// threshold or even the axon's nearest anatomical neighbor.
function toSegment(x,y,ax,ay,bx,by,radius) {
  const dx=bx-ax,dy=by-ay,t=cut(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);
  return Math.max(0,Math.hypot(x-ax-dx*t,y-ay-dy*t)-radius);
}
function toArc(x,y,cx,cy,r,a,b,half) {
  x-=cx;y-=cy;
  const tau=2*Math.PI, ang=(Math.atan2(y,x)+tau)%tau;
  const d=ang>=a&&ang<=b?Math.abs(Math.hypot(x,y)-r):
    Math.min(Math.hypot(x-r*Math.cos(a),y-r*Math.sin(a)),Math.hypot(x-r*Math.cos(b),y-r*Math.sin(b)));
  return Math.max(0,d-half);
}
export function sectionReadout({design='cuff',target='A09',opposing=false}={}) {
  if(!['cuff','intrafascicular','sieve','microchannel'].includes(design))return null;
  const si=fiberIndex(target),pos=AXON_IDS.map((_,i)=>coords(design,i)),[sx,sy]=pos[si];
  const others=AXON_IDS.map((id,i)=>({id,i})).filter(q=>q.i!==si);
  const distance=(x,y,k)=>contactDistance(atlasContact(design,k),x,y);
  const sites=design==='microchannel'&&opposing?['C1','C2']:['C1'];
  const round=n=>Math.round(n*10)/10;
  const contacts=sites.map(id=>{
    const nearest=others.map(q=>({id:q.id,d:distance(...pos[q.i],id)})).sort((a,b)=>a.d-b.d)[0];
    return {id,targetDistanceUm:round(distance(sx,sy,id)),nearestOtherId:nearest.id,nearestOtherDistanceUm:round(nearest.d)};
  });
  const near=others.map(q=>({id:q.id,d:Math.hypot(sx-pos[q.i][0],sy-pos[q.i][1])})).sort((a,b)=>a.d-b.d)[0];
  return {target:AXON_IDS[si],contacts,nearestNeighborId:near.id,neighborCenterDistanceUm:round(near.d)};
}
function oval(c,x,y,a,b,fill,stroke,w=1,rotation=0) {
  c.beginPath(); c.ellipse(x,y,a,b,rotation,0,Math.PI*2);
  if(fill){c.fillStyle=fill;c.fill()} if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
}
function path(c,points,color,w=1,fill) {
  c.beginPath(); c.moveTo(...points[0]); for(const p of points.slice(1)) c.lineTo(...p);
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(color){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
}
function arc(c,cx,cy,rad,a,b,col,w) {
  c.beginPath();c.arc(cx,cy,rad,a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
function rect(c,x,y,w,h,fill,stroke,lw=1) {
  if(fill){c.fillStyle=fill;c.fillRect(x,y,w,h)} if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.strokeRect(x,y,w,h)}
}
function print(c,t,x,y,sz,fill=P.ink,align='left',heavy=false) {
  c.font=(heavy?'600 ':'')+sz.toFixed(2)+'px system-ui, sans-serif';
  c.fillStyle=fill;c.textAlign=align;c.textBaseline='middle';c.fillText(t,x,y);
}
function hair(c,x,y,dx,dy,txt,size,col) {
  const end=[x+dx,y+dy];path(c,[[x,y],[x+dx*.55,y+dy],end],col,.8);
  print(c,txt,end[0]+(dx>=0?2:-2),end[1],size,col,dx>=0?'left':'right',true);
}
function native(c) {
  // A light inner sheath and a slightly irregular epineurial outline.
  c.beginPath();c.moveTo(-118,-7);
  c.bezierCurveTo(-123,-72,-80,-112,-14,-116);c.bezierCurveTo(57,-125,111,-89,119,-23);
  c.bezierCurveTo(135,44,90,107,31,116);c.bezierCurveTo(-53,138,-115,86,-118,-7);
  c.fillStyle=P.tissue;c.fill();c.lineWidth=3;c.strokeStyle=P.tissueEdge;c.stroke();
  for(const [i,[x,y]] of nativeCenters.entries()) {
    oval(c,x,y,42,37,P.fascicle,P.lining,2.2,i*.42-.45);
    oval(c,x,y,38.4,33.8,null,P.liningInner,.7,i*.42-.45);
  }
  // Short fixed collagen-like marks indicate space between fascicles.
  for(let i=0;i<23;i++){
    const a=i*2.39996, r=85+(i*7%18), x=Math.cos(a)*r,y=Math.sin(a)*r;
    if(nativeCenters.some(([u,v])=>Math.hypot(x-u,y-v)<45))continue;
    path(c,[[x-1,y+2],[x+2.5,y-2]],P.liningInner,1);
  }
}
function drawContact(c,kind,id,color) {
  const stroke=atlasContact(kind,id);
  if(stroke.arc)arc(c,...stroke.arc,color,2*stroke.r);
  else path(c,[stroke.line.slice(0,2),stroke.line.slice(2)],color,2*stroke.r);
}
function nativeHardware(c,kind) {
  if(kind==='cuff'){
    // Illustrative local bipolar cuff: contact and return on opposite flanks.
    arc(c,0,0,125,.08,Math.PI*1.98,P.ground,12);
    arc(c,0,0,126,.08,Math.PI*1.98,P.lining,5);
    drawContact(c,kind,'R',P.return);
    drawContact(c,kind,'C1',P.drive);
    hair(c,99,-69,19,-14,'C1',10,P.drive);hair(c,-113,-40,-11,-14,'R',10,P.return);
  }else{
    // Section through a transverse ribbon. The drawing does not erase axons
    // to imply damage, and the return is outside the transverse view.
    path(c,[[-139,-48],[-51,-42],[37,-38],[60,-35],[38,-32],[-51,-36],[-139,-41]],P.lining,1.5,P.ground2);
    path(c,[[-136,-44],[-48,-39],[41,-35]],P.liningInner,1.5);
    drawContact(c,kind,'C1',P.drive);
    hair(c,54,-36,22,8,'C1',10,P.drive);
  }
}
function regrown(c,kind,opposing){
  oval(c,0,0,121,118,P.tissue,P.tissueEdge,3);
  if(kind==='sieve'){
    oval(c,0,0,108,104,P.matrix,P.lining,2);
    for(const [u,v] of poreCenters) oval(c,u,v,23,23,P.lumen,P.lining,2);
    drawContact(c,kind,'C1',P.drive);
    hair(c,9,-91,15,-13,'C1',10,P.drive);
  } else{
    // Three longitudinal bores viewed end-on. Contacts are on the INSIDE
    // surfaces of the center channel; the return is explicitly off-section.
    for(const [u,v] of channelCenters){
      rect(c,u-27,v-56,54,112,P.matrix,P.lining,1.8);
      rect(c,u-21,v-50,42,100,P.lumen,P.liningInner,1);
    }
    drawContact(c,kind,'C1',P.drive);
    hair(c,-23,-13,-7,-18,'C1',9,P.drive);
    if(opposing){
      drawContact(c,kind,'C2',P.spare);
      hair(c,23,9,8,13,'C2',9,P.spare);
    }
  }
}
function drawFibers(c,coordsKind,target,scale) {
  const selected=fiberIndex(target);
  for(let i=0;i<AXON_IDS.length;i++){
    const [u,v]=coords(coordsKind,i), r=sizes[i%7], on=i===selected;
    oval(c,u,v,r,r,P.myelin,on?P.select:P.lining, on?1.1:.6);
    oval(c,u,v,r*.57,r*.57,on?P.select:P.fiber,null);
  }
  const [x,y]=coords(coordsKind,selected),r=sizes[selected%7];
  // Open four-corner reticle, meaning visible independently of color.
  const gap=r+3, tick=3.5;
  for(const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
    path(c,[[x+a*(gap-tick),y+b*gap],[x+a*gap,y+b*gap],[x+a*gap,y+b*(gap-tick)]],P.select,Math.min(1.7,1.15/scale));
  }
}
function schematic(c,kind,X,Y,W,H){
  const u=Math.min(W/305,H/196),cx=X+W*.5,cy=Y+H*.50;
  c.save();c.translate(cx,cy);c.scale(u,u);
  if(kind==='cortical'||kind==='cortical-surface'){
    for(let i=0;i<5;i++)rect(c,-121,-43+22*i,242,22,i%2?P.tissue:P.fascicle);
    path(c,[[-121,-43],[121,-43]],P.lining,2);
    for(let i=0;i<9;i++){
      const x=-98+i%5*44+(i>4?8:0),y=-19+Math.floor(i/5)*49+(i%3)*4;
      path(c,[[x,y+3],[x+7,y+12],[x+28,y+17]],P.lining,1.2);
      path(c,[[x,y-3],[x-3,y-14],[x-12,y-21]],P.lining,1.2);
      oval(c,x,y,4,5,P.fiber,null);
    }
    if(kind==='cortical-surface'){
      rect(c,-48,-50,96,5,P.matrix,P.lining,1);
      for(const x of [-34,-11,12,34])rect(c,x-5,-46,10,3,P.drive);
      hair(c,33,-46,10,-16,'Surface pads',9,P.drive);
    }else{
    rect(c,-35,-65,67,9,P.matrix,P.lining,1);
    for(const x of [-26,-9,12,24]){
      path(c,[[x-2,-56],[x+2,-56],[x+1,16],[x,24],[x-1,16]],P.lining,1,P.ground);
      path(c,[[x,15],[x,21]],P.drive,2.8);
    }
    hair(c,25,16,17,-12,'Tip site',9,P.drive);
    }
  }else if(kind==='retinal'||kind==='epiretinal'){
    // A generic retinal cross-section, intentionally not device-specific depth.
    rect(c,-113,-37,226,13,P.liningInner);rect(c,-113,-23,226,35,P.tissue);rect(c,-113,13,226,22,P.fascicle);rect(c,-113,37,226,12,P.liningInner);
    for(let i=0;i<9;i++){
      const x=-96+i*24; oval(c,x,-28,3.8,4.2,P.fiber,null);oval(c,x+4,13,2.6,4.1,P.lining,null);
      path(c,[[x,-24],[x+4,-10],[x+4,8]],P.lining,1.4);
    }
    if(kind==='epiretinal'){
      rect(c,-49,-48,98,7,P.matrix,P.lining,1);
      for(const x of [-33,-11,11,33])rect(c,x-5,-42,10,2.6,P.drive);
      hair(c,39,-42,15,-15,'Electrode plane',9,P.drive);
    }else{
    rect(c,-49,51,98,7,P.matrix,P.lining,1);
    for(const x of [-33,-11,11,33])rect(c,x-5,49,10,2.6,P.drive);
    hair(c,39,50,15,13,'Pixel plane',9,P.drive);
    }
  }else{
    // A template for a living tract: grafted cells + projected neurites, not an
    // assertion of synaptic specificity or an electrically grounded return.
    rect(c,44,-40,68,80,P.tissue,P.lining,1.5);
    rect(c,-85,-14,130,29,P.liningInner,P.lining,1.5);
    for(let i=0;i<6;i++){
      const y=-8+i*3.4,xx=-73+(i%3)*6;
      oval(c,xx,y,3.6,3.7,P.fiber,null);
      path(c,[[xx+3,y],[-31,y+2],[10,y-2],[44,y+1],[63,y+(i-2)*5]],P.fiber,1);
    }
    for(let i=0;i<4;i++)oval(c,72+i%2*15,-13+Math.floor(i/2)*22,4,5,P.fiber,null);
    hair(c,-67,-12,11,-26,'Cell aggregate',9,P.fiber);
    hair(c,31,11,-7,21,'Axon tract',9,P.lining);
  }
  c.restore();
}
// Screen coordinates in the returned hit array match the same canvas coordinate
// system used to paint. Use client-to-canvas conversion for CSS-scaled canvases.
export function drawSection(ctx,x,y,width,height,options={}) {
  if(!ctx||![x,y,width,height].every(Number.isFinite)||width<24||height<24)return [];
  const c=ctx,kind=families.has(options.design)?options.design:'cuff', zoom=cut(Number(options.zoom)||1,1,2);
  const nerve=['cuff','intrafascicular','sieve','microchannel'].includes(kind);
  const selected=AXON_IDS[fiberIndex(options.target)];
  const fs=cut(Math.min(width/24,height/18),9,18), pad=Math.max(5,fs*.85);
  const header=fs*2.1,bottom=fs*3.55,fieldY=y+header,fieldH=Math.max(1,height-header-bottom);
  const narrow=width<235, hits=[];
  const readout=nerve?sectionReadout({design:kind,target:selected,opposing:options.opposing}):null;
  c.save();c.beginPath();c.rect(x,y,width,height);c.clip();
  rect(c,x,y,width,height,P.ground,P.line,1);
  print(c,arch[kind],x+pad,y+header*.52,fs,P.ink,'left',true);
  if(width>=270)print(c,nerve?'GEOMETRY ONLY':'SCHEMATIC',x+width-pad,y+header*.52,fs*.72,P.dim,'right');
  path(c,[[x+1,fieldY],[x+width-1,fieldY]],P.line,.8);
  c.save(); c.beginPath();c.rect(x+1,fieldY,width-2,fieldH);c.clip();
  if(nerve){
    const sc=Math.min((width-2*pad)/320,fieldH/282)*zoom;
    // Center stays fixed across every design AND zoom; changing selection never
    // moves an electrode or recenters one frame differently from another.
    const cx=x+width/2, cy=fieldY+fieldH/2;
    c.save();c.translate(cx,cy);c.scale(sc,sc);c.lineCap='round';c.lineJoin='round';
    for(let j=-300;j<=300;j+=25){path(c,[[j,-230],[j,230]],P.grid,.65);path(c,[[-240,j],[240,j]],P.grid,.65)}
    if(kind==='sieve'||kind==='microchannel')regrown(c,kind,Boolean(options.opposing));
    else native(c);
    drawFibers(c,kind,selected,sc);
    if(kind==='cuff'||kind==='intrafascicular')nativeHardware(c,kind);
    c.restore();
    for(let i=0;i<AXON_IDS.length;i++){
      const [u,v]=coords(kind,i),px=cx+sc*u,py=cy+sc*v,rr=sc*sizes[i%7];
      if(px<x+1||px>x+width-1||py<fieldY||py>fieldY+fieldH)continue;
      hits.push({id:AXON_IDS[i],x:px,y:py,r:rr});
    }
    const sy=fieldY+fieldH-fs*.62,sx=x+pad,bar=25*sc;
    path(c,[[sx,sy-3],[sx,sy],[sx+bar,sy],[sx+bar,sy-3]],P.ink,1.5);
    print(c,'25 µm',sx+bar+4,sy-1,fs*.78,P.ink);
    print(c,selected,x+width-pad,sy-1,fs*.83,P.select,'right',true);
    if(width>=205)print(c,'Neighbor '+readout.nearestNeighborId,x+width-pad,sy-fs,fs*.70,P.dim,'right');
  }else schematic(c,kind,x,fieldY,width,fieldH);
  c.restore();
  const footY=fieldY+fieldH;
  path(c,[[x+1,footY],[x+width-1,footY]],P.line,.8);
  const regenerative=kind==='sieve'||kind==='microchannel';
  const line1=nerve ? (regenerative?(kind==='sieve'?'Assumed routing · 7 apertures':'Assumed routing · 3 channels'):'Same synthetic nerve · 3 fascicles') : 'Family schematic · not to scale';
  let line2=kind==='cuff'?'C1 contact · R local return':kind==='microchannel'&&options.opposing?'C1 + C2 · return off-section':'C1 contact · return off-section';
  if(!nerve)line2=kind==='retinal'?'Subretinal example':kind==='epiretinal'?'Contacts on the ganglion-cell side':kind==='cortical'?'Tip sites in tissue':kind==='cortical-surface'?'Contacts face the cortex':'Cells and projecting axons';
  print(c,line1,x+pad,footY+fs*.66,fs*.82,P.dim);
  print(c,line2,x+pad,footY+fs*1.69,fs*(narrow?.75:.8),P.ink);
  if(nerve){
    const [row,second]=readout.contacts;
    const distanceLabel = second?
      'Distance to '+selected+': C1 '+Math.round(row.targetDistanceUm)+' · C2 '+Math.round(second.targetDistanceUm)+' µm' :
      width>=250 ?
      'C1 to '+selected+': '+Math.round(row.targetDistanceUm)+' µm · nearest other '+row.nearestOtherId+': '+Math.round(row.nearestOtherDistanceUm)+' µm' :
      'C1: '+selected+' '+Math.round(row.targetDistanceUm)+' / '+row.nearestOtherId+' '+Math.round(row.nearestOtherDistanceUm)+' µm';
    print(c,distanceLabel,x+pad,footY+fs*2.72,fs*(narrow?.70:.74),P.dim);
  }
  c.restore(); return hits;
}
