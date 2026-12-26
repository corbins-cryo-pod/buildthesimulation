import {frames, studies, localRoute} from './sections.js';

// Standalone research editions contain their own global variables, timers,
// controls and IDs. Give each a private document, one scroll surface and a
// shared experiment log. The research ZIPs remain byte-identical.
const editions = new Map();
const text = node => node?.textContent?.replace(/\s+/g,' ').trim() || '';
const records = {
  'two-wells':[['Routing','#design'],['Seed','#seed'],['Growth day','#day'],['Identity','#reading strong'],['Test','#score strong']],
  drg:[['Strategy','#mode'],['Seed','#seed'],['Growth day','#day'],['Result','#state b']],
  selector:[['Seed','#seed'],['Pair under test','#probe'],['Stage','[data-step].on'],['Decision','#result']],
  gate:[['Gate','#mode'],['Frame','#frame'],['Outcome','#story b']]
};
function studySettings(doc) {
  // Keep the live experiment separate from the filters on its cohort tables.
  const experiment=doc.querySelector('#run, #live') || doc.querySelector('main');
  const settings={};
  for(const field of experiment.querySelectorAll('select,input[type=number],input[type=range],input[type=checkbox]')){
    // The parameter sliders use p_name or pname. Gate labels put the
    // parameter name on the companion output instead of the input.
    const key=field.type==='range'
      ? field.id.replace(/^p_?/,'') || field.closest('label')?.querySelector('output')?.id.slice(1)
      : field.id;
    if(!key)continue;
    settings[key]=field.type==='checkbox' ? field.checked :
      ['number','range'].includes(field.type) ? field.valueAsNumber : field.value;
  }
  const command=text(experiment.querySelector('[data-cmd].on,[data-c].on'));
  const stage=text(experiment.querySelector('[data-step].on'));
  const trial=text(experiment.querySelector('#diagram text')).match(/^Trial (\d+)/);
  if(command)settings.command=command;
  if(stage)settings.stage=stage;
  if(trial)settings.trial=Number(trial[1]);
  return settings;
}
function report(key, doc) {
  if (!records[key]) return;
  const settings=studySettings(doc);
  const metrics=[];
  for(const [label,selector] of records[key]){
    const el=doc.querySelector(selector);
    const value=el?.selectedOptions ? text(el.selectedOptions[0]) : el?.value || text(el);
    if(value) metrics.push({label,value});
  }
  if(settings.trial)metrics.push({label:'Trial',value:String(settings.trial)});
  if(settings.command)metrics.push({label:'Command',value:settings.command});
  const note = key==='gate' ? 'Geometric trial only. Overlap and passage are simulated.' :
    'Synthetic example. These identities are local to this experiment.';
  window.dispatchEvent(new CustomEvent('biohybrid:result',{detail:{id:key,title:studies[key].title,metrics,settings,note}}));
}

