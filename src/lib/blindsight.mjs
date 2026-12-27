// Educational spatial model. Coordinates belong to the field of view, not a brain.
export const counts = [96, 256, 1024, 1680, 3072, 10000, 25000];
export const initial = Object.freeze({
  sites:1680, encoder:'contrast', spread:0.16, field:20, loss:10,
  threshold:20, scatter:0.08, density:45, offset:0, side:'both', seed:7
});
export const ranges = {
  spread:[0.04,0.6,0.01], field:[8,40,1], loss:[0,100,1], threshold:[0,95,1],
  scatter:[0,1,0.01], density:[0,80,5], offset:[-8,8,0.25], seed:[1,9999,1]
};
export function settings(params) {
  const state={...initial, sites:Number(initial.sites), seed:Number(initial.seed)};
  for (const [key,[a,b,step]] of Object.entries(ranges)) {
    const raw = params.get('bs_'+key), v = Number(raw);
    if(raw && Number.isFinite(v) && v>=a && v<=b)
      state[key]=Number((Math.round((v-a)/step)*step+a).toFixed(3));
  }
  const n=Number(params.get('bs_sites'));
  if (counts.includes(n)) state.sites=n;
  for (const [key,list] of [['side',['both','left','right']],['encoder',['contrast','edges','light','binary']]]) {
    const value=params.get('bs_'+key);
    if(list.includes(value)) state[key]=value;
  }
  return state;
}
export function seriesURL(path,config){
  const q = new URLSearchParams();
  for (const key of Object.keys(initial)) q.set('bs_'+key,config[key]);
  return path+'?'+q.toString();
}
export function encode(pixels,n,method) {
  const y=new Float32Array(n*n), out=new Float32Array(n*n);
  for(let j=0;j<y.length;j++){
    y[j]=(.2126*pixels[4*j]+.7152*pixels[4*j+1]+.0722*pixels[4*j+2])/255;
  }
  if(method==='light') return y;
  const radius=Math.max(1,Math.round(n/135));
  for(let k=0;k<y.length;k++){
    if(method==='binary'){out[k]=y[k]>=.5 ? 1 : 0; continue;}
    const x=k%n, r=Math.floor(k/n);
    const left=x<radius?k:k-radius, right=x>=n-radius?k:k+radius;
    const up=r<radius?k:k-radius*n, down=r>=n-radius?k:k+radius*n;
    const edge = Math.min(1,1.85*Math.hypot(y[left]-y[right],y[up]-y[down]));
    out[k]=method==='edges'?edge:Math.min(1,edge*.85+y[k]*y[k]*.65);
  }
  return out;
}
function random(seed){
  let x=seed>>>0;
  return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296};
}
// Each row gets either floor or ceil(sites/rows) points. Jitter and losses are
// paired across encoder/field/width changes. All spots keep the same peak gain.
export function mapSites(values,n,s){
  const sites=[],rand=random(s.seed),rows=Math.round(Math.sqrt(s.sites));
  let available=0,active=0;
  for(let j=0;j<rows;j++){
    const cols=Math.floor(s.sites*(j+1)/rows)-Math.floor(s.sites*j/rows);
    for(let i=0;i<cols;i++){
      const x0=(i+.5+.64*(rand()-.5))/cols-.5, y0=(j+.5+.64*(rand()-.5))/rows-.5;
      const r=2*Math.max(Math.abs(x0),Math.abs(y0));
      const scale=1-s.density/100*(1-r);
      const u=.5+x0*scale, v=.5+y0*scale;
      const missing=rand()<s.loss/100;
      const x=(u+(rand()*2-1)*s.scatter/s.field)*n-.5;
      const y=(v+(rand()*2-1)*s.scatter/s.field)*n-.5;
      const sx=u+s.offset/s.field;
      const inside = (s.side==='both'||(s.side==='left'?u<.5:u>=.5));
      const z=inside && sx>=0 && sx<1 ? values[Math.floor(v*n)*n+Math.floor(sx*n)] : 0;
      const a=missing || z<s.threshold/100 ? 0 : z;
      const sigma=s.spread*(1+Math.hypot(u-.5,v-.5)*s.field/10)*n/s.field;
      if(inside && !missing)available++;
      if(a>0)active++;
      sites.push({u,v,x,y,a,sigma,missing,inside});
    }
  }
  return {sites,available,active};
}
const lut=Float32Array.from({length:4097},(_,i)=>Math.exp(-i*4.5/4096));
export function renderSites(map,n){
  const total=new Float32Array(n*n),peak=new Float32Array(n*n);
  const window=new Float32Array(n);
  for (const {x,y,a,sigma} of map.sites){
    if(!a)continue;
    const d=3*sigma, b=4096/(d*d);
    const minX=Math.max(0,Math.ceil(x-d)), maxX=Math.min(n-1,Math.floor(x+d));
    const minY=Math.max(0,Math.ceil(y-d)), maxY=Math.min(n-1,Math.floor(y+d));
    for(let i=minX;i<=maxX;i++) window[i]=b*(i-x)*(i-x);
    for(let j=minY;j<=maxY;j++){
      const z=b*(j-y)*(j-y);
      for(let i=minX,k=n*j+minX;i<=maxX;i++,k++){
        const r=Math.round(z+window[i]);
        if(r>4096)continue;
        const light=a*lut[r];
        total[k]+=light;
        if(light>peak[k])peak[k]=light;
      }
    }
  }
  let lit=0,mixed=0;
  const image=new Uint8ClampedArray(n*n*4);
  for(let i=0;i<total.length;i++){
    const t=total[i];
    // Soft saturation. Brightness units have no clinical calibration.
    const intensity = 1-Math.exp(-1.55*t);
    if(intensity>=.25){lit++; if(peak[i]<.75*t)mixed++;}
    image[4*i]=5+250*intensity;image[4*i+1]=7+246*intensity;
    image[4*i+2]=9+232*intensity;image[4*i+3]=255;
  }
  return {image,lit,mixed};
}
// Two idealized peaks in separate coordinate systems. Relative potential is
// the sum for two equal point sources sampled along a parallel line.
export function twoSources(x,d,h) {
  return h/Math.hypot(x-d/2,h)+h/Math.hypot(x+d/2,h);
}
export function twoSpots(x,d,sigma,lag,t,tau){
  const envelope = start => t<start?0:Math.exp(-(t-start)/tau);
  return envelope(0)*Math.exp(-.5*((x+d/2)/sigma)**2)
       + envelope(lag)*Math.exp(-.5*((x-d/2)/sigma)**2);
}

// Locate the nearest available sample in the undistorted visual field.
export function nearestSite(map,u,v){
  let index=-1, best=Infinity;
  map.sites.forEach((site,i)=>{
    if(site.missing || !site.inside) return;
    const d=(site.u-u)**2+(site.v-v)**2;
    if(d<best){best=d;index=i;}
  });
  return index;
}
export function siteCoordinates(site,s,n) {
  const horizontal=(site.u-.5)*s.field, vertical=(.5-site.v)*s.field;
  return {
    horizontal, vertical, cameraX:horizontal+s.offset,
    spotX:((site.x+.5)/n-.5)*s.field, spotY:(.5-(site.y+.5)/n)*s.field,
    sigma:site.sigma*s.field/n
  };
}
