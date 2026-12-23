import {fitLayout,location,profileIds} from './array-taper.js'
import {railSize,layouts,unit,stream,hash,world} from './array-geometry.js'
import {supply,metabolism} from './array-support.js'
import {grow,createCell,primaries} from './array-cell.js'
import {hostModel} from './array-host.js'
import {electrical,graph} from './array-signal.js'
export const baseline={compact:false,centered:false,alignment:0,taper:true,span:600,seed:621907,flow:1,glia:1,offset:0,regen:.70,patency:.9,conversion:.25,specimen:0}
// Preserve the first matched run for controlled comparisons. The viewer opens
// on the compact pair. Each preset leaves the cohort and signal criteria intact.
export const presets={
 compact:{compact:true,taper:true,span:500,centered:true,alignment:0,receiver:'shelf'},
 fit:{compact:false,taper:true,span:600,centered:false,alignment:0,receiver:'wall'},
 original:{compact:false,taper:false,span:600,centered:false,alignment:0,receiver:'wall'}
}
function storage(cfg,opt,key){
 const n=cfg.out?10000:10240,l=n*91
 const event=()=>new Uint8Array(n).fill(91),history=()=>new Uint8Array(l)
 return {cfg,opt,key,n,series:[],death:event(),exit:event(),entry:event(),bundle:new Uint8Array(n),
  cross:new Float32Array(n*2),somas:new Float32Array(n*4),exc:new Float32Array(n),types:new Uint8Array(n),
  win:new Uint8Array(n).fill(255),polar:new Uint8Array(n),seed:new Uint32Array(n),
  state:history(),pulse:history(),tip:new Int32Array(l*3),drive:history(),energy:history(),oxygen:history(),
  glucose:history(),ligand:history(),damage:history(),length:new Uint16Array(l),axlen:new Uint16Array(l)}
}
function store(run,c,d,o,g,s){
 const i=c.i,k=i*91+d
 const lead=c.processes[c.winner]
 run.oxygen[k]=Math.round(o)
 run.glucose[k]=Math.round(unit((5000-g)/255)*255)
 run.ligand[k]=Math.round(unit(s)*255)
 run.energy[k]=Math.round(unit(c.atp/1.4)*255)
 run.damage[k]=Math.round(unit(c.damage/2)*255)
 run.length[k]=Math.round(c.length*10)
 if(lead){
  run.win[i]=c.winner
  run.axlen[k]=Math.min(65535,Math.round(lead.length*10))
  run.tip[3*k]=Math.round(lead.x*10)
  run.tip[3*k+1]=Math.round(lead.y*10)
  run.tip[3*k+2]=Math.round(lead.z*10)
 }else{
  run.tip[3*k]=Math.round(c.sx*10);run.tip[3*k+1]=Math.round(c.sy*10);run.tip[3*k+2]=Math.round(c.rz*10)
 }
}
export function tip(run,i,t){
 const d=Math.floor(t),k=i*91+d,r=t-d
 const lerp=j=>(run.tip[3*k+j]+(r>0&&d+1<run.death[i]&&d<90?r*(run.tip[3*k+j+3]-run.tip[3*k+j]):0))*.1
 return location(run.cfg,i,[lerp(0),lerp(1),lerp(2)])
}
export function simulate(nerve,key,settings={},progress=()=>{}){
 const opt={...baseline,...settings},base=layouts[key]
 if(!base||typeof opt.compact!=='boolean'||typeof opt.centered!=='boolean'||!Number.isFinite(opt.alignment)||opt.alignment<0||opt.alignment>1||typeof opt.taper!=='boolean'||!Number.isFinite(opt.span)||opt.span<300||opt.span>3000||!Number.isInteger(opt.seed)||opt.seed<0||opt.seed>4294967295||
  !Number.isFinite(opt.offset)||Math.abs(opt.offset)>3000||!(opt.flow>=.25&&opt.flow<=2)||
  ![opt.glia,opt.conversion,opt.regen,opt.patency].every(x=>Number.isFinite(x)&&x>=0&&x<=1)||
  (opt.specimen&&!primaries.some(a=>a.id===opt.specimen)))throw Error('Invalid array settings')
 const cfg=fitLayout(base,opt)
 const run=storage(cfg,opt,key),host=hostModel(nerve,cfg,opt)
 run.profiles=profileIds(cfg,nerve,opt.offset)
 const span=cfg.out?railSize(cfg):64,count=run.n/span,common=cfg.lengths?null:supply(cfg,opt.flow),demand=new Float64Array(span)
 const visit=(c,b,d,ax,x,y,z)=>host.inspect(c,b,d,ax,x,y,z,run)
 // Every rail or paired rail is independent of other service lines.
 for(let j=0;j<count;j++){
  const cells=[],solve=common||supply(cfg,opt.flow,j*span)
  for(let u=0;u<span;u++){
   const i=j*span+u,c=createCell(opt,cfg,i)
   run.seed[i]=c.seed;run.polar[i]=c.polar;run.exc[i]=c.excitability
   run.types[i]=primaries.indexOf(c.template)
   run.somas.set([c.sx,c.sy,c.radius,c.rz],4*i)
   cells.push(c)
   if(!cfg.out){
    for(const ray of host.attempts[i]){
     if(ray.fit)run.entry[i]=Math.min(run.entry[i],Math.ceil(ray.arrived))
    }
   }
  }
  const parents=cfg.out?[]:host.admitted.filter(p=>p.g===j)
  const rand=stream(hash(opt.seed^(cfg.out?Math.floor(j*span/8):j)^0x49cde)),capacity=.87+.13*rand()
  let glia=cfg.basal?0:opt.glia*capacity
  for(let d=0;d<=90;d++){
   let arrived=0
   for(const p of parents)if(p.entered<=d)arrived++
   let active=0
   for(let u=0;u<span;u++){
    const c=cells[u],alive=d<run.death[c.i]
    if(alive)active++
    demand[u]=alive?.72+.28*unit(c.length/600):0
   }
   if(!active)break
   const [O,G,L]=solve(demand,glia,unit(arrived/24))
   let mean=0
   for(let u=0;u<span;u++){
    const c=cells[u],i=c.i
    mean+=O[u]/span
    if(run.death[i]<=d)continue
    if(d){
     if(!metabolism(c,d,O[u],G[u],L[u])){run.death[i]=d;continue}
     const drive=run.drive[i*91+d]=Math.round(unit(c.energy)*255)
     grow(c,cfg,d,drive/255,visit)
    }
    store(run,c,d,O[u],G[u],L[u])
   }
   // Shared source with a two-day response to the preceding interval's oxygen.
   const target=cfg.basal?0:opt.glia*capacity*unit(mean/160)
   glia+=(target-glia)*(1-Math.exp(-.5))
  }
  if(j%Math.max(1,Math.floor(count/20))===0)progress(Math.floor(88*(j+1)/count))
 }
 run.host=host.finish(run)
 progress(90);electrical(run);progress(96);graph(run);progress(100)
 return run
}
