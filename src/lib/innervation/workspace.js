import { h, render } from 'preact';
import { destination, groupFor, localRoute, documents, frames, root } from './sections.js';

const lab = document.getElementById('bi-lab');
const get = selector => lab.querySelector(selector);
const all = selector => lab.querySelectorAll(selector);
const loaders = {
  growth: () => import('./main.js'),
  bridge: () => import('../../components/BiohybridLaboratory.jsx'),
  axon: () => import('../../components/AxonInterfaceLaboratory.jsx'),
  modalities: () => import('../../components/AxonStage2Laboratory.jsx'),
  merkel: () => import('../../components/MerkelExplorer.jsx'),
  trials: () => import('../../components/innervation/PairedTrials.jsx'),
  archive: () => import('../../components/innervation/ResearchArchive.jsx'),
  notebook: () => import('../../components/innervation/RunLog.jsx'),
  reference: () => import('./reader.js')
};
const mounted = new Map();
const results = new Map();
const sections = new Map([...all('[data-panel]')].map(panel=>[panel.dataset.panel,panel]));
const status = get('#bi-status');
const guide = get('#bi-guide');
const subnav = get('[data-nav=axon]');
const nav = get('.bi-primary');
let current = '', lastExperiment = 'growth', request = 0, route = '';
let pendingTrial = null;
let coldBridgeAnchor = '';
const resultAnchors={
  'axon-causal-audit':'the causal audit', 'axon-selectivity':'the channel matrix and traces',
  'axon-yield':'the yield estimates', 'axon-replay':'the replay'
};
const axonPrompt=get('#bi-calculate');
function focusTarget(element){
  if(!element)return;
  if(!element.hasAttribute('tabindex')&&!element.matches('a,button,select,input,textarea'))element.tabIndex=-1;
  element.focus({preventScroll:true});
}
axonPrompt.querySelector('a').onclick=e=>{
  e.preventDefault();
  const run=sections.get('axon').querySelector('.ax-run-controls .ax-primary');
  reveal(run);focusTarget(run);
};
const twoFrames = fn=>requestAnimationFrame(()=>requestAnimationFrame(fn));
for(const type of ['pointerdown','wheel','keydown','touchstart'])
  window.addEventListener(type,()=>{coldBridgeAnchor='';},{passive:true});
const fragment = () => location.hash.slice(1) || 'growth';

function mount(key, active=true) {
  const Component = mounted.get(key);
  if (!Component) return;
  render(h(Component, {
    integrated:true, active, route:key==='archive' ? route : key,
    numericalStage2Complete:lab.dataset.qualified==='true',
    ...(key==='notebook' ? {results:Array.from(results.values()).reverse()} : {})
  }), get('[data-mount='+key+']'));
}
window.addEventListener('biohybrid:result', e => {
  const d=e.detail;
  if (!d || !sections.has(d.id) || !Array.isArray(d.metrics)) return;
  if(d.id==='bridge' && coldBridgeAnchor) {
    const target=coldBridgeAnchor;
    twoFrames(()=>{
      if(coldBridgeAnchor===target && fragment()===target && current==='bridge')
        reveal(document.getElementById(target));
      coldBridgeAnchor='';
    });
  }
  if(d.id==='axon' && !axonPrompt.hidden){
    const target=fragment();
    axonPrompt.hidden=true;
    twoFrames(()=>{
      if(current!=='axon'||target!==fragment()||!Object.hasOwn(resultAnchors,target))return;
      const anchor=document.getElementById(target);
      reveal(anchor);focusTarget(anchor);
    });
  }
  const raw=JSON.stringify(d);
  if (results.get(d.id)?.signature===raw) return;
  results.delete(d.id);
  results.set(d.id,{...d,signature:raw,recorded:new Date().toISOString()});
  get('#bi-count').value=results.size ? '('+results.size+')' : '';
  if(current==='notebook') mount('notebook');
});

