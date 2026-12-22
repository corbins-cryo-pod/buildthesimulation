import {viewport} from './camera.js'
import {rand,plus,mix,dist,through,sprout,emission,local,hostPath} from './growth.js'
const cyan='#66f3ca',amber='#ffad63',gold='#e9bd65',shell='#778d98',blue='#93ccdf',ivory='#fff4ce',pink='#c98b77',glint='#c5f3ee'
const zaxis=[0,0,1]
function bundle(g,paths,r){
 paths.forEach((p,j)=>{
  const c=j%3?'#ebbf93':'#cb8d78'
  g.path(p,r*.52,c)
  for(let i=1;i<p.length;i++){
   if(i%5===0)continue
   g.rod(p[i-1],p[i],r,'#e9d2ac',.46)
  }
 })
}
function traces(n,start,length,R,seed){
 const rng=rand(seed)
 return Array.from({length:n},()=>{
  const r=Math.sqrt(rng())*R,a=rng()*6.28
  return Array.from({length:23},(_,j)=>[start+j*length/22,Math.cos(a)*r+Math.sin(a+j*.8)*R*.035,Math.sin(a)*r+Math.cos(a+j*.5)*R*.035])
 })
}
function anatomy(g,s){
 const out=s.out,x=out?495:-3000,dir=out?1:-1
 const N=s.data.nerve,rng=rand(27)
 const shift=out?[-11.9,-202.8]:[1200,1250]
 const P=arr=>arr.map(p=>plus(p,shift))
 if(s.tissue){
 const outer=P(N.outer)
 g.contour(outer,x,x+dir*2400,'#bd8068',.12)
 for(const a of [x,x+dir*2400])g.path([...outer,outer[0]].map(q=>[a,...q]),13,'#e7b496',.93)
 for(const f of N.fascicles){
  const poly=P(f.points),target=out?f.id===8:f.id===s.data.reg.guides[s.c.guide-1].anchorRegion
  g.contour(poly,x,x+dir*2400,target?'#edb968':'#e1ba9e',target?.41:.22)
  g.path([...poly,poly[0]].map(q=>[x,...q]),target?16:8,target?ivory:'#f4cbab')
  const ctr=plus(f.center,shift)
  for(let j=0;j<17;j++){
   const q=mix(ctr,poly[Math.floor(rng()*poly.length)],.13+rng()*.76)
   g.rod([x,...q],[x+dir*2400,...q],4+rng()*5,j%3?'#dcc28e':'#ec9279',.7)
  }
  if(target)g.label([x,...ctr],'Fascicle '+f.id,out?55:-35,-92)
 }
 g.label([x,...outer[10]],'Median nerve',out?48:-18,68)
 }
 if(out){
  // One 8-lane unit, drawn at the same scale as the nerve.
  const y0=60*(4.5-s.c.lane)
  g.box([195,y0,-8],[600,480,16],shell)
  g.box([-35,y0,37.5],[140,480,25],blue,.67)
  for(const yi of s.data.out.geometry.centres){
   const y=yi+y0
   g.rod([0,y,2],[495,y,2],6,blue)
   g.ball([0,y,5],[20,20,11],gold)
  }
  g.label([-40,y0,65],'8-well tile',-54,28,cyan)
 }else{
  g.box([1500,1200,1250],[3000,2400,2560],blue,.075)
  for(const l of s.data.in.guides){
   const sel=l.guide===s.c.guide
   const line=Array.from({length:13},(_,j)=>{let u=j/12,q=mix(l.inlet,l.exit,u*u*(3-2*u));q[0]=-3000*(1-u);return q})
   g.path(line,sel?19:8,sel?ivory:blue,sel?.8:.39)
   g.rod(l.exit,l.end,sel?21:11,sel?ivory:s.design.host[l.guide-1]?blue:shell,.6)
   if(l.guide>150||l.guide%10===1||sel){
    for(let j=0;j<32;j++){
     for(const side of [-90,90])g.rod([260+80*j,l.exit[1]+side,l.exit[2]-50],[260+80*j,l.exit[1]+side,l.exit[2]-34],20,gold,.85)
    }
   }
  }
  g.label([0,1200,2500],'160 guides',38,-48)
  g.label([2600,1200,800],'Receiver bank',-20,77,amber)
 }
}
function chamber(g,s,y=0,hero=true){
 const out=s.out,top=out?10:16,d=out?s.design.port:30
 const half=out?19:s.design.throat[0]/2
 const angle=Math.asin(half/20)
 const Z=hero?1:.6
 for(const h of [0,top]){
  g.ring([0,y,h],20,.5,blue,.9*Z,2,44,angle,Math.PI*2-angle)
 }
 for(let j=0;j<32;j++){
  const a=angle+(6.283-2*angle)*j/31
  const xy=[20*Math.cos(a),y+20*Math.sin(a)]
  g.rod([...xy,0],[...xy,top],.22,glint,.53*Z)
 }
 g.rod([0,y,0],[0,y,top],20,blue,.075)
 g.ring([0,y,top+(.3)],d/2,.34,cyan,.8*Z)
 if(s.roof){
  const h=out?20:26
  g.rod([0,y,top],[0,y,h],d/2,cyan,.21)
  g.ring([0,y,h],d/2,.55,cyan)
  g.box([out?-35:-10,y,h+2.5],[out?140:60,out?60:80,5],blue,.26)
  g.box([out?-35:-10,y,h+17.5],[out?140:60,out?60:80,25],cyan,.12)
  for(let i=0;i<7;i++){
   const a=6.283*i/7
   g.ball([-10+14*Math.sin(a),y+19*Math.cos(a),h+8],[3,4,1.5],'#8dbfb9',.8)
  }
  if(hero)g.label([-14,y,h+16],'Support rail',38,-50,cyan)
 }
 if(out){
  g.rod([-6,y,-.5],[-6,y,.23],5,gold)
  g.box([13,y,.1],[4,6,.38],gold)
  for(const xx of [120,420])g.box([xx,y,.12],[10,4,.4],gold)
  for(const sign of [-1,1]){
   const b=y+sign*5
   for(const z of [0,2])g.path([[5,y+sign*19,z],[78,b,z],[495,b,z+(z?1:0)]],.36,blue,.86*Z)
   g.box([286.5,b,1.5],[417,.55,3],blue,.26)
  }
  g.box([287,y,1.5],[416,10,3],blue,.10)
  if(s.view==='well'&&hero){g.label([-6,y,.3],'Stimulus',-12,60,gold);g.label([31,y+14,2],'Funnel',15,-51,glint)}
 }else{
  const [w,h]=s.design.mouth,[b,l]=s.design.throat
  g.rod([-5,y,0],[-5,y,.25],6,gold)
  g.rod([10,y,0],[10,y,.25],4,gold)
  for(const sign of [-1,1]){
   for(const t of [0,1])g.path([[Math.sqrt(400-b*b/4),y+sign*b/2,t*l],[28,y+sign*b/2,t*l],[40,y+sign*w/2,t*h]],.45,blue,Z)
   g.rod([40,y+sign*w/2,0],[40,y+sign*w/2,h],.55,blue,Z)
  }
  g.rod([40,y-w/2,h],[40,y+w/2,h],.4,blue,.8)
  if(hero){
   g.label([40,y-w/2,2],w+' µm window',25,59,glint)
   if(s.view==='well')g.label([0,y,.3],'Contacts',-18,75,gold)
  }
 }
}
function junction(g,s){
 const out=s.out,well=s.view==='well',C=s.c
 if(out){
  g.box([195,60*(4.5-C.lane),-7.7],[600,480,15],shell,.48)
  for(let j=1-C.lane;j<=8-C.lane;j++){
   if(well&&j)continue
   chamber(g,s,j*60,j===0)
   if(j)g.rod([-6,60*j,0],[495,60*j,0],.42,blue,.42)
  }
  if(!well){
   g.label([0,0,10],'40 µm well',26,-64,cyan)
   g.label([120,0,1],'R1',-10,50,gold)
   g.label([420,0,1],'R2',4,59,gold)
   g.label([495,0,3],'Outlet',-33,-77)
   if(s.tissue){
    const fibers=traces(65,495,790,122,892)
    bundle(g,fibers,3.5)
    for(let x of [495,550,760,1050])g.ring([x,0,0],128,1.62,'#e1ab85',.75,0)
    g.rod([495,0,0],[1285,0,0],129,pink,.11)
    g.label([645,-45,36],'Host bundle',-28,90,ivory)
   }
  }
 }else{
  g.box([58,0,-6],[185,520,12],shell,.43)
  for(let j=-2;j<=2;j++){if(!well||j===0)chamber(g,s,j*80,j===0)}
  g.box([90,0,50],[100,520,100],blue,.058)
  for(let z of [0,100])for(let x of [40,140])g.rod([x,-260,z],[x,260,z],.44,blue,.55)
  if(!well){
   for(let j=-2;j<=2;j++){
    g.rod([180,j*80,0],[180,j*80,16],20,blue,.14)
    g.ring([180,j*80,12],20,.45,blue)
    g.rod([180,j*80,0],[180,j*80,.34],6,gold)
    for(let k of [-1,1])g.rod([140,j*80+k*18,6],[163,j*80+k*9,6],.4,blue)
   }
   g.label([111,20,60],'100 µm guide',10,-64,ivory)
   g.label([0,0,13],'Receiver',-10,-60,cyan)
  }
 }
}
function stroke(g,p,r,c){
 if(!p.length)return
 g.path(p,r,c,1,true)
 g.ball(p.at(-1),r*1.82,c,1,true);g.ball(p.at(-1),r*3.2,c,.2,true)
}
function atlas(g,s){
 const cell=s.cell
 for(let [k,a,b,ra,rb] of cell.segments){
  if(k===2||k===1)continue
  g.rod(a,b,Math.max(1.28,(ra+rb)/2),k===4?'#90dec9':'#70cebd',1,true)
 }
 g.ball([0,0,0],cell.radius,cyan)
 if(s.tissue){
  // Place the bundle at the centre of measured profile 8 in the same transverse frame.
  const section=s.data.nerve.fascicles[7]
  const inset=section.points.map(([a,b])=>[a-section.center[0],b-section.center[1]])
  g.contour(inset,s.gap,s.gap+500,pink,.11)
  for(const x of [s.gap,s.gap+500])g.path([...inset,inset[0]].map(q=>[x,...q]),1.65,'#f4c6a3',.88)
  bundle(g,s.trial.fibers,3.1)
  for(let i=0;i<=5;i++)g.ring([s.gap+i*100,0,0],72,1.3,pink,.85,0)
  g.rod([s.gap,0,0],[s.gap+500,0,0],73,pink,.14)
 }
 g.label([0,0,0],'Graft soma',-25,-72,cyan)
 if(s.tissue)g.label([s.gap+20,-36,0],'Profile 8 · host fibers',27,76,amber)
}
export function makeScene(panel){
 const v=viewport(panel),{bg:g,fg:f}=v
 let s,extension
 function setup(next,reset=true){
  s=next;g.begin()
  const {out,view,c}=s
  extension=out?emission(c):[]
  let frame
  if(view==='nerve'){
   anatomy(g,s)
   frame=out?[[1160,0,-150],5350,4900,[-1.4,-1,.64]]:[[-950,1200,1250],10300,5200,[.55,-1,.62]]
  }else if(view==='atlas'){
   if(s.cell)atlas(g,s)
   let x0=0,x1=s.gap+500,y0=-160,y1=160
   for(const [type,,[x,y]] of s.cell?.segments||[]){
    if(type!==3&&type!==4)continue
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
   }
   frame=[[(x0+x1)/2,(y0+y1)/2,0],(x1-x0)*1.16,Math.max(y1-y0,500)*1.20,[-.19,-.26,1]]
  }else{
   junction(g,s)
   frame=view==='well'?(out?[[10,0,4],88,66,[-.28,-.65,1]]:[[18,0,8],110,86,[-.27,-.62,1]]):
    out?[[330,0,0],880,445,[-.25,-.82,1.14]]:[[77,0,20],340,225,[-.31,-.55,1]]
  }
  g.flush();if(reset)v.frame(...frame)
 }
 function update(t){
  if(!panel.offsetWidth)return
  const {view,out,c,data}=s
  f.begin()
  if(view==='atlas'){
   if(s.trial){const q=through(s.trial.path,t),col=out?'#f8f791':amber;stroke(f,q,3,col);f.trace(q,col)
    const pts=s.trial.approach[Math.floor(t)]
    if(pts&&dist(...pts)<=8){
     f.rod(pts[0],pts[1],.45,ivory,1,true)
     f.ring(mix(...pts,.5),10,1.15,ivory,1)
     f.label(mix(...pts,.5),dist(...pts).toFixed(2)+' µm',16,-40,ivory)
    }
   }
  }else if(view==='nerve'){
   if(out){
    const cell=sprout(c,t)
    if(cell){
     const ax=cell.branches.find(b=>b.kind==='axon')
     if(ax){stroke(f,ax.p,13,cyan);f.trace(ax.p,cyan)}
     const extra=through(extension,t);stroke(f,extra,14,'#f8f791');f.trace(extra,'#f8f791')
     f.ball([0,0,8],20,cyan)
    }
   }else{
    for(const [id,guide,start,entry,speed] of data.in.sources){
     if(id===c.host.parent||t<start)continue
     f.path(hostPath(data.in,guide,entry,speed,t),5,amber,.82,true)
    }
    const track=through(c.host.track,t)
    if(s.tissue&&track.length){
     const a=data.reg.guides[c.guide-1].anchor
     f.path([[-5400,1200+a[0],1250+a[1]],[-3200,1200+a[0],1250+a[1]],track[0]],12,amber)
    }
    stroke(f,track,19,ivory);f.trace(track,amber)
   }
  }else{
   const close=view==='well',r=close?.52:out?1.8:1.04
   if(!out&&s.tissue){
    const mixN=s.design.mixed[c.guide-1],rng=rand(c.guide)
    for(let j=0;j<Math.min(mixN,22);j++){
     const day=10+rng()*17,x=43+92*rng(),z=5+90*rng()
     if(t<=day)continue
     const extent=Math.min(520,(t-day)*250)
     f.path(Array.from({length:12},(_,i)=>[x+2*Math.cos(i+j),-260+i*extent/11,z+2*Math.sin(i+j)]),.8,j%2?'#dcad85':'#f1cdad',.67)
    }
   }
   const cell=sprout(c,t)
   if(cell){
    const [x,y,z]=cell.soma
    f.ball([0,0,z],[x,y,z],cyan,.93)
    f.ball([-x*.12,-y*.1,z*1.46],[x*.46,y*.46,z*.55],'#376e72')
    for(const b of cell.branches){
     const ax=b.kind==='axon'
     const col=ax?cyan:b.kind==='dendrite'?'#b4efdc':'#f3f1b4'
     f.path(b.p,ax?r:r*.69,col,1,true)
     f.ball(b.p.at(-1),ax?1.5*r:r,col)
    }
    if(out){const ext=through(extension,t);stroke(f,ext,r*1.27,'#f8f791');if(!close)f.trace(ext,'#f8f791')}
    if(!out&&c.probe&&c.host.near&&t>=c.host.available){
     f.ring(c.probe,3.6,.38,ivory)
     f.ball(c.probe,1.4,ivory)
     if(close)f.label(c.probe,'Test site',20,-68)
    }
   }
   if(!out)stroke(f,through(c.host.track,t).map(pt=>local(c,pt)),r*1.27,amber)
  }
  f.flush();v.render()
 }
 return {viewport:v,setup,update,labels:v.labels,resize:v.resize,focus(day){
  if(!s.trial)return
  const pair=s.trial.approach[Math.floor(day)]
  if(pair)v.focus(mix(...pair,.5),Math.max(1,Math.min(13,300/Math.max(1,dist(...pair)))))
 }}
}
