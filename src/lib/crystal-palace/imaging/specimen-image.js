import {format,rasterAtlas,preset,scaleBar} from './atlas/loader.mjs';
// A camera samples a physical plane in µm. The image centre is the stage
// datum, and only the final projection changes handedness (+Y points up).
import {detector} from './specimen-geometry.js';

function rotate(x,y,q){
  switch(q&3){
    case 1:return [y,-x];
    case 2:return [-x,-y];
    case 3:return [-y,x];
    default:return [x,y];
  }
}
export function toField([x,y],v,w,h){
  const [u,t]=rotate(x-(v.x??0),y-(v.y??0),v.turn),k=w/(v.fov??1400);
  return [w/2+u*k,h/2-t*k];
}
export function fromField([u,t],v,w,h){
  const k=(v.fov??1400)/w,[x,y]=rotate((u-w/2)*k,(h/2-t)*k,-v.turn);
  return [(v.x??0)+x,(v.y??0)+y];
}

// Two separable, fractional box convolutions approximate a Gaussian. The
// fractional endpoints keep a subpixel change of focus continuous. Each
// pass has half the desired variance, using the actual voxel depth here.
function convolve(input,output,along,across,rowStep,colStep,radii,scratch){
  // Scatter each source into the detector with a variable radius. Using
  // destination depth alone makes raised wires vanish at focus edges.
  // Prefix differences keep each scan line linear in length at all radii.
  const offset=along+1;
  for(let j=0,start=0;j<across;j++,start+=rowStep){
    scratch.fill(0);
    for(let i=0,k=start;i<along;i++,k+=colStep){
      const r=radii[k],n=Math.floor(r),f=r-n;
      const l=Math.max(0,i-n),h=Math.min(along,i+n+1);
      const w=1/(2*r+1),m=input[k]*w;
      scratch[l]+=m;scratch[h]-=m;
      scratch[l+offset]+=w;scratch[h+offset]-=w;
      if(l>0){
        scratch[l-1]+=m*f;scratch[l]-=m*f;
        scratch[l+offset-1]+=w*f;scratch[l+offset]-=w*f;
      }
      if(h<along){
        scratch[h]+=m*f;scratch[h+1]-=m*f;
        scratch[h+offset]+=w*f;scratch[h+offset+1]-=w*f;
      }
    }
    let sum=0,weight=0;
    for(let i=0,k=start;i<along;i++,k+=colStep){
      sum+=scratch[i];weight+=scratch[offset+i];
      output[k]=sum/weight;
    }
  }
}
// The in-focus PSF usually fits in three pixels. With var <= 2/3,
// the two adjacent weights are both var/2. Compute these directly and
// preserve unit response at image borders and steps in specimen depth.
function narrow(input,output,along,across,rowStep,colStep,weights){
  for(let j=0,start=0;j<across;j++,start+=rowStep){
    let prev=0,a=0,next=input[start],b=weights[start];
    for(let i=0,k=start;i<along;i++,k+=colStep){
      const value=next,mid=1-2*b;
      next=i+1<along?input[k+colStep]:0;
      const c=i+1<along?weights[k+colStep]:0;
      output[k]=(prev*a+value*mid+next*c)/(a+mid+c);
      prev=value;a=b;b=c;
    }
  }
}
function radius(variance){
  // Solve sum_{-n}^n i² plus fractional outer samples for this variance.
  const n=Math.floor((Math.sqrt(1+12*variance)-1)/2);
  return n+(variance-n*(n+1)/3)*(2*n+1)/(2*((n+1)*(n+1)-variance));
}
const palettes={
  bright:[[2,5,8],[24,43,60],[64,86,108],[145,168,179],[197,181,113],[249,204,105],[255,252,221]],
  dark:[[0,1,4],[7,19,27],[12,45,56],[19,84,97],[58,147,135],[162,228,184],[250,255,240]],
  phase:[[4,7,10],[42,54,61],[91,103,107],[146,155,154],[173,186,183],[211,216,208],[255,255,242]],
  fluor:[[0,0,0],[1,11,9],[3,60,43],[5,121,68],[25,194,115],[85,249,151],[232,255,194]],
  sted:[[0,0,0],[16,2,16],[63,5,60],[134,9,117],[220,39,162],[247,128,198],[255,232,245]],
  'two-photon':[[0,0,0],[28,1,5],[86,11,12],[150,35,14],[233,87,20],[255,186,57],[255,247,183]],
  sheet:[[0,0,0],[1,10,20],[8,37,76],[0,101,149],[5,172,188],[92,231,221],[224,255,234]],
  lattice:[[0,0,0],[12,2,28],[39,16,86],[87,38,148],[146,91,214],[202,176,244],[249,245,255]],
  sim:[[0,0,0],[6,8,15],[13,50,67],[22,105,138],[40,163,197],[114,215,224],[243,255,244]],
  false:[[0,0,0],[41,20,85],[103,34,124],[161,49,112],[220,87,63],[249,164,43],[255,253,186]],
  height:[[8,19,36],[29,51,91],[40,100,141],[53,152,163],[204,197,103],[248,175,74],[255,248,211]],
  gray:[[0,0,0],[42,42,42],[85,85,85],[128,128,128],[170,170,170],[213,213,213],[255,255,255]]
};
const lut={};
for(const [key,points] of Object.entries(palettes)){
  const table=new Uint8ClampedArray(256*3);
  for(let n=0;n<256;n++){
    const u=n*(points.length-1)/255,base=Math.min(points.length-2,Math.floor(u));
    for(let k=0;k<3;k++)table[n*3+k]=points[base][k]+(u-base)*(points[base+1][k]-points[base][k]);
  }
  lut[key]=table;
}
lut.confocal=lut.fiber=lut.fluor;
lut.sem=lut.tem=lut.ct=lut.gray;

