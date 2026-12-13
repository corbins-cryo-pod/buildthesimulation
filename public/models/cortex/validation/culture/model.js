// A threshold competition model. All drive quantities are dimensionless.
// No voltage, charge, firing probabilities or simultaneous field predictions.
export const width=3850,height=2100;
export const defaults={pitch:17.5,w:5,h:9,radius:14,uncertainty:.10,length:0,strength:.3,areaLimit:false,law:'squared'};
export const schema='palace-culture/1';
export const presets=[
  {pitch:35,w:5,h:9,label:'Wider grid'},
  {pitch:17.5,w:5,h:9,label:'Published geometry'},
  {pitch:13.5,w:3,h:7.5,label:'Dense geometry'},
  {pitch:10,w:9,h:9,label:'Projected grid'}
];

export function population(count=10000,seed=71){
  if(!Number.isInteger(count)||count<1||count>50000||!Number.isInteger(seed))throw Error('Invalid population.');
  let x=seed>>>0;
  function rand(){
    let t=x=(x+0x6d2b79f5)>>>0;
    t=Math.imul(t^t>>>15,t|1);
    t^=t+Math.imul(t^t>>>7,t|61);
    return ((t^t>>>14)>>>0)/4294967296;
  }
  return Array.from({length:count},()=>({
    x:rand()*width,y:rand()*height,q:1.5**(2*rand()-1),z:4+2*rand(),angle:2*Math.PI*rand()
  }));
}
export function grid(pitch){
  const cols=Math.floor(width/pitch),rows=Math.floor(height/pitch);
  return {cols,rows,ox:(width-(cols-1)*pitch)/2,oy:(height-(rows-1)*pitch)/2};
}
const clamp=(x,n)=>Math.max(0,Math.min(x,n-1));
const levels=20;

