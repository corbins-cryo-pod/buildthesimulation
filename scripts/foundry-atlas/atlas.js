'use strict';
(()=>{
const $=id=>document.getElementById(id);
const foundry=$('foundry-route');
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr=val=>Array.isArray(val)?val:[];
const txt=val=>typeof val==='string'?val.trim():'';
const join=(list,fn)=>arr(list).map(fn).join('');
const unique=xs=>[...new Set(xs.filter(Boolean))];
const digit=n=>String(n).padStart(2,'0');
const labels={documented:'Documented',partial:'Partly documented',reference:'Reference route',proprietary:'Proprietary boundary','out-of-scope':'Outside foundry scope',queued:'Not yet mapped',external:'External / unverified',incompatible:'Incompatible'};
const notes={documented:'The cited source describes the device or process at the stated scope. This is not proof of a production-ready recipe.',partial:'Some device-specific fabrication evidence is available; other operations or tool assignments are inferred.',reference:'This material stack or route is a plausible analogy, not the named device’s disclosed manufacturing process.',proprietary:'Important design or process information is not public; the atlas marks the boundary rather than inventing it.','out-of-scope':'The relevant transformation is not a manufacturing operation represented by this equipment set.',queued:'A catalog entry is indexed but has no reviewed route in this release.'};
const badge=(s,fallback='Evidence not classified')=>s?'<span class="tag '+(Object.hasOwn(labels,s)?esc(s):'')+'">'+esc(labels[s]??s)+'</span>':'<span class="tag">'+esc(fallback)+'</span>';
const opt=(v,t)=>'<option value="'+esc(v)+'">'+esc(t)+'</option>';
const plain=val=>txt(val).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[‐‑‒–—−]/g,'-').toLocaleLowerCase();
const site='https://buildthesimulation.com';
function safeURL(value){const s=txt(value); if(!s||/[\u0000-\u001f\u007f\\]/.test(s))return '';if(s.startsWith('/')&&!s.startsWith('//'))return location.protocol==='file:'?site+s:s;try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:'';}catch{return ''}}
const link=(u,label,cls='')=>safeURL(u)?'<a'+(cls?' class="'+esc(cls)+'"':'')+' href="'+esc(safeURL(u))+'">'+esc(label)+'</a>':'';
const sourcesLink=(s)=>safeURL(s.url)?'<a href="'+esc(safeURL(s.url))+'" rel="noreferrer">'+esc(s.title||s.url)+'</a>':'<strong>'+esc(s.title||'Untitled source')+'</strong>';
const normId=x=>typeof x==='string'?x:'';
let data,deviceMap,profileMap,equipMap,cross,searches,filters,counts;
let mode='devices', focusId='', profileId='', variantId='', page=0;
let results=[],opened=new Set([0]),currentSteps=[],lastDetail='',lastTitle='',focusTimer;
let workflowPlayer;
const pageSize=8;
const modeState=()=>filters[mode];
const tableFor=m=>m==='equipment'?equipMap:m==='profiles'?profileMap:deviceMap;
const currentRec=()=>tableFor(mode).get(focusId);
const asProfile=p=>({slug:p.id,title:p.title,description:p.summary,code:p.id,family:p.family,status:p.evidence,profileIds:[p.id],standalone:true});
function freeKeys(){return [...tableFor(mode).keys()]}
function onlyProfiles(d){return unique(arr(d?.profileIds)).map(id=>profileMap.get(id)).filter(Boolean)}
function associatedSteps(id){return cross.get(id)||[]}
function routeFor(d){const ps=onlyProfiles(d);return ps.find(p=>p.id===profileId)||ps[0]}
function selectedVariant(p){return arr(p?.variants).find(v=>v?.id===variantId)}
function setDefaults(){if(mode!=='equipment'){const p=mode==='profiles'?profileMap.get(focusId):routeFor(deviceMap.get(focusId));profileId=p?.id||'';if(!selectedVariant(p))variantId=''}else{profileId='';variantId=''}}
function paramsFor(m,id,pr='',vr=''){const p=new URLSearchParams;if(m==='equipment')p.set('equipment',id);else if(m==='profiles'){p.set('profile',id);if(vr)p.set('variant',vr)}else{p.set('device',id);if(pr)p.set('route',pr);if(vr)p.set('variant',vr)}return p.toString()}
function hrefFor(m,id,pr='',vr=''){return '#'+paramsFor(m,id,pr,vr)}
function writeHistory(push=true){if(!focusId)return;const hash=hrefFor(mode,focusId,profileId,variantId);if(location.hash===hash)return;try{history[push?'pushState':'replaceState'](null,'',hash)}catch{ /* File origins with restricted history keep a functioning local explorer. */ }}
function clearFilters(m){filters[m]={q:'',f:'',e:''}}
function filterPass(id){const f=modeState();const needle=plain(f.q).trim();if(needle&&!needle.split(/\s+/).every(q=>searches[mode].get(id).includes(q)))return false;
if(mode==='devices'){const d=deviceMap.get(id);return (!f.f||d.family===f.f)&&(!f.e||d.status===f.e)}
if(mode==='profiles'){const p=profileMap.get(id);return (!f.f||p.family===f.f)&&(!f.e||p.evidence===f.e)}
const e=equipMap.get(id);return (!f.f||String(e.zone??'')===f.f)&&(!f.e||(f.e==='linked')===(associatedSteps(id).length>0))}
function announce(s){$('announce').textContent='';clearTimeout(focusTimer);focusTimer=setTimeout(()=>{$('announce').textContent=s},30);}
function focusDetail(){const n=$('detail-heading');if(!n)return;n.focus({preventScroll:true});if(!matchMedia('(max-width:700px)').matches){const b=n.getBoundingClientRect();if(b.top<0||b.top>innerHeight*.8)$('detail').scrollIntoView({block:'start'})}else $('detail').scrollIntoView({block:'start'})}
function choose(m,id,pr='',vr='',opts={}){if(!tableFor(m).has(id))return;mode=m;focusId=id;profileId=pr;variantId=vr;setDefaults();if(!filterPass(id))clearFilters(mode);opened=new Set([0]);page=0;render({locate:true});if(opts.history!==false)writeHistory();if(opts.focus)focusDetail();if(opts.announce)announce(opts.announce)}
function selectDefault(m){if(m==='profiles')return data.profiles[0]?.id||'';if(m==='equipment')return [...equipMap.keys()].find(id=>associatedSteps(id).length)||[...equipMap.keys()][0]||'';return data.devices.find(d=>onlyProfiles(d).length&&d.status!=='out-of-scope')?.slug||data.devices[0]?.slug||''}
function isRecord(params){
 return ['device','profile','equipment'].some(key=>params.has(key));
}
function followConfiguration(){
 const slug=foundry.dataset.device;
 if(!deviceMap.has(slug))return;
 choose('devices',slug,'','',{history:false});
 if(isRecord(new URLSearchParams(location.hash.slice(1))))writeHistory(false);
}
function readHash(){
 const p=new URLSearchParams(location.hash.slice(1));
 // A shared record takes precedence over the device currently on the bench.
 // Section links leave filters, playback and open steps alone.
 if(foundry && !isRecord(p)){
  if(!$('detail').hasChildNodes()){
   const slug=foundry.dataset.device;
   choose('devices',deviceMap.has(slug)?slug:selectDefault('devices'),'','',{history:false});
  }
  return;
 }
 const m=p.has('equipment')?'equipment':p.has('profile')?'profiles':'devices';
 const given=p.get(m==='equipment'?'equipment':m==='profiles'?'profile':'device')||'';
 const id=tableFor(m).has(given)?given:selectDefault(m);
 if(!id){mode=m;focusId='';render();return}
 choose(m,id,p.get('route')||'',p.get('variant')||'',{history:false});
 let warning='';
 if(given&&id!==given)warning='This shared record could not be found in this edition. The first available entry is shown instead.';
 else if(m==='devices'&&p.get('route')&&p.get('route')!==profileId)warning='This process profile is not linked to the selected device in this edition. The available device route is shown.';
 else if(p.get('variant')&&p.get('variant')!==variantId)warning='This configuration branch is unavailable in the selected profile. The baseline is shown instead.';
 if(warning)$('detail').insertAdjacentHTML('afterbegin','<p class="notice">'+esc(warning)+'</p>');
 if(given)requestAnimationFrame(()=>$('detail').scrollIntoView({block:'start'}));
}
function updateFacets(){const dev=mode==='devices',eq=mode==='equipment',st=modeState();
['devices','profiles','equipment'].forEach(m=>$('mode-'+m).setAttribute('aria-pressed',mode===m?'true':'false'));$('search-label').textContent=dev?'Find a device':eq?'Find an instrument':'Find a process profile';$('search').placeholder=dev?'Name, catalog code or family':eq?'Name, equipment ID or capability':'Profile, architecture or family';if($('search').value!==st.q)$('search').value=st.q;
$('family-label').textContent=dev?'Device family':eq?'Equipment zone':'Process family';$('evidence-label').textContent=eq?'Workflow links':'Route evidence';const fams=dev?counts.families:eq?counts.zones:counts.routeFamilies;
$('family').innerHTML=opt('',eq?'All zones':'All families')+fams.map(s=>opt(s,s)).join('');$('family').value=st.f;
$('evidence').innerHTML=opt('',eq?'All equipment':'All statuses')+(eq?opt('linked','Referenced by a route')+opt('unlinked','Not referenced'):Object.keys(notes).filter(s=>(dev?counts.statuses:counts.routeStatuses).has(s)).map(k=>opt(k,labels[k])).join(''));$('evidence').value=st.e;
$('clear').hidden=!st.q&&!st.f&&!st.e;}
function renderList(){const dev=mode==='devices',eq=mode==='equipment',table=tableFor(mode),n=results.length,pages=Math.ceil(n/pageSize);page=Math.max(0,Math.min(page,Math.max(0,pages-1)));
const name=id=>eq?table.get(id).name:table.get(id).title;
const minor=id=>dev?[table.get(id).code,labels[table.get(id).status]||table.get(id).status].filter(Boolean).join(' · '):eq?[id,table.get(id).zone].filter(Boolean).join(' · '):[table.get(id).family,labels[table.get(id).evidence]||table.get(id).evidence].filter(Boolean).join(' · ');
$('result-count').textContent=n.toLocaleString()+' '+(dev?(n===1?'device':'devices'):eq?(n===1?'instrument':'instruments'):(n===1?'process profile':'process profiles'))+(n===table.size?'':' of '+table.size.toLocaleString());
$('mobile-select-label').textContent=dev?'Choose a device':eq?'Choose an instrument':'Choose a process profile';$('mobile-select').innerHTML=n?results.map(id=>opt(id,(eq?id+' · ':'')+name(id))).join(''):opt('','No matching entries');$('mobile-select').disabled=!n;$('mobile-select').value=focusId;
const from=page*pageSize;
$('result-list').innerHTML=n?results.slice(from,from+pageSize).map(id=>'<button type="button" class="result" data-pick="'+esc(id)+'"'+(id===focusId?' aria-current="true"':'')+'><span class="name">'+esc(name(id))+'</span><span class="object-id">'+esc(minor(id))+'</span></button>').join(''):'<p class="empty slim">No entries match these filters.</p>';
$('pagination').innerHTML=pages>1?'<button type="button" data-page="-1" aria-label="Previous results page"'+(page===0?' disabled':'')+'>← Prev</button><span class="paginator-count">Page '+(page+1)+' of '+pages+'</span><button type="button" data-page="1" aria-label="Next results page"'+(page+1===pages?' disabled':'')+'>Next →</button>':'';}
const chip=(eqId)=>{const e=equipMap.get(eqId);return e?'<a class="equipment-chip" href="'+esc(hrefFor('equipment',eqId))+'" data-equipment="'+esc(eqId)+'"><span class="chipcode">'+esc(eqId)+'</span> · ' +esc(e.name)+(txt(e.realization)?'<span class="tool-scope">'+esc(e.realization)+'</span>':'')+'</a>':'<span class="equipment-chip">'+esc(eqId)+' · unresolved register entry</span>'};
function deviceBody(d){const ps=onlyProfiles(d);const p=routeFor(d);const variants=arr(p?.variants),v=selectedVariant(p);const scope=txt(d.scope)||txt(d.assignmentNote)||txt(d.applicability)||txt(d.note);
let s='<div class="detail-inner"><div class="eyeline"><span class="detail-eyebrow">'+(d.standalone?'Process profile':'Device traveler')+(d.code?' / '+esc(d.code):'')+'</span>'+badge(d.status)+'</div><h3 class="focus-target" id="detail-heading" tabindex="-1">'+esc(d.title)+'</h3>';
if(txt(d.description))s+='<p class="lede">'+esc(d.description)+'</p>';s+='<p class="coverage-note">'+esc(d.family||'Unclassified')+'</p>';
if(scope)s+='<p class="notice">'+esc(scope)+'</p>';
if(!d.standalone&&d.status==='reference'&&!scope)s+='<p class="notice">This device is matched to a reference architecture. The traveler below is not its manufacturer’s recipe.</p>';
if(!d.standalone&&d.status==='proprietary'&&!scope)s+='<p class="notice">A public device description is not a factory traveler. Exact proprietary operations remain unknown.</p>';
if(!d.standalone&&d.status==='out-of-scope'&&!scope)s+='<p class="notice">The scope boundary below is not an executable manufacturing route for this device.</p>';
s+='<div class="links">'+link(d.url,'Device sheet ↗')+'<button type="button" data-action="export">Download traveler ↓</button><button type="button" data-action="print">Print</button><button type="button" data-action="copy">Copy link</button>'+(p?'<button type="button" data-action="jump-player">Workflow player ↓</button>':'')+'</div>';
if(!p){currentSteps=[];return s+'<div class="note-block"><h4>'+(d.status==='queued'?'Route not yet mapped':'No route in this edition')+'</h4><p>The catalog sheet is available. A manufacturing sequence has not been attached to this entry; no equipment or source coverage is implied.</p></div></div>'}
if(!d.standalone){
s+='<section class="route-header" aria-label="Process route"><p class="overline">Process route'+(ps.length>1?' · '+ps.length+' linked profiles':'')+'</p>';if(ps.length>1)s+='<label class="sr-only" for="route-select">Select a process route</label><select id="route-select">'+ps.map(z=>opt(z.id,z.title)).join('')+'</select>';
s+='<h4>'+esc(p.title)+'</h4>'+badge(p.evidence)+'<p>'+esc(p.summary||'No process summary recorded.')+'</p>';
if(ps.length>1)s+='<p class="scope-note">The device badge reflects the strongest linked profile; it does not rate every configuration. Each profile has its own sources and limits. Profiles are alternatives or components, not sequential stages unless explicitly stated.</p>';
if(p.lab&&safeURL(p.lab))s+='<div class="links">'+link(p.lab,'Open interactive foundry lab →')+arr(p.extraLabs).filter(x=>safeURL(x.url)).map(x=>link(x.url,x.title+' →')).join('')+'</div>';
s+='</section>';
}else{const ds=data.devices.filter(a=>arr(a.profileIds).includes(p.id));if(ds.length)s+='<details class="box"><summary>Linked catalog devices ('+ds.length+')</summary><div class="list-grid">'+ds.map(a=>'<a class="related-btn" href="'+esc(hrefFor('devices',a.slug,p.id))+'" data-device="'+esc(a.slug)+'" data-route="'+esc(p.id)+'"><strong>'+esc(a.title)+'</strong><small>'+esc(a.code||a.family)+'</small></a>').join('')+'</div></details>';else s+='<p class="notice">Standalone process profile. No distinct device catalog entry is linked in this edition.</p>';if(p.lab&&safeURL(p.lab))s+='<div class="links">'+link(p.lab,'Open interactive foundry lab →')+arr(p.extraLabs).filter(x=>safeURL(x.url)).map(x=>link(x.url,x.title+' →')).join('')+'</div>'}
if(variants.length){s+='<section class="caps"><h4>Configuration branches</h4><label class="label" for="variant-select">Inspect a branch</label><select id="variant-select">'+opt('','Baseline · no branch selected')+variants.map(x=>opt(x.id,x.label)).join('')+'</select>';
if(v)s+='<div class="branch-note"><span class="tiny">Selected branch</span> '+badge(v.status)+'<p><strong>'+esc(v.label)+'.</strong> '+esc(v.description)+'</p></div>';
else s+='<p class="scope-note">'+variants.length+' named '+(variants.length===1?'alternative.':'alternatives.')+' Inspect one at a time. The atlas does not assume every branch can be combined.</p>';if(variants.length>1)s+='<details class="branch-table"><summary>Compare all '+variants.length+' named branches</summary><ul>'+variants.map(x=>{const m=arr(p.steps).map((st,i)=>arr(st.varies).includes(x.id)?digit(i+1):'').filter(Boolean);return '<li><strong>'+esc(x.label)+'</strong> '+badge(x.status)+'<p>'+esc(x.description)+'</p><small>'+esc(m.length?'Flagged handoffs: '+m.join(', '):'No branch-specific handoff identified in this profile.')+'</small></li>'}).join('')+'</ul></details>';s+='</section>'}
const steps=currentSteps=arr(p.steps),sourceIds=new Map(arr(p.sources).map((x,i)=>[x.id,i]));
s+='<section class="workflow-player" id="workflow-player" aria-labelledby="workflow-heading"></section>';
s+='<div class="readerbar"><h4 class="section-title">Process traveler</h4>'+(steps.length?'<button type="button" id="toggle-steps" data-action="toggle" class="text-btn">Expand all steps</button>':'')+'</div>';
if(steps.length){s+='<p class="smallnote">Open a handoff to see its basis, equipment and acceptance check.'+(v?(v.status==='incompatible'?' This branch is shown for comparison only; no manufacturing handoffs apply.':' Handoffs excluded by this branch are marked. Other steps are shown without assuming equivalence.'):'')+'</p><ol class="step-list">';
s+=join(steps,(step,i)=>{const eq=arr(step.tools),sr=arr(step.sourceIds).filter(id=>sourceIds.has(id)),vv=arr(step.varies),sensitive=v&&vv.includes(v.id),notHere=v&&(v.status==='incompatible'||(arr(step.only).length&&!arr(step.only).includes(v.id)));return '<li class="step'+(notHere?' not-applicable':'')+'"><details data-step="'+i+'"'+(opened.has(i)?' open':'')+'><summary><span class="stepno">'+digit(i+1)+'</span><span><strong>'+esc(step.title)+'</strong><span class="step-summary-tags">'+badge(step.status)+(notHere?'<span class="scope-tag">Not in selected branch</span>':sensitive?'<span class="flag">Selected branch varies here</span>':v&&vv.length?'<span class="scope-tag">Other branch specified</span>':v?'<span class="scope-tag">No branch difference listed</span>':'')+'</span></span><span class="step-chevron" aria-hidden="true"></span></summary><div class="step-body"><p>'+esc(step.detail)+'</p>'+(eq.length?'<p class="smallnote"><span class="subkey">Register candidates</span> · source methods do not qualify these specific virtual tools</p><div class="chips">'+eq.map(chip).join('')+'</div>':'<p class="smallnote"><span class="subkey">Register candidates:</span> none assigned to this handoff.</p>')+(txt(step.check)?'<p class="qa"><strong>Acceptance check:</strong> '+esc(step.check)+'</p>':'')+(vv.length?'<p class="smallnote"><span class="subkey">Configuration-sensitive:</span> '+esc(vv.map(id=>variants.find(v=>v.id===id)?.label||id).join(' · '))+'</p>':'')+(sr.length?'<div class="cite-line">Step evidence: '+sr.map(id=>{const j=sourceIds.get(id);return '<button type="button" class="text-btn" data-source="'+j+'" aria-label="Show source '+(j+1)+'">['+(j+1)+']</button>'}).join(' ')+'</div>':'<div class="cite-line">No individual source linked to this step; consult the profile evidence below.</div>')+'</div></details></li>'});s+='</ol>'}else s+='<p class="smallnote">No manufacturing steps are asserted for this profile.</p>';
s+='<details class="box" id="gaps"><summary>Missing or external capabilities ('+arr(p.gaps).length+')</summary>'+(arr(p.gaps).length?'<ul>'+join(p.gaps,g=>'<li>'+esc(g)+'</li>')+'</ul>':'<p class="smallnote">No separate gaps listed. This is not evidence of an end-to-end qualified line.</p>')+'</details>';
s+='<details class="sourcebox" id="sources"><summary>Sources and evidence ('+arr(p.sources).length+')</summary>'+(arr(p.sources).length?'<ol class="source-list">'+join(p.sources,(src,j)=>'<li id="source-'+j+'" tabindex="-1">'+sourcesLink(src)+(txt(src.note)?'<p>'+esc(src.note)+'</p>':'')+'</li>')+'</ol>':'<p class="smallnote">No primary source is attached to this route; do not treat it as verified.</p>')+'</details>';
s+='<p class="scope-note">A registered instrument is a candidate, not proof of a qualified process or a physically built device.</p></div>';return s}
function equipmentBody(e){currentSteps=[];const refs=associatedSteps(e.id);const by=new Map;for(const r of refs){if(!by.has(r.profile.id))by.set(r.profile.id,{p:r.profile,titles:[]});by.get(r.profile.id).titles.push(r.step.title)}
let s='<div class="detail-inner"><div class="eyeline"><span class="detail-eyebrow">Equipment cross-reference / '+esc(e.id)+'</span><span class="tag">'+esc(e.zone||'Zone unspecified')+'</span></div><h3 class="focus-target" id="detail-heading" tabindex="-1">'+esc(e.name)+'</h3><p class="equipscope">Follow this registered instrument back to the process routes that cite it. A listed candidate is not necessarily compatible with a particular material, accessory or facility.</p><div class="links">'+link(e.url,'Equipment record ↗')+(e.simulatorUrl&&safeURL(e.simulatorUrl)?link(e.simulatorUrl,'Open register simulator ↗'):'')+'<button type="button" data-action="copy">Copy link</button></div>';
if(txt(e.realization))s+='<p class="coverage-note"><strong>Register realization:</strong> '+esc(e.realization)+'</p>';
if(arr(e.capabilities).length)s+='<section class="caps"><h4>Registered capabilities</h4><ul class="note-list">'+join(e.capabilities,x=>'<li>'+esc(x)+'</li>')+'</ul></section>';
if(arr(e.limitations).length)s+='<section class="caps"><h4>Qualification limits</h4><ul class="note-list">'+join(e.limitations,x=>'<li>'+esc(x)+'</li>')+'</ul></section>';
s+='<section class="caps"><h4>Referenced workflows</h4>';
if(!by.size)s+='<p>This instrument is indexed, but no reviewed process handoff currently points to it. That is not a claim that it cannot be used.</p>';else{s+='<p>'+by.size+' '+(by.size===1?'route':'routes')+' · '+refs.length+' '+(refs.length===1?'handoff':'handoffs')+'</p><div class="list-grid">';
for(const {p,titles} of by.values()){const ds=data.devices.filter(d=>arr(d.profileIds).includes(p.id));s+='<a class="related-btn" href="'+esc(hrefFor('profiles',p.id))+'" data-profile="'+esc(p.id)+'"><strong>'+esc(p.title)+' →</strong><small>'+esc(titles.join(' · '))+'</small><small>'+esc(ds.length?ds.length+' linked device '+(ds.length===1?'record':'records'):'Standalone process profile')+'</small></a>'}s+='</div>'}
s+='</section></div>';return s}
function syncStepToggle(){const b=$('toggle-steps');if(!b)return;const ds=[...$('detail').querySelectorAll('details[data-step]')];const all=ds.length&&ds.every(x=>x.open);b.textContent=all?'Collapse all steps':'Expand all steps';b.setAttribute('aria-label',b.textContent)}
function mountWorkflow(rec){
 const el=$('workflow-player'),p=mode==='profiles'?rec:routeFor(rec);
 if(!el||!p)return;
 workflowPlayer=window.AtlasWorkflowPlayer.create(el,p,selectedVariant(p),{
  lookupEquipment(id){return equipMap.get(id);},
  stationUrl(url){return safeURL(url);},
  selectBranch(id){
   changeDetail(p.id,id,'variant');
   workflowPlayer?.start?.();
   $('workflow-play')?.focus({preventScroll:true});
   $('workflow-player')?.scrollIntoView({block:'start'});
  },
  focusBranch(){const v=$('variant-select');v?.focus({preventScroll:true});v?.scrollIntoView({block:'center'});},
  readStep(index){
   const d=$('detail').querySelector('details[data-step="'+index+'"]');
   if(!d)return;d.open=true;d.querySelector('summary')?.focus({preventScroll:true});d.scrollIntoView({block:'center'});
  }
 });
}
function renderDetail(){workflowPlayer?.destroy();workflowPlayer=undefined;const rec=currentRec(),detail=$('detail');if(!rec||!results.length){detail.innerHTML='<div class="empty"><p class="overline">No result</p><h3 id="detail-heading" tabindex="-1" style="margin-top:8px">No matching '+(mode==='devices'?'devices':mode==='equipment'?'equipment':'process profiles')+'</h3><p>Try a shorter name, a catalog or equipment ID, or clear the filters to return to the index.</p><button class="text-btn" data-action="clear" type="button">Clear all filters</button></div>';currentSteps=[];lastDetail='';return}
detail.innerHTML=mode==='equipment'?equipmentBody(rec):deviceBody(mode==='profiles'?asProfile(rec):rec);if($('route-select'))$('route-select').value=profileId;if($('variant-select'))$('variant-select').value=variantId;syncStepToggle();if(mode!=='equipment')mountWorkflow(rec);
lastDetail=mode+':'+focusId;lastTitle=mode==='equipment'?rec.name:rec.title;if(!foundry)document.title=lastTitle+' | Foundry workflow atlas';}
function render({locate=false}={}){updateFacets();results=freeKeys().filter(filterPass);if(!results.includes(focusId)){focusId=results[0]||'';profileId='';variantId='';setDefaults();opened=new Set([0]);}if(locate&&focusId)page=Math.floor(results.indexOf(focusId)/pageSize);renderList();renderDetail()}
function refilter(){page=0;const prev=focusId;render({locate:true});if(prev!==focusId&&focusId)writeHistory(false)}
function changeDetail(p,v,kind){const keep=[...$('detail').querySelectorAll('details[data-step][open]')].map(x=>Number(x.dataset.step));opened=kind==='route'?new Set([0]):new Set(keep);profileId=p;variantId=v;setDefaults();renderDetail();writeHistory();const el=$(kind==='route'?'route-select':'variant-select');el?.focus({preventScroll:true});announce(kind==='route'?'Process route changed.':(variantId?'Configuration branch selected.':'Baseline selected.'))}
function exported(){const d=mode==='devices'?deviceMap.get(focusId):null,p=mode==='profiles'?profileMap.get(focusId):routeFor(d);if(!d&&!p)return;const v=selectedVariant(p);const active=(s)=>!v||(v.status!=='incompatible'&&(!arr(s.only).length||s.only.includes(v.id)));const ids=unique(arr(p?.steps).filter(active).flatMap(s=>arr(s.tools)));const out={schema:'foundry-workflow-traveler/1',atlas:data.meta,device:d,selectedProfile:p??null,selectedVariant:v??null,applicableHandoffNumbers:arr(p?.steps).map((s,i)=>active(s)?i+1:null).filter(n=>n!==null),equipment:ids.map(k=>equipMap.get(k)).filter(Boolean),context:'Educational process map and bench inspection, not an as-built factory recipe, physical test result, or medical instruction. Alternatives are not assumed interchangeable.'};const url=URL.createObjectURL(new Blob([JSON.stringify(out,null,2)+'\n'],{type:'application/json;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=((d?.slug||p.id||'foundry').replace(/[^\w.-]+/g,'-')||'foundry')+'-traveler.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);announce('Traveler downloaded as JSON.')}
function copyLink(){if(!focusId)return;const url=new URL(location.href);url.hash=paramsFor(mode,focusId,profileId,variantId);const str=url.href;function fallback(){const area=document.createElement('textarea');area.value=str;area.setAttribute('aria-label','Link to selected atlas entry');area.style.cssText='position:fixed;left:-9999px;top:0';document.body.append(area);area.select();let ok=false;try{ok=document.execCommand('copy')}catch{}area.remove();if(ok){announce('Link copied.');$('detail').querySelector('[data-action=copy]').textContent='Link copied ✓'}else{const x=document.createElement('p');x.className='notice';x.textContent='Select and copy this link: '+str;$('detail').querySelector('.links')?.after(x);announce('Link is displayed beneath the actions.')}}if(navigator.clipboard?.writeText&&window.isSecureContext){navigator.clipboard.writeText(str).then(()=>{announce('Link copied.');const b=$('detail').querySelector('[data-action=copy]');if(b)b.textContent='Link copied ✓'}).catch(fallback)}else fallback()}
function bind(){['devices','profiles','equipment'].forEach(m=>{$('mode-'+m).addEventListener('click',()=>{if(mode===m)return;mode=m;focusId=selectDefault(m);profileId='';variantId='';setDefaults();page=0;opened=new Set([0]);render({locate:true});writeHistory();announce(m==='devices'?'Device index active.':m==='profiles'?'Process profile index active.':'Equipment index active.')})});
$('search').addEventListener('input',()=>{modeState().q=$('search').value;refilter()});$('family').addEventListener('change',()=>{modeState().f=$('family').value;refilter()});$('evidence').addEventListener('change',()=>{modeState().e=$('evidence').value;refilter()});$('clear').addEventListener('click',()=>{clearFilters(mode);refilter();$('search').focus()});$('mobile-select').addEventListener('change',()=>{choose(mode,$('mobile-select').value,'','',{focus:false});$('mobile-select').focus({preventScroll:true});announce('Selected '+lastTitle+'. The traveler follows the index.')});
$('result-list').addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b)choose(mode,b.dataset.pick,'','',{focus:true})});$('pagination').addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(!b||b.disabled)return;page+=Number(b.dataset.page);renderList();const f=$('result-list').querySelector('button');f?.focus({preventScroll:true});announce('Results page '+(page+1)+'.')});
$('detail').addEventListener('change',e=>{if(e.target.id==='variant-select')changeDetail(profileId,e.target.value,'variant');if(e.target.id==='route-select')changeDetail(e.target.value,'','route')});
$('detail').addEventListener('toggle',e=>{const det=e.target;if(det.matches?.('details[data-step]')){const i=Number(det.dataset.step);if(det.open)opened.add(i);else opened.delete(i);syncStepToggle()}},true);
$('detail').addEventListener('click',ev=>{const t=ev.target.closest('button,a');if(!t)return;if(t.matches('a')&&(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey||ev.button!==0))return;
if(t.dataset.equipment){ev.preventDefault();choose('equipment',t.dataset.equipment,'','',{focus:true});return}if(t.dataset.profile){ev.preventDefault();choose('profiles',t.dataset.profile,'','',{focus:true});return}if(t.dataset.device){ev.preventDefault();choose('devices',t.dataset.device,t.dataset.route||'','',{focus:true});return}if(t.dataset.source!==undefined){const li=$('source-'+t.dataset.source);if(li){$('sources').open=true;li.focus({preventScroll:true});li.scrollIntoView({block:'nearest'})}return}
switch(t.dataset.action){case 'clear':clearFilters(mode);refilter();$('search').focus();break;case 'toggle':{const ds=[...$('detail').querySelectorAll('details[data-step]')],open=!ds.every(e=>e.open);ds.forEach(e=>e.open=open);syncStepToggle();break}case 'jump-player':{const w=$('workflow-player');if(w){w.scrollIntoView({block:'start'});const target=$('workflow-play')||$('workflow-heading');if(target){if(target.tagName!=='BUTTON')target.tabIndex=-1;target.focus({preventScroll:true})}}break;}case 'export':exported();break;case 'print':
 if(foundry)document.body.classList.add('print-traveler');
 window.print();
 break;case 'copy':copyLink();break}});
