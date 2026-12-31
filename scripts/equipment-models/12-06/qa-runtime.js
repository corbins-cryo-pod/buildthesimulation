// Observation only: no replacement source functions or fabricated input.
(()=>{
 const KEY='bts.12-06.inert-reslice-journal.v1',records=[],originalGet=Storage.prototype.getItem,originalSet=Storage.prototype.setItem,originalRemove=Storage.prototype.removeItem;
 const local=window.localStorage,session=window.sessionStorage,units=s=>s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i));
 const rec=(type,data)=>{records.push({i:records.length,type,at:performance.now(),...data})};
 const target=e=>e.target?.id||e.target?.getAttribute?.('data-nlo-view')||e.target?.getAttribute?.('data-nlo-asset')||e.target?.nodeName||null;
 for(const type of ['click','input','change','cancel','pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','wheel','pagehide','pageshow','storage','webglcontextlost','webglcontextrestored']){
  window.addEventListener(type,e=>{if(type==='pointermove'&&!e.buttons)return;const data={trusted:e.isTrusted,target:target(e)};
   if(type.startsWith('pointer')||type==='lostpointercapture')Object.assign(data,{id:e.pointerId,kind:e.pointerType,button:e.button,buttons:e.buttons,primary:e.isPrimary,x:e.clientX,y:e.clientY});
   if(type==='click')Object.assign(data,{x:e.clientX,y:e.clientY,detail:e.detail});
   if(type==='input'||type==='change')Object.assign(data,{value:e.target?.type==='file'?null:e.target?.value??null,files:e.target?.type==='file'?Array.from(e.target.files||[],f=>({name:f.name,size:f.size,type:f.type,lastModified:f.lastModified})):null});
   if(type==='storage')Object.assign(data,{key:e.key,area:e.storageArea===local?'local':e.storageArea===session?'session':'other',old:e.oldValue,next:e.newValue});
   if(type==='pagehide'||type==='pageshow')data.persisted=e.persisted;
   rec(type,data)
  },true)
 }
 Storage.prototype.setItem=function(k,v){const result=Reflect.apply(originalSet,this,arguments);if(this===local&&k===KEY){const raw=Reflect.apply(originalGet,this,[KEY]);rec('native-write',{raw,rawUnits:units(raw),stack:new Error().stack})};return result};
 Storage.prototype.removeItem=function(k){const result=Reflect.apply(originalRemove,this,arguments);if(this===local&&k===KEY)rec('native-remove',{raw:Reflect.apply(originalGet,this,[KEY]),stack:new Error().stack});return result};
 Object.defineProperty(window,'nloQA',{value:Object.freeze({read:()=>Reflect.apply(originalGet,local,[KEY]),events:()=>structuredClone(records),snapshot:()=>{
  const root=document.getElementById('nlo-custody'),canvas=document.getElementById('nlo-model'),host=document.getElementById('nlo-host'),raster=document.getElementById('nlo-raster'),chart=document.getElementById('nlo-chart'),p=document.getElementById('nlo-plaque'),rect=e=>e.getBoundingClientRect().toJSON(),get=id=>document.getElementById('nlo-'+id),style=e=>getComputedStyle(e),api=window.nloInspection,report=api?.state()??null,scene=api?.scene()??null,raw=Reflect.apply(originalGet,local,[KEY]);
  let pixels=null;if(report){const m=raster.getContext('2d').getImageData(0,0,raster.width,raster.height).data;pixels={width:raster.width,height:raster.height,aspect:raster.style.aspectRatio.split('/').map(Number),rgba:Array.from(m,n=>n.toString(16).padStart(2,'0')).join('')}}
  return {raw,rawUnits:units(raw),inspectionRaw:api?.journal()??null,report,scene,raster:pixels,phase:root.dataset.phase,authority:root.dataset.authority==='true',graphics:root.dataset.graphics==='true',canvasHidden:canvas.hidden,chartHidden:chart.hidden,plaqueHidden:p.hidden,dialog:get('consent').open,disabled:Object.fromEntries(Array.from(root.querySelectorAll('button,input,select'),e=>[e.id||e.dataset.nloView||e.dataset.nloAsset,e.disabled])),labels:Object.fromEntries(['source','field','feature','status','extent','voxel-count','sequence','theory-response'].map(id=>[id,get(id).textContent])),host:rect(host),canvas:rect(canvas),backing:[canvas.width,canvas.height],theme:document.documentElement.dataset.theme??'light',matte:style(document.documentElement).getPropertyValue('--viewer-bg').trim(),ink:style(document.body).color,scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight,document.documentElement.scrollWidth,devicePixelRatio],clientWidth:document.documentElement.clientWidth,rootScrollLeft:document.documentElement.scrollLeft,eventCount:records.length}
 }})});
})();
