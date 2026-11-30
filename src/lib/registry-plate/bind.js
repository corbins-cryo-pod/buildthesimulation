const bound=new WeakSet();
export function bindPlate(el){
 if(bound.has(el))return;bound.add(el);
 const q=s=>el.querySelector(s), qa=s=>[...el.querySelectorAll(s)];
 const poster=q('[data-poster]');if(poster)poster.addEventListener('error',()=>{poster.hidden=true;},{once:true});
 let live=null,pending=null;
 let gone=false;
 const status=(t)=>{q('[data-status]').textContent=t;};
 const loaded=async()=>{
  if(live)return live;if(pending)return pending;
  q('[data-load]').disabled=true;status('Opening the device model…');
  pending=(async()=>{
    const [{createScene},{getPlateRecord}]=await Promise.all([import('./scene.js'),import('./records.js')]);
    if(gone)return;
    let record=getPlateRecord(el.dataset.plateId);
    if(!record&&el.dataset.plateModel==='symbols'){const {makeIndexRecord}=await import('./symbols.js');record=makeIndexRecord(el.dataset.plateId,q('[data-record-name]').textContent,qa('[data-part]').map(b=>({label:b.querySelector('b').textContent,role:b.querySelector('small').textContent})));}
    const api=await createScene(el,record,status);
    if(gone){api.dispose();return;}
    live=api;if(poster)poster.hidden=true;q('[data-start]').hidden=true;q('[data-controls]').hidden=false;
    status('Model open. Drag to rotate; pinch or scroll to zoom. Keyboard: arrow keys rotate, +/− zoom, Home resets. Select a component to see its detail.');
    return api;
  })().catch(error=>{
    if(gone)return;console.warn('Registry plate did not open:',error);
    q('[data-load]').textContent='Retry 3D viewer';q('[data-load]').disabled=false;
    status('The 3D renderer could not open. The component index, sources and scope below remain available; try enabling WebGL or use another browser.');
  }).finally(()=>{pending=null;});
  return pending;
 };
 q('[data-load]').addEventListener('click',()=>{loaded().then(api=>api?.focusCanvas());});
 for(const b of qa('[data-part]'))b.addEventListener('click',()=>{loaded().then(a=>a?.select(b.dataset.part));});
 for(const b of qa('[data-act]'))b.addEventListener('click',()=>live?.act(b.dataset.act));
 const esc=e=>{if(e.key==='Escape'&&el.classList.contains('reg-expanded')){live?.act('expand');q('[data-act=expand]')?.focus();}};document.addEventListener('keydown',esc);
 document.addEventListener('astro:before-swap',()=>{gone=true;document.removeEventListener('keydown',esc);live?.dispose();},{once:true});
}
