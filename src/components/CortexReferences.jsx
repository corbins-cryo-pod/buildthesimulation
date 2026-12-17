import {useEffect, useRef, useState} from 'preact/hooks';
import '../styles/cortex-references.css';

const topics = [
  {key:'methods', title:'Methods & sources', path:'/cortex/methods/',
    description:'Read the equations, follow a worked example or check which assumptions apply to a population.'},
  {key:'finite-contact', title:'Finite disk benchmark', path:'/cortex/finite-contact/', interactive:true,
    description:'Run a separate single-cell test above a 50 µm disk and inspect the membrane response.'},
  {key:'fields', title:'Field gallery', path:'/cortex/fields/', interactive:true,
    description:'Compare voltage and field strength across four contact shapes and three sizes.'},
  {key:'validation', title:'Neuron validation', path:'/simulations/crystal-palace/validation/',
    description:'Compare a recorded sweep with a model trace or test an array, an axon or a design.'},
  {key:'evidence', title:'Numerical checks', path:'/cortex/validation/',
    description:'See which comparisons passed, which failed and where the evidence stops.'},
];
const topicAt = path => topics.find(t => t.path === path);

// Keep old deep links useful, including their normal modifier-click behavior.
function followReference(event) {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest?.('a[href]');
  if (!link || link.hasAttribute('download') || link.target && link.target !== '_self') return;
  if (link.hash && link.getAttribute('href') === location.hash &&
      topics.some(t => '#' + t.key === location.hash.split('/')[0])) {
    event.preventDefault();
    document.getElementById('references')?.scrollIntoView();
    return;
  }
  const url = new URL(link.href);
  if (url.origin !== location.origin || url.search) return;
  const topic = topicAt(url.pathname);
  if (!topic) return;
  event.preventDefault();
  const hash = '#' + topic.key + (url.hash ? '/' + url.hash.slice(1) : '');
  if (hash === location.hash) document.getElementById('references')?.scrollIntoView();
  else location.hash = hash;
}

function Unavailable({topic}) {
  return <p role="alert">Couldn’t load this section. <a href={topic.path} target="_blank" rel="noopener">Open {topic.title} in a new tab ↗</a></p>;
}

