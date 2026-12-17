import {Tissue} from './common/tissue.js'
import {names} from './common/constants.js'
// A retained rendering of the inner tissue. Colors show the terminal or somatic
// value, not a spatial voltage calculation along every displayed process.
export function inspectVolume(modal,{graph,mesh},panel) {
 const C=graph.cells,ids=C.map(c=>c.id),lim=162.1
 // Clip outer processes in model coordinates. Match the reduced cable boundaries.
 const filtered=new Uint16Array(mesh.length)
 let end=0
 for(let i=0;i<mesh.length;i+=10) {
   const shape=mesh[i+1]>=32
   const za=mesh[i+4],zb=shape?za:mesh[i+8],bound=Math.round((lim+42)*100)
   if(za>bound&&zb>bound||mesh[i+1]%32===1||mesh[i+1]%32===16)continue
   for(let k=0;k<10;k++)filtered[end+k]=mesh[i+k]
   if(!shape&&(za>bound||zb>bound)){
     const f=(bound-za)/(zb-za)
     for(let j=0;j<4;j++)filtered[end+(za>bound?2:6)+j]=Math.round(mesh[i+2+j]*(1-f)+mesh[i+6+j]*f)
   }
   end+=10
 }
 modal.innerHTML=`
 <div class="vl-dhead"><h2>Stimulated tissue</h2><button data-close>Close ×</button></div>
 <div class="vl-floatbar"><select aria-label="Tissue section">
 <option value="slab">Central 44 µm</option><option value="all">Surviving neurons</option><option value="cell">Isolate cell</option><option value="neighborhood">Within 27 µm</option><option value="bipolar">Bipolar cells</option><option value="rgc">Ganglion cells</option></select>
 <button data-minus aria-label="Zoom out">−</button><button data-plus aria-label="Zoom in">+</button><button data-fit>Fit contacts</button><button data-top>Surface</button>
 <label><input type="checkbox" checked> Contact overlay</label><span data-total></span></div>
 <div class="vl-volume"><canvas></canvas><canvas></canvas></div>
 <div class="vl-floatbar"><button data-play>Play pulse</button><input type="range" aria-label="Pulse time in milliseconds" min="0" step="0.001"><output></output><b></b></div>
 <div class="vl-floatbar vl-key"><i>−</i><span></span><i>+</i> <small>ΔV in mV · fixed at ±8, brighter near either limit</small></div>
 <p>Drag to orbit, shift-drag to pan, scroll to zoom, or select a cell. Color follows one modeled value per neuron at a bipolar terminal or ganglion soma. Gray cells provide context. The overlay shows source outlines through the tissue.</p>`
 const $=s=>modal.querySelector(s),can=$('canvas'),top=$('canvas+canvas'),u=top.getContext('2d'),mode=$('select'),scrub=$('[type=range]'),play=$('[data-play]')
 const T=new Tissue(can,filtered.subarray(0,end),C)
 let id,s,drag,redraw=false,change=false,scale=1
 const bipolar=c=>/B$/.test(c.type),rgc=c=>/(G|P)$/.test(c.type)
 const point=c=>[c.sx??c.x,c.sy??c.y,c.z]
 const fit=(surface=false)=>{
   const local=['cell','neighborhood'].includes(mode.value),p=point(C[id])
   if(local){
     T.frame([p[0],p[1],Math.min(p[2],104)],195,195,.27,.19)
   }else{
     const range=s.mode==='supra'?380:240
     T.frame([285,0,82],624,range,.24,surface?Math.PI*.5:.21)
   }
   if(surface)T.pitch=Math.PI*.5
   request()
 }
 function request(){if(!redraw&&modal.open){redraw=true;requestAnimationFrame(render)}}
 function resize(){
   const b=top.getBoundingClientRect()
   if(!b.width||!b.height)return
   scale=Math.min(devicePixelRatio,2)
   for(const k of [can,top]){k.width=Math.round(b.width*scale);k.height=Math.round(b.height*scale)}
   request()
 }
 function filter(){
   const p=point(C[id])
   const list=ids.filter(i=>{
     if(!s.valid[i])return false
     const c=C[i],q=point(c)
     if(mode.value==='slab')return Math.abs(q[1]-p[1])<=22
     if(mode.value==='cell')return i===id
     if(mode.value==='bipolar')return bipolar(c)
     if(mode.value==='rgc')return rgc(c)
     if(mode.value==='neighborhood')return Math.hypot(p[0]-q[0],p[1]-q[1])<=27
     return true
   })
   T.filter(list,1)
   $('[data-total]').textContent=list.length.toLocaleString()+' visible'
   request()
 }
 const project=p=>T.project(p).map(v=>v/scale)
 function render(){
   redraw=false
   if(!modal.open||!can.width)return
   const v=s.frame
   for(let i of T.ids){
     const k=4*i,t=Math.min(1,Math.sqrt(Math.abs(v[i])/8)),cold=v[i]<0,model=bipolar(C[i])||rgc(C[i])
     const base=model?[63,82,92]:[42,53,65],target=cold?[75,211,255]:[255,166,63]
     for(let j=0;j<3;j++)T.inks[k+j]=base[j]+(target[j]-base[j])*t
     T.inks[k+3]=Math.min(255,210*t+(i===id?30:0))
   }
   T.draw()
   const w=top.width/scale,h=top.height/scale
   u.setTransform(scale,0,0,scale,0,0);u.clearRect(0,0,w,h)
   function disc(x,y,z,r,color,fill){
     if(!r)return
     u.beginPath()
     for(let a=0;a<=80;a++) {
       let theta=a*Math.PI/40
       u.lineTo(...project([x+r*Math.cos(theta),y+r*Math.sin(theta),z]))
     }
     u.lineWidth=1.3
     if(fill){u.fillStyle=fill;u.fill()}
     u.strokeStyle=color;u.stroke()
   }
   if($('[type=checkbox]').checked){
     for(const c of s.contacts){
       let lit=c.gain>0
       disc(c.x,c.y,c.z,c.r,lit?'#ffe089':'#9ba7a990',lit?'#ffd63f34':null)
       if(c.outer){disc(c.x,c.y,c.z,c.outer,'#9ed8ffba');disc(c.x,c.y,c.z,c.inner,'#9ed8ffba')}
     }
     if(['opto','hybrid'].includes(s.mode)&&s.params.pattern!=='image'){
       u.setLineDash([4,4]);disc(s.params.x,s.params.y,0,s.params.spot,'#fdb46d','#ffb25322');u.setLineDash([])
     }
   }
   u.lineWidth=1.5;u.strokeStyle='#fffde9';u.fillStyle='#fffde9';u.font='12px Mono'
   const [a,b]=project(point(C[id]))
   if(T.ids.includes(id)){
     u.beginPath();u.arc(a,b,Math.max(9,T.scale/scale*6.7),0,2*Math.PI);u.stroke()
     u.fillText('#'+id,a+13,b-11)
   }
   const unit=[1,2,5,10,20,50,100,200,500].filter(x=>x*T.scale/scale<w*.18).pop()||1
   u.fillText(unit+' µm',17,h-25);u.fillRect(17,h-16,unit*T.scale/scale,2)
   const supported=bipolar(C[id])||rgc(C[id])
   $('b').textContent=names[C[id].type]+' #'+id+(supported?'   '+(v[id]>=0?'+':'')+v[id].toFixed(3)+' mV':' · no ΔV estimate')
   $('output').textContent=s.time.toFixed(3)+' ms';scrub.value=s.time
   play.textContent=panel.isPlaying()?'Pause':'Play pulse'
 }
 const update=q=>{
   if(!modal.open)return
   const before=id
   s=q;id=s.cellId
   if(before!==id){filter();if(mode.value==='cell'||mode.value==='neighborhood')fit()}
   request()
 }
 function open(at,q){
   s=q;id=at??s.cellId
   mode.value=at==null?'slab':'neighborhood'
   modal.showModal();scrub.max=s.duration;modal.scrollTop=0
   filter();fit();resize()
 }
 const fitSource=()=>{
   let c=s.contacts[0],p=c||{x:s.params.x,y:s.params.y,z:0,r:s.params.spot}
   const low=Math.min(0,p.z),high=Math.max(lim,p.z)
   T.frame([p.x,p.y,(low+high)/2],Math.max(480,2.45*p.r),high-low+p.r*.47+84,.16,.21);request()
 }
 $('[data-minus]').onclick=()=>{T.zoom(1.34);request()}
 $('[data-plus]').onclick=()=>{T.zoom(.73);request()}
 $('[data-fit]').onclick=fitSource;$('[data-top]').onclick=()=>fit(true)
 $('[type=checkbox]').onchange=request
 mode.onchange=()=>{filter();fit()}
 scrub.oninput=()=>panel.setTime(+scrub.value)
 play.onclick=()=>{if(panel.isPlaying())panel.pause();else panel.play();request()}
 $('[data-close]').onclick=()=>modal.close()
 modal.onclose=()=>panel.pause()
 top.onpointerdown=e=>{top.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,moved:0}}
 top.onpointermove=e=>{
   if(!drag)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   drag.x=e.clientX;drag.y=e.clientY;drag.moved+=Math.hypot(dx,dy)
   if(drag.moved<=3)return
   if(e.shiftKey||e.buttons===2)T.pan(dx*scale,dy*scale)
   else{T.yaw+=dx*.009;T.pitch+=dy*.009}
   request()
 }
 top.oncontextmenu=e=>e.preventDefault()
 top.onpointerup=e=>{
    if(drag&&drag.moved<=3){
       const i=T.pick(Math.floor(e.offsetX*scale),Math.floor(e.offsetY*scale))
       if(i>=0&&s.valid[i])panel.focus(i)
    }
    drag=null
 }
 top.onpointercancel=()=>drag=null
 top.onwheel=e=>{e.preventDefault();T.zoom(Math.exp(Math.max(-.3,Math.min(.3,e.deltaY*.0015))),e.offsetX*scale-can.width/2,e.offsetY*scale-can.height/2);request()}
 new ResizeObserver(resize).observe(top.parentNode)
 return {open,update}
}
