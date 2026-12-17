// One local video decoder. Canvas reads only same-origin files and user-selected blobs.
export function mediaLibrary({el,$,msg,error,url,show,close,commit,onClose}){
 let items,selected=null,library,scene,dispose
 const a=path=>url('stimuli/'+path)
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
 const segment=index=>scene?.parts?.[index]
 const open=async()=>{
   if(dispose)dispose()
   let source,blob,version=0,aborted=false,working=false
   const box=document.createElement('div')
   box.className='vl-media'
   box.innerHTML=`
   <div class="vl-catalog">
    <div class="vl-line"><button data-type="any" aria-pressed="true">All 50</button><button data-type="image">Photos 36</button><button data-type="video">Films 14</button><select aria-label="Filter by subject"><option value="">Any subject</option></select></div>
    <div class="vl-grid"></div>
    <div class="vl-upload"><button>Open my own file…</button><input type="file" accept="image/*,video/*" hidden><small>Your file stays in this browser.</small></div>
   </div>
   <div class="vl-crop">
    <div class="vl-fit"><b></b><small></small></div>
    <div class="vl-window"><canvas width="540" height="320"></canvas><video muted playsinline controls preload="auto" hidden></video></div>
    <div class="vl-origin"></div>
    <div class="vl-line"><button data-fit="contain">Fit scene</button><button data-fit="cover" aria-pressed="true">Fill patch</button><label>Zoom <input type="range" min="1" max="10" step=".05" value="1" aria-label="Magnify image"><output>1.0×</output></label></div>
    <div class="vl-movie" hidden>
      <div class="vl-line"><button data-preview>Play clip</button><label>Start, s <input type="number" step=".04" value="0" min="0" aria-label="First source frame in seconds"></label>
      <select aria-label="Length to simulate"><option value="1">0.76 s · 19 frames</option><option value="2">1.96 s · 49 frames</option><option value="3" selected>3.16 s · 79 frames</option><option value="5">5.56 s · 139 frames</option></select></div>
      <small>25 samples/s. After the clip ends its last frame holds. Each 1.2 s trial continues from the preceding one.</small>
    </div>
    <label class="vl-toggle"><input type="checkbox" class="vl-rgb"> Model three RGB primaries</label>
    <small>Drag to reframe. The entire window maps to 270 × 160 µm. Gray borders represent the background. RGB uses three ideal wavelengths and takes longer to calculate.</small>
    <div class="vl-line vl-apply"><button class="vl-ink" disabled>Run image</button><span role="status"></span></div>
   </div>`
   show('Images & video',box)
   const find=s=>box.querySelector(s),group=find('.vl-line select'),grid=find('.vl-grid'),stage=find('canvas'),context=stage.getContext('2d')
   const slider=find('[type=range]'),file=find('[type=file]'),v=find('video'),start=find('[type=number]'),length=find('.vl-movie select'),rgb=find('.vl-rgb')
   const apply=find('.vl-apply button'),stat=find('[role=status]'),info=t=>{stat.textContent=t}
   const screen=document.createElement('canvas');screen.width=270;screen.height=160
   const ctx=screen.getContext('2d',{willReadFrequently:true})
   let type='any',asset,fit='cover',zoom=1,x=0,y=0,drag=null
   const release=()=>{
     v.pause();v.removeAttribute('src');v.load()
     if(blob){URL.revokeObjectURL(blob);blob=null}
   }
   const dialog=$('vl-dialog')
   dispose=()=>{dialog.removeEventListener('close',dispose);aborted=true;version++;release();dispose=null;onClose()}
   dialog.addEventListener('close',dispose)
   const scale=()=>fit==='cover'?Math.max(270/source.w,160/source.h):Math.min(270/source.w,160/source.h)
   function draw(c=context,d=2){
     if(!source)return
     const w=source.w*scale()*zoom,h=source.h*scale()*zoom
     x=clamp(x,Math.min(0,(270-w)/2),Math.max(0,(w-270)/2))
     y=clamp(y,Math.min(0,(160-h)/2),Math.max(0,(h-160)/2))
     c.fillStyle='#bcbcbc';c.fillRect(0,0,270*d,160*d)
     c.imageSmoothingQuality='high'
     c.drawImage(source.media,d*(135-w*.5+x),d*(80-h*.5+y),d*w,d*h)
   }
   function reset(){x=y=0;slider.value=zoom=1;find('output').textContent='1.0×';draw()}
   slider.oninput=()=>{const f=+slider.value/zoom;x*=f;y*=f;zoom=+slider.value;find('output').textContent=zoom.toFixed(1)+'×';draw()}
   box.querySelectorAll('[data-fit]').forEach(b=>b.onclick=()=>{
     fit=b.dataset.fit;box.querySelectorAll('[data-fit]').forEach(a=>a.setAttribute('aria-pressed',a===b));reset()
   })
   stage.onpointerdown=e=>{drag=[e.clientX,e.clientY,x,y];stage.setPointerCapture(e.pointerId)}
   stage.onpointermove=e=>{if(!drag)return;const k=270/stage.getBoundingClientRect().width;x=drag[2]+(e.clientX-drag[0])*k;y=drag[3]+(e.clientY-drag[1])*k;draw()}
   stage.onlostpointercapture=()=>{drag=null}
   const fail=e=>{if(!aborted)info(e?.message||'Failed to decode this file. Try a different browser format.')}
   function waitFor(event,fn){
     return new Promise((ok,no)=>{
       const alarm=setTimeout(()=>finish(false),12000)
       const yes=()=>finish(true),bad=()=>finish(false)
       function finish(pass){
          clearTimeout(alarm);v.removeEventListener(event,yes);v.removeEventListener('error',bad)
          if(pass)ok();else no(Error('Video could not be read. Try MP4 or WebM.'))
       }
       v.addEventListener(event,yes);v.addEventListener('error',bad);fn()
     })
   }
   const seek=async t=>{
     const val=clamp(t,0,Math.max(0,v.duration-.025))
     if(v.seeking||Math.abs(v.currentTime-val)>.0001)await waitFor('seeked',()=>v.currentTime=val)
   }
   start.onchange=async()=>{try{v.pause();start.value=clamp(+start.value,0,+start.max).toFixed(2);await seek(+start.value);draw()}catch(e){fail(e)}}
   const preview=find('[data-preview]')
   preview.onclick=async()=>{
     try{if(!v.paused)v.pause();else{await seek(+start.value);await v.play()}}catch(e){fail(e)}
   }
   function showClip(){
     if(v.paused||aborted||!source)return
     draw();requestAnimationFrame(showClip)
   }
   v.onplaying=()=>{preview.textContent='Pause clip';showClip()}
   v.onpause=()=>{preview.textContent='Play clip'}
   async function select(m,local){
     if(working||aborted)return
     const ver=++version;source=null;asset=m;apply.disabled=true
     const film=m.kind==='video'
     if(!local)selected=m
     release()
     if(local)blob=URL.createObjectURL(local)
     info('Reading…')
     context.clearRect(0,0,stage.width,stage.height)
     find('.vl-fit b').textContent=m.title
     find('.vl-fit small').textContent=film?'Video':'Photograph'
     find('.vl-movie').hidden=!film
     apply.textContent=film?'Run video':'Run image'
     const origin=find('.vl-origin');origin.replaceChildren()
     if(local)origin.textContent='Local file · no upload'
     else{
       const link=document.createElement('a');link.href=m.source;link.target='_blank';link.rel='noopener'
       link.textContent=m.credit+' · '+m.license+' ↗'
       origin.append(link)
     }
     for(let b of grid.children)b.setAttribute('aria-pressed',b.dataset.id===m.id)
     try{
       let img
       if(film){
         await waitFor('loadeddata',()=>{
           v.src=blob||a(v.canPlayType('video/mp4; codecs="avc1.42E01E"')?m.src:m.webm);v.load()
         })
         if(ver!==version)return
         if(!Number.isFinite(v.duration))throw Error('Choose a finite clip.')
         start.value=0;start.max=Math.max(0,v.duration-.025)
         img=v
       }else{img=new Image();img.src=blob||a(m.src);await img.decode()}
       if(ver!==version)return
       source={media:img,w:img.videoWidth||img.naturalWidth,h:img.videoHeight||img.naturalHeight}
       find('.vl-fit small').textContent=source.w+' × '+source.h+(film?' · '+v.duration.toFixed(2)+' s':'')
       reset();apply.disabled=false;info('')
     }catch(e){if(ver===version)fail(e)}
   }
   function fill(){
     grid.replaceChildren()
     const filtered=items.filter(m=>(type==='any'||m.kind===type)&&(!group.value||m.category===group.value))
     for(let m of filtered){
       const b=document.createElement('button'),img=new Image(),label=document.createElement('span')
       img.src=a(m.thumb);img.alt='';img.loading='lazy';b.dataset.id=m.id;b.title=m.description
       label.textContent=(m.kind==='video'?'▶ ':'')+m.title
       b.append(img,label);b.onclick=()=>select(m)
       b.setAttribute('aria-pressed',asset?.id===m.id);grid.append(b)
     }
     if(!grid.children.length)grid.textContent='No matches. Choose another subject.'
     else if(!filtered.includes(asset))select(filtered[0])
   }
   group.onchange=fill
   for(let b of box.querySelectorAll('[data-type]'))b.onclick=()=>{
      type=b.dataset.type;group.value='';for(let o of box.querySelectorAll('[data-type]'))o.setAttribute('aria-pressed',o===b);fill()
   }
   find('.vl-upload button').onclick=()=>file.click()
   file.onchange=()=>{const f=file.files[0];if(f)select({title:f.name,kind:f.type.startsWith('video/')||/\.(mp4|webm|mov|m4v)$/i.test(f.name)?'video':'image'},f);file.value=''}
   apply.onclick=async()=>{
     if(working||!source)return
     working=true;v.pause();box.inert=true
     const snapshot={kind:asset.kind==='video'?'video':'photo',title:asset.title,rgb:rgb.checked}
     const get=()=>{draw(ctx,1);return ctx.getImageData(0,0,270,160).data}
     try{
       if(snapshot.kind==='photo')snapshot.photo=get()
       else{
          const windows=+length.value,frames=[],n=30*windows-11,offset=+start.value
          for(let j=0;j<n;j++){
            if(aborted)return
            info('Reading '+(j+1)+' of '+n+'…')
            await seek(offset+j/25)
            if(aborted)return
            frames.push(get());if(j%4===0)draw()
          }
          snapshot.parts=Array.from({length:windows},(_,index)=>{
            const i=Math.max(0,index*30-3)
            return {index,windows,carry:index>0,openEnd:index<windows-1,frames:frames.slice(i,Math.min((index+1)*30-3,n)),fps:25}
          })
       }
       scene=snapshot;close();commit()
     }catch(e){fail(e)}finally{box.inert=false;working=false}
   }
   try{
     if(!items){const r=await fetch(a('manifest.json'));if(!r.ok)throw Error('Library unavailable. You can still open a local file.');items=await r.json()}
     if(aborted)return
     for(let k of new Set(items.map(m=>m.category)))group.add(new Option(k,k))
     asset=selected||items[0];fill();select(asset)
   }catch(e){fail(e)}
 }
 return {open,segment,get title(){return scene?.title||''},get kind(){return scene?.kind},get photo(){return scene?.photo},get rgb(){return !!scene?.rgb}}
}
