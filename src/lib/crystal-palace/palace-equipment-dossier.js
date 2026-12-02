import {
  PALACE_EQUIPMENT_SCHEMA, PALACE_EQUIPMENT_JSON, externalSourceUrl, isStationId, isZoneId,
  localMediaUrl, nonempty, notesPath, recordPath, revisedPath, sourcePath,
} from './palace-equipment-contract.js';

// Preserve the specific source class. A facility guide, brochure, or manual
// excerpt must not acquire the label of a full original operator manual.
const DOCUMENT_KINDS = Object.freeze({
  'acquisition-software-guide':'Acquisition software guide',
  'facility-data-guide':'Facility data guide',
  'facility-handbook-excerpt':'Facility handbook excerpt',
  'facility-operator-handbook':'Facility operator handbook',
  'facility-sop':'Facility procedure',
  'facility-user-guide':'Facility user guide',
  'facility-web-guide':'Facility web guide',
  'getting-started-guide':'Getting started guide',
  'manufacturer-accessory-catalog':'Manufacturer accessory catalog',
  'manufacturer-brochure':'Manufacturer brochure',
  'manufacturer-configuration-catalog':'Manufacturer configuration catalog',
  'manufacturer-datasheet':'Manufacturer datasheet',
  'manufacturer-guide-resource':'Manufacturer guide resource',
  'manufacturer-hardware-reference':'Manufacturer hardware reference',
  'manufacturer-technical-overview':'Manufacturer technical overview',
  'manufacturer-technical-reference':'Manufacturer technical reference',
  'module-user-guide':'Module user guide',
  'operator-manual':'Operator manual',
  'operator-manual-part':'Part of an operator manual',
  'research-methods-guide-excerpt':'Research methods excerpt',
  'service-manual':'Service manual',
  'web-manual':'Original web manual',
});

const instances = new WeakMap();
const normalize = s => s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().trim();
const list = items => Array.isArray(items) ? items : [];
const statusLabel = kind => kind === 'documentary' ? 'Documentary model · inspection only'
  : kind === 'virtual' ? 'Bounded virtual exercise' : 'Revised preview not confirmed for this record';

