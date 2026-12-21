// Synthetic two-net test die. Distances in µm in a right-handed wafer frame.
// Only primitive inputs persist. Each detector samples the same physical solids.
export const defaultDesign=()=>({width:20,spacing:180,bend:0,offset:0,shape:'round'});
const finite=Number.isFinite;
const inRange=(n,a,b)=>finite(n)&&n>=a&&n<=b;
export function review(d){
  if(!d||!inRange(d.width,8,48)||!inRange(d.spacing,100,260)||
     !inRange(d.bend,-80,80)||!inRange(d.offset,-60,60)||!['round','square'].includes(d.shape))
    return {ok:false,clearance:null,message:'Outside drawing range'};
  const clearance=Math.min(d.spacing+d.offset-64,240-70);
  if(clearance<12)return {ok:false,clearance,message:'Electrode gap below 12 µm'};
  if(d.bend+d.spacing/2+d.offset>264)return {ok:false,clearance,message:'Top electrode outside field'};
  return {ok:true,clearance,message:'Clear · '+clearance+' µm'};
}

export function makePattern(design=defaultDesign(),{dx=0,dy=0,bias=0,nm=200,fault='none'}={}){
  return {design:{...design},dx,dy,bias,nm,fault:fault==='shift'?'none':fault};
}
const pads=[[-400,120],[400,120],[-400,-120],[400,-120]];
const marks=[[-425,270],[425,270],[-425,-270],[425,-270]];
const field='#102635',gold='#ffbf58',teal='#8af1ee';
export function solids(p){
  const {design:d,dx,dy,bias}=p,top=d.spacing/2+d.bend+d.offset,bottom=d.bend-d.spacing/2;
  const r=Math.max(0,(d.width+bias)/2),pieces=[];
  function add(kind,x,y,w,h){pieces.push({kind,x:x+dx,y:y+dy,w,h});}
  const rect=(x,y,w,h)=>add('box',x,y,w,h);
  const disk=(x,y,r)=>add('round',x,y,r,r);
  function wire(x,y,u,v){
    if(!r)return;
    const hyp=Math.hypot(u-x,v-y),a=-(v-y)*r/hyp,b=(u-x)*r/hyp;
    const points=[[x+a,y+b],[u+a,v+b],[u-a,v-b],[x-a,y-b]].map(([l,k])=>[l+dx,k+dy]);
    pieces.push({kind:'poly',points});
    disk(x,y,r);disk(u,v,r);
  }
  for(const [x,y] of pads){
    const sign=Math.sign(x),track=y>0?top:bottom;
    rect(x,y,70+bias,70+bias);
    wire(x,y,320*sign,y);
    wire(320*sign,y,160*sign,track);
  }
  for(const y of [top,bottom]){
    if(y===top&&p.fault==='open'){
      rect(-28,y,264,r*2);rect(148,y,24,r*2);
    }else rect(0,y,320,r*2);
    if(d.shape==='round')disk(0,y,32+bias/2);else rect(0,y,64+bias,64+bias);
  }
  if(p.fault==='short')rect(-120,(top+bottom)/2,2*r,top-bottom);
  return pieces;
}

function trace(ctx,part){
  const {kind,x,y,w,h,points}=part;
  ctx.beginPath();
  if(kind==='round')ctx.arc(x,y,w,0,2*Math.PI);
  else if(kind==='box')ctx.rect(x-w/2,y-h/2,w,h);
  else {
    ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
    ctx.closePath();
  }
}
export function drawPattern(ctx,p,x,y,w,h,{overlay=false,mask=false,clear=false,feature=null}={}){
  const scale=Math.min(w/1200,h/720);
  ctx.save();
  if(!clear){ctx.fillStyle=field;ctx.fillRect(x,y,w,h);}
  ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  ctx.translate(x+w/2,y+h/2);ctx.scale(scale,-scale);
  if(!clear){
    ctx.fillStyle='#284052';
    for(let i=-500;i<=500;i+=100)for(let j=-300;j<=300;j+=100)ctx.fillRect(i-2,j-2,4,4);
  }
  ctx.strokeStyle='#b8cfe1';ctx.lineWidth=3;
  for(const [u,v] of marks)ctx.strokeRect(u-38,v-38,76,76);
  for(const [u,v] of pads){
    ctx.fillStyle='#628398';ctx.fillRect(u-55,v-55,110,110);
    ctx.strokeRect(u-55,v-55,110,110);
  }
  if(p&&(p.nm>0||mask)){
    ctx.fillStyle=feature??(mask?'#f2f1d9':gold);
    for(const part of solids(p)){trace(ctx,part);ctx.fill();}
    for(const [u,v] of marks){
      for(const part of cross(p,u,v)){trace(ctx,part);ctx.fill();}
    }
    if(overlay){
      ctx.strokeStyle=teal;ctx.lineWidth=Math.max(2,1/scale);
      ctx.setLineDash([9,7]);
      for(const part of solids(makePattern(p.design))){trace(ctx,part);ctx.stroke();}
      ctx.setLineDash([]);
    }
  }
  ctx.restore();
}

