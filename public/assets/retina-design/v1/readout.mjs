// The maps and metrics below are out-of-fold predictions from decode.py.
const $=id=>document.getElementById('rd-'+id)
const pct=x=>(x>0?'+':'')+(100*x).toFixed(1)+'%'
const label=id=>id.replace('-matched',' · Matched').replace('-binary',' · Binary')+(id.includes('-')?'':' · Linear')
export async function readout(el){
 const res=await fetch(new URL('data/decoder.json',import.meta.url))
 if(!res.ok)throw Error('Missing held-out predictions')
 const {baseline,cases,reference}=await res.json()
 const root=new URL('results/decoder.csv',import.meta.url)
 el.innerHTML=`<div class="rd-controls rd-strip"><label>Camera trial <select id="rd-case"></select></label>
 <span class="rd-caption">Approaching fish &nbsp; / &nbsp; 47 µm &nbsp; / &nbsp; Central 250 × 150 µm</span>
 <a href="${root}" download>Results ↓</a></div>
 <div class="rd-recon">
 <figure>Original crop<canvas width="10" height="6" id="rd-original" aria-label="Reference luminance in the retinal patch"></canvas></figure>
 <figure>Decoded spikes<canvas width="10" height="6" id="rd-estimate" aria-label="Using individual axon counts in this frame"></canvas></figure>
 <figure>Training mean<canvas width="10" height="6" id="rd-null" aria-label="Baseline predicting the average training image"></canvas></figure>
 </div>
 <div class="rd-options rd-playbar">
 <button id="rd-go" type="button">Play</button>
 <input id="rd-time" type="range" min="0" max="74" step="1" value="0" aria-label="Reconstruction playback frame">
 <output id="rd-now" class="rd-tabular"></output></div>
 <div class="rd-cols">
 <div><h3>Can we read the image?</h3><p id="rd-effect"></p></div>
 <div><h3>How to read the table</h3><p>Each percentage is a reduction in squared error relative to predicting the training mean. The detail score removes average brightness in each frame. A negative value means a worse prediction. The count-only predictor adds all axons together. Shifted breaks the timing between spikes and images.</p></div>
 <div><h3>Where this test stops</h3><p>The model predicts 10 × 6 brightness samples from one 40 ms bin at a time. All blocks are from a single three-second clip. Learning may rely on repeated texture or motion. No perceptual or clinical conclusion follows.</p></div></div>
 <div class="rd-table-wrap"><table class="rd-table"><thead><tr><th>Camera trial</th><th>Axons firing</th><th>Spikes</th><th>Full image</th><th>Detail</th><th>Count only¹</th><th>Shifted¹</th></tr></thead><tbody></tbody></table></div>
 <p class="rd-caption">¹ Both controls use the detail score. All three images use the same fixed display range of 0.10 to 0.50 linear luminance. Scores use the original numerical values.</p>
 <details class="rd-fold"><summary>How the model predicts a frame it has never seen</summary>
 <p>Split the movie into five 15-frame blocks. Set one block aside and exclude its five closest neighbors on each side. Fit a regularized linear map from the 1,448 axon spike counts to the original luminance crop using only the remaining frames. Repeat with each block held out. Silent axons provide no information, so a silent trial returns the training mean.</p>
 <p>The count control uses one feature per frame. The timing control reports the median score after five circular shifts of the axon data. These checks illustrate the limits of the decoder. They cannot establish accuracy on a different movie or in a patient. <a href="https://github.com/corbins-cryo-pod/buildthesimulation/blob/main/docs/retina-design/decode.py">Read the calculation ↗</a></p>
 </details>`
 const plots=['original','estimate','null'].map(id=>$(id).getContext('2d'))
 const pixels=plots[0].createImageData(10,6)
 const select=$('case'),slider=$('time'),btn=$('go')
 let trial,frame=0,start=0,anim=0
 const show=f=>{
  frame=f;slider.value=f
  $('now').textContent=String(f*40).padStart(4,0)+' ms  ·  '+(f+1)+' / 75'
  const planes=[reference[f],trial.frames[f],baseline[f]]
  for(let i=0;i<3;i++){
   const a=planes[i]
   for(let j=0;j<a.length;j++){
    const v=Math.min(1,Math.max(0,(a[j]-1000)/4000)),k=4*j
    pixels.data[k]=9+247*v;pixels.data[k+1]=25+218*v;pixels.data[k+2]=33+187*v;pixels.data[k+3]=255
   }
   plots[i].putImageData(pixels,0,0)
  }
 }
 const rows=el.querySelector('tbody')
 for(const c of cases){
  select.append(new Option(label(c.id),c.id))
  const tr=document.createElement('tr')
  tr.dataset.id=c.id
  tr.innerHTML='<td><button>'+label(c.id)+'</button></td>'+[c.axons.toLocaleString('en-US'),c.spikes.toLocaleString('en-US'),...[c.r2,c.spatial,c.rateSpatial,c.shiftSpatial].map(pct)].map(t=>'<td>'+t+'</td>').join('')
  rows.append(tr)
  tr.onclick=()=>{select.value=c.id;select.onchange()}
 }
 select.onchange=()=>{
  trial=cases.find(m=>m.id===select.value)
  for(const tr of rows.children)tr.setAttribute('aria-selected',tr.dataset.id===trial.id)
  $('effect').textContent=trial.spikes?label(trial.id)+' produced '+trial.spikes.toLocaleString('en-US')+' spikes. The detail score with individual axon counts was '+pct(trial.spatial)+'. The score for the entire crop, including brightness, was '+pct(trial.r2)+'.':'The patch was silent for this trial. The best this decoder can do is output the mean image from its training frames. The two right-hand images are identical.'
  show(frame)
 }
 const stop=()=>{cancelAnimationFrame(anim);anim=0;btn.textContent='Play'}
 btn.onclick=()=>{
  if(anim)return stop()
  start=performance.now()-40*frame;btn.textContent='Pause'
  const tick=t=>{show(Math.floor(Math.max(0,t-start)/40)%75);anim=requestAnimationFrame(tick)}
  anim=requestAnimationFrame(tick)
 }
 slider.oninput=()=>{stop();show(+slider.value)}
 new IntersectionObserver(e=>{if(!e[0].isIntersecting)stop()}).observe(slider)
 function resume(){
  const request=$('lab').decoderFrame
  stop()
  if(request)frame=request.frame
  select.value=request?.id||'P40-matched'
  select.onchange()
 }
 $('lab').addEventListener('rd-decode',resume)
 resume()
}