// Read the site's own static article, so tables, citations and solver reports
// have a single source of truth. Show one section at a time with a visible index.
function Chapters({topic, chapter}) {
  const [sections, setSections] = useState(null);
  const reader = useRef(null);
  useEffect(() => {
    const request = new AbortController();
    async function read() {
      const response = await fetch(topic.path, {signal:request.signal, mode:'same-origin'});
      if (!response.ok) throw Error(response.statusText);
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      const article = doc.querySelector('main article');
      const parts = [];
      for (const node of article.children) {
        if (node.matches('h1,h2')) {
          const id = node.id || node.textContent.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
          parts.push({id, title:node.textContent, nodes:[]});
        } else if (parts.length && !node.matches('script,style')) {
          for (const a of node.querySelectorAll('a[href]')) {
            if (a.getAttribute('href') === '/cortex/') a.href = '#cortex';
            else if (!topicAt(a.pathname) && !a.hasAttribute('download')) {
              a.target = '_blank';
              a.rel = 'noopener';
            }
          }
          parts.at(-1).nodes.push(node);
        }
      }
      if (!parts.length) throw Error('Article unavailable');
      setSections(parts);
    }
    read().catch(() => { if (!request.signal.aborted) setSections([]); });
    return () => request.abort();
  }, [topic]);

  const current = sections?.find(part => part.id === chapter) ||
    (chapter && sections?.find(part => part.nodes.some(n => n.querySelector('#' + CSS.escape(chapter))))) ||
    sections?.[0];
  useEffect(() => {
    if (!current) return;
    reader.current.replaceChildren(...current.nodes);
    if (chapter && current.id !== chapter) reader.current.querySelector('#' + CSS.escape(chapter))?.scrollIntoView();
  }, [current, chapter]);

  if (!sections) return <p role="status">Loading {topic.title}…</p>;
  if (!current) return <Unavailable topic={topic} />;
  return <div class="cx-ref-book">
    <nav aria-label={topic.title + ' chapters'}>
      {sections.map(s => <a key={s.id} href={'#' + topic.key + '/' + s.id} aria-current={current === s ? 'location' : undefined}>{s.title}</a>)}
    </nav>
    <label>Chapter
      <select value={current.id} onChange={e => { location.hash = topic.key + '/' + e.currentTarget.value; }}>
        {sections.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
      </select>
    </label>
    <article>
      <h3>{current.title}</h3>
      <div ref={reader} />
    </article>
  </div>;
}

// The benchmark owns the same disk-* IDs as the main finite solver. Isolate
// its controls and gallery workers while keeping each tool live on tab changes.
function FieldTool({topic}) {
  const [state, setState] = useState('loading');
  function ready(event) {
    const doc = event.currentTarget.contentDocument;
    const article = doc?.querySelector('main article');
    if (!article) return setState('failed');
    const style = doc.createElement('style');
    style.textContent = `
      html body main.wrap {padding:0!important;max-width:none!important;border:0!important}
      main.wrap > :is(header,footer,astro-island),main.wrap article > :is(a:first-child,h1,.intro,.lead),
      astro-dev-toolbar {display:none!important}
      main.wrap article:is(.gallery,.field-handoff){padding:14px!important;margin:0 auto!important;font-size:16px;overflow-wrap:anywhere}
      main.wrap article:is(.gallery,.field-handoff) p {text-align:left;margin:.6rem 0}
      main.wrap article:is(.gallery,.field-handoff) h2 {font-size:24px!important}
      main.wrap article :is(input,select,label){min-width:0;max-width:100%}
      @media (max-width:520px){main.wrap article .benchmark,main.wrap article .controls{padding:10px}}
    `;
    doc.head.append(style);
    for (const link of article.querySelectorAll('a[href]:not([download])')) {
      if (!topicAt(link.pathname)) {
        link.target = '_blank';
        link.rel = 'noopener';
      }
    }
    doc.addEventListener('click', followReference);
    setState('ready');
  }
  if (state === 'failed') return <Unavailable topic={topic} />;
  return <>
    {state === 'loading' && <p role="status">Loading {topic.title}…</p>}
    <iframe title={topic.title} src={topic.path} onLoad={ready} style={{visibility:state === 'ready' ? 'visible' : 'hidden'}} />
  </>;
}

function Validation({topic, active}) {
  const host = useRef(null);
  const bench = useRef(null);
  const [state, setState] = useState('loading');
  useEffect(() => {
    let disposed = false;
    import('../lib/crystal-palace/validation/workstation.js').then(({createValidation}) => {
      if (disposed) return;
      bench.current = createValidation({
        host:host.current, standalone:true, openAtrium:url => window.open(url, '_blank', 'noopener'),
      });
      if (!host.current.closest('[hidden]')) bench.current.open();
      setState('ready');
    }).catch(() => { if (!disposed) setState('failed'); });
    return () => { disposed = true; bench.current?.dispose(); };
  }, []);
  useEffect(() => { if (active) bench.current?.open(); else bench.current?.close(); }, [active]);
  if (state === 'failed') return <Unavailable topic={topic} />;
  return <>
    {state === 'loading' && <p role="status">Loading Neuron validation…</p>}
    <div ref={host} />
  </>;
}

export default function CortexReferences() {
  const [hash, setHash] = useState('');
  const [visited, setVisited] = useState([]);
  const root = useRef(null);
  const [key, chapter] = hash.split('/');
  const selected = topics.find(t => t.key === key);
  useEffect(() => {
    function readHash() {
      const next = location.hash.slice(1);
      const topic = topics.find(t => t.key === next.split('/')[0]);
      setHash(next);
      if (topic) {
        setVisited(prev => prev.includes(topic) ? prev : [...prev, topic]);
        requestAnimationFrame(() => {
          if (!root.current || location.hash.slice(1) !== next) return;
          if (!root.current.contains(document.activeElement)) root.current.focus({preventScroll:true});
          root.current.scrollIntoView({block:'start'});
        });
      }
    }
    readHash();
    window.addEventListener('hashchange', readHash);
    document.addEventListener('click', followReference);
    return () => {
      window.removeEventListener('hashchange', readHash);
      document.removeEventListener('click', followReference);
    };
  }, []);
  return <section class="cx-ref" ref={root} id="references" tabIndex={-1} aria-labelledby="cx-ref-title">
    <div class="cx-ref-heading">
      <h2 id="cx-ref-title">Methods &amp; validation</h2>
      <a href="#cortex">↑ Back to experiment</a>
    </div>
    <nav class="cx-ref-tabs" aria-label="Methods and validation">
      {topics.map(t => <a key={t.key} href={'#' + t.key} aria-current={selected === t ? 'page' : undefined}>
        {t.title}
        {!selected && <span>{t.description}</span>}
      </a>)}
    </nav>
    {selected && <div class="cx-ref-summary">
      <span>{selected.description}</span>
      <a target="_blank" rel="noopener" href={selected.path + (chapter && selected.key === 'methods' ? '#' + chapter : '')}>Open separately ↗</a>
      <a href="#references">Close ×</a>
    </div>}
    {visited.map(t => <div class="cx-ref-view" key={t.key} hidden={t !== selected}>
      {t.interactive ? <FieldTool topic={t} /> :
        t.key === 'validation' ? <Validation topic={t} active={t === selected} /> :
          <Chapters topic={t} chapter={t === selected ? chapter : undefined} />}
    </div>)}
    <div class="cx-ref-related">
      <span>For twelve cells beside a finite-contact shank</span>
      <a href="/cortex/interface/" target="_blank" rel="noopener">Neural Interface Laboratory ↗</a>
      <a href="/cortex/interface/methods/" target="_blank" rel="noopener">Interface methods ↗</a>
    </div>
  </section>;
}
