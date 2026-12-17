// Spatial scales are µm. Clinical or behavioral thresholds are not represented.
// This exact module drives the web worker, MP4 render and offline video checks.
export const N=240, W=2000, STEP=W/N
const f32=n=>new Float32Array(n),sqr=x=>x*x,PI=Math.PI
export function lattice(d) {
 const p=d.pitch, sites=[]
 for(let j=-64;j<=64;j++) for(let i=-64;i<=64;i++) {
  const y=j*p*Math.sqrt(3)/2,x=p*(i+.5*(j&1))
  if(Math.abs(x)+p/2<=950&&Math.abs(y)+p/Math.sqrt(3)<=950) sites.push([x,y])
 }
 return sites
}
export function decode(buf,m) {
 const n=m.ne*m.nv, f=new Float32Array(buf)
 if(f.length!==2*n+m.nr*3) throw Error('Incomplete radial tables')
 return {mean:f.subarray(0,n),next:f.subarray(n,2*n),r:f.subarray(2*n,2*n+m.nr),
         b:f.subarray(2*n+m.nr,2*n+2*m.nr),nfl:f.subarray(2*n+2*m.nr)}
}
export function linear(t,m,drive,carry){
 const x=Math.min(m.ne-1,Math.max(0,drive*(m.ne-1)/m.emax))
 const y=Math.min(m.nv-1,Math.max(0,carry*(m.nv-1)/m.vmax))
 const i=Math.min(m.ne-2,x|0),j=Math.min(m.nv-2,y|0),a=j*m.ne+i,b=a+m.ne,u=x-i,w=y-j
 return (1-w)*((1-u)*t[a]+u*t[a+1])+w*((1-u)*t[b]+u*t[b+1])
}
export function radial(v,r) {
 const x=r<120?r*10:r<400?1200+(r-120)*2:r<1200?1760+(r-400)*.5:2160+(r-1200)*.1
 const n=x|0
 if(n>=v.length-1) return v[v.length-1]
 return v[n]+(v[n+1]-v[n])*(x-n)
}
// sRGB camera samples to linear luminance, all three primaries.
const ramp=Float32Array.from({length:256},(_,i)=>i<=10?i/3294.6:Math.pow((i/255+.055)/1.055,2.4))
export function luminance(rgb,stride=4){
 const a=f32(N*N)
 for(let i=0,j=0;i<a.length;i++,j+=stride) a[i]=.2126*ramp[rgb[j]]+.7152*ramp[rgb[j+1]]+.0722*ramp[rgb[j+2]]
 return a
}