// Scan conversion without a WebGL readback. A slice is a sorted union of
// occupied intervals through the actual rounded joins, pads and track edges.
function slice(parts,x){
  const hits=[];
  for(let i=0;i<parts.length;i++){
    const s=parts[i];
    if(s.kind==='box'){
      if(Math.abs(x-s.x)<s.w/2)hits.push([s.y-s.h/2,s.y+s.h/2]);
    }else if(s.kind==='round'){
      const t=s.w*s.w-(x-s.x)**2;
      if(t>0){const dy=Math.sqrt(t);hits.push([s.y-dy,s.y+dy]);}
    }else{
      const v=s.points;
      let low=Infinity,high=-Infinity;
      for(let j=0;j<4;j++){
        const a=v[j],b=v[(j+1)%4];
        if((a[0]<=x)===(b[0]<=x))continue;
        const y=a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0]);
        if(y<low)low=y;
        if(y>high)high=y;
      }
      if(high>low)hits.push([low,high]);
    }
  }
  hits.sort((a,b)=>a[0]-b[0]);
  let n=0;
  for(const row of hits){
    if(n&&row[0]<=hits[n-1][1])hits[n-1][1]=Math.max(row[1],hits[n-1][1]);
    else hits[n++]=row;
  }
  hits.length=n;
  return hits;
}

export function cross(p,x,y){
  return [{kind:'box',x:x+p.dx,y:y+p.dy,w:60,h:10},
    {kind:'box',x:x+p.dx,y:y+p.dy,w:10,h:60}];
}

// The optical channel images one registration cross per corner. It measures
// pixel centroids at 1 µm pitch and then uses registered line scans to classify
// the two witness sites. The circuit solver receives none of these readings.
export function inspect(p){
  const lost={dx:null,dy:null,width:null,fault:'blank',clearance:null};
  if(!p||!p.nm)return lost;
  let dx=0,dy=0;
  for(const [u,v] of marks){
    let sumX=0,sumY=0,total=0;
    const boxes=cross(p,u,v);
    for(let x=u-169.5;x<u+170;x++){
      for(const [lo,hi] of slice(boxes,x)){
        const a=Math.max(v-170,Math.round(lo)),b=Math.min(v+170,Math.round(hi));
        if(b<=a)continue;
        sumX+=(x-u)*(b-a);
        sumY+=((b+a)*.5-v)*(b-a);
        total+=b-a;
      }
    }
    if(total<1090)return {...lost,fault:'unregistered'};
    dx+=sumX/(4*total);dy+=sumY/(4*total);
  }
  const metal=solids(p),scan=x=>slice(metal,x+dx).map(row=>row.map(Math.round));
  const lines=scan(70),sites=scan(0),bridge=scan(-120),gap=scan(120);
  const width=lines.length===2?lines[1][1]-lines[1][0]:null;
  const lands=scan(400);
  const clearance=sites.length===2&&lands.length===2?
    Math.min(sites[1][0]-sites[0][1],lands[1][0]-lands[0][1]):0;
  const fault=gap.length<2?'open':bridge.length===1||!clearance?'short':'none';
  return {dx,dy,width,clearance,fault};
}

// Finite-volume resistor sheet. Each metal cell couples across its shared
// faces by G/Gsheet = face length / centre spacing. The four base contacts
// are equipotential wherever covered. All other boundaries are insulating.
// Eliminate interior vertices a column at a time via the star-mesh transform.
// This retains a four-terminal DC admittance, even for a damaged network.
const pitch=2, rowPitch=4;
function cellColumn(parts,x){
  const cells=[];
  for(const [low,high] of slice(parts,x)){
    if(high-low<1e-8)continue;
    let y=low,cut=Math.ceil((low+1)/rowPitch)*rowPitch;
    while(y<high){
      const hi=cut>high-1?high:cut;
      const center=(y+hi)/2;
      let contact=-1;
      if(Math.abs(Math.abs(x)-400)<55&&Math.abs(Math.abs(center)-120)<55)
        contact=(x<0?0:1)+(center>0?0:2);
      cells.push({y,hi,center,index:contact});
      y=hi;cut+=rowPitch;
    }
  }
  return cells;
}