export function simulate(cells,opts={}){
  const {pitch,w,h,radius,uncertainty:u,length,strength,areaLimit,law}={...defaults,...opts};
  if(![pitch,w,h,radius,u,length,strength].every(Number.isFinite)||pitch<6||pitch>300||
    w<=0||h<=0||w>pitch||h>pitch||radius<=0||radius>50||u<0||u>.5||
    length<0||length>3000||strength<0||strength>1||!cells.length||!['squared','linear'].includes(law))
    throw Error('Unsupported grid, threshold or axon setting.');
  const {cols,rows,ox,oy}=grid(pitch),size=cols*rows,N=cells.length;
  const cap=areaLimit?Math.min(1,w*h/45):1;
  const scale=radius**2+25+106/12; // 5 × 9 reference at a 5 µm clearance
  // The alternate distance law retains the same median reference range.
  const threshold=(q,d2)=>law==='linear'?q*Math.sqrt(d2/scale):(q/scale)*d2;
  const extent=(q,v)=>law==='linear'?scale*(v/q)**2:v/(q/scale);
  const spread=(w*w+h*h)/12;
  const owner=new Int32Array(size).fill(-1);
  const firstT=new Float64Array(size).fill(Infinity),secondT=new Float64Array(size).fill(Infinity);
  const nearestSite=new Int32Array(N),reachT=new Float64Array(N);
  const selected=new Int32Array(N).fill(-1),status=new Uint8Array(N);
  // Keep the two strongest distinct identities at each site, irrespective of
  // whether their AIS or passing axon is more susceptible there.
  function offer(k,id,t){
    if(owner[k]===id){firstT[k]=Math.min(t,firstT[k]);return;}
    if(t<firstT[k]){
      secondT[k]=firstT[k];firstT[k]=t;owner[k]=id;
    }else if(t<secondT[k]){secondT[k]=t;}
  }
  const ceiling=cap/(1-u);
  let reach=0,stableReach=0;
  for(let id=0;id<N;id++){
    const {x,y,q,z,angle}=cells[id];
    if(!(q>0&&z>0&&x>=0&&x<=width&&y>=0&&y<=height&&[x,y,q,z,angle].every(Number.isFinite)))
      throw Error('Invalid culture cell.');
    const base=z*z+spread;
    const sx=(x-ox)/pitch,sy=(y-oy)/pitch;
    const a=clamp(Math.round(sx),cols),b=clamp(Math.round(sy),rows);
    const nt=reachT[id]=threshold(q,base+(oy+b*pitch-y)**2+(ox+a*pitch-x)**2);
    nearestSite[id]=a+cols*b;
    if(nt<=cap){
      selected[id]=nearestSite[id];status[id]=1;reach++;
      if(nt*(1+u)<=cap)stableReach++;
    }
    // Enumerate all sites that could ever matter, even competitors with
    // nominal thresholds above the cap but within the uncertainty band.
    const r=Math.sqrt(Math.max(0,extent(q,ceiling)-base))/pitch;
    const il=Math.max(0,Math.ceil(sx-r)),ih=Math.min(cols-1,Math.floor(sx+r));
    const jl=Math.max(0,Math.ceil(sy-r)),jh=Math.min(rows-1,Math.floor(sy+r));
    for(let j=jl;j<=jh;j++){
      const dy=oy+j*pitch-y,v=base+dy*dy;
      for(let i=il;i<=ih;i++){
        const dx=ox+i*pitch-x,t=threshold(q,v+dx*dx);
        if(t<=ceiling)offer(i+cols*j,id,t);
      }
    }
    if(!length||!strength)continue;
    // A continuous projected segment. Enumerate a narrow band by splitting
    // the line into shorter bounding boxes, then use exact point-to-segment distance.
    const reach2=extent(q,ceiling*strength)-base;
    if(reach2<0)continue;
    const rad=Math.sqrt(reach2),cx=Math.cos(angle),cy=Math.sin(angle);
    const pieces=Math.ceil(length/(pitch*2));
    for(let part=0;part<pieces;part++){
      const s=length*part/pieces,e=length*(part+1)/pieces;
      const xa=x+s*cx,xb=x+e*cx,ya=y+s*cy,yb=y+e*cy;
      const x0=Math.max(0,Math.ceil((Math.min(xa,xb)-rad-ox)/pitch));
      const x1=Math.min(cols-1,Math.floor((Math.max(xa,xb)+rad-ox)/pitch));
      const y0=Math.max(0,Math.ceil((Math.min(ya,yb)-rad-oy)/pitch));
      const y1=Math.min(rows-1,Math.floor((Math.max(ya,yb)+rad-oy)/pitch));
      for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
        const dx=ox+i*pitch-x,dy=oy+j*pitch-y;
        const d=Math.min(length,Math.max(0,dx*cx+dy*cy));
        const ds=(dx-cx*d)**2+(dy-cy*d)**2;
        if(ds<=reach2)offer(i+cols*j,id,threshold(q,base+ds)/strength);
      }
    }
  }
  // A site has at most one cell with an exclusive amplitude interval. A
  // passing axon can veto another cell's claim, never create its own AIS claim.
  const scores=new Float64Array(N).fill(-Infinity);
  const bestT=reachT.slice(),rivals=new Float64Array(N).fill(Infinity);
  const nearestOK=new Uint8Array(N),flags=new Uint32Array(N);
  const commonCounts=new Uint32Array(levels),nearCounts=new Uint32Array(levels);
  let solo=0,robust=0,nearest=0;
  for(let k=0;k<size;k++){
    const id=owner[k];if(id<0||!status[id])continue;
    const c=cells[id],dx=ox+(k%cols)*pitch-c.x,dy=oy+Math.floor(k/cols)*pitch-c.y;
    const t=threshold(c.q,c.z*c.z+spread+dy*dy+dx*dx);
    const rival=secondT[k];
    if(t>cap||t>=rival)continue;
    const low=(1+u)*t,high=(1-u)*rival;
    const ok=low<=cap&&low<high;
    const score=Math.min(high,cap)-low;
    if(score>scores[id]||(ok&&status[id]<3)){
      if(!ok&&status[id]===3)continue;
      scores[id]=score;status[id]=ok?3:2;selected[id]=k;bestT[id]=t;rivals[id]=rival;
    }
    if(!ok)continue;
    const near=k===nearestSite[id];
    if(near)nearestOK[id]=1;
    for(let j=0;j<levels;j++){
      const level=cap*(j+1)/levels;
      if(level<low||level>=high)continue;
      if(near)nearCounts[j]++;
      if(!(flags[id]&(1<<j))){commonCounts[j]++;flags[id]|=(1<<j);}
    }
  }
  for(let id=0;id<N;id++){
    if(status[id]>=2)solo++;
    if(status[id]===3)robust++;
    if(nearestOK[id])nearest++;
    if(status[id]===1){
      const k=nearestSite[id];
      rivals[id]=owner[k]===id?secondT[k]:firstT[k];
    }
  }
  const common=Math.max(...commonCounts),commonNear=Math.max(...nearCounts);
  const bestLevel=cap*(1+commonCounts.indexOf(common))/levels;
  return {schema,cells,pitch,w,h,radius,uncertainty:u,length,strength,areaLimit,law,cols,rows,ox,oy,cap,
    reach,stableReach,solo,robust,nearest,common,commonNear,bestLevel,status,selected,bestT,rivals};
}
export function summary(run){
  const {cells,status,selected,bestT,rivals,...metrics}=run;
  return {...metrics,n:cells.length,sites:run.cols*run.rows};
}
