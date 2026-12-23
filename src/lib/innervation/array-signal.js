import {columns,layers,coord,world,hash,stream,unit} from './array-geometry.js'
import {PROFILE_COUNT} from './array-host.js'
export const currents=[.5,1,1.5,2,2.5,3,3.5,4]
export function soma(run,i){
 const k=4*i,p=run.somas
 return world(run.cfg,i,[p[k],p[k+1],p[k+3]])
}
// Softened half-space point pair in a uniform medium (σ=1.5 S/m).
// This is a voltage-contrast screen, not a solved membrane or conductor.
export function pads(cfg){
 if(cfg.centered)return [[0,4],[15,3.5]]
 return cfg.out?[[-6,5],[13,3]]:[[-5,6],[8,4]]
}
function driveAt(cfg,index,target){
 const [[x,r],[u,v]]=pads(cfg)
 const plus=world(cfg,index,[x,0,0]),minus=world(cfg,index,[u,0,0])
 function response(p,r){
  return 1/Math.sqrt((target[0]-p[0])**2+(target[1]-p[1])**2+(target[2]-p[2])**2+r*r)
 }
 return 1000/(2*Math.PI*1.5)*Math.abs(response(plus,r)-response(minus,v))
}
function nearby(cfg,i){
 const A=cfg.out
 const a=[]
 if(A){
  const w=columns(cfg),y=i%w,z=Math.floor(i/w)
  for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
   if((j||k)&&y+j>=0&&y+j<w&&z+k>=0&&z+k<layers(cfg))a.push(i+j+w*k)
  }
 }else{
  const g=i>>6,s=(i>>1)%32,col=g%10,layer=Math.floor(g/10)
  for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
   if(s+j<0||s+j>=32||layer+k<0||layer+k>=16)continue
   const base=i+2*j+640*k
   if(j||k)a.push(base)
   a.push(base^1)
   const adjacent=i%2?1:-1
   if(col+adjacent>=0&&col+adjacent<10)a.push((base^1)+64*adjacent)
  }
 }
 return a
}
function threshold(run,i,d){
 const k=i*91+d
 return 10*run.exc[i]*(1+.8*(1-run.energy[k]/255)+.4*run.damage[k]/255)
}
export function electrical(run){
 const {n,death,cfg}=run
 for(let i=0;i<n;i++){
  const own=driveAt(cfg,i,soma(run,i)),ns=nearby(cfg,i)
  const gains=ns.map(j=>driveAt(cfg,i,soma(run,j)))
  for(let d=1;d<death[i];d++){
   const low=threshold(run,i,d)/(.9*own)
   let high=Infinity
   for(let p=0;p<ns.length;p++){
    const j=ns[p]
    if(death[j]>d)high=Math.min(high,threshold(run,j,d)/(1.1*gains[p]))
   }
   if(high===Infinity)continue
   for(let p=0;p<currents.length;p++){
    if(currents[p]>=low&&currents[p]<high){run.pulse[i*91+d]=p+1;break}
   }
  }
 }
}
// Optional transfer model for B only. Assume an assigned input delivers 8 nS
// at release. Integrate somatic LIF with a 2 ms refractory period in 0.05 ms ticks.
export function receiverProbe(run,edge,record=false){
 const {i,j}=edge,[x,y,z]=soma(run,i),a=edge.a
 const separation=Math.hypot(x-a[0],y-a[1],z-a[2])
 const rng=stream(hash(i*PROFILE_COUNT+j^run.opt.seed^0x723af))
 const C=35+4*run.somas[4*i+2]+25*rng(),gLeak=2.5+3*rng()
 const slow=2.2,fast=.25,peak=Math.log(slow/fast)/(1/fast-1/slow)
 const scale=8*Math.exp(-separation/155)/(Math.exp(-peak/slow)-Math.exp(-peak/fast))
 const results=[]
 for(const pair of [false,true]){
  const V=[],spikes=[]
  let v=-68,next=0
  for(let t=0;t<=900;t++){
   const ms=t*.05
   const wave=u=>u<=0?0:scale*(Math.exp(-u/slow)-Math.exp(-u/fast))
   const g=wave(ms-5)+(pair?wave(ms-25):0)
   if(ms>=next){
    v+=.05*(gLeak*(-68-v)-g*v)/C
    if(v>=-68+12*run.exc[i]){
     spikes.push(ms);next=ms+2;v=-72
    }
   }
   if(record)V.push(v)
  }
  results.push({V,spikes,pass:spikes.length===(pair?2:1)&&spikes.every((t,k)=>t>=5+20*k&&t<=17+20*k)})
 }
 return {single:results[0],pair:results[1],pass:results.every(e=>e.pass)}
}
export function graph(run){
 const {host,n,death,cfg}=run
 const m=new Uint16Array(n),h=new Uint16Array(PROFILE_COUNT)
 const links=Array.from({length:n},()=>[])
 for(const e of host.contacts){
  links[e.i].push(e)
  if(!cfg.out&&e.assigned&&e.ready<death[e.i])e.copy=receiverProbe(run,e).pass
 }
 for(let d=0;d<=90;d++){
  const row={day:d,alive:0,exit:0,entry:0,near:0,nearLocal:0,linked:0,unique:0,local:0,isolated:0,copied:0,contained:0,multiple:0,uniqueCopy:0}
  m.fill(0);h.fill(0)
  for(const e of host.contacts){
   if(e.day>d)break
   if(e.ready<=d&&e.assigned&&death[e.i]>d){m[e.i]++;h[e.j]++}
  }
  for(let i=0;i<n;i++){
   if(death[i]<=d)continue
   row.alive++
   const k=91*i+d,local=run.pulse[k]!==0
   if(local)row.local++
   let state=1
   if(run.exit[i]<=d)row.exit++
   if(run.entry[i]<=d){row.entry++;state=2}
   const li=links[i]
   if(li.length&&li[0].day<=d){row.near++;if(local)row.nearLocal++;state=3}
   if(m[i]){
    row.linked++;state=4
    if(m[i]>1)row.multiple++
    let copy=false
    for(const e of li){
     if(!e.assigned||e.ready>d)continue
     if(e.copy)copy=true
     if(m[i]===1&&h[e.j]===1){
      row.unique++;state=5
      if(e.copy)row.uniqueCopy++
      if(local&&(cfg.out||e.copy)){row.isolated++;if(!cfg.out&&run.exit[i]>d)row.contained++;state=6}
     }
    }
    if(copy)row.copied++
   }
   run.state[k]=state
  }
  run.series.push(row)
 }
}

// Sequential exclusions form a partition. A well with several failure
// modes is counted once, at the earliest failed test in this ordering.
export function exclusions(n,A,r){
 return {
  lost:n-r.alive,unreached:r.alive-r.entry,distant:r.entry-r.near,
  unassigned:r.near-r.linked,multiple:r.multiple,shared:r.linked-r.multiple-r.unique,
  transfer:A?0:r.unique-r.uniqueCopy,drive:(A?r.unique:r.uniqueCopy)-r.isolated,pass:r.isolated
 }
}