let before=[];window.addEventListener('beforeprint',()=>{before=[...$('detail').querySelectorAll('details:not([open])')];before.forEach(x=>x.open=true)});window.addEventListener('afterprint',()=>{document.body.classList.remove('print-traveler');before.forEach(x=>x.open=false);before=[]});
foundry?.querySelector('[data-config]').addEventListener('change',followConfiguration);
window.addEventListener('hashchange',readHash);}
function init(){data=JSON.parse($('atlas-data').textContent);if(!Array.isArray(data.devices)||!Array.isArray(data.profiles)||!Array.isArray(data.equipment))throw Error('Atlas release data is incomplete.');data.meta=data.meta||{};
deviceMap=new Map(data.devices.map(d=>[d.slug,d]));profileMap=new Map(data.profiles.map(p=>[p.id,p]));equipMap=new Map(data.equipment.map(e=>[e.id,e]));cross=new Map;data.profiles.forEach(profile=>arr(profile.steps).forEach((step,i)=>unique(arr(step.tools)).forEach(id=>{if(!cross.has(id))cross.set(id,[]);cross.get(id).push({profile,step,i})})));
searches={devices:new Map(data.devices.map(d=>[d.slug,plain([d.title,d.slug,d.code,d.family].filter(Boolean).join(' '))])),profiles:new Map(data.profiles.map(p=>[p.id,plain([p.id,p.title,p.family].filter(Boolean).join(' '))])),equipment:new Map(data.equipment.map(e=>[e.id,plain([e.id,e.name,e.zone,...arr(e.capabilities)].filter(Boolean).join(' '))]))};
counts={routeFamilies:unique(data.profiles.map(p=>p.family)).sort((a,b)=>a.localeCompare(b)),routeStatuses:new Set(data.profiles.map(p=>p.evidence)),families:unique(data.devices.map(d=>txt(d.family))).sort((a,b)=>a.localeCompare(b)),zones:unique(data.equipment.map(e=>String(e.zone??''))).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})),statuses:new Set(data.devices.map(d=>d.status))};filters={};clearFilters('devices');clearFilters('profiles');clearFilters('equipment');
const fit=data.meta.toolFitUrl;if(fit&&safeURL(fit))document.querySelector(foundry?'#key > div':'.mast nav')?.insertAdjacentHTML('beforeend',link(fit,'Tool fit bench'));
const handoff=data.meta.processHandoffUrl;if(handoff&&safeURL(handoff))$('key').querySelector('div')?.insertAdjacentHTML('beforeend','<p class="links">'+link(handoff,'Test cross-station handoffs →')+'</p>');
const updated=txt(data.meta.updated);$('edition').textContent=[txt(data.meta.revision)?'Edition '+txt(data.meta.revision):'',updated?updated.slice(0,10):''].filter(Boolean).join('  /  ');
$('metrics').innerHTML=[[data.devices.length,'Catalog records'],[data.profiles.length,'Process profiles'],[data.equipment.length,'Registered instruments']].map(([v,k])=>'<div class="metric"><strong>'+v.toLocaleString()+'</strong><span>'+esc(k)+'</span></div>').join('');
const mapped=data.devices.filter(d=>onlyProfiles(d).length).length,named=data.profiles.reduce((s,p)=>s+arr(p.variants).length,0),linked=Array.from(cross.keys()).filter(k=>equipMap.has(k)).length;const readout=$('coverage-readout');readout.innerHTML='<p><strong>'+mapped+' of '+data.devices.length+' device records</strong> have a linked process profile. '+named+' named branches across the atlas; '+linked+' of '+data.equipment.length+' instruments are referenced by a handoff. Counts describe mapped evidence, not devices fabricated.</p>'+((data.meta.counts?.queued||data.devices.some(d=>d.status==='queued'))?'<button type="button" class="text-btn" id="show-queue">View not-yet-mapped devices →</button>':'');$('coverage-bar').style.width=(data.devices.length?100*mapped/data.devices.length:0)+'%';$('show-queue')?.addEventListener('click',()=>{mode='devices';clearFilters(mode);modeState().e='queued';page=0;focusId='';profileId='';variantId='';render();writeHistory();$('workbench').focus({preventScroll:true});$('workspace').scrollIntoView({block:'start'})});
$('key-dl').innerHTML=Object.keys(notes).map(k=>'<dt>'+esc(labels[k])+'</dt><dd>'+esc(notes[k])+'</dd>').join('');
if(txt(data.meta.overview)){const p=document.createElement('p');p.textContent=data.meta.overview;$('key').querySelector('div').prepend(p)}
if(location.protocol==='file:'){for(const a of document.querySelectorAll('a[href^="/"]'))a.href=site+a.getAttribute('href')}
$('workspace').hidden=false;bind();readHash();}
try{init()}catch(e){$('workspace').hidden=true;$('runtime-error').hidden=false;$('runtime-error').textContent='The atlas data could not be loaded. Use the foundry labs or equipment register links above.';console.error(e);}
})();
