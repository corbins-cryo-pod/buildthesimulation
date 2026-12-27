import {setup} from './bench.mjs?v=trials-2'
import {ratings} from './rank.mjs'
import {physics} from './field.mjs'
import {audit} from './audit.mjs'
const $=id=>document.getElementById('rd-'+id)
const path=k=>new URL(k,import.meta.url).href
async function json(k){
 const r=await fetch(path('data/'+k+'.json'))
 if(!r.ok) throw Error('Missing study data '+k)
 return r.json()
}
export async function start(){
 const [model,extra]=await Promise.all([json('index'),json('results')])
 const spec=model.spec, addr=new URL(location.href),state={id:'S28',D:47}
 const parts=[],nav=document.querySelector('.rd-nav')
 const trial=addr.searchParams.get('trial'),frame=Number(addr.searchParams.get('frame'))
 if(/^(S28|P30|P40)(-binary|-matched)?$/.test(trial)){
  const entry={id:trial,frame:Number.isInteger(frame)&&frame>=0&&frame<75?frame:0}
  $('lab').axonFrame=entry
  $('lab').decoderFrame=entry
 }
 function change(id,D,write=true){
  if(!spec.designs.some(d=>d.id===id))id=state.id
  if(!spec.gaps.includes(+D))D=state.D
  const switched=state.id!==id,moved=state.D!==+D
  state.id=id;state.D=+D
  $('design').value=id;$('gap').value=D
  if(!switched&&!moved)return
  if(write){
   const a=new URL(location.href);a.searchParams.set('chip',id);a.searchParams.set('gap',D)
   history.replaceState(history.state,'',a.toString())
  }
  for(const p of parts){
   if(switched)p.select?.(id)
   if(moved)p.gap?.(+D)
   p.update?.()
  }
 }
 const select=(id,D=state.D)=>change(id,D)
 change(addr.searchParams.get('chip'),addr.searchParams.get('gap'),false)
 $('design').onchange=e=>select(e.target.value)
 $('gap').onchange=e=>change(state.id,e.target.value)
 const near=new IntersectionObserver(records=>{
  for(const entry of records)if(entry.isIntersecting){
   const el=entry.target;near.unobserve(el)
   el.load().catch(e=>{console.error(e);el.textContent='Could not load this chapter. '+String(e)})
  }
 },{rootMargin:'450px'})
 function watch(el,cb){el.load=cb;near.observe(el)}
 function component(id,dir,name){
  const el=$(id)
  el.addEventListener('rd-design',e=>select(e.detail))
  el.addEventListener('rd-gap',e=>change(state.id,e.detail))
  watch(el,async()=>{
   if(dir){
    const css=document.createElement('link');css.rel='stylesheet';css.href=path(dir+'/'+name+'.css')
    document.head.append(css)
   }
   const module=dir?await import(path(dir+'/'+name+'.js')):await $('lab').cadLoader()
   const api=await module.mount(el,spec,state.id)
   api?.gap?.(state.D)
   if(api)parts.push(api)
  })
 }
 watch($('decoder'),async()=>{
  const {readout}=await import('./readout.mjs')
  await readout($('decoder'))
 })
 component('cad',null,null)
 component('neural','neural','neural')
 component('fab','fab','fab')
 component('layout','layout','layout')
 const links=Array.from(nav.querySelectorAll('a'))
 const sec=links.map(a=>document.getElementById(a.hash.slice(1)))
 let previous
 function track(){
  const i=sec.findLastIndex(s=>s.getBoundingClientRect().top<=nav.offsetHeight+18),j=Math.max(0,i)
  if(previous!==j){
   links.forEach(a=>a.removeAttribute('aria-current'))
   links[j].setAttribute('aria-current','location');previous=j
   const bar=links[j].parentElement
   if(bar.scrollWidth>bar.clientWidth)bar.scrollLeft=links[j].offsetLeft-bar.clientWidth/2
  }
 }
 window.addEventListener('scroll',track,{passive:true});track()
 $('priority').addEventListener('toggle',async function load(){
  if(!this.open)return
  this.removeEventListener('toggle',load)
  try{
   const m=await import('./choice.mjs')
   await m.inspect(model,$('choice'))
  }catch(err){$('choice').textContent=err.message}
 })
 const board=ratings(model,extra,state,select)
 parts.push(board);board.update()
 audit(model,extra)
 watch($('physics'),async()=>{
  const p=physics(model,extra,state)
  parts.push(p);p.update()
 })
 const b=await setup(model,state,select);parts.push(b);b.update()
 // A section above the destination may finish loading after a jump. Keep
 // the selected heading in place until the first manual interaction.
 let target
 const align=()=>{
  if(!target)return
  const top=target.getBoundingClientRect().top
  const offset=target===$('lab')?0:nav.offsetHeight+3
  if(Math.abs(top-offset)>1)window.scrollBy({top:top-offset,behavior:'instant'})
  track()
 }
 const observer=new ResizeObserver(()=>align())
 function release(){
  target=null
  observer.disconnect()
 }
 function go(hash){
  release()
  target=hash==='#rd-lab'?$('lab'):sec.find(s=>'#'+s.id===hash)
  if(!target)return
  for(const el of [document.getElementById('vision-lab'),$('lab'),nav,...sec])if(el)observer.observe(el)
  requestAnimationFrame(align)
 }
 for(const ev of ['touchstart','wheel','pointerdown','keydown'])window.addEventListener(ev,release,{passive:true})
 window.addEventListener('hashchange',()=>go(location.hash))
 for(const a of $('lab').querySelectorAll('a[href^="#"]'))a.addEventListener('click',ev=>{
  if(!ev.metaKey&&!ev.ctrlKey&&!ev.shiftKey&&a.hash===location.hash)go(a.hash)
 })
 go(location.hash)
}
