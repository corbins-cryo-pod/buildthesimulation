// Moving a cast between frames is a six degree-of-freedom registration.
// Axes in mm agree with the foundry (+X right, +Y away, +Z up). The base
// origin is the centre of the carrier, 18 mm above its underside.
import {scanner} from '../imaging/volume-ct.js';
import {sliceRaster} from '../imaging/volume.js';

export const markers=[[-44,30,-5],[43,29,2],[38,-28,-2],[-40,-28,6]];
export const witness=[12,-6,10]; // excluded from the fit
export const round=x=>Math.round(x*1e6)/1e6;
const radians=Math.PI/180;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const minus=(a,b)=>a.map((v,i)=>v-b[i]);
const plus=(a,b)=>a.map((v,i)=>v+b[i]);
const multiply=(a,b)=>a.map(row=>row.map((_,i)=>dot(row,[b[0][i],b[1][i],b[2][i]])));
const transpose=r=>r.map((_,i)=>r.map(row=>row[i]));
const rotate=(r,p)=>r.map(row=>dot(row,p));
export const transform=({r,t},p)=>plus(rotate(r,p),t);
export function inverse({r,t}){
  const rt=transpose(r);
  return {r:rt,t:rotate(rt,t).map(x=>-x)};
}
export function pose({x=0,y=0,z=0,yaw=0,pitch=0,roll=0}){
  const [a,b,c]=[yaw,pitch,roll].map(d=>d*radians);
  const [u,v,w]=[a,b,c].map(Math.cos),[l,m,n]=[a,b,c].map(Math.sin);
  const r=multiply(multiply([[u,-l,0],[l,u,0],[0,0,1]],[[1,0,0],[0,v,-m],[0,m,v]]),
    [[w,0,n],[0,1,0],[-n,0,w]]);
  return {r,t:[x,y,z]};
}

// Diagonalise the real symmetric Horn matrix. Solving for the greatest
// algebraic eigenvalue (not the largest magnitude) avoids sign ambiguity
// at half turns and guarantees a proper rotation instead of a reflection.
function eigenvector(a){
  const v=a.map((row,i)=>row.map((_,j)=>+(i===j)));
  for(let sweep=0;sweep<24;sweep++){
    let done=true;
    for(let p=0;p<3;p++)for(let q=p+1;q<4;q++){
      if(Math.abs(a[p][q])<1e-13)continue;
      done=false;
      const theta=.5*Math.atan2(2*a[p][q],a[q][q]-a[p][p]);
      const c=Math.cos(theta),s=Math.sin(theta);
      for(const row of a){
        const u=row[p],w=row[q];row[p]=c*u-s*w;row[q]=s*u+c*w;
      }
      for(let i=0;i<4;i++){
        const u=a[p][i],w=a[q][i];a[p][i]=c*u-s*w;a[q][i]=s*u+c*w;
        const x=v[i][p],y=v[i][q];v[i][p]=c*x-s*y;v[i][q]=s*x+c*y;
      }
    }
    if(done)break;
  }
  const d=a.map((r,i)=>r[i]),j=d.indexOf(Math.max(...d));
  return v.map(r=>r[j]);
}
function centered(points){
  const origin=points.reduce(plus,[0,0,0]).map(n=>n/points.length);
  const v=points.map(p=>minus(p,origin));
  let area=0,scale=0;
  for(const a of v){
    scale=Math.max(scale,dot(a,a));
    for(const b of v)area=Math.max(area,dot(a,a)*dot(b,b)-dot(a,b)**2);
  }
  return scale>0&&area>scale*scale*1e-8?{origin,v}:null;
}
export function register(from,to){
  if(!Array.isArray(from)||!Array.isArray(to)||from.length!==to.length||from.length<3||
     [...from,...to].some(p=>!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)))return null;
  const a=centered(from),b=centered(to);
  if(!a||!b)return null;
  const [[xx,xy,xz],[yx,yy,yz],[zx,zy,zz]]=a.origin.map((_,j)=>
    b.origin.map((_,k)=>a.v.reduce((sum,p,i)=>sum+p[j]*b.v[i][k],0)));
  const [q,x,y,z]=eigenvector([
    [xx+yy+zz,yz-zy,zx-xz,xy-yx],
    [yz-zy,xx-yy-zz,xy+yx,zx+xz],
    [zx-xz,xy+yx,-xx+yy-zz,yz+zy],
    [xy-yx,zx+xz,yz+zy,-xx-yy+zz]
  ]);
  const r=[
    [1-2*(y*y+z*z),2*(x*y-q*z),2*(x*z+q*y)],
    [2*(x*y+q*z),1-2*(x*x+z*z),2*(y*z-q*x)],
    [2*(x*z-q*y),2*(y*z+q*x),1-2*(x*x+y*y)]
  ];
  const t=minus(b.origin,rotate(r,a.origin));
  const errors=from.map((p,i)=>Math.hypot(...minus(transform({r,t},p),to[i])));
  return {r,t,rms:Math.sqrt(errors.reduce((s,d)=>s+d*d,0)/errors.length)};
}
export function measure(deck,i){
  // Fiducial D can be deliberately displaced in the readout. The E bead
  // remains a separate physical target even during a bad calibration.
  const p=transform(pose(deck),markers[i]??witness);
  if(deck.fault&&i===3)p[0]+=4;
  return p.map(x=>Math.round(x*20)/20);
}
export function solve(points,check){
  const fit=register(markers,points);
  if(!fit||!check)return null;
  const error=Math.hypot(...minus(transform(fit,witness),check));
  const correct=inverse(fit);
  return {r:fit.r,t:fit.t,yaw:round(Math.atan2(-fit.r[0][1],fit.r[1][1])/radians),
    rms:round(fit.rms),error:round(error),ok:fit.rms<=.2&&error<=.35,
    target:transform(correct,check).map(round)};
}

