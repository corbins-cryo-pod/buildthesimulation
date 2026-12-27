// Bridges between the near-foveal specimen, stimulation studies and implant trials.
// A frozen image is sent explicitly so playback never silently changes a field.
export function interfaces({el,$,show,close,jump,sample,url,openDoc,error,go,choose,seek,name,onPulse,onFrame}){
 let data,available,panel,surgery,mode='prima',fieldsJob,routeJob,stage,frame,pending=null
 const ready=new Promise(ok=>available=ok)
 const style=path=>new Promise((ok,no)=>{
   const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href=url(path)
   sheet.onload=ok;sheet.onerror=()=>no(Error('Stylesheet could not load.'));document.head.append(sheet)
 })
 const hint=(host,t)=>{host.textContent=t;host.classList.add('vl-message')}
 const wait=(host,t)=>{if(!host.childElementCount)hint(host,t)}
 const hf=$('vl-implant'),hs=$('vl-surgery')
 wait(hf,'Preparing retinal interfaces…');wait(hs,'Loading the anatomical plates…')
 const block=document.createElement('div')
 block.className='vl-frozen';block.hidden=true
 block.innerHTML='<div><b></b><small>Fixed luminance · 270 × 160 µm · image rows run toward increasing y</small></div><button>Update from trial</button><button>Send to implant trials ↓</button>'
 hf.before(block)
 const draw=()=>{
   const a=new Float32Array(270*160)
   for(let i=0;i<a.length;i++){
     const v=sample(175.5+i%270,(i/270|0)-79.5)
     a[i]=v
   }
   frame={label:name(),image:onFrame().toDataURL(),sample:(x,y)=>x>=175&&x<445&&y>=-80&&y<80?a[Math.floor(x-175)+270*Math.floor(y+80)]:0}
   block.querySelector('b').textContent=frame.label;block.hidden=false
   return frame
 }
 const route=async key=>{
   if(!routeJob)routeJob=Promise.all([style('surgery/surgery.css'),import(url('surgery/surgery.js'))]).then(()=>{
     hs.textContent='';hs.classList.remove('vl-message')
     surgery=window.Surgery.mount(hs,{initial:key||mode,onDevice:k=>goTo('fields',k)})
   }).catch(e=>{hint(hs,'Could not load the surgical plates. Reload the page to retry.');error(e)})
   await routeJob
   if(key)surgery?.select(key)
 }
 const inspect=async(id,s)=>{
   if(!stage){
     const {inspectVolume}=await import('./implant3d.js')
     stage=inspectVolume($('vl-preview'),data,panel)
   }
   stage.open(id,s)
 }
 const fields=async key=>{
   if(!fieldsJob)fieldsJob=Promise.all([ready,style('interface/panel.css'),import(url('interface/panel.js'))]).then(()=>{
     const {graph,mesh,axons}=data
     hf.textContent='';hf.classList.remove('vl-message')
     panel=window.ImplantPanel.mount(hf,{graph,geometry:mesh,axons,mode:key||mode,
       workerURL:url('interface/worker.js'),fieldURL:url('fields/fields.js'),engineURL:url('phys/engine.js'),
       onSample:()=>draw().sample,
       onUpdate:s=>{if(s){mode=s.mode;stage?.update(s)}},
       onInspect:(id,payload)=>inspect(id,payload).catch(error),
       onSurgery:k=>goTo('surgery',k),onMethods:()=>openDoc('fields'),onPulse,
       sample:(x,y)=>sample(x,y)
     })
   }).catch(e=>{hint(hf,'Could not start the stimulation solver. Reload the page to retry.');error(e)})
   await fieldsJob
   if(key&&panel?.snapshot()?.mode!==key)panel?.select(key)
   return panel
 }
 const goTo=(chapter,k)=>{
   if(chapter==='tissue'){go('Tissue');jump('vision');return}
   if(chapter==='fields')fields(k)
   if(chapter==='surgery')route(k)
   jump(chapter)
 }
 const transfer=image=>{
   const trials=document.getElementById('rd-lab')
   // The first handoff can precede the lazy initialization of the bench.
   trials.visionFrame=image
   trials.dispatchEvent(new Event('vision-frame'))
   if(location.hash==='#bench')document.getElementById('bench').scrollIntoView()
   else location.hash='bench'
 }
 $('rd-send').onclick=e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!data)return
   e.preventDefault()
   transfer(onFrame().toDataURL())
 }
 const apply=async()=>{
   await ready;const f=draw();jump('fields')
   const obj=await fields()
   if(obj?.useImage)obj.useImage(f.sample)
   else obj?.setImage(f.sample,true)
 }
 const b=block.querySelectorAll('button')
 b[0].onclick=apply
 b[1].onclick=()=>transfer(frame.image)
 const io=new IntersectionObserver(entries=>{
   for(let e of entries)if(e.isIntersecting){
     if(e.target===hf)fields()
     if(e.target===hs)route()
     io.unobserve(e.target)
   }
 },{rootMargin:'380px'})
 io.observe(hf);io.observe(hs)
 return {ready(d){if(!data){data=d;available()}},update(){},get panel(){return panel},get surgery(){return surgery},apply,fields,route}
}