function sheetNetwork(pattern){
  const pieces=solids(pattern);
  // 2 columns of 4 µm cells within the supported design envelope.
  const stride=224,conductance=new Float64Array(stride*stride);
  const neighbors=new Int16Array(stride);
  function connect(i,j,g){
    if(i===j||g<=0)return;
    conductance[i*stride+j]+=g;
    conductance[j*stride+i]+=g;
  }
  function reduce(i,last){
    let count=0,total=0;
    const offset=i*stride;
    for(let j=0;j<last;j++){
      const value=conductance[offset+j];
      if(value>0){neighbors[count++]=j;total+=value;}
    }
    for(let a=0;a<count;a++){
      const j=neighbors[a],r=conductance[offset+j]/total;
      for(let b=a+1;b<count;b++){
        const k=neighbors[b];
        connect(j,k,r*conductance[offset+k]);
      }
      conductance[j*stride+i]=conductance[offset+j]=0;
    }
  }
  let prev=[],begin=4,oldEnd=4;
  for(let x=-450+pitch/2;x<450;x+=pitch){
    const next=cellColumn(pieces,x+pattern.dx);
    const base=begin===4?stride/2:4;
    let end=base;
    for(let j=0;j<next.length;j++){
      const c=next[j],a=next[j-1];
      if(c.index<0)c.index=end++;
      if(a&&a.hi===c.y)connect(a.index,c.index,pitch/(c.center-a.center));
    }
    let i=0,j=0;
    while(i<prev.length&&j<next.length){
      const a=prev[i],b=next[j];
      const length=Math.min(a.hi,b.hi)-Math.max(a.y,b.y);
      if(length>0)connect(a.index,b.index,length/pitch);
      if(a.hi<=b.hi)i++;
      if(b.hi<=a.hi)j++;
    }
    for(let k=begin;k<oldEnd;k++)reduce(k,Math.max(end,oldEnd));
    prev=next;begin=base;oldEnd=end;
  }
  for(let k=begin;k<oldEnd;k++)reduce(k,oldEnd);
  const matrix=[];
  for(let i=0;i<4;i++)matrix.push(Array.from(conductance.subarray(i*stride,i*stride+4)));
  return matrix;
}

// A small bounded cache keeps dial changes and repeated reads out of the
// solver. Resistivity and thickness factor out of the uniform sheet problem.
const cache=new Map();
function matrixFor(p){
  const d=p.design,key=[d.width,d.spacing,d.bend,d.offset,d.shape,p.dx,p.dy,p.bias,p.fault].join('/');
  if(!cache.has(key)){
    if(cache.size>=16)cache.delete(cache.keys().next().value);
    cache.set(key,sheetNetwork(p));
  }
  return cache.get(key);
}
export function electrical(p,a=0,b=1){
  const invalid={status:'open',ohms:null,sheet:null};
  if(!p||!inRange(p.nm,1,10000)||!inRange(p.bias,-7,12)||!inRange(p.dx,-160,160)||
     !inRange(p.dy,-160,160)||!review(p.design).ok)return invalid;
  const sheet=100/p.nm; // ρ = 1e−7 Ω·m and t = nm × 1e−9 m
  const blank={...invalid,sheet};
  if(!Number.isInteger(a)||!Number.isInteger(b)||!pads[a]||!pads[b]||a===b)return blank;
  const matrix=matrixFor(p).map(row=>row.slice());
  // A two-lead meter cannot certify isolation while probing a single net.
  // Only continuity between distinct intended nets identifies a short.
  const crossNet=(a<2)!==(b<2);
  // The unprobed pads float, so their net currents must be zero.
  for(let i=0;i<4;i++){
    if(i===a||i===b)continue;
    const row=matrix[i],total=row[0]+row[1]+row[2]+row[3];
    if(!total)continue;
    for(let j=0;j<4;j++)for(let k=0;k<4;k++){
      if(i!==j&&i!==k&&j!==k)matrix[j][k]+=row[j]*row[k]/total;
    }
    for(let j=0;j<4;j++)row[j]=matrix[j][i]=0;
  }
  const g=matrix[a][b];
  if(!(g>0))return blank;
  return {status:crossNet?'short':'ok',ohms:sheet/g,sheet};
}