// The coupled model has a sealed source manifest. Read its published panel
// without changing the calculator or its numerical verification status.
function observeModalities() {
  const panel=sections.get('modalities');
  let timer;
  function snapshot(){
    const metrics=[...panel.querySelectorAll('.s2-metrics>div')].map(node=>({
      label:node.querySelector('small')?.textContent,value:node.querySelector('b')?.textContent
    }));
    if(!metrics.length)return;
    const selector=panel.querySelector('select[aria-label="Result amplitude"]');
    const units=selector?.closest('label')?.firstChild?.textContent?.split('/').pop()?.trim();
    const point=selector?.selectedOptions[0]?.textContent;
    const amplitude=point ? [point,units].filter(Boolean).join(' ') : 'amplitude sweep';
    const context=panel.querySelector('.s2-result-context')?.textContent;
    window.dispatchEvent(new CustomEvent('biohybrid:result',{detail:{
      id:'modalities',title:'Stimulation modes · '+amplitude,metrics,
      note:context+' · '+(lab.dataset.qualified==='true'?'Numerical gates passed.':'Development checkpoint. Release gates remain open.')
    }}));
  }
  new MutationObserver(()=>{ clearTimeout(timer);timer=setTimeout(snapshot,100); })
    .observe(panel,{childList:true,subtree:true,characterData:true});
  panel.addEventListener('change',()=>setTimeout(snapshot,50));
}
observeModalities();

function show(key, id) {
  const group=groupFor(id);
  if(current && current!==key) {
    if(['bridge','axon','merkel'].includes(current)) mount(current,false);
    if(current==='modalities'){
      const play=get('.s2-lab .ax-replay-controls button');
      if(play?.textContent==='Pause replay') play.click();
    }
    const player=sections.get(current).querySelector('iframe')?.contentDocument?.getElementById('play');
    if(player?.textContent?.trim()==='Pause') player.click();
  }
  current=key;
  if (['growth','bridge','axon','modalities','merkel','two-wells','drg','selector','gate','atlas','assays'].includes(key))
    lastExperiment=key;
  for (const [name,element] of sections) element.hidden=key!==name;
  lab.dataset.area=group;
  for(const item of all('[data-group]')) {
    if(item.dataset.group===group) item.setAttribute('aria-current','page');
    else item.removeAttribute('aria-current');
  }
  for(const row of all('[data-nav]')) row.hidden=group!==row.dataset.nav || key==='archive';
  for(const item of all('[data-nav] a')) {
    if(item.hash==='#'+id) item.setAttribute('aria-current','location');
    else item.removeAttribute('aria-current');
  }
  for(const item of subnav.querySelectorAll('a[href="#axon-methods"],a[href="#axon-questions"]')) item.hidden=key==='modalities';
  for(const item of subnav.querySelectorAll('[data-coupled]'))item.hidden=key!=='modalities';
  window.dispatchEvent(new CustomEvent('biohybrid:section',{detail:key}));
}

function reveal(target) {
  if(!target)return;
  let ancestor=target.closest('details');
  while(ancestor) {ancestor.open=true;ancestor=ancestor.parentElement?.closest('details');}
  target.dispatchEvent(new Event('biohybrid:reveal'));
  target.scrollIntoView({block:'start'});
}