export function initPalaceEquipmentDossier(root) {
  if (instances.has(root)) return instances.get(root);
  const doc = root.ownerDocument, win = doc.defaultView;
  const gate = root.querySelector('[data-palace-equipment-picker]');
  const controls = root.querySelector('[data-palace-catalogue-controls]');
  const search = root.querySelector('[data-palace-equipment-search]');
  const select = root.querySelector('[data-palace-equipment-select]');
  const status = root.querySelector('[data-palace-catalogue-status]');
  const retry = root.querySelector('[data-palace-catalogue-retry]');
  const result = root.querySelector('[data-palace-equipment-result]');
  let byId = null, zones = null, active = '', loadingCatalogue = false, detailRequest = null;
  const cache = new Map();

  function el(tag,text,cls) {
    const n = doc.createElement(tag);
    if (nonempty(text)) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }
  function link(text,href,otherTab=false) {
    const a = el('a',text);
    a.href = href;
    if(otherTab) { a.target='_blank'; a.rel='noopener noreferrer'; }
    return a;
  }
  function button(text) {
    const b=el('button',text);
    b.type='button';
    return b;
  }
  function tidbits(li,parts) {
    for (const text of parts) if (nonempty(text)) li.append(el('p',text));
  }
  async function readJSON(name,signal) {
    const response = await win.fetch(PALACE_EQUIPMENT_JSON + name + '.json',{
      signal, credentials:'same-origin', redirect:'error', headers:{Accept:'application/json'},
    });
    if (!response.ok || !/^application\/json(?:\s*;|\s*$)/i.test(response.headers.get('Content-Type') ?? '')) throw new Error('Expected catalogue JSON');
    const json = await response.json();
    if (json?.schema !== PALACE_EQUIPMENT_SCHEMA) throw new Error('Unexpected catalogue version');
    return json;
  }
  function querySelection() {
    const station = new URL(win.location.href).searchParams.getAll('station');
    return station.length === 1 && isStationId(station[0]) ? station[0] : '';
  }
  function updateURL(id) {
    const url = new URL(win.location.href);
    if (id) url.searchParams.set('station',id); else url.searchParams.delete('station');
    if (url.href !== win.location.href) {
      try { win.history.replaceState(win.history.state,'',url); } catch { /* selection still works */ }
    }
  }
  function drawOptions() {
    const terms = normalize(search.value).split(/\s+/).filter(Boolean);
    const groups = new Map();
    const none=el('option','Choose an instrument…');
    none.value='';
    select.replaceChildren(none);
    let shown=0;
    for (const row of byId.values()) {
      const zone = row.id.slice(0,2);
      const matches = terms.every(term=>row.terms.includes(term));
      if (matches) shown++;
      if (!matches && row.id!==active) continue;
      if (!groups.has(zone)) {
        const group=el('optgroup');
        group.label=zones.get(zone);
        groups.set(zone,group);
        select.append(group);
      }
      const option=el('option',row.id+' · '+row.name);
      option.value=row.id;
      groups.get(zone).append(option);
    }
    select.value=active;
    select.disabled=shown===0 && !active;
    status.textContent=terms.length ? shown+' of '+byId.size+' instruments match.' : byId.size+' instruments in the Equipment Register.';
  }
  function appendReferences(documents,key,title) {
    const ul=el('ul');
    for (const item of list(documents)) {
      const href=externalSourceUrl(item?.url);
      if (!href || !nonempty(item.title)) continue;
      const li=el('li');
      li.append(link(item.title,href,true));
      const type=key==='document' ? (Object.hasOwn(DOCUMENT_KINDS,item.kind)?DOCUMENT_KINDS[item.kind]:'Related document') : null;
      tidbits(li,[[type,item.publisher,item.edition].filter(nonempty).join(' · '),item.scope,item.credit,item.rights]);
      ul.append(li);
    }
    return ul.childElementCount ? disclosure(title,ul) : null;
  }
  function disclosure(title,content) {
    const group=el('details','','palace-file-group');
    group.append(el('summary',title),content);
    return group;
  }
  function renderApprovedMedia(id,items) {
    const media=el('div');
    for (const item of list(items)) {
      const href=localMediaUrl(id,item?.kind,item?.assetUrl);
      const source=externalSourceUrl(item?.sourceUrl);
      const license=externalSourceUrl(item?.licenseUrl);
      if (!href || !source || (item.licenseUrl && !license)
        || ![item.title,item.author,item.credit,item.rights,item.scope].every(nonempty)) continue;
      const panel=el('div','','palace-file-group');
      panel.append(el('h4',item.title));
      if (item.kind === 'photo') {
        const figure=el('figure');
        const picture=disclosure('View credited photograph',figure);
        picture.addEventListener('toggle',()=>{
          if (!picture.open || figure.firstChild) return;
          const img=el('img');
          img.alt=item.title;
          img.loading='lazy';
          img.decoding='async';
          img.addEventListener('error',()=>img.replaceWith(el('p','The local photograph did not load. Use the original source link.')),{once:true});
          figure.append(img,el('figcaption',item.credit));
          img.src=href;
        });
        panel.append(picture);
      }
      const nav=el('div','','palace-file-links');
      if (item.kind === 'pdf') nav.append(link('Open local reading edition (PDF)',href,true));
      nav.append(link('Original source',source,true));
      if (license) nav.append(link('License or reuse terms',license,true));
      panel.append(nav);
      tidbits(panel,[item.credit,item.author!==item.credit && !item.credit.includes(item.author) ? 'Author: '+item.author : '',item.scope,item.rights]);
      media.append(panel);
    }
    return media.childElementCount ? disclosure('Credited local photographs and reading editions',media) : null;
  }
  function renderProject(id,items) {
    const ul=el('ul');
    for (const item of list(items)) {
      const href = item?.kind === 'revised-project-exhibit' ? revisedPath(id)
        : item?.kind === 'first-party-project-notes' ? notesPath(id) : null;
      if(!href || item.href!==href || !nonempty(item.title)) continue;
      const li=el('li');
      li.append(link(item.title,href));
      tidbits(li,[[item.label,item.publisher].filter(nonempty).join(' · '),item.scope,item.provenanceNote]);
      ul.append(li);
    }
    if (!ul.childElementCount) return null;
    const content=el('div');
    content.append(el('p','First-party exhibits and design notes. These are not manufacturer manuals or equipment photographs.'),ul);
    return disclosure('Project provenance',content);
  }
  function fill(body,nav,data,id) {
    const kind=data.kind==='documentary' || data.kind==='virtual' ? data.kind : null;
    const href=data.revised===true ? revisedPath(id) : null;
    const source=href && kind ? sourcePath(id,data.entry) : null;
    if (href) nav.append(link('Revised equipment page',href));
    if (source) nav.append(link(kind==='documentary'?'Open documentary model':'Open revised virtual exercise',source,true));
    const mlaLoading = kind === 'virtual' && id === '02-03' && data.entry === 'index.html' && !!source;
    if (mlaLoading) nav.append(link('Run the MLA 150 loading exercise','/simulations/crystal-palace/equipment/mla-150/v1/'));

    body.replaceChildren(el('p',statusLabel(kind),'palace-file-scope'));
    tidbits(body,[data.scope]);
    if (kind) body.append(el('p',kind==='documentary'
      ? 'This preview documents the model. It does not operate the instrument.'
      : 'This preview covers the stated task. It is not full instrument operation inside this room.'));
    if (mlaLoading) body.append(el('p','The MLA 150 loading exercise is a separate on-screen activity, not an immersive room control.'));

    const photos=appendReferences(data.photos,'photo','Photograph and image sources');
    const docs=appendReferences(data.handbooks,'document','Handbooks and technical documents');
    if (photos || docs) {
      body.append(el('h4','Original reference links'));
      if (photos) body.append(photos);
      if (docs) body.append(docs);
    } else body.append(el('p','No reviewed photo or document links are listed here. See the register sheet for existing citations.'));
    for (const optional of [renderApprovedMedia(id,data.media),renderProject(id,data.project)]) if(optional) body.append(optional);
  }
  function cancelDetail() {
    detailRequest?.abort();
    detailRequest=null;
  }
  function choose(id,{writeURL=true,focus=false}={}) {
    if (!byId?.has(id)) id='';
    cancelDetail();
    active=id;
    if(writeURL) updateURL(id);
    if(byId) drawOptions();
    result.replaceChildren();
    result.hidden=!id;
    if(!id){delete result.dataset.palaceEquipmentStation;if(focus)select.focus();return;}
    result.dataset.palaceEquipmentStation=id;
    const row=byId.get(id);
    const article=el('article','','palace-file-details');
    const head=el('header','','palace-file-head');
    const h=el('h3',id+' · '+row.name);
    h.id='palace-equipment-record-heading';
    article.setAttribute('aria-labelledby',h.id);
    const close=button('Close instrument file');
    close.addEventListener('click',()=>choose('',{focus:true}));
    head.append(h,close);
    const model=el('p',row.model);
    model.className='palace-file-scope';
    model.hidden=!row.model;
    const nav=el('div','','palace-file-links');
    nav.append(link('Register sheet',recordPath(id)));
    const body=el('div');
    body.dataset.palaceEquipmentDetail='';
    article.append(head,model,nav,body);
    result.append(article);
    const cached=cache.get(id);
    if (cached){fill(body,nav,cached,id);return;}
    const wait=el('p','Loading this instrument file…','palace-file-status');
    wait.setAttribute('role','status');
    body.append(wait);
    const request=new win.AbortController();
    detailRequest=request;
    readJSON(id,request.signal).then(data=>{
      if (data.id !== id || typeof data.revised !== 'boolean') throw new Error('Incorrect instrument file');
      if (request!==detailRequest || active!==id) return;
      detailRequest=null;
      cache.set(id,data);
      fill(body,nav,data,id);
    }).catch(()=>{
      if (request!==detailRequest || active!==id) return;
      detailRequest=null;
      wait.textContent='This instrument file could not load. The register sheet is still available.';
      const again=button('Retry instrument file');
      again.addEventListener('click',()=>choose(id,{writeURL:false}));
      body.append(again);
    });
  }
  function loadCatalogue() {
    if (loadingCatalogue || byId || !gate.open) return;
    loadingCatalogue=true;
    retry.hidden=true;
    status.textContent='Loading the equipment index…';
    readJSON('_catalog').then(data=>{
      const namedZones=new Map(list(data.zones).filter(z=>isZoneId(z?.id)&&nonempty(z.name)).map(z=>[z.id,z.name]));
      const rows=new Map();
      for(const row of list(data.stations)){
        if(!isStationId(row?.id)||!nonempty(row.name)||!namedZones.has(row.id.slice(0,2))||rows.has(row.id)) continue;
        const model=typeof row.model==='string' ? row.model : '';
        rows.set(row.id,{...row,model,terms:normalize([row.id,row.name,model,namedZones.get(row.id.slice(0,2))].join(' '))});
      }
      if(!rows.size) throw new Error('No validated equipment rows');
      loadingCatalogue=false;
      byId=rows;
      zones=namedZones;
      controls.hidden=false;
      choose(querySelection(),{writeURL:false});
    }).catch(()=>{
      loadingCatalogue=false;
      status.textContent='The equipment index did not load. Retry or open the Equipment Register.';
      retry.hidden=false;
    });
  }
  retry.addEventListener('click',loadCatalogue);
  search.addEventListener('input',drawOptions);
  select.addEventListener('change',()=>choose(select.value));
  result.addEventListener('keydown',event=>{
    if(event.key==='Escape' && !event.defaultPrevented && active){
      event.preventDefault();
      choose('',{focus:true});
    }
  });
  win.addEventListener('popstate',()=>{
    if (byId) choose(querySelection(),{writeURL:false});
  });
  gate.addEventListener('toggle',loadCatalogue);
  instances.set(root,true);
  loadCatalogue();
  return true;
}
