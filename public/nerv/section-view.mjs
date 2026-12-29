import {wrist,wristThings,wristLabels} from "./wrist.mjs"
import {TAU,oval,rule,radial,fit,clamp,rng,pickSeed,temporalIndex,replay,isInside,num} from './common.mjs'
import {KINDS} from './population.mjs'
// Orthonormal local coordinates in micrometres. The axial cut is parameterized
// by z = depth + u tan(tilt). Orthographic camera inclination is independent.
const palettes={
  tissue:['#0d161a','#a56c4b','#eac199','#6d493d','#95574a','#f1c5a6','#563934','#ab7b61','#282425','#dcb286','#592741','#a9442b','#ecd599'],
  osmium:['#d7d5ca','#aab1aa','#f4f4e6','#8b847c','#766058','#fffce7','#706759','#edece3','#282828','#f3ede2','#4b3851','#5c5052','#f8f8ef'],
  he:['#e0d8d4','#d799ac','#f6ded9','#a96f83','#9a5c74','#f6d4da','#814669','#edbebc','#915478','#f6e3d9','#422a6b','#c64e65','#fae2d7'],
  fluor:['#050c13','#15393b','#66a582','#0b212b','#296657','#69d399','#135354','#0b2b2e','#4fab71','#e6944c','#637efa','#e26767','#ffbe4c'],
  tem:['#262a2c','#8e8e8e','#bbb','#555','#434343','#c9c9c9','#444','#bbb','#242424','#999','#4a4a4a','#565656','#c2c2c2']
}
const glowColors=['#ffa83a','#66f3ea','#f5d028','#d8a6ff','#7bc5ff','#ff7975','#8ee75e','#e6f6ff']
const gIndex=KINDS.map((k,i)=>k.group==='motor'?5:k.group==='sympathetic'?3:k.group==='unknown'?7:i<4?i:/temperature|thermal/i.test(k.modality)?4:6)
function points(b,factor=1){
 const path=[],n=b.shape?.length||64,cos=Math.cos(b.angle||0),sin=Math.sin(b.angle||0)
 for(let j=0;j<n;j++){
   const a=TAU*j/n,m=(b.shape?.[j]||1)*factor,x=b.rx*m*Math.cos(a),y=b.ry*m*Math.sin(a)
   path.push([b.x+x*cos-y*sin,b.y+y*cos+x*sin])
 }
 return path
}
function outline(pts){
 const path=new Path2D(),n=pts.length
 for(let j=0;j<=n;j++){
   const [x,y]=pts[j%n],[px,py]=pts[(j+n-1)%n]
   if(!j) path.moveTo((px+x)/2,(py+y)/2)
   else path.quadraticCurveTo(px,py,(px+x)/2,(py+y)/2)
 }
 path.closePath(); return path
}
function ink(g,path,c,d){g.strokeStyle=c;g.lineWidth=d;g.stroke(path)}
function fill(g,path,c){g.fillStyle=c;g.fill(path)}
function rough(b,amp,seed){
 let a=rng(seed)()*8
 return {...b,shape:Array.from({length:96},(_,i)=>1+amp*(Math.sin(3*TAU*i/96+a)+.48*Math.cos(5*TAU*i/96+a)+.19*Math.cos(13*TAU*i/96-a)))}
}
function fibreMat(g,rnd,b,amount,styles,d){
 g.lineWidth=d
 for(let j=0;j<amount;j++){
   let a=rnd()*TAU,r=Math.sqrt(rnd()),x=b.x+b.rx*r*Math.cos(a),y=b.y+b.ry*r*Math.sin(a)
   const w=(.01+.08*rnd())*b.rx,v=(rnd()-.5)*w
   g.beginPath();g.moveTo(x-w,y-v);g.bezierCurveTo(x,y-.3*w,x+.1*w,y+.3*w,x+w,y+v)
   g.strokeStyle=styles[j%styles.length];g.stroke()
 }
}
function somaArt(g,c,P,z,q){
 let r=c.r, x=c.x,y=c.y
 if(!(r>0))return
 oval(g,x,y,r*1.07,r*1.02,0,P[2],P[4],r*.06)
 oval(g,x,y,r*.92,r*.88,0,radial(g,x-r*.21,y-r*.3,1.22*r,P[5],P[7],P[1]))
 if(r*q<3)return
 let rnd=rng(c.id*55+41)
 const d=r*q
 for(let i=0;i<(d>24?54:9);i++){
   const a=TAU*rnd(),k=r*(.46+.34*rnd())
   oval(g,x+k*Math.cos(a),y+k*Math.sin(a),(.025+.05*rnd())*r,r*.022,a+Math.PI/2,i%6?P[10]+'69':P[12])
 }
 oval(g,x-.09*r,y+.065*r,r*.345,r*.319,0,P[2],P[10],r*.034)
 oval(g,x-.155*r,y+.099*r,r*.104,r*.099,0,P[10])
 for(let a=.13;a<TAU;a+=.5+rnd()*.8)oval(g,x+r*.984*Math.cos(a),y+r*.96*Math.sin(a),r*.128,r*.054,a+Math.PI/2,P[10])
}
function cachedGlow(c){
 let v=document.createElement('canvas');v.width=v.height=64
 let g=v.getContext('2d'),grad=g.createRadialGradient(32,32,0,32,32,32)
 for(let [r,col] of [[0,'#fffff7'],[.13,'#ffffd8'],[.26,c],[.47,c+'ad'],[.77,c+'38'],[1,c+'00']])grad.addColorStop(r,col)
 g.fillStyle=grad;g.fillRect(0,0,64,64);return v
}
const pt=(target,e)=>{const b=target.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
export function makePose(s,{w,h,zoom=1,dx=0,dy=0,angle=0,tilt=0,depth=0,mode='cut'}){
 const cut=mode==='cut', pitch=cut?.82:1
 const co=Math.cos(angle),si=Math.sin(angle),k=Math.cos(tilt)
 const sc=Math.min((w*.86)/(s.rx*2),(h*(cut?.73:.87))/(s.ry*2*pitch))
 const a=sc*zoom*co/k,b=sc*zoom*si/k*pitch,c=-sc*zoom*si,d=sc*zoom*co*pitch
 const tx=w*(cut?.533:.5)+a*dx+c*dy,ty=h*(cut?.568:.5)+b*dx+d*dy
 const det=a*d-b*c
 return {a,b,c,d,tx,ty,sc:sc*zoom,w,h,depth,tilt,cut,pitch,angle,
    xy:(x,y)=>[tx+a*x+c*y,ty+b*x+d*y],
    inv:(x,y)=>[((x-tx)*d-(y-ty)*c)/det,((y-ty)*a-(x-tx)*b)/det]}
}
// A cutaway includes longitudinal epineurium and sheath textures. A transverse
// view is always available at 1:1, with no perspective foreshortening.
function sheath(g,geo,p,path,pts,depthx,depthy,rnd){
 let [x0,y0]=[pts[0][0],pts[0][1]]
 let sh=g.createLinearGradient(x0*-.9,y0-depthy,x0,y0)
 ;[p[3],p[1],p[2],p[1],p[3]].forEach((col,i)=>sh.addColorStop(i/4,col))
 for(let j=32;j>0;j--){
   g.save();g.translate(depthx*j/32,depthy*j/32)
   fill(g,path,sh);g.restore()
 }
 for(let j=0;j<pts.length;j++){
   const [x,y]=pts[j],[u,v]=pts[(j+1)%pts.length]
   for(let n=0;n<10;n++){
     const t=rnd(),q=x+t*(u-x),w=y+t*(v-y),k=(rnd()-.5)*.012*geo.rx
     g.strokeStyle=(n%2?p[6]:p[2])+(n%3?'75':'b0')
     g.lineWidth=geo.rx*(.0008+rnd()*.0027)
     g.beginPath();g.moveTo(q,w)
     g.bezierCurveTo(q+depthx*.3+k,w+depthy*.3-k,q+depthx*.75-k,w+depthy*.75+k,q+depthx,w+depthy);g.stroke()
   }
 }
}
function cellArt(g,c,P,sc){
 const {x,y,rx,ry,angle}=c,name=c.type||''
 if(/Remak/.test(name)) oval(g,x,y,rx,ry,angle,null,P[10],Math.min(rx,ry)*.11)
 else if(/capill|vasa|venule|arter|vessel/i.test(name)){
   oval(g,x,y,rx,ry,angle,P[11],P[3],rx*.1)
   oval(g,x,y,rx*.68,ry*.72,angle,P[3],P[5],rx*.12)
   if(rx*sc>2)for(let j=-1;j<2;j++)oval(g,x+rx*.26*j,y,rx*.18,ry*.2,j,P[11])
 } else if(/adipo/i.test(name))oval(g,x,y,rx,ry,angle,P[2],P[3],rx*.042)
 else{
   oval(g,x,y,rx,ry,angle,/pericyte|Schwann/i.test(name)?P[5]:P[7],P[6]+'aa',Math.min(rx,ry)*.12)
   oval(g,x,y,rx*.62,ry*.64,angle,P[10])
 }
}
function paintFace(g,v,s,p,o){
 const P=palettes[o.stain], sc=v.sc,small=o.small,rnd=rng(9487),{rx,ry}=s
 let geom=rough({x:0,y:0,rx:rx*1.035,ry:ry*1.045},.023,s.n)
 const edge=points(geom),shape=outline(edge)
 const dp=[(-rx*.164*Math.cos(v.angle)-ry*.42*Math.sin(v.angle)),(-ry*.42*Math.cos(v.angle)+rx*.164*Math.sin(v.angle))]
 if(v.cut&&o.outer)sheath(g,geom,P,shape,edge,dp[0],dp[1],rnd)
 if(o.outer){
   fill(g,shape,radial(g,-rx*.33,-ry*.34,1.6*rx,P[2],P[1],P[3]))
   g.save();g.clip(shape)
   for(let i=0;i<(small?750:3800);i++){
     const a=rnd()*TAU,k=Math.sqrt(rnd()),x=Math.cos(a)*k*rx,y=Math.sin(a)*k*ry,r=rx*(.003+.021*(rnd()**2))
     oval(g,x,y,r,r*(.55+rnd()*.6),a,i%3?P[2]+'77':P[5]+'95',P[3]+'55',.0014*rx)
   }
   fibreMat(g,rnd,geom,small?1000:4900,[P[5]+'74',P[6]+'50',P[2]+'88'],rx*.0019)
   g.restore()
   ink(g,shape,P[3],rx*.034); ink(g,shape,P[1],rx*.029)
   for(let i=0;i<5;i++)ink(g,outline(points(geom,.983+i*.0064)),i%2?P[3]+'b0':P[2]+'b0',rx*.0027)
 }
 if(s.key==="wrist"&&o.outer)wrist(g,s,P)
 for(let bi=0;bi<s.bundles.length;bi++){
   let b=s.bundles[bi],[sx,sy]=v.xy(b.x,b.y),r=Math.max(b.rx,b.ry)*sc/Math.cos(v.tilt)
   if(sx<-r*1.25||sx>v.w+r*1.25||sy<-r*1.25||sy>v.h+r*1.25)continue
   const parts=points(b),contour=outline(parts),fac=Math.min(b.rx,b.ry),random=rng(22002+bi*9175)
   if(!o.outer&&v.cut)sheath(g,b,P,contour,parts,dp[0],dp[1],random)
   const z=radial(g,b.x-b.rx*.3,b.y-b.ry*.3,1.5*Math.max(b.rx,b.ry),P[2],P[7],P[1])
   if(o.peri){
     ink(g,contour,P[3],fac*.115);ink(g,contour,P[5],fac*.087)
     ink(g,contour,P[4],fac*.042)
     if(r>30)for(let j=0;j<5;j++)ink(g,outline(points(b,1.004+j*.01)),j%2?P[6]:P[2],fac*.006)
   }
   fill(g,contour,z)
   if(o.stain==='tissue'&&sc<1.1)fill(g,contour,'#5e342c60')
   g.save();g.clip(contour)
   fibreMat(g,random,b,small?80:r>90?1150:180,[P[6]+'5d',P[5]+'98'],fac*.007)
   ink(g,contour,P[6]+'6e',fac*.046)
   g.restore()
 }
 // Each profile occupies its own location. Batch tiny sections by physical
 // radius and tone to avoid round trips to the graphics driver.
 let batch=Array.from({length:12},()=>new Path2D()),cores=new Path2D(),remak=new Path2D()
 const flush=()=>{
   for(let i=0;i<batch.length;i++){if(i===11)g.globalAlpha=.14;fill(g,batch[i],i<8?glowColors[i]:i===9?P[4]:P[8])}
   g.globalAlpha=1;fill(g,cores,P[9])
   batch=Array.from({length:12},()=>new Path2D());cores=new Path2D()
 }
 let mask=o.mask
 for(let i=0;i<s.n;i++){
   if(i&&i%800===0)flush()
   const x=s.x[i],y=s.y[i],r=s.r[i],px=v.tx+v.a*x+v.c*y,py=v.ty+v.b*x+v.d*y,rr=r*sc
   if(px< -rr*2||py< -rr*2||px>v.w+rr*2||py>v.h+rr*2)continue
   const id=s.ids[i],k=p.kind[id],m=s.inner[i]/s.r[i],myelin=m<.99,dim=mask&&!mask[i],color=o.color==='class'?glowColors[gIndex[k]]:P[8]
   if(rr<1.35||small){
     let b=batch[dim?11:o.color==='class'?gIndex[k]:myelin?8:9]
     b.moveTo(x+r,y); b.arc(x,y,r,0,TAU)
     if(myelin&&rr>.46&&!dim){cores.moveTo(x+r*m,y);cores.arc(x,y,r*m,0,TAU)}
     continue
   }
   let a=pickSeed(id)*TAU,sh=.95+.06*Math.sin(a*5.7)
   if(dim)g.globalAlpha=.13
   if(myelin)oval(g,x,y,r,r*sh,a,color,P[6],r*.052)
   const rin=m*r
   oval(g,x,y,rin,rin*sh,a,myelin?P[9]:color,myelin?P[5]:P[4],r*.057)
   if(rr>5){
     if(myelin&&rr>13)for(let j=.98;j>m;j-=Math.max(.012,.97/rr))oval(g,x,y,r*j,r*j*sh,a,null,j<.9?P[7]+'53':P[4]+'a1',.38/sc)
     let q=rng((id+1)*13)
     for(let j=0;j<Math.min(140,rr*.72);j++){
       let l=TAU*q(),d=Math.sqrt(q())*.79*rin
       oval(g,x+Math.cos(l)*d,y+Math.sin(l)*d,.03*rin,.055*rin,l,j%4?P[6]+'93':P[10])
     }
   }
   if(dim)g.globalAlpha=1
 }
 flush()
 if(o.cells)for(let c of s.cells||[]){
   const x=v.tx+v.a*c.x+v.c*c.y,y=v.ty+v.b*c.x+v.d*c.y,rr=sc*Math.max(c.rx,c.ry)*1.8
   if(rr<.45||x< -rr||y< -rr||x>v.w+rr||y>v.h+rr)continue
   cellArt(g,c,P,sc)
 }
 if(s.somas)for(let c of s.somas)somaArt(g,c,P,c.z,sc)
}

export class SectionView {
 constructor(canvas,actions={},small=false) {
   this.el=canvas;this.actions=actions
   this.sheet=document.createElement('canvas')
   this.o={stain:'tissue',mode:small?'flat':'cut',tilt:0,angle:0,zoom:1,dx:0,dy:0,depth:0,outer:true,peri:true,cells:true,blur:0,color:'stain',activity:'flash',persist:44,tool:'pick',mask:null,small}
   this.dots=glowColors.map(c=>cachedGlow(c))
   this.overlay=[];this.dirty=true;this.loop=0
   this.pointerEvents()
 }
 bind(p,s,tr){
   this.p=p;this.s=s;this.tr=tr;this.occurrences=temporalIndex(tr)
   this.other=s.key==='wrist'?wristThings:[]
   this.loc=new Int32Array(p.n).fill(-1)
   for(let i=s.n-1;i>=0;i--)this.loc[s.ids[i]]=i
   this.box=null;this.cell=null;this.dirty=true
 }
 set(options){Object.assign(this.o,options);this.dirty=true}
 reset(){this.set({zoom:1,dx:0,dy:0,tilt:0,angle:0});this.overlay=[];this.measure=null;this.box=null}
 place(id,z=8,profile=this.loc[id]){
   if(profile<0)return
   this.set({zoom:Math.min(8000,Math.max(1,z)),dx:-this.s.x[profile],dy:-this.s.y[profile]})
 }
 zoom(step,x,y){
   const v=this.pose;if(!v)return
   const [u,w]=v.inv(x??v.w/2,y??v.h/2),o=this.o
   const z=clamp(o.zoom*step,.72,9000),k=o.zoom/z
   this.set({zoom:z,dx:(u+o.dx)*k-u,dy:(w+o.dy)*k-w})
 }
 hit(x,y){
  const s=this.s,v=this.pose,[u,w]=v.inv(x,y),tol=6/v.sc
  const mark=this.wristMarks?.find(m=>Math.abs(y-m.y)<12&&x>=m.x&&x<m.x+m.width)
  if(mark)return {station:mark.key}
  let tests=[],cell=null,best=1.15
  for(let i=0;i<s.n;i++){
    if(this.o.mask&&!this.o.mask[i])continue
    const r=s.r[i],dx=s.x[i]-u; if(Math.abs(dx)>r+tol)continue
    const d=Math.hypot(dx,s.y[i]-w);if(d<=r+tol)tests.push([d/r,d,i])
  }
  if(s.somas)for(const soma of s.somas){
   const d=Math.hypot(soma.x-u,soma.y-w)
   if(d<soma.r)return {parent:soma.id,soma:true,profile:this.loc[soma.id]}
  }
  if(this.o.cells)for(const c of s.cells){
    if(Math.abs(c.x-u)>Math.max(c.rx,c.ry)+tol)continue
    const co=Math.cos(c.angle),si=Math.sin(c.angle),x=u-c.x,y=w-c.y
    const d=Math.hypot((x*co+y*si)/c.rx,(y*co-x*si)/c.ry)
    if(d<best){cell=c;best=d}
  }
  tests.sort((a,b)=>a[0]<=1||b[0]<=1?a[0]-b[0]:a[1]-b[1])
  if(cell&&(this.o.tool==='cells'||!tests.length||tests[0][0]>1||!cell.type.includes("Remak")&&cell.rx*v.sc>4&&best<.66))return {cell}
  if(tests.length){
    const top=tests[0],xs=tests.filter(a=>a[1]<2.4/v.sc).map(a=>a[2])
    return {profile:top[2],parent:s.ids[top[2]],crowded:xs.length>1?xs:null}
  }
  for(const c of this.other)if(Math.hypot((u-c.x)/c.rx,(w-c.y)/c.ry)<1)return {cell:c}
  return null
 }
 pointerEvents(){
   const el=this.el
   el.addEventListener('wheel',e=>{if(!this.pose)return;e.preventDefault();this.zoom(Math.exp(-clamp(e.deltaY,-250,250)*.002),...pt(el,e))},{passive:false})
   el.addEventListener('pointerdown',e=>{
     if(!this.pose)return
     const [x,y]=pt(el,e);el.setPointerCapture(e.pointerId)
     this.drag={x,y,dx:this.o.dx,dy:this.o.dy,v:this.pose,mode:e.shiftKey?'lasso':this.o.tool,prevX:x,prevY:y}
     this.overlay=[[x,y]];this.measure=null
   })
   el.addEventListener('pointermove',e=>{
     if(!this.pose)return
     const [x,y]=pt(el,e),d=this.drag
     if(!d){this.actions.move?.(this.pose.inv(x,y));return}
     if(d.mode==='lasso')this.overlay.push([x,y])
     else if(d.mode==='measure'){
       this.overlay[1]=[x,y]
       const a=d.v.inv(x,y),b=d.v.inv(d.x,d.y)
       this.measure=Math.hypot(a[0]-b[0],a[1]-b[1])
     }else if(d.mode==='orbit'){
       this.set({angle:this.o.angle+(x-d.prevX)*.008,tilt:clamp(this.o.tilt+(y-d.prevY)*.006,-1.25,1.25)})
     }else{
       const [u,w]=d.v.inv(x,y),[p,q]=d.v.inv(d.x,d.y)
       this.set({dx:d.dx+u-p,dy:d.dy+w-q})
     }
     d.prevX=x;d.prevY=y
   })
   el.addEventListener('pointercancel',()=>{this.drag=null;this.overlay=[]})
   el.addEventListener('pointerup',e=>{
     const d=this.drag;if(!d)return
     this.drag=null;const [x,y]=pt(el,e)
     if(d.mode==='lasso'&&this.overlay.length>=3){
       const p=this.overlay.map(a=>d.v.inv(...a)),inds=[],s=this.s
       for(let i=0;i<s.n;i++)if(isInside(s.x[i],s.y[i],p))inds.push(i)
       this.actions.lasso?.(inds)
     }else if(Math.hypot(d.x-x,d.y-y)<5&&d.mode!=='measure'){
       const hit=this.hit(x,y)
       if(hit)this.actions.pick?.(hit,this)
       else this.actions.miss?.()
     }
     if(d.mode!=='measure')this.overlay=[]
     this.dirty=true;if(d.mode==='orbit')this.actions.orbit?.(this.o)
   })
   el.addEventListener('keydown',e=>{
     if(!this.pose)return
     const k=e.key
     if(k==='='||k==='+')this.zoom(1.6)
     else if(k==='-')this.zoom(.65)
     else if(k==='0')this.reset()
     else if(k.startsWith('Arrow')){
       const [x,y]=this.pose.inv(this.pose.w/2+({ArrowLeft:-46,ArrowRight:46}[k]||0),this.pose.h/2+({ArrowDown:46,ArrowUp:-46}[k]||0))
       this.set({dx:-x,dy:-y})
     }else return
     e.preventDefault()
   })
 }
 cache(v,dpr){
   const c=this.sheet,o=this.o,s=this.s
   c.width=this.el.width;c.height=this.el.height
   let g=c.getContext('2d',{willReadFrequently:true}),P=palettes[o.stain],bright=['he','osmium'].includes(o.stain)
   g.setTransform(dpr,0,0,dpr,0,0)
   g.fillStyle=radial(g,v.w*.44,v.h*.43,Math.max(v.w*.7,v.h*.95),bright?'#fffdf3':o.stain==='fluor'?'#102324':'#2a3531',P[0],bright?'#b9b5aa':'#0a1113');g.fillRect(0,0,v.w,v.h)
   g.save();g.transform(v.a,v.b,v.c,v.d,v.tx,v.ty)
   paintFace(g,v,s,this.p,o);g.restore()
   // Fixed grain belongs to the still micrograph. Time cannot make it sparkle.
   if(!o.small&&!this.drag){
     let img=g.getImageData(0,0,c.width,c.height),data=img.data,r=7123
     for(let i=0;i<data.length;i+=4){
       r=Math.imul(r,1664525)+1013904223|0
       const d=(r>>24)*.07*(data[i]>45?1:.36)
       data[i]+=d;data[i+1]+=d;data[i+2]+=d
     }
     g.putImageData(img,0,0)
   }
   this.dirty=false
 }
 draw(t,id,companion,frame=0){
   if(!this.s||!this.el.clientWidth)return
   const {g,w,h,ratio}=fit(this.el,2),s=this.s,p=this.p,o=this.o
   const paintKey=[w,h,ratio,t,id,companion,o.persist,o.activity,this.cell?.id,this.measure,this.overlay.length].join(':')
   if(!this.dirty&&!this.drag&&!frame&&this.lastPaint===paintKey)return
   this.lastPaint=!this.drag&&!frame?paintKey:null
   if(!this.pose||this.pose.w!==w||this.pose.h!==h)this.dirty=true
   if(this.dirty){this.pose=makePose(s,{...o,w,h});this.cache(this.pose,ratio)}
   let v=this.pose,dark=!['he','osmium'].includes(o.stain)
   if(o.blur>0)g.filter='blur('+o.blur+'px)'
   g.drawImage(this.sheet,0,0,w,h)
   if(o.blur>0)g.filter='none'
   if(this.reference?.image){
     let im=this.reference.image
     g.globalAlpha=this.reference.alpha??.2;g.drawImage(im,0,0,w,h);g.globalAlpha=1
   }
   const k=Math.min(1,v.sc/9)
   if(o.activity!=='off'){
     let tm=o.activity==='voltage'?1.9:o.persist
     let tail=Math.max(tm,frame)
     let sum=0
     g.globalCompositeOperation='source-over'
     const normalize=1/Math.max(1,frame/32)**.58
     let arrivals=0
     const paint=(i,dt)=>{
       if(o.mask&&!o.mask[i])return
       let u=s.x[i],a=s.y[i],x=v.tx+v.a*u+v.c*a,y=v.ty+v.b*u+v.d*a
       if(x< -32||x>w+32||y< -32||y>h+32)return
       let ci=gIndex[p.kind[s.ids[i]]],r=v.sc*s.r[i],d=Math.max(o.small?1.4:2.5,Math.min(65,1.55*r+1.25))
       const level=dt<=frame?1:Math.max(0,1-dt/tail)**1.62
       g.globalAlpha=level*normalize
       if(r<.66 || o.small && r<1){
         const size=o.small?.96:1.6
         g.fillStyle=glowColors[ci]
         g.fillRect(x-size*.5,y-size*.5,size,size)
       }else g.drawImage(this.dots[ci],x-d,y-d,d*2,d*2)
       if(r>3||!dark&&r>1){g.fillStyle=glowColors[ci];g.beginPath();g.arc(x,y,Math.max(1.15,r*.66),0,TAU);g.fill()}
       sum++
     }
     // Preserve the full count even if a display interval straddles a loop.
     if(frame>0)replay(this.occurrences,t,frame,this.tr.duration,(i,dt)=>{
       if(!o.mask||o.mask[i])arrivals++
       paint(i,dt)
     })
     if(tm>frame)this.occurrences(t,tm,(i,dt)=>{if(!frame||dt>=frame)paint(i,dt)})
     this.arrivals=arrivals
     this.drawn=sum;g.globalAlpha=1;g.globalCompositeOperation='source-over'
   }
   this.wristMarks=s.key==="wrist"&&!o.small&&o.zoom<1.35&&o.outer?wristLabels(g,s,v):null
   if(this.cell){
     let c=this.cell,[x,y]=v.xy(c.x,c.y)
     oval(g,x,y,Math.max(7,c.rx*v.sc+3),Math.max(7,c.ry*v.sc+3),c.angle+v.angle,null,'#9ce4ec',1.6)
   }
   const text=dark?'#f6f3e3':'#182d2c'
   for(const pid of [companion,id]){
     if(pid==null)continue
     let i=this.loc[pid]
     if(i<0)continue
     const [x,y]=v.xy(s.x[i],s.y[i]),r=Math.max(7,s.r[i]*v.sc+3),c=pid===id?(dark?'#ffcf76':'#c34822'):(dark?'#94edf4':'#06576a')
     if(x<-r||x>w+r||y<-r||y>h+r)continue
     oval(g,x,y,r,r,0,null,'#152325ad',3.2);oval(g,x,y,r,r,0,null,c,1.35)
     if(!o.small){
       if(this.wristMarks?.length)continue
       const dir=x<w*.58?1:-1,hh=y<h*.32?1:-1
       let dx=x+dir*(r+18),dy=y+hh*(r+19)
       rule(g,x+dir*r*.73,y+hh*r*.73,dx,dy,c,.9);rule(g,dx,dy,dx+dir*10,dy,c,.9)
       let name=KINDS[p.kind[pid]].code,tx=dx+dir*13,ty=dy+3
       g.textAlign=dir===1?'left':'right';g.font='bold 11px Arial'
       g.lineWidth=3;g.strokeStyle=dark?'#14211fcc':'#fffbf4';g.strokeText(name,tx,ty);g.fillStyle=c;g.fillText(name,tx,ty)
     }
     if(s.somas) {
       const soma=s.somas.find(c=>c.id===pid)
       if(soma){let [xx,yy]=v.xy(soma.x,soma.y)
         g.setLineDash([2,3]);rule(g,x,y,xx,yy,c);g.setLineDash([])
         oval(g,xx,yy,soma.r*v.sc+3,soma.r*v.sc+3,0,null,c,1.5)}
     }
   }
   if(this.overlay.length>1){
     g.strokeStyle='#f5c650';g.fillStyle='#ffd67b28';g.lineWidth=1.4;g.beginPath()
     this.overlay.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
     if(!this.measure){g.closePath();g.fill()}
     g.stroke()
     if(this.measure){
       let [x,y]=this.overlay[1]
       g.fillStyle='#f9e8b7';g.font='12px monospace';g.textAlign='center';g.fillText(num(this.measure,2)+' µm',clamp(x,57,w-57),clamp(y-10,24,h-19))
     }
   }
   let scale=Math.hypot(v.a,v.c),logical=(o.small?45:80)/scale,tick=10**Math.floor(Math.log10(logical))
   let n=tick*(logical/tick>5?5:logical/tick>2?2:1),len=n*scale,x0=o.small?11:17,y0=h-(o.small?11:19)
   g.fillStyle=dark?'#111b1bc2':'#fffdf6d9';g.fillRect(x0-5,y0-22,Math.max(len+13,51),29)
   g.textAlign='left';g.font=(o.small?'10':'11')+'px monospace';g.fillStyle=text
   rule(g,x0,y0,x0+len,y0,text,2);rule(g,x0,y0-3,x0,y0+2,text);rule(g,x0+len,y0-3,x0+len,y0+2,text)
   g.fillText(n>=1000?+(n/1000).toPrecision(3)+' mm':+n.toPrecision(3)+' µm',x0,y0-7)
   if(!o.small){
     g.textAlign='right';g.fillStyle=text;g.fillText(num(o.zoom,o.zoom>10?0:1)+'×',w-16,h-19)
   }
 }
}