// A mechanical cross-slide carries a rigid, inert cast. The camera observes
// its centre as the shoe cams alternate. A hole in the time series has no
// ordinate, velocity or implied straight connecting segment.
export const count=25;
export function drive(mode,i){
  const a=i/(count-1);
  return [36*(a-.5),[2.5,5,2.5,0][mode]*Math.sin(4*Math.PI*a),0];
}
export function travel(deck){
  const m=pose(deck);
  const samples=Array.from({length:count},(_,i)=>i===12&&deck.mode===2?null:
    transform(m,drive(deck.mode,i)).map(round));
  return {samples,dt:.1,source:'15-03',synthetic:true};
}
export function recover(track,fit){
  if(!fit?.ok)return null;
  const frame=inverse(fit);
  const local=track.samples.map(p=>p&&transform(frame,p).map(round));
  let distance=0,intervals=0;
  for(let i=1;i<local.length;i++)if(local[i]&&local[i-1]){
    distance+=Math.hypot(...minus(local[i],local[i-1]));
    intervals++;
  }
  const seconds=round(intervals*track.dt);
  return {local,distance:round(distance),seconds,speed:seconds?round(distance/seconds):null};
}

// Synthetic insets in a transparent cast. All coefficients are arbitrary,
// unitless contrast controls. The modalities share the same shape field.
export const lobes=[
  [-14,0,0,17,22,12],[14,0,0,17,22,12],[-11,-16,1,13,10,8],
  [11,-16,1,13,10,8],[0,12,-5,10,12,6],[0,-4,-3,9,14,5]
];
const clamp=x=>Math.max(0,Math.min(1,x));
const unit=(x,y,z,[a,b,c,u,v,w])=>((x-a)/u)**2+((y-b)/v)**2+((z-c)/w)**2;
const shell=[0,0,0,36,28,16];
function density(x,y,z){
  const f=unit(x,y,z,shell);
  if(f>1)return 0;
  if(f>.87)return .91;
  if(x*x+((y+2)*.6)**2+((z+3)*1.2)**2<18)return .14;
  for(let i=lobes.length-1;i>=0;i--)if(unit(x,y,z,lobes[i])<1)return .33+.05*i;
  return .24;
}
function conduit(x,y,z){
  const d=y-6*Math.sin(x/8)-2;
  return Math.exp(-.13*(d*d+z*z));
}
function response(id,x,y,z,m){
  const d=density(x,y,z);
  if(id==='15-05'){ // Two contrast weightings and one difference map
    const a=d>.87?.09:d===0?0:1.2*d,b=d>.87?.14:d===0?0:1-d;
    return m===0?a:m===1?b:m===2?Math.abs(a-b):d;
  }
  if(id==='15-06')return d;
  if(id==='15-07'||id==='15-08'){
    // Finite-difference interface echo and deterministic granular texture.
    const k=Math.sin(x*625.46+y*183.34+z*1023.28);
    const edge=Math.abs(d-density(x,y-.9,z));
    const echo=(1.1*edge+.43*d)*(.9+.28*k)*Math.exp(-(28-y)/75);
    if(id==='15-07')return echo*[1,1.6,2.2,3.1][m];
    // Sampled signal power after subtracting the ensemble mean.
    const amplitude=conduit(x,y,z)*[.4,.7,1,0][m];
    return d?echo*.48+.5*amplitude*amplitude:0;
  }
  const source=Math.exp(-((x-witness[0])**2+(y-witness[1])**2)/65);
  return m===3||!d?.16*d:.16*d+[.35,.7,1.35][m]*source*Math.exp(-.04*(16-witness[2]));
}
let ct;
export const width=111,height=75,pitch=1.28;
const rasters=new WeakMap();
// The detector plane follows the keyed stage. A raw image is offset and
// rotated by the physical pose. Re-registration uses only measured marks.
// The optional inset is a scaled XY display adapter for an archived device
// stack. Its actual plane is read through the Phase V reconstruction code.
export function imagePlane(scan,index){
  let cache=rasters.get(scan);
  if(!cache){cache=[];rasters.set(scan,cache);}
  if(cache[index])return cache[index];
  const {id,deck,insert}=scan;
  const z=(index-8)*1.5;
  const slice=insert?sliceRaster(insert,index):null;
  if(index<0||index>16||!Number.isInteger(index)||slice?.valid===false)
    return {valid:false,z:null,pixels:null};
  const pixels=new Uint8ClampedArray(width*height);
  const frame=pose(deck),back=inverse(frame);
  let sum=0;
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const x=(i-(width-1)/2)*pitch,y=((height-1)/2-j)*pitch;
    const a=back.r[0],b=back.r[1],c=back.t;
    // Stage planes are parallel at the image detectors (no pitch/roll).
    const u=a[0]*x+a[1]*y+c[0],v=b[0]*x+b[1]*y+c[1];
    let signal=response(id,u,v,z,deck.mode);
    if(slice){
      const k=Math.round(u*slice.width/48+(slice.width-1)/2);
      const l=Math.round(-v*slice.width/48+(slice.height-1)/2);
      if(k>=0&&l>=0&&k<slice.width&&l<slice.height)signal=slice.pixels[l*slice.width+k]/255;
    }
    pixels[j*width+i]=255*clamp(signal);
  }
  let values=pixels;
  if(id==='15-06'&&!slice){
    const n=[12,36,72][deck.mode];
    if(!ct||ct.views!==n)ct=scanner(width,height,n);
    values=ct.reconstruct(ct.project(pixels));
  }
  for(const p of values)sum+=p;
  return cache[index]={pixels:values,valid:true,z:slice?insert.volume.center+(index-8)*insert.volume.dz:z,
    mean:round(sum/(width*height)/255)};
}