async function select(initial=false) {
  const ticket=++request;
  route=fragment();
  const [id,...parts]=route.split('/');
  const anchor=parts.join('/');
  const key=destination(id);
  const changed=current!==key;
  if(initial && key==='reference') {
    lastExperiment=id.startsWith('bridge-')?'bridge':id.startsWith('modality-')?'modalities':'axon';
  }
  axonPrompt.hidden=key!=='axon'||results.has('axon')||!Object.hasOwn(resultAnchors,id);
  if(!axonPrompt.hidden)axonPrompt.querySelector('span').textContent=resultAnchors[id];
  coldBridgeAnchor=key==='bridge' && id!==key && !results.has('bridge') ? id : '';
  if(key!=='growth')pendingTrial=null;
  show(key,id);
  status.hidden=true;
  // Do not move the reader when they are paging through files, visiting a
  // question, or changing a comparison within the same section.
  const offerTop=!initial && (changed||id===key||key==='reference'||(key==='archive'&&!anchor));
  const goTop=()=>window.scrollBy({top:get('.bi-heading').getBoundingClientRect().bottom,behavior:'instant'});
  if(offerTop)goTop();
  const pending=setTimeout(()=>{
    if(ticket===request){status.hidden=false;status.textContent='Opening experiment…';}
  },350);
  try {
    if (frames[key]) {
      const {openStudy}=await import('./study-frames.js');
      if (ticket!==request)return;
      await openStudy(key,sections.get(key),anchor);
    } else if (key==='reference') {
      const {read}=await loaders.reference();
      const article=await read(id);
      if(ticket!==request)return;
      get('#bi-text').replaceChildren(article);
      get('#bi-source').href=documents[id][1]+(anchor?'#'+anchor:'');
      get('#bi-reading').value=id;
      if(anchor)reveal(document.getElementById('ref-'+anchor));
    } else if(key==='growth') {
      const module=await loaders.growth();
      if(pendingTrial){
        const replay=await module.ready;
        if(ticket!==request)return;
        if(!replay)throw Error('Growth data could not be loaded. Reload to repeat the comparison.');
        replay(pendingTrial);
        pendingTrial=null;
      }
    } else if (loaders[key]) {
      if(!mounted.has(key)){
        const module=await loaders[key]();
        if(ticket!==request)return;
        mounted.set(key,module.default);
      }
      mount(key);
    }
    if(ticket!==request)return;
    status.hidden=true;
    status.textContent='';
    if(!axonPrompt.hidden)reveal(axonPrompt);
    else if (key!==id && !['reference','archive'].includes(key)) {
      const target=document.getElementById(id);
      if(target&&sections.get(key).contains(target))reveal(target);
    } else if (offerTop && !anchor && Math.abs(get('.bi-heading').getBoundingClientRect().bottom)>2) {
      goTop();
    }
    if(!initial && !(key==='archive' && anchor)) {
      const panel=sections.get(key);
      const preferred=document.getElementById(key==='reference' && anchor?'ref-'+anchor:id);
      if(!axonPrompt.hidden)focusTarget(axonPrompt);
      else if(preferred && panel.contains(preferred))focusTarget(preferred);
      else if(changed||key==='reference')focusTarget(panel.querySelector('h2, .bi-frame-tools')||panel);
    }
    if(key==='modalities' || key==='axon' || key==='bridge') window.dispatchEvent(new Event('resize'));
  } catch(error) {
    if (ticket!==request)return;
    status.hidden=false;
    status.textContent=error.message+' ';
    const retry=document.createElement('button');
    retry.textContent='Try again';retry.onclick=()=>select();
    status.append(retry);
  } finally {clearTimeout(pending);}
}

function navigate(next) {
  if(guide.open) guide.close();
  if(location.hash==='#'+next)select();
  else location.hash=next;
}
get('#bi-reading').onchange=e=>navigate(e.currentTarget.value);
get('[data-back]').onclick=()=>navigate(lastExperiment);
for(const b of all('[data-guide]'))b.onclick=()=>guide.showModal();
get('[data-top]').onclick=()=>window.scrollTo({top:0});
lab.addEventListener('click',e=>{
  const a=e.target.closest('a');
  if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target||a.hasAttribute('download'))return;
  const url=new URL(a.getAttribute('href')||'',location.href);
  if(url.origin!==location.origin)return;
  if(url.search && url.search!==location.search)return;
  const next=localRoute(url.pathname,url.hash);
  if(!next)return;
  // In-place links within simulations may use ids of nested details.
  if(url.pathname===root && url.hash && !url.hash.startsWith('#files/') && !url.hash.startsWith('#questions/') &&
    !url.hash.startsWith('#observations/') && !url.hash.includes('/') && destination(next)==='growth' &&
    current!=='growth' && sections.get(current)?.contains(document.getElementById(next))) {
    e.preventDefault();reveal(document.getElementById(next));return;
  }
  e.preventDefault();
  navigate(next);
});
window.addEventListener('hashchange',()=>select());
window.addEventListener('biohybrid:replay',e=>{
  pendingTrial=e.detail;
  const check=get('#ib-reproduced');
  check.hidden=true;
  check.dataset.check='pending';
  navigate('growth');
});
window.addEventListener('biohybrid:navigate',e=>navigate(e.detail));
new ResizeObserver(()=>lab.style.setProperty('--bi-sticky',nav.offsetHeight+'px')).observe(nav);
select(true);
