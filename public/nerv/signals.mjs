import {KINDS,stimulus} from './population.mjs'
import {color,num,idText,bounds,oval,rule,radial,fit,clamp} from './common.mjs'
const mono='ui-monospace,Consolas,monospace'
export function makeTraces(p,s,tr,indices,ids,opts,selectedIndex){
 const signals=[]
 const selected=new Set(ids)
 const push=i=>{
   let id=s.ids[i],m=KINDS[p.kind[id]],times=tr.times.subarray(tr.index[i],tr.index[i+1])
   signals.push({id,i,m,times,delay:tr.delays[i]})
 }
 for(const id of ids){const i=id===ids[0]&&selectedIndex!=null?selectedIndex:s.ids.indexOf(id);if(i>=0&&!signals.some(a=>a.id===id))push(i)}
 const map=new Map()
 for(let i of indices){
   let id=s.ids[i],k=p.kind[id]
   if(selected.has(id)||tr.index[i+1]===tr.index[i])continue
   if(!map.has(k))map.set(k,[])
   let arr=map.get(k)
   if(arr.length<20)arr.push(i)
 }
 for(let j=0;j<18&&signals.length<24;j++)for(let arr of map.values())if(arr[j]!=null&&signals.length<24)push(arr[j])
 const stim=Array.from({length:601},(_,j)=>stimulus(j*10,opts))
 return {signals,stim,ids}
}