// These are synthetic contrast transfer models. The acquisition terms
// operate in specimen coordinates. Detector pickup and noise live in
// pixel coordinates, so a saved view reproduces a frame exactly.
export function raster(spec,w,h,v={}){
  if(spec?.format===format)return rasterAtlas(spec,w,h,v);
  const size=w*h,rgba=new Uint8ClampedArray(size*4);
  const read=detector(spec),mode=v.mode??'bright',palette=lut[mode]??lut.bright;
  const pitch=(v.fov??1400)/w,z=v.z??0,slab=(v.thickness??1)/2;
  const dof=v.section?0:v.dof??0,low=v.section?z-slab:-Infinity,high=v.section?z+slab:Infinity;
  const base=Math.max(0,v.blur??0)/pitch,motion=Math.max(0,v.blurX??0)/pitch;
  const blurred=dof>0||base>0||motion>0;
  const rx=blurred?new Float32Array(size):null,ry=motion&&blurred?new Float32Array(size):rx;
  const signal=new Float32Array(size),intensity=new Float32Array(size);
  let maxWeight=(base*base+motion*motion)*.25;
  if(blurred&&!dof){
    ry.fill(base*base*.25);
    if(motion)rx.fill(maxWeight);
  }
  const [x0,y0]=fromField([.5,.5],v,w,h);
  const [a,b]=rotate(pitch,0,-v.turn),[c,d]=rotate(0,-pitch,-v.turn);
  const {beam,fringe,parallax=0,gain=1,noise=.025}=v;
  // The exact average of the three equal exposures (fringe = −2) is 1.
  const illuminate=Number.isInteger(fringe)&&fringe>=0;
  const coeff=beam?-.5/(beam.sigma*beam.sigma):0;
  const colorDepth=mode==='height';
  const surfaceMode=mode==='sem'||mode==='dark'||mode==='phase';
  const emit=palette===lut.fluor||mode==='sheet'||mode==='lattice'||mode==='sim'||mode==='sted'||mode==='two-photon';
  let cursor=0;
  for(let j=0;j<h;j++){
    let x=x0+j*c,y=y0+j*d;
    for(let i=0;i<w;i++,cursor++,x+=a,y+=b){
      let m=read(x,y,low,high);
      // First-order orthographic stereo relief. The displacement changes
      // with the local depth and vanishes in the plane of convergence.
      if(parallax&&m)m=read(x-parallax*(read.top-z),y,low,high);
      const top=read.top;
      if(blurred&&dof){
        const q=m?Math.min(12,Math.abs(z-top)/dof):0;
        const weight=(base*base+q*q)*.25;
        ry[cursor]=weight;
        if(motion)rx[cursor]=weight+motion*motion*.25;
        maxWeight=Math.max(maxWeight,rx[cursor]);
      }
      if(mode==='tem')m=Math.exp(-2.8*m);
      else if(colorDepth&&m)m=.45+.09*Math.sign(top)*Math.log1p(5*Math.abs(top));
      else if(emit)m=m*m;
      if(beam)m*=Math.exp(coeff*((x-beam.x)**2+(y-beam.y)**2));
      if(illuminate)m*=1+.65*Math.cos((x/36+fringe/3)*2*Math.PI);
      signal[cursor]=m;
    }
  }
  let values=signal,temp=intensity;
  if(surfaceMode){
    for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
      const left=signal[i?k-1:k],right=signal[i===w-1?k:k+1];
      const up=signal[j?k-w:k],down=signal[j===h-1?k:k+w];
      const direct=left-right+.66*(up-down),edge=Math.sqrt((left-right)**2+(up-down)**2);
      if(mode==='dark')temp[k]=edge*1.52+.06*signal[k];
      else if(mode==='phase')temp[k]=(signal[k]||edge) ? .41+signal[k]*.22-direct*.75 : 0;
      else temp[k]=signal[k]*.77+.25*edge-.15*direct;
    }
    values=intensity;temp=signal;
  }
  if(blurred){
    const small=maxWeight<=1/3,pass1d=small?narrow:convolve;
    if(!small){
      for(let k=0;k<size;k++){
        ry[k]=radius(2*ry[k]);
        if(motion)rx[k]=radius(2*rx[k]);
      }
    }
    const scratch=small?null:new Float64Array((Math.max(w,h)+1)*2);
    for(let pass=0;pass<2;pass++){
      pass1d(values,temp,w,h,w,1,rx,scratch);
      pass1d(temp,values,h,w,1,w,ry,scratch);
    }
  }
  let seed=(v.seed??0)|0;
  for(let i=0;i<size;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const m=values[i]*gain,grain=(seed/4294967296-.5)*noise*(.25+m);
    const index=3*Math.max(0,Math.min(255,Math.round(255*(m+grain))));
    const k=i*4;
    if(gain>0){
      rgba[k]=palette[index];rgba[k+1]=palette[index+1];rgba[k+2]=palette[index+2];
    }
    rgba[k+3]=255;
  }
  return rgba;
}