// Odd/even fine grid samples are at 1/4 and 3/4 of the parent interval.
// Recover near contributions exactly on each level and interpolate the far field.
function weights(f){
 return [-.5*f*(1-f)**2,1+f*f*(1.5*f-2.5),f*(.5+f*(2-1.5*f)),-.5*f*f*(1-f)]
}
function stencils(n){
 const a=weights(.75),b=weights(.25),I=[]
 for(let i=0;i<n;i++){
  let m=Math.floor(i*.5-.25),f=i%2?b:a
  // Use cubic extrapolation instead of edge replication at a boundary.
  if(m<1||m>n/2-3){
   const left=m<1?0:n/2-4
   const x=[0,1,2,3].map(j=>j+left),u=i*.5-.25
   I.push({x,w:x.map(j=>x.reduce((a,k)=>j===k?a:a*(u-k)/(j-k),1))})
  }else I.push({w:f,x:[m-1,m,m+1,m+2]})
 }
 return I
}
function interp(z,n,s,t){
 let x=s.x,y=t.x,w=s.w,v=t.w,q=0
 for(let j=0;j<4;j++){
  let a=y[j]*n
  q+=v[j]*(z[a+x[0]]*w[0]+z[a+x[1]]*w[1]+z[a+x[2]]*w[2]+z[a+x[3]]*w[3])
 }
 return q
}
function tile(n,prev,sites,k,extent,average) {
 const step=W/n, out=f32(n*n), s=prev?stencils(n):null, a=prev?.n||0
 const f=f32(a*a), ctr=new Int32Array(2*sites.length)
 const span=prev?2*extent: n
 const data=f32(sites.length*span*span)
 let i=0
 for(const [x,y] of sites) {
  let l=prev?Math.floor((x+1000)/step)-extent+1:0
  let t=prev?Math.floor((y+1000)/step)-extent+1:0
  const r=Math.min(n,l+span), b=Math.min(n,t+span)
  l=Math.max(0,l);t=Math.max(0,t)
  ctr[i*2]=l;ctr[i*2+1]=t
  if(prev){
   for(let j=s[t].x[0];j<=s[b-1].x[3];j++){
    let dy=sqr((j+.5)*2*step-1000-y)
    for(let u=s[l].x[0];u<=s[r-1].x[3];u++){
     f[j*a+u]=radial(k,Math.sqrt(dy+sqr((u+.5)*2*step-1000-x)))
    }
   }
  }
  let pos=i*span*span
  for(let j=t;j<b;j++){
   const dy=(j+.5)*step-1000-y
   for(let u=l;u<r;u++){
    let dx=(u+.5)*step-1000-x
    let value=radial(k,Math.sqrt(dy*dy+dx*dx))
    if(average){
     const p=.25*step, dy1=sqr(dy-p),dy2=sqr(dy+p),dx1=sqr(dx-p),dx2=sqr(dx+p)
     value=.25*(radial(k,Math.sqrt(dy1+dx1))+radial(k,Math.sqrt(dy1+dx2))
         +radial(k,Math.sqrt(dy2+dx1))+radial(k,Math.sqrt(dy2+dx2)))
    }
    data[pos++]=value-(prev?interp(f,a,s[u],s[j]):0)
   }
  }
  // Track clipped tile sizes near all four boundaries.
  ctr[i*2]+=256*(r-l);ctr[i*2+1]+=256*(b-t)
  i++
 }
 function apply(c){
  if(prev){
   const last=prev.apply(c)
   for(let j=0;j<n;j++) for(let u=0;u<n;u++) out[j*n+u]=interp(last,a,s[u],s[j])
  }else out.fill(0)
  for(let h=0;h<c.length;h++){
   const v=c[h]; if(!v)continue
   const xx=ctr[2*h], yy=ctr[2*h+1]
   const nx=xx>>8, ny=yy>>8
   let start=(yy&255)*n+(xx&255),pos=h*span*span
   for(let j=0;j<ny;j++,start+=n){
    const end=start+nx
    for(let w=start;w<end;w++)out[w]+=v*data[pos++]
   }
  }
  return out
 }
 return {apply,n}
}
export function operator(sites,kernel,{extent=9,average=true}={}){
 let level=null
 for(let n=15;n<=N;n*=2)level=tile(n,level,sites,kernel,extent,average&&n===N)
 return level
}
export function direct(sites,k,c,col,row){
 let v=0
 for(const p of [-.25,.25])for(const q of [-.25,.25]){
  const x=(col+.5+p)*STEP-1000, y=(row+.5+q)*STEP-1000
  for(let i=0;i<c.length;i++){
   let z=sites[i]
   v+=.25*c[i]*radial(k,Math.hypot(z[0]-x,z[1]-y))
  }
 }
 return v
}
export function blur(src,sigma){
 if(!(sigma>0))return src
 const a=sigma/STEP,r=Math.ceil(a*3),w=f32(r*2+1),tmp=f32(src.length),out=f32(src.length)
 let sum=0
 for(let j=-r;j<=r;j++){w[j+r]=Math.exp(-.5*sqr(j/a));sum+=w[j+r]}
 for(let i=0;i<w.length;i++)w[i]/=sum
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  let v=0
  for(let l=-r;l<=r;l++)v+=w[l+r]*src[j*N+Math.max(0,Math.min(N-1,i+l))]
  tmp[j*N+i]=v
 }
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  let v=0
  for(let l=-r;l<=r;l++)v+=w[l+r]*tmp[Math.max(0,Math.min(N-1,j+l))*N+i]
  out[j*N+i]=v
 }
 return out
}

