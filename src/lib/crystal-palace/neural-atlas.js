import { CanvasTexture, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3 } from 'three';
import { ATLAS_ENTRIES } from './neural-atlas-catalog.js';
import { drawSection, AXON_IDS, sectionReadout } from './neural-atlas-geometry.js';
import { createAtlasTray } from './neural-atlas-state.js';
import './neural-atlas.css';

const ESC = {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const h=x=>String(x??'').replace(/[&<>"']/g,k=>ESC[k]);
const byId=id=>ATLAS_ENTRIES.find(x=>x.id===id);
const sectionFamilies=Object.freeze({
 'local-retina':'epiretinal', 'argus':'epiretinal', 'retina-bundle-test':'epiretinal',
 'orion':'cortical-surface', 'scope-optical':'cortical-surface',
});
const benchIds=['cuff','intrafascicular','sieve','microchannel'];
const facets=[['tissue','Tissue interface'],['target','Target'],['delivery','Delivery'],['selectivity','Selectivity mechanism']];
const tabs=[['bench','Comparison bench'],['catalog','Design collection'],['tray','Design tray']];
const button=(act,label,pressed)=>`<button type="button" data-act="${act}"${pressed==null?'':` aria-pressed="${pressed}"`}>${h(label)}</button>`;
const option=(v,l,current)=>`<option value="${h(v)}"${v===current?' selected':''}>${h(l)}</option>`;
const sharedNote='Geometric comparison only. No activation, threshold, or selectivity is predicted.';
const routing='Regeneration changes anatomy. Carrying the selected axon ID into an opening is an assumed teaching correspondence, not measured routing.';
const linkedSolver='<a href="/simulations/biohybrid-axon-interface/" target="_blank" rel="noopener noreferrer">Explore the separate axon-interface solver</a> (different synthetic anatomy; its predictions do not apply to this bench).';

export function createNeuralAtlas({scene,host,announce=()=>{},onExperiment}){
 let storage;try{storage=window.localStorage;}catch{}
 const tray=createAtlasTray(storage);
 let showing=false,immersive=false,focusBack,tab='bench',left='cuff',right='intrafascicular',target=AXON_IDS.includes('A09')?'A09':AXON_IDS[0],zoom=1,active='cuff',draft=null,selected=null,status='',filters={},xrCatalogIndex=0,xrFilterIndex=0,typing=null;
 let plane,tex,canvas,ctx,hot=[];
 const W=1440,H=1000;
 const direction=new Vector3(),position=new Vector3();
 const layer=document.createElement('div');layer.className='neural-atlas-overlay';layer.hidden=true;
 const surface=document.createElement('section');surface.className='neural-atlas';surface.setAttribute('role','dialog');surface.setAttribute('aria-modal','true');surface.setAttribute('aria-label','Neural Interface Design Atlas');surface.tabIndex=-1;
 layer.append(surface);host.append(layer);

 function savedRows(){try{return tray.list();}catch(e){status=e.message;return [];}}
 function variant(){return draft??(selected?savedRows().find(x=>x.id===selected):null);}
 function shape(id){
   if(id==='variant')return {design:'microchannel',target,opposing:!!variant()?.opposing,zoom};
   return {design:sectionFamilies[id]??byId(id)?.design??id,target,opposing:false,zoom};
 }
 function names(id){return id==='variant'?(variant()?.name||'Unnamed variant'):byId(id)?.name??id;}
 function list(){return ATLAS_ENTRIES.filter(e=>facets.every(([k])=>!filters[k]||filters[k]===e[k]));}
 function draftNew(){draft={name:'',note:'',opposing:false};selected=null;status='Add the opposite-wall contact, then name and save your design.';tab='tray';}
 function doSave(){
   if(!draft)return;
   try{const x=tray.save(draft);selected=x.id;draft=null;status='Saved on this browser. Export to move it to another device.';}
   catch(e){status=e.message;}
 }
 function compare(){left='microchannel';right='variant';tab='bench';status='Comparing the variant with its microchannel parent.';}
 function evidence(e,full=false){
  if(!e)return '';
  const devices=[...(e.device?[e.device]:[]),...(e.devices??[])].filter((d,i,a)=>a.findIndex(z=>z.id===d.id)===i);
  return `<span class="na-badge">${h(e.status)}</span>${full?`<p><b>Proposed mechanism:</b> ${h(e.mechanism)}</p>`:''}<p class="na-evidence"><b>Measured evidence:</b> ${h(e.evidence)}</p><p class="na-caption"><b>Unknown:</b> ${h(e.unknowns)}</p>
  <p class="na-caption"><a href="${h(e.source.url)}" target="_blank" rel="noopener noreferrer">${h(e.source.label)}</a>${devices.map(d=>` · <a href="${h(d.url)}" target="_blank" rel="noopener noreferrer">${h(d.id)}</a>`).join('')}</p>`;
 }
 function geometryText(id){
  const r=sectionReadout(shape(id));if(!r?.contacts?.length)return '';
  return `<p class="na-caption"><b>Illustrative straight-line distance:</b> ${r.contacts.map(c=>`${h(c.id)} to ${h(target)}: ${c.targetDistanceUm.toFixed(1)} μm, nearest other fiber ${h(c.nearestOtherId)} (${c.nearestOtherDistanceUm.toFixed(1)} μm)`).join(' · ')}.</p>`;
 }
 function experiment(id){
  const setup=shape(id);
  close();
  onExperiment?.({...setup,name:id==='variant'?variant()?.name:undefined});
 }
 function pane(side,id){
  return `<article class="na-pane"><label>Design ${side==='left'?'A':'B'} <select data-field="${side}">${[...benchIds,...(variant()?['variant']:[])].map(v=>option(v,names(v),id)).join('')}</select></label>
  <canvas width="540" height="380" data-section="${h(id)}" aria-label="${h(names(id))} schematic cross-section"></canvas>
  ${onExperiment?button('experiment:'+id,side==='left'?'Test design A':'Test design B'):''}
  ${geometryText(id)}
  ${id==='variant'?'<span class="na-badge">Your hypothesis</span><p>No measurements for this variant. Contact role, return and independent control are untested.</p>':evidence(byId(id))}
  </article>`;
 }
 function fieldReport(){
  return `<label>Target axon <select data-field="target">${AXON_IDS.map(v=>option(v,v,target)).join('')}</select></label>
  <label>Shared zoom <select data-field="zoom">${[1,1.25,1.5,2].map(v=>option(String(v),v+'×',String(zoom))).join('')}</select></label>`;
 }
 function bench(){
  return `<h3>One nerve, two interfaces</h3><p>Pick the same axon in either section. Compare where each contact sits relative to the target and its neighbors.</p>
  <div class="na-bar">${fieldReport()}${button('swap','Swap A and B')}${(left==='microchannel'||right==='microchannel')?button('duplicate','Duplicate microchannel'):''}</div>
  <p class="na-caption">${sharedNote} ${routing}</p>
  <div class="na-panes">${pane('left',left)}${pane('right',right)}</div><p class="na-caption">${linkedSolver}</p>`;
 }
 function catalog(){
  const hits=list();if(!hits.some(e=>e.id===active))active=hits[0]?.id;
  const e=byId(active);
  return `<h3>Browse the collection</h3><div class="na-facets">${facets.map(([k,label])=>`<label>${label}<select data-field="filter:${k}">${option('','All',filters[k]??'')}${[...new Set(ATLAS_ENTRIES.map(x=>x[k]))].sort().map(v=>option(v,v,filters[k])).join('')}</select></label>`).join('')}</div>
  <p class="na-caption">${hits.length} of ${ATLAS_ENTRIES.length} published entries · independent control is not inferred from channel count.</p>
  <div class="na-collection"><div class="na-list" aria-label="Designs">${hits.map(x=>button('item:'+h(x.id),x.name,x.id===active)).join('')||'No designs match these filters.'}</div>
  ${e?`<article class="na-card"><h3>${h(e.name)}</h3><canvas width="540" height="380" data-section="${h(e.id)}" aria-label="${h(e.name)} schematic"></canvas><p class="na-caption">Family schematic, not a device-specific reconstruction.</p>${evidence(e,true)}${benchIds.includes(e.id)?button('bench:'+h(e.id),'Put on comparison bench'):''}${e.id==='microchannel'?button('duplicate','Duplicate microchannel'):''}</article>`:''}</div>`;
 }
 function trayPage(){
  const entries=savedRows();
  const v=variant();
  return `<h3>Your design tray</h3><p>Copy a published design into your tray to explore a hypothesis. New contacts have no assumed electrical role.</p><div class="na-bar">
  ${button('duplicate','Duplicate microchannel')}${entries.length?button('export','Export tray JSON'):''}${button('import','Import tray JSON')}<input type="file" data-import aria-label="Import design file" accept=".json,application/json" hidden></div>
  ${entries.length?`<div class="na-bar" style="margin-top:.6rem">${entries.map(x=>button('saved:'+h(x.id),x.name,x.id===selected)).join('')}</div>`:'<p class="na-caption">No saved variants yet.</p>'}
  ${v?`<article class="na-card"><span class="na-badge">Your hypothesis</span> <span class="na-caption">Parent: regenerative microchannel</span>
  ${draft?`<div class="na-form"><label>Variant name<input data-field="name" maxlength="96" value="${h(draft.name)}"></label><label>Why did you change it?<textarea data-field="note" maxlength="1600">${h(draft.note)}</textarea></label></div>
  <label><input type="checkbox" data-field="opposing"${draft.opposing?' checked':''}> Place second contact on opposite wall</label>`:`<h3>${h(v.name)}</h3><p>${h(v.note)}</p><p>${v.opposing?'Opposite-wall contact added.':'Original contact only.'}</p>`}
  <canvas width="540" height="380" data-section="variant" aria-label="Variant cross-section"></canvas>
  <div data-variant-geometry>${geometryText('variant')}</div>
  <div class="na-bar">${draft?button('save','Save variant'):button('edit','Edit variant')} ${button('compare','Compare with parent')}</div></article>`:''}`;
 }
 function paintDom(){
  const paneScroll=surface.scrollTop;
  const focus=document.activeElement;
  const fromHere=surface.contains(focus);
  const act=focus?.dataset?.act, fld=focus?.dataset?.field;
  surface.innerHTML=`<header><div><div class="na-kicker">Crystal Palace / Design bench</div><h2>Neural Interface Design Atlas</h2><p>What would let one axon respond without its neighbors?</p></div>${button('close','Close')}</header>
  <nav aria-label="Atlas sections">${tabs.map(([id,label])=>button('tab:'+id,label,tab===id)).join('')}</nav>
  <main>${tab==='bench'?bench():tab==='catalog'?catalog():trayPage()}<p class="na-status" aria-live="polite">${h(status)}</p></main>`;
  surface.scrollTop=paneScroll;
  if(fromHere){const wanted=[...surface.querySelectorAll(act?'[data-act]':'[data-field]')].find(el=>act?el.dataset.act===act:el.dataset.field===fld);wanted?.focus({preventScroll:true});}
  for(const c of surface.querySelectorAll('canvas'))paintCanvas(c);
 }
 function paintCanvas(c){c.hits=drawSection(c.getContext('2d'),0,0,c.width,c.height,shape(c.dataset.section));}
 function repaint(){if(immersive)paintXR();else if(showing)paintDom();}
 function setTab(t){tab=t;status='';surface.scrollTop=0;typing=null;}
 function action(code){
  const [act,id]=code.split(':');
  try{
   switch(act){
    case 'close':close();return;
    case 'tab':setTab(id);break;
    case 'experiment':experiment(id);return;
    case 'swap':[left,right]=[right,left];break;
    case 'duplicate':draftNew();break;
    case 'save':doSave();break;
    case 'compare':compare();break;
    case 'saved':draft=null;selected=id;status='';break;
    case 'edit':{const v=variant();if(v)draft={...v};break;}
    case 'item':active=id;break;
    case 'bench':right=id;setTab('bench');break;
    case 'export':{
      const url=URL.createObjectURL(new Blob([tray.export()],{type:'application/json'}));
      const a=document.createElement('a');a.href=url;a.download='crystal-palace-neural-designs.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
      status='Tray exported as JSON.';break;
    }
    case 'import':surface.querySelector('[data-import]').click();return;
   }
  }catch(e){status=e.message;}
  repaint();
 }
 layer.addEventListener('click',e=>{
  if(e.target===layer){close();return;}
  const a=e.target.closest('[data-act]')?.dataset.act;if(a){action(a);return;}
  const c=e.target.closest('canvas[data-section]');if(c){
    const b=c.getBoundingClientRect();pickAxon(c.hits,(e.clientX-b.left)*c.width/b.width,(e.clientY-b.top)*c.height/b.height);
  }
 });
 function pickAxon(hits,x,y){
  let score=Infinity,id;
  for(const hit of hits??[]){const d=Math.hypot(x-hit.x,y-hit.y);if(d<=hit.r&&d<score){score=d;id=hit.id;}}
  if(id){target=id;repaint();announce('Selected axon '+id);}
 }
 layer.addEventListener('input',e=>{
   const k=e.target.dataset.field;if(draft&&(k==='name'||k==='note'))draft[k]=e.target.value;
 });
 layer.addEventListener('change',async e=>{
  if(e.target.matches('[data-import]')){
    const f=e.target.files[0];if(!f)return;
    try{if(f.size>262144)throw Error('This JSON file is too large for a design tray.');const inRows=tray.import(await f.text());if(!showing)return;selected=inRows[0]?.id??null;draft=null;status=`Imported ${inRows.length} design(s).`;}
    catch(err){if(!showing)return;status=err.message;}
    repaint();return;
  }
  const k=e.target.dataset.field,v=e.target.value;
  if(k==='left')left=v;else if(k==='right')right=v;else if(k==='target')target=v;else if(k==='zoom')zoom=Number(v);
  else if(k==='opposing'&&draft){
   draft.opposing=e.target.checked;
   const preview=surface.querySelector('canvas[data-section=variant]');
   if(preview)paintCanvas(preview);
   const summary=surface.querySelector('[data-variant-geometry]');
   if(summary)summary.innerHTML=geometryText('variant');
   return;
  }
  else if(k?.startsWith('filter:')) filters[k.slice(7)]=v;
  else return;
  repaint();
 });
 function key(e){
  if(!showing||immersive)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return;}
  if(e.key==='Tab'){
   const all=[...surface.querySelectorAll('button,a,select,input:not([hidden]),textarea')].filter(x=>!x.disabled&&!x.hidden);
   if(e.shiftKey&&(document.activeElement===all[0]||document.activeElement===surface)){e.preventDefault();all.at(-1)?.focus();}
   else if(!e.shiftKey&&document.activeElement===all.at(-1)){e.preventDefault();all[0]?.focus();}
  }
 }
 document.addEventListener('keydown',key,true);
 function word(text,x,y,{w=360,size=25,max=4,color='#f4ead8'}={}){
  ctx.font=`${size}px system-ui`;ctx.fillStyle=color;
  const words=String(text??'').split(/\s+/);let line='',row=0;
  for(const v of words){
   const next=line?line+' '+v:v;
   if(line&&ctx.measureText(next).width>w){
    if(row===max-1){ctx.fillText(line+'…',x,y+row*(size+6),w);return;}
    ctx.fillText(line,x,y+row++*(size+6),w);line=v;
   }else line=next;
  }
  if(line&&row<max)ctx.fillText(line,x,y+row*(size+6),w);
 }
 function xrButton(label,x,y,w,height,run,on=false){
  ctx.fillStyle=on?'#dfc29a':'#44382e';ctx.fillRect(x,y,w,height);
  ctx.strokeStyle='#a38560';ctx.strokeRect(x+.5,y+.5,w-1,height-1);
  ctx.font='bold 24px system-ui';ctx.fillStyle=on?'#271f19':'#f4ead8';ctx.textBaseline='middle';
  ctx.fillText(label,x+12,y+height/2,w-24);ctx.textBaseline='alphabetic';
  hot.push({x,y,w,height,run});
 }
 function sectionXR(x,y,w,height,id){
  const hits=drawSection(ctx,x,y,w,height,shape(id));
  hot.push({x,y,w,height,run:(px,py)=>pickAxon(hits,px,py)});
 }
 function cycle(side){const ids=variant()?[...benchIds,'variant']:benchIds;if(side==='left')left=ids[(ids.indexOf(left)+1)%ids.length];else right=ids[(ids.indexOf(right)+1)%ids.length];}
 function paintXR(){
  if(!ctx)return;
  hot=[];ctx.fillStyle='#26221e';ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='#c6a678';ctx.lineWidth=4;ctx.strokeRect(2,2,W-4,H-4);
  word('CRYSTAL PALACE  /  DESIGN BENCH',45,46,{w:900,size:25,color:'#c9ac84'});
  word('Neural Interface Design Atlas',45,104,{w:1130,size:51,max:1});
  xrButton('Close',1240,40,155,65,close);
  tabs.forEach(([id,l],i)=>xrButton(l,45+i*307,128,290,63,()=>setTab(id),tab===id));
  if(tab==='bench'){
   word('Geometric comparison · no activation prediction',45,235,{w:850,size:30});
   xrButton('Axon '+target+' →',890,199,235,54,()=>target=AXON_IDS[(AXON_IDS.indexOf(target)+1)%AXON_IDS.length]);
   xrButton('Zoom '+zoom+'×',1140,199,255,54,()=>zoom=zoom===2?1:zoom+.25);
   const boxes=[[45,left,'left'],[737,right,'right']];
   for(const [x,id,side] of boxes){
    xrButton(names(id)+'  ▸',x,270,658,54,()=>cycle(side));
    sectionXR(x,333,658,364,id);
    const row=byId(id);
    word(id==='variant'?'Your hypothesis · no measured response.':('Measured evidence: '+(row?.evidence??'')),x,732,{w:650,size:22,max:4});
   }
   word(routing,45,870,{w:1330,size:24,max:2,color:'#d3b990'});
   if(left==='microchannel'||right==='microchannel')xrButton('Duplicate microchannel',45,928,365,50,draftNew);
   if(onExperiment){
    xrButton('Test design A',700,928,328,50,()=>experiment(left));
    xrButton('Test design B',1042,928,353,50,()=>experiment(right));
   }
   xrButton('Swap designs',430,928,240,50,()=>[left,right]=[right,left]);
  }else if(tab==='catalog'){
   const [filterKey,label]=facets[xrFilterIndex];
   const values=['',...new Set(ATLAS_ENTRIES.map(e=>e[filterKey]))];
   xrButton(label+': '+(filters[filterKey]||'All'),45,209,690,55,()=>{filters[filterKey]=values[(values.indexOf(filters[filterKey]||'')+1)%values.length];xrCatalogIndex=0;});
   xrButton('Next filter ▸',745,209,300,55,()=>xrFilterIndex=(xrFilterIndex+1)%facets.length);
   xrButton('Clear filters',1055,209,340,55,()=>{filters={};xrCatalogIndex=0;});
   const hits=list();const row=hits[xrCatalogIndex%Math.max(1,hits.length)];
   if(row){
    xrButton('‹ Previous',45,277,210,52,()=>xrCatalogIndex=(xrCatalogIndex-1+hits.length)%hits.length);
    xrButton('Next ›',268,277,195,52,()=>xrCatalogIndex=(xrCatalogIndex+1)%hits.length);
    word(`${(xrCatalogIndex%hits.length)+1} / ${hits.length} · ${row.status}`,490,312,{w:850,size:23});
    word(row.name,45,378,{w:1320,size:36,max:1});
    sectionXR(45,405,600,385,row.id);
    word('Family schematic, not a device replica.',45,828,{w:600,size:22});
    word('Mechanism: '+row.mechanism,675,430,{w:715,size:23,max:4});
    word('Measured evidence: '+row.evidence,675,575,{w:715,size:23,max:5});
    word('Unknown: '+row.unknowns,675,744,{w:715,size:23,max:4});
    word('Source: '+row.source.label,45,880,{w:1340,size:23,max:2,color:'#d3b990'});
    if(benchIds.includes(row.id))xrButton('Put on comparison bench',45,930,365,48,()=>{right=row.id;setTab('bench');});
    if(row.id==='microchannel')xrButton('Duplicate microchannel',420,930,365,48,draftNew);
   }else word('No entries match these filters.',45,340,{w:1200,size:34});
  }else{
   const v=variant();
   xrButton('Duplicate microchannel',45,210,360,55,draftNew);
   const rows=savedRows();const idx=rows.findIndex(x=>x.id===selected);
   if(rows.length)xrButton('Saved designs: '+rows.length+'  ▸',425,210,365,55,()=>{selected=rows[(idx+1)%rows.length].id;draft=null;typing=null;});
   if(!v)word('Your tray is empty. Duplicate the microchannel to begin.',45,320,{w:1300,size:31});
   else if(typing&&draft){
    word(typing==='name'?'Variant name':'Reason for change',45,337,{w:1300,size:30});
    word(draft[typing]||'Type using the controller',45,398,{w:1300,size:30,max:4});
    const characters='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-.,?';
    [...characters].forEach((c,i)=>xrButton(c,48+(i%10)*136,560+Math.floor(i/10)*67,118,57,()=>{
     const v=draft[typing];if(v.length<(typing==='name'?96:400))draft[typing]+=v.length?c.toLowerCase():c;
    }));
    xrButton('Space',48,850,400,61,()=>{if(draft[typing].length<(typing==='name'?96:400))draft[typing]+=' ';});
    xrButton('Backspace',468,850,300,61,()=>draft[typing]=draft[typing].slice(0,-1));
    xrButton('Done',785,850,300,61,()=>typing=null,true);
   }else{
    word(v.name||'Unnamed variant',45,317,{w:710,size:32,max:1});
    sectionXR(45,345,700,473,'variant');
    word('Your hypothesis · Microchannel parent',775,339,{w:610,size:28,max:2});
    word(v.note||'No design note yet.',775,408,{w:610,size:25,max:3});
    if(draft){
     xrButton(v.opposing?'Remove opposite contact':'Place opposite-wall contact',775,523,619,58,()=>draft.opposing=!draft.opposing,v.opposing);
     xrButton('Edit name',775,595,290,58,()=>typing='name');
     xrButton('Edit note',1080,595,314,58,()=>typing='note');
     xrButton('Save variant',775,666,300,57,doSave);
    }else xrButton('Edit variant',775,523,300,58,()=>draft={...v});
    xrButton('Compare with parent',775,746,619,58,compare);
   }
   if(!typing)word(status||'For file import/export, open this same tray in the Quest browser outside immersive mode.',45,946,{w:1340,size:24,max:2,color:'#d3b990'});
  }
  tex.needsUpdate=true;
 }
 function initXR(){
  if(plane)return;
  canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  ctx=canvas.getContext('2d',{alpha:false});
  tex=new CanvasTexture(canvas);tex.colorSpace=SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=LinearFilter;
  plane=new Mesh(new PlaneGeometry(1.74,1.74*H/W),new MeshBasicMaterial({map:tex,toneMapped:false,depthTest:false}));
  plane.renderOrder=30;plane.visible=false;plane.name='Neural Interface Design Atlas inspection surface';scene.add(plane);
 }
 function open(camera,{xr=false,design}={}){
  if(showing){if(!design)return true;close();}
  if(benchIds.includes(design)){tab='bench';right=design;if(left===right)left=design==='cuff'?'intrafascicular':'cuff';}
  showing=true;immersive=xr;status='';
  if(xr){
   initXR();
   camera.updateMatrixWorld(true);camera.getWorldPosition(position);camera.getWorldDirection(direction);
   if(Math.abs(direction.y)>.8){direction.y=Math.sign(direction.y)*.65;direction.normalize();}
   plane.position.copy(position).addScaledVector(direction,1.48);
   plane.lookAt(position);plane.updateMatrixWorld(true);plane.visible=true;
  }else{
   focusBack=document.activeElement;document.exitPointerLock?.();layer.hidden=false;
  }
  repaint();if(!xr)surface.focus();announce('Neural Interface Design Atlas opened.');return true;
 }
 function close(){
  if(!showing)return false;
  showing=false;typing=null;layer.hidden=true;
  if(plane)plane.visible=false;
  if(!immersive&&focusBack?.isConnected)focusBack.focus({preventScroll:true});
  immersive=false;announce('Design Atlas closed.');return true;
 }
 function select(ray){
   if(!showing||!immersive||!plane)return false;
   const p=ray.intersectObject(plane,false)[0]?.uv;if(!p)return false;
   const x=p.x*W,y=(1-p.y)*H;
   const b=hot.find(o=>x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.height);
   if(b){try{b.run(x,y);}catch(e){status=e.message;}if(showing)paintXR();}
   return true;
 }
 function dispose(){close();document.removeEventListener('keydown',key,true);layer.remove();if(plane){plane.removeFromParent();plane.geometry.dispose();plane.material.dispose();tex.dispose();}}
 return {open,close,select,dispose,get isOpen(){return showing;}};
}