export class Strip{
 constructor(canvas,seek,select){
   this.el=canvas;this.seek=seek;this.select=select;this.buffer=document.createElement('canvas')
   this.dirty=true
   const point=e=>{
     let r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top
     if(x<this.left){let id=this.rows?.find(row=>row.top<=y&&row.bottom>=y)?.id;if(id!=null)this.select(id);return}
     seek(clamp((x-this.left)/(r.width-this.left-12),0,1)*5999.99)
   }
   canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);point(e)})
   canvas.addEventListener('pointermove',e=>{if(canvas.hasPointerCapture(e.pointerId))point(e)})
 }
 set(data){Object.assign(this,data);this.dirty=true}
 refresh(w,h,r){
   this.buffer.width=this.el.width;this.buffer.height=this.el.height
   const g=this.buffer.getContext('2d')
   g.setTransform(r,0,0,r,0,0);this.left=w<560?70:122;this.width=w-this.left-12
   g.clearRect(0,0,w,h);const n=this.left,l=this.width
   this.rows=[]
   const X=t=>n+t*l/6000
   g.font='10px '+mono;g.fillStyle='#495650';g.textAlign='center'
   for(let x=0;x<=6000;x+=w<490?1000:500){
     const u=X(x)
     g.fillText(x%1000?(x/1000).toFixed(1):x/1000+'s',u,h-5)
     rule(g,u,0,u,h-18,x%1000?'#88897a39':'#88897a70')
   }
   const top=45,bar=29
   const ymax=Math.max(.15,...this.stim.map(s=>Math.max(s.force,Math.abs(s.shear))))
   g.textAlign='left'
   for(let [j,key,col] of [[0,'force',color.jade],[1,'shear',color.rust]]){
     g.beginPath();g.lineWidth=1.5;g.strokeStyle=col
     this.stim.forEach((sp,i)=>{let x=X(i*10),y=31-sp[key]/ymax*24;i?g.lineTo(x,y):g.moveTo(x,y)})
     g.stroke()
     g.fillStyle=col;g.font='bold 10px Arial';g.fillText(j?'Shear':'Force',6,14+j*14)
     if(w>560){g.font='10px '+mono;g.fillText(j?'N':num(ymax,2)+' N',58,14+j*14)}
   }
   rule(g,n,31,w-12,31,'#18433745')
   const head=Math.min(this.signals.length,2)
   for(let k=0;k<this.signals.length;k++){
     const {times,m,id}=this.signals[k]
     const delta=(h-22-top-bar*head)/Math.max(1,this.signals.length-head)
     const y=k<head?top+k*bar:top+head*bar+(k-head)*delta
     const row=k<head?bar:delta
     this.rows.push({id,top:y,bottom:y+row})
     const col=k===0?color.rust:k===1?color.jade:m.color
     if(k<head){
       g.fillStyle=col;g.font='bold 11px Arial';g.fillText(m.code,6,y+12)
       if(w>560){g.font='10px '+mono;g.fillText(idText(id),52,y+12)}
       g.font='10px '+mono;g.fillText(m.group==='unknown'?'Unknown':num(times.length/6,1)+' Hz',6,y+24)
       rule(g,n,y+2,w-12,y+2,'#203a3036')
     }
     g.fillStyle=col
     for(let t of times)g.fillRect(X(t),y+(k<head?5:.4),k<head?1.25:1,k<head?row-8:Math.max(.8,row-.75))
   }
   if(this.signals.length>head){
     g.fillStyle=color.ink;g.font='11px Arial';g.fillText('Raster',6,top+head*bar+14)
     g.font='10px '+mono;g.fillText((this.signals.length-head)+' units',6,top+head*bar+27)
   }
   this.dirty=false
 }
 draw(t){
   const f=fit(this.el,2);if(!f||!this.signals)return
   const {w,h,ratio,g}=f
   if(this.dirty||this.buffer.width!==this.el.width||this.buffer.height!==this.el.height)this.refresh(w,h,ratio)
   g.clearRect(0,0,w,h);g.drawImage(this.buffer,0,0,w,h)
   const x=this.left+this.width*t/6000
   rule(g,x,0,x,h-17,'#b03b25',1.6)
   g.fillStyle='#b03b25';g.beginPath();g.moveTo(x-4,0);g.lineTo(x+4,0);g.lineTo(x,6);g.fill()
 }
}
// A distance–time display at the sampled nerve velocity, not camera-dependent speed.
export function propagation(cv,d,train,t,delay,other,persist=0){
 const f=fit(cv,2);if(!f)return
 const {w,h,g}=f;g.clearRect(0,0,w,h)
 const l=17,u=w-17,Y=h/2,max=d.length/d.velocity
 const x=q=>l+(u-l)*q/max
 const grad=g.createLinearGradient(0,Y-10,0,Y+10)
 grad.addColorStop(0,'#957755');grad.addColorStop(.36,'#dfac76');grad.addColorStop(.7,'#ab7648');grad.addColorStop(1,'#554738')
 rule(g,l,Y,u,Y,grad,10)
 const col='#173d39'
 g.fillStyle=col;g.font='11px Arial'
 const markers=[[0,d.direction==='Efferent'?'Origin':'Ending'],[delay,'I'],[other,'II'],[max,d.direction==='Efferent'?'Target':'Cord']]
 for(let [m,name]of markers){
   if(m==null||m>max)continue
   let xx=x(m),tag=name.startsWith('I')
   rule(g,xx,Y-8,xx,Y+8,tag?color.rust:col,1.3)
   g.textAlign=m===0?'left':m===max?'right':'center'
   g.fillText(name,xx,tag?Y-13:Y+20)
 }
 for(let j=bounds(train,t-max);j<train.length&&train[j]<=t;j++){
   let xx=x(t-train[j])
   oval(g,xx,Y,11,11,0,radial(g,xx,Y,11,'#fff6d1','#ff9535','#e4632200'))
   oval(g,xx,Y,2.5,2.5,0,'#fff9d0')
 }
}
export function detailTrace(cv,d,times,t,rawMs=80){
 const f=fit(cv,2);if(!f)return
 const {w,h,g}=f;g.clearRect(0,0,w,h)
 const left=54,span=rawMs,from=clamp(t-.7*span,0,6000-span),to=from+span
 const X=ms=>left+(w-left-8)*(ms-from)/span
 const amp=v=>18+(42-v)*(h-38)/145
 g.font='10px '+mono;g.fillStyle=color.gray;g.textAlign='right'
 for(let val of [-80,-40,0,40]){g.fillText(val+(val===40?' mV':''),left-6,amp(val)+3);rule(g,left,amp(val),w-6,amp(val),'#b2b4a886')}
 const k=bounds(times,from-5),end=bounds(times,to+1)
 const ap=q=>q<0||q>5?0:112*Math.exp(-((q-.58)**2)/.111)-10*Math.exp(-((q-1.86)**2)/.66)
 g.beginPath();g.strokeStyle=color.jade;g.lineWidth=1.5
 for(let i=0;i<=2*w;i++){
  const tm=from+i/(2*w)*span
  let v=-70
  for(let j=k;j<end;j++)v+=ap(tm-times[j])
  if(!i)g.moveTo(X(tm),amp(v));else g.lineTo(X(tm),amp(v))
 }
 g.stroke()
 rule(g,X(t),7,X(t),h-18,color.rust)
 g.fillStyle=color.ink;g.fillText(num(to,2)+' ms',w-8,h-3);g.textAlign='left';g.fillText(num(from,2),left,h-3)
}