// A scratch canvas honors clipping, transforms and compositing of the
// destination. It is reused without retaining a GL texture per acquisition.
let scratch;
export function drawImage(ctx,spec,x,y,w,h,v={}){
  if(!spec||!(w>0&&h>0)||typeof document==='undefined')return;
  const width=Math.max(1,Math.round(w)),height=Math.max(1,Math.round(h));
  scratch??=document.createElement('canvas');
  if(scratch.width!==width||scratch.height!==height){scratch.width=width;scratch.height=height;}
  const brush=scratch.getContext('2d'),frame=brush?.createImageData?.(width,height);
  if(!frame?.data)return;
  frame.data.set(raster(spec,width,height,v));
  brush.putImageData(frame,0,0);
  ctx.drawImage(scratch,x,y,w,h);
  if(v.scale){
    const isAtlas=spec.format===format;
    const fov=isAtlas?(v.fov??v.span??preset(spec,v.field??spec.fields[0].id,v.mode==='sem'?'sem':'light',v.site??spec.initial,w/h).span):(v.fov??1400);
    const l=isAtlas?scaleBar(fov,w).um:([1000,500,200,100,50,20,10,5,2,1].find(n=>n<=.25*fov)??1);
    const length=w*l/fov,px=Math.min(20,Math.max(11,w/18));
    ctx.save();
    ctx.fillStyle='#06121dbb';ctx.fillRect(x,y+h-px*1.5,length+px*5,px*1.5);
    ctx.fillStyle='#fff7d7';ctx.fillRect(x+7,y+h-px*.8,length,3);
    ctx.font='bold '+px+'px Arial';ctx.textBaseline='middle';ctx.textAlign='left';
    ctx.fillText(l+' µm',x+length+13,y+h-px*.73,px*4);
    ctx.restore();
  }
}
