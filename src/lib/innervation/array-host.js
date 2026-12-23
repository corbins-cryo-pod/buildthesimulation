import {collectorX,collectorDepth,collector,mouth,bankLookup,location} from './array-taper.js'
import {hash,stream,gaussian,route,guideCenter,inlet,inside,bounds,coord,world,localIn,unit,face} from './array-geometry.js'
export const PROFILE_COUNT=26897, MOTOR_COUNT=1329
export const bins=24
function onset(rng){
 const u=rng()*373,days=[0,4,7,14,21,28],cuts=[0,13,97,254,289,373]
 let k=1
 while(u>cuts[k])k++
 return days[k-1]+(days[k]-days[k-1])*(u-cuts[k-1])/(cuts[k]-cuts[k-1])
}
export function collectorLength(g,fit=false,depth=3000){
 let len=0,p=collector(g,-depth,0,0,fit,depth)
 for(let k=1;k<=bins;k++){
  const next=collector(g,collectorX(depth,k),0,0,fit,depth)
  len+=Math.hypot(next[0]-p[0],next[1]-p[1],next[2]-p[2]);p=next
 }
 return len
}
function makePopulation(nerve,opt){
 const rng=stream(hash(opt.seed^0x4e33ad)),fs=nerve.fascicles.map(f=>({...f,box:bounds(f.points)}))
 const total=fs.reduce((v,f)=>v+f.area,0)
 const values=new Float32Array(PROFILE_COUNT*2),region=new Uint8Array(PROFILE_COUNT)
 for(let j=0;j<PROFILE_COUNT;j++){
  let a=rng()*total,k=0
  while(k<fs.length-1&&(a-=fs[k].area)>0)k++
  const f=fs[k],[y0,z0,y1,z1]=f.box
  let y,z
  do{y=y0+(y1-y0)*rng();z=z0+(z1-z0)*rng()}while(!inside([y,z],f.points))
  values[2*j]=y;values[2*j+1]=z;region[j]=f.id
 }
 return {values,region}
}
export function hostModel(nerve,cfg,opt){
 const host=makePopulation(nerve,opt)
 const {values,region}=host
 const grid=new Map(),offset=opt.offset
 const getBin=(y,z)=>(Math.floor(y/10)+1000)*2000+Math.floor(z/10)+1000
 const hits=new Map(),contacts=[]
 const groupCounts=new Uint16Array(160)
 const shafts=[],attempts=Array.from({length:cfg.out?0:10240},()=>[])
 const entry=Array.from({length:91},()=>0)
 const patent=Array.from({length:160},(_,k)=>stream(hash(opt.seed^k^58215))()<opt.patency)
 const lengths=Array.from({length:160},(_,g)=>collectorLength(g,cfg.taper,collectorDepth(cfg)))
 const lookup=bankLookup(cfg.taper)
 const [xf,yf,zf]=face(cfg.out,offset)
 let openings=0,eligible=0
 // The mixed profile budget is an engineering scenario, spatially redistributed
 // over the traced regions. IDs 0..1328 are the possible motor sources.
 for(let j=0;j<PROFILE_COUNT;j++){
  const y=values[j*2]+yf,z=values[j*2+1]+zf
  if(cfg.out){
   const key=getBin(y,z)
   if(!grid.has(key))grid.set(key,[])
   grid.get(key).push(j)
   continue
  }
  const g=lookup(y,z)
  if(g<0)continue
  const [y0,z0]=mouth(g,cfg.taper),dy=y-y0,dz=z-z0
  openings++
  const rng=stream(hash(j^opt.seed^0xb3451))
  if(!patent[g]||rng()>=opt.regen)continue
  const start=onset(rng),speed=500*Math.exp(.32*gaussian(rng)-.0512)
  shafts.push({g,j,dy,dz,start,speed,entered:start+lengths[g]/speed,order:rng()})
 }
 // Random order avoids privileging lower source IDs at a crowded entrance.
 shafts.sort((a,b)=>a.order-b.order)
 const admitted=shafts.filter(s=>groupCounts[s.g]<128&&++groupCounts[s.g])
 for(const s of admitted){
  if(s.entered<=90)entry[Math.ceil(s.entered)]++
  if(s.j>=MOTOR_COUNT)continue
  eligible++
  const rng=stream(hash(s.j^opt.seed^0x59103c))
  const rate=-8*Math.log((1-rng())*(1-rng()))
  let clock=0
  while((clock-=Math.log(1-rng()))<rate){
   const i=s.g*64+Math.floor(64*rng()),station=260+80*((i>>1)%32)
   const y=80*(rng()-.5),z=100*rng()
   const sy=.32*gaussian(rng)+.12,sz=.2144*gaussian(rng)
   const split=s.entered+(station+y)/s.speed
   const arrived=split-2*Math.log((1-rng())*(1-rng()))+(cfg.recess?16/s.speed:0)
   if(arrived>90||Math.abs(y)>cfg.w/2-.5||z<.5||z>cfg.h-.5)continue
   const at=t=>[40-t,y+sy*t,z+sz*t]
   let fit=true
   if(cfg.recess){
    const [,u,v]=at(16)
    fit=Math.abs(u)<=cfg.w/2-.5&&v>=.5&&v<=cfg.h-.5
   }else if(!cfg.wall){
    for(const t of [12,28,32]){
     const [x,u,v]=at(t)
     if(v<.5||v>cfg.r-.5||(t===32?x*x+u*u>19.5**2:Math.abs(u)>cfg.t/2-.5))fit=false
    }
   }
   const trunk=localIn(i,route(s.g,station+y,s.dy,s.dz))
   attempts[i].push({i,j:s.j,fit,split,arrived,trunk,mouth:at(0),end:at(!cfg.wall&&fit?(cfg.recess?16:32):0)})
  }
 }
 for(let d=1;d<=90;d++)entry[d]+=entry[d-1]
 const outer=nerve.outer
 // Keep one earliest encounter per biological pair. Retain both witnesses.
 function edge(i,j,d,a,b,branch=-1){
  const key=i*PROFILE_COUNT+j,old=hits.get(key)
  if(old&&old.day<=d)return
  const rng=stream(hash(key^opt.seed^0x2ceeaf))
  const ready=d+14+Math.floor(rng()*15)
  const row={i,j,day:d,ready,assigned:rng()<opt.conversion,a,b,branch}
  hits.set(key,row)
 }
 function inspectA(c,b,day,isAxon,x,y,z,run){
  if(!isAxon||b.x<c.end)return
  const i=c.i
  if(x<c.end){
   const crossed=(c.end-x)/(b.x-x)
   const [,Y,Z]=location(cfg,i,[c.end,y+(b.y-y)*crossed,z+(b.z-z)*crossed]),p=[Y-offset,Z]
   run.exit[i]=day
   run.cross[i*2]=p[0]+offset;run.cross[2*i+1]=p[1]
   const f=nerve.fascicles.find(f=>inside(p,f.points))
   if(inside(p,outer))run.entry[i]=day
   if(f)run.bundle[i]=f.id
   else{b.stopped=true;return}
  }
  const [X,Y,Z]=location(cfg,i,[b.x,b.y,b.z]),key=getBin(Y,Z)
  for(let p=-1;p<=1;p++)for(let q=-1;q<=1;q++){
   const candidates=grid.get(key+p*2000+q)
   if(!candidates)continue
   for(const j of candidates){
    if(region[j]!==run.bundle[i])continue
    const fy=values[2*j]+yf,fz=values[2*j+1]+zf
    if((fy-Y)**2+(fz-Z)**2<=64&&!hits.has(i*PROFILE_COUNT+j)){
     edge(i,j,day,[X,Y,Z],[X,fy,fz])
    }
   }
  }
 }
 function inspectB(c,b,d,ax,px,py,pz,run){
  const i=c.i
  if(ax&&b.x>=40&&run.exit[i]===91)run.exit[i]=d
  if(ax||!attempts[i].length)return
  // Check new dendrite segments against all persistent terminals. Early
  // processes are checked once their identities have been selected.
  if(c.winner<0){b.early??=[];b.early.push([px,py,pz,b.x,b.y,b.z]);return}
  for(const a of attempts[i]){
   if(!a.fit)continue
   const day=Math.max(d,Math.ceil(a.arrived)),[tx,ty,tz]=a.end
   function test(x,y,z,X,Y,Z){
    const u=X-x,v=Y-y,w=Z-z
    const l=unit(((tx-x)*u+(ty-y)*v+(tz-z)*w)/(u*u+v*v+w*w||1))
    const Q=[x+l*u,y+l*v,z+l*w]
    if((Q[0]-tx)**2+(Q[1]-ty)**2+(Q[2]-tz)**2<=64){
     edge(i,a.j,day,world(false,i,Q),world(false,i,a.end),c.processes.indexOf(b))
    }
   }
   if(b.early)for(const pair of b.early)test(...pair)
   test(px,py,pz,b.x,b.y,b.z)
  }
  b.early=null
 }
 function finish(run){
  for(const row of hits.values())if(row.day<run.death[row.i])contacts.push(row)
  contacts.sort((a,b)=>a.day-b.day||a.i-b.i||a.j-b.j)
  return {...host,lengths,admitted,attempts,contacts,entry,openings,eligible,groupCounts}
 }
 return {groupCounts,attempts,admitted,finish,inspect:cfg.out?inspectA:inspectB}
}
