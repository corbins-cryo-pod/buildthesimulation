import {outlet} from './array-taper.js'
import primaries from './primary.json' with {type:'json'}
import {stream,gaussian,unit,coord,halfWidth,ceiling,wellSeed} from './array-geometry.js'
export {primaries}
export function createCell(opt,cfg,i,save=false){
 const seed=wellSeed(opt.seed,cfg.out,i)
 const rng=stream(seed),angle=2*Math.PI*rng()
 const template=opt.specimen?primaries.find(a=>a.id===opt.specimen):primaries[Math.floor(rng()*primaries.length)]
 const radius=template.r*(.88+.23*rng())
 const u=6.283185*rng(),rho=4*Math.sqrt(rng()),sx=rho*Math.cos(u),sy=rho*Math.sin(u)
 const rz=Math.min(radius,cfg.out?4.8:6.5)
 const shared=gaussian(stream(wellSeed(opt.seed^0x748d42,cfg.out,i>>3)))
 const c={i,seed,rng,template,sx,sy,radius,rz,origin:coord(cfg,i),speed:31*Math.exp(.27*gaussian(rng)-.03645),
  polar:2+Math.floor(2*rng()),end:cfg.out?outlet(cfg,i):40,winner:-1,atp:1.4,redox:0,damage:0,primed:0,hazard:0,length:0,energy:1,
  capacity:.95+.13*rng(),repair:Math.exp(.19*gaussian(rng)-.01805),threshold:-Math.log(1-rng()),
  injury:Math.exp(.22*shared+.32*gaussian(rng)-.0754),excitability:.81+.42*rng(),processes:[]}
 for(const theta of template.angles){
  const a=theta+angle+.3*gaussian(rng)
  const x=sx+.92*radius*Math.cos(a),y=sy+.92*radius*Math.sin(a),z=1+2*rng()
  const birth=.08+.79*rng()
  c.processes.push({x,y,z,a,birth,rng:stream(c.seed^Math.imul(0x6243f,c.processes.length+1)),
   gain:.56+.95*rng(),length:0,limit:35+84*rng(),dz:0,stopped:false,
   points:save?[[birth,sx,sy,rz],[birth,x,y,z]]:null})
 }
 return c
}
// Each tip has its own persistent heading. Choose the first physically admissible
// deflection, varying its sign independently. There is no reward for reaching a port.
function move(b,c,cfg,travel,day,isAxon,visitor){
 const rng=b.rng
 const n=Math.ceil(travel/3),delta=travel/n
 let actual=0
 for(let j=0;j<n;j++){
  const px=b.x,py=b.y,pz=b.z
  const outside=cfg.out&&px>=c.end
  const inSlit=cfg.out&&px>78&&!outside
  const steer=(rng()+rng()-1)*(outside?.29:inSlit?.23:.96)
  // Optional longitudinal contact guidance after crossing. No host coordinates,
  // encounter outcomes or target selection enter the walk.
  const guide=outside?cfg.alignment:0
  const dir=b.a+steer-(guide?guide*Math.sin(b.a):0)
  const sign=rng()<.5?-1:1
  let accepted=false
  for(let k=0;k<8;k++){
   const a=dir+(!k?0:sign*(k%2?1:-1)*Math.ceil(k/2)*.784)
   const x=px+delta*Math.cos(a),y=py+delta*Math.sin(a)
   if(x< -19.49||Math.abs(y)>halfWidth(cfg,x,c.end))continue
   if(cfg.out){
    if(x>=c.end&&px<c.end&&Math.abs(y)>4.5)continue
    if(outside&&x<c.end)continue
   }else{
    if(x>139.5||y+c.origin[0]<.5||y+c.origin[0]>2999.5)continue
    if((px<40)!==(x<40)&&Math.abs(py+(y-py)*(40-px)/(x-px))>cfg.w/2-.5)continue
   }
   if(Math.abs((y+py)/2)>halfWidth(cfg,(x+px)/2,c.end))continue
   const height=ceiling(cfg,x,y)
   b.dz=.73*b.dz+(rng()-.5)*(outside?.43:.7)
   if(guide)b.dz-=guide*Math.tanh((pz-1.5)/10)
   const z=outside?pz+b.dz*delta:Math.max(.52,Math.min(height,pz+delta*b.dz+.16*(1-pz)))
   const dl=Math.sqrt((x-px)**2+(y-py)**2+(z-pz)**2)
   actual+=dl;b.length+=dl
   b.x=x;b.y=y;b.z=z;b.a=a
   if(b.points)b.points.push([day-1+Math.max(0,b.birth-day+1)+(j+1)/n*Math.min(1,day-b.birth),x,y,z])
   if(visitor)visitor(c,b,day,isAxon,px,py,pz)
   accepted=true
   break
  }
  if(b.stopped)break
  if(!accepted){b.a+=sign*1.3;break}
 }
 return actual
}
export function grow(c,cfg,d,drive,visitor){
 if(d===c.polar){
  let best=-Infinity
  c.processes.forEach((b,j)=>{
   const score=b.length*(.8+.4*c.rng())
   if(score>best){best=score;c.winner=j}
  })
 }
 for(let j=0;j<c.processes.length;j++){
  const b=c.processes[j],axon=j===c.winner
  if(b.stopped)continue
  const early=c.winner<0
  const base=early?13*b.gain*Math.min(1,d-b.birth):axon?
   (cfg.out&&b.x>=c.end?12:c.speed)*(.7+.3*b.gain):
   4.1*b.gain*Math.exp(-(d-c.polar)/31)
  if(!axon&&!early&&b.length>=b.limit)continue
  const travel=base*drive*(.68+.64*b.rng())
  if(travel<.03)continue
  c.length+=move(b,c,cfg,travel,d,axon,visitor)
 }
}
// Re-integrate only the detailed view using the exact, serialized drive applied
// each day. Population growth is already complete before any well is selected.
export function reconstruct(run,i){
 const {cfg,opt,drive,death}=run,c=createCell(opt,cfg,i,true)
 for(let d=1;d<death[i];d++){
  grow(c,cfg,d,drive[i*91+d]/255,(cell,b,day,ax)=>{
   if(ax&&cfg.out&&b.x>=c.end&&run.bundle[i]===0)b.stopped=true
  })
 }
 return c
}