function connect(key, frame, panel) {
  const doc=frame.contentDocument;
  if(key==='assay-methods' && doc?.querySelector('body > h1')){
    const content=doc.createElement('main');
    content.className='bi-component-notes';
    content.append(...doc.body.childNodes);
    doc.body.append(content);
  }
  if(!doc?.querySelector('main')) throw Error('Study unavailable. Open the separate edition or retry.');
  const style=doc.createElement('style');
  style.textContent=`
    @font-face{font-family:BIHead;src:url("/fonts/twentieth-century/Twentieth-Century-Bold.ttf")}
    @font-face{font-family:BIBody;src:url("/fonts/tex-gyre-schola/texgyreschola-regular.otf")}
    html{--paper:#f5f1e6;color-scheme:light;overflow:hidden}
    body {margin:0;display:flow-root;min-height:0}
    body:has(.bi-component-notes){padding:0;margin:0 auto;max-width:1080px;overflow-wrap:anywhere}
    body:has(.bi-component-notes) :is(table,pre){display:block;overflow:auto;max-width:100%;box-sizing:border-box}
    input[type=range]{margin-inline:0;max-width:100%}
    .mast:not(:has(h1)),.masthead,body>.top,main.wrap>.hero,main.wrap>.foot {display:none!important}
    body>main:not(.wrap),.inner {max-width:none;margin:0;padding:8px 0 10px}
    main.wrap {padding:0;max-width:none;min-height:0;border:0}
    .hero,body>header{padding-block:12px}
    main h1,body>header h1 {font:400 clamp(27px,3.25vw,48px)/1.1 BIHead, sans-serif;letter-spacing:-.02em}
    main:not(.wrap) :is(h2,h3),body>header :is(h2,h3) {font-family:BIHead,sans-serif;font-weight:400}
    main:not(.wrap) :is(button,select,label,summary,th,.eyebrow) {font-family:BIHead,sans-serif;font-weight:400;letter-spacing:.005em}
    body:not(:has(.wrap)) {font-family:BIBody,Georgia,serif}
    main:not(.wrap) :is(button,select,input,summary):focus-visible{outline:3px solid #138f80;outline-offset:2px}
    html[data-theme=dark] body:not(:has(.wrap)){--paper:#262523;--ink:#eee5d5;--mut:#cdc2b1;--muted:#d2c5af;--line:#786f60;--ed:#363430;--pale:#35322f;--teal:#8ad6c1;--rust:#ffb581;--blue:#95c9ee;--green:#8ad6c1;--red:#ffb581;color-scheme:dark}
    html[data-theme=dark] main:not(.wrap) :is(svg,.plate,.diagram,.graphic,.drawing,canvas){--paper:#f5f1e6;--ink:#202e32;--muted:#55625e;--teal:#0e6966;--rust:#a44327;--line:#b8b9aa;--ed:#edeadc;background:#f5f1e6;color:#202e32}
    html[data-theme=dark] main:not(.wrap) :is(input,select,button:not(.on,.solid,[aria-pressed=true])){background:#32302d;color:#eee5d5;border-color:#978d7f}
    html[data-theme=dark] main:not(.wrap) :is(.on,button.solid,button[aria-pressed=true]){background:#eee5d5;color:#262523}
    html[data-theme=dark] main:not(.wrap) :is(td,th){background:#262523;color:#eee5d5}
    html[data-theme=dark] body:not(:has(.wrap)){background:#262523;color:#eee5d5}
    html[data-theme=dark] main:not(.wrap) :is(.explain,#score,#score.warn,#state,#story,.box,pre,.notice,.metrics,.metric){background:#363430;color:var(--ink)}
    html[data-theme=dark] main:not(.wrap) :is(.small,.tag .small,.cap,.mini){color:var(--muted)}
    html[data-theme=dark] main:not(.wrap) :is(.tag,header [style*="color:"],#state b[style]){color:var(--rust)!important}
    html[data-theme=dark] main:not(.wrap) :is(output,#score strong,#story b){color:var(--teal)}
    html[data-theme=dark] main:not(.wrap) :is(#guide,#view,#chart,#plate){background:#f5f1e6;color:#202e32}
    html[data-theme=dark] main:not(.wrap) :is(.sel td,td.sel){background:#443d32}
    html[data-theme=dark] main:not(.wrap) :is(.box,.explain) a{color:inherit}
    @media(max-width:700px){main:not(.wrap){padding:5px 0}body{font-size:16px}}
  `;
  doc.head.append(style);
  if(key==='gate')style.textContent+='main .eyebrow{text-transform:none}';
  const wide=key==='drg'?doc.getElementById('view'):key==='selector'?doc.getElementById('guide'):null;
  let hint;
  if(wide){
    hint=doc.createElement('p');
    hint.className='small';
    hint.textContent='Scroll sideways to see both wells.';
    wide.after(hint);
    wide.tabIndex=0;
  }
  function syncTheme(){
    doc.documentElement.dataset.theme=document.documentElement.dataset.theme||'light';
  }
  syncTheme();
  new MutationObserver(syncTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  function resize() {
    if(panel.hidden || !frame.offsetWidth)return;
    if(hint)hint.hidden=wide.scrollWidth<=wide.clientWidth+1;
    const height=Math.ceil(doc.body.getBoundingClientRect().height)+2;
    if(height>30&&Math.abs(frame.offsetHeight-height)>1)frame.style.height=height+'px';
  }
  const observer=new ResizeObserver(resize);
  observer.observe(doc.body);
  observer.observe(panel);
  resize();
  function scroll(anchor){
    const target=doc.getElementById(anchor);
    if(!target||panel.hidden)return;
    const top=frame.getBoundingClientRect().top+target.getBoundingClientRect().top;
    const margin=document.querySelector('.bi-primary').offsetHeight+15;
    window.scrollBy({top:top-margin,behavior:'instant'});
  }
  doc.addEventListener('click',e=>{
    const link=e.target.closest('a[href]');
    if(!link || e.defaultPrevented || link.target || link.hasAttribute('download'))return;
    const href=link.getAttribute('href');
    if(href.startsWith('#')){ e.preventDefault();scroll(href.slice(1));return; }
    const dest=new URL(link.href);
    if(!['http:','https:'].includes(dest.protocol))return;
    const route=dest.origin===location.origin&&!dest.search&&localRoute(dest.pathname,dest.hash);
    if(route) {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent('biohybrid:navigate',{detail:route}));
      return;
    }
    link.target='_blank';link.rel='noopener noreferrer';
  });
  const b=panel.querySelector('[data-example]');
  if(b) b.onclick=()=>{
    doc.querySelector('[data-tab="run"],[data-tab="live"]')?.click();
    doc.querySelector(studies[key].selector)?.click();
    frame.scrollIntoView({block:'start'});
  };
  if(records[key]){
    let timer;
    const update=()=>{clearTimeout(timer);timer=setTimeout(()=>report(key,doc),200);};
    for(const name of ['click','input','change'])doc.addEventListener(name,update);
    const focus=doc.querySelector('#clock,#story,#result');
    if(focus)new MutationObserver(update).observe(focus,{childList:true,characterData:true,subtree:true});
    report(key,doc);
  }
  return {resize,scroll};
}

export async function openStudy(key, panel, anchor) {
  if(!editions.has(key)){
    const frame=document.createElement('iframe');
    const [title,src]=frames[key];
    frame.title=title;
    frame.className='bi-edition';
    frame.src=src;
    const pending = new Promise((resolve,reject)=>{
      frame.addEventListener('load',()=>{
        try {resolve(connect(key,frame,panel));}
        catch(error){editions.delete(key);reject(error);}
      },{once:true});
    });
    editions.set(key,pending);
    panel.querySelector('[data-frame-container]').replaceChildren(frame);
  }
  const view=await editions.get(key);
  if(!panel.hidden) {
    view.resize();
    if(anchor) view.scroll(anchor);
  }
}