// Equal-area polar quadrature on the open annulus with bilinear camera sampling.
function sampler(sites,d){
 const lo=d.r+1, hi=d.inner-1,nr=Math.max(2,Math.ceil((hi-lo)/3.8))
 const na=Math.max(12,Math.ceil(2*PI*hi/4)), size=nr*na
 const index=new Uint32Array(sites.length*size),dx=f32(index.length),dy=f32(index.length)
 let l=0
 for(const [x,y] of sites){
  for(let s=0;s<nr;s++){
   let r=Math.sqrt(lo*lo+(hi*hi-lo*lo)*(s+.5)/nr)
   for(let a=0;a<na;a++){
    const q=2*PI*(a+.5*(s%2))/na
    let xx=(1000+x+Math.cos(q)*r)/STEP-.5,yy=(1000+y+Math.sin(q)*r)/STEP-.5
    index[l]=(xx|0)+N*(yy|0)
    dx[l]=xx-(xx|0);dy[l]=yy-(yy|0);l++
   }
  }
 }
 return (image,out)=>{
  let i=0
  for(let si=0;si<sites.length;si++){
   let sum=0
   for(let j=0;j<size;j++,i++){
    let a=index[i],b=a+N,u=dx[i],w=dy[i]
    sum+=(1-w)*((1-u)*image[a]+u*image[a+1])+w*((1-u)*image[b]+u*image[b+1])
   }
   out[si]=sum/size
  }
 }
}
export function report(image,v){
 const border=24
 let sx=0,sy=0,xy=0,xx=0,yy=0,n=0,hi=-Infinity,lo=Infinity
 for(let j=border;j<N-border;j++)for(let i=border;i<N-border;i++){
  const k=j*N+i,x=image[k],y=v[k]
  sx+=x;sy+=y;xx+=x*x;yy+=y*y;xy+=x*y;n++
  hi=Math.max(hi,y);lo=Math.min(lo,y)
 }
 const a=Math.max(0,(xx-sx*sx/n)/n),b=Math.max(0,(yy-sy*sy/n)/n),c=(xy-sx*sy/n)/n
 return {corr:a*b<1e-13?0:c/Math.sqrt(a*b),score:a<1e-8?0:sqr(Math.max(c,0))/a/(b+1),
         mean:sy/n,rms:Math.sqrt(b),hi,lo}
}
export function create(d,m,buf,mode='b',options={}){
 const t=decode(buf,m),sites=lattice(d),n=sites.length
 if(n!==m.n)throw Error('Wrong electrode count')
 const V=f32(n),g=f32(n),a=f32(n),sam=sampler(sites,d)
 const op=operator(sites,t[mode],options)
 function frame(image,level=2,sigma=7.5,budgetImage=null){
  let target=0,gain=1,shortfall=false
  if(budgetImage){
   sam(blur(budgetImage,sigma),g)
   for(const e of g)target+=e
  }
  sam(blur(image,sigma),g)
  if(budgetImage){
   let original=0
   for(const e of g)original+=e
   if(original>target)gain=target/original
   if(original<target-1e-6)shortfall=true
   level*=gain
  }
  let p=0,sum=0,ma=0,ex=0
  for(let i=0;i<n;i++){
   const e=g[i]*level
   a[i]=linear(t.mean,m,e,V[i]);V[i]=linear(t.next,m,e,V[i])
   ma=Math.max(ma,Math.abs(a[i]));p+=Math.abs(a[i]);sum+=a[i];ex+=e
  }
  const output=op.apply(a)
  return {output,current:a,carry:V,g,info:{...report(image,output),gain,shortfall,charge:sum*9.8,abs:p,imax:ma,light:ex*m.area*1e-6}}
 }
 return {sites,t,frame,clear(){V.fill(0)},state:V}
}
// One common signed mV scale. Preserve the sign of recovery and return lobes.
const colors=[[88,180,233],[26,73,115],[4,15,24],[14,67,83],[30,136,147],[134,206,175],[253,230,139],[255,150,68],[255,247,224]]
const stops=[-1,-.22,0,.045,.14,.27,.46,.71,1]
const lut=new Uint8ClampedArray(4097*3)
for(let i=0;i<=4096;i++){
 let x=i/2048-1,j=0
 while(stops[j+1]<x)j++
 const f=(x-stops[j])/(stops[j+1]-stops[j])
 for(let c=0;c<3;c++)lut[3*i+c]=(1-f)*colors[j][c]+f*colors[j+1][c]
}
export function paint(out,buf,max=12,style='thermal'){
 const k=2048/max
 for(let i=0,j=0;i<out.length;i++,j+=4){
  const l=Math.max(0,Math.min(4096,2048+Math.round(out[i]*k)))
  if(style==='mono')buf[j]=buf[j+1]=buf[j+2]=Math.round(Math.sqrt(Math.max(0,(l-2048)/2048))*255)
  else{buf[j]=lut[3*l];buf[j+1]=lut[3*l+1];buf[j+2]=lut[3*l+2]}
  buf[j+3]=255
 }
 return buf
}
