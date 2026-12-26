import {useEffect, useMemo, useRef, useState} from 'preact/hooks';
import {archiveRoot, catalogue, complete, csvRows, member, preview, save, sizeLabel} from '../../lib/innervation/archive.js';
import '../../styles/innervation-archive.css';

const fileLink = file => '#files/' + encodeURIComponent(file);
const pageSize = 14;
const kinds = {
  questions: ['Investigations.csv', 'question', 'group', 'Question'],
  observations: ['Evidence.csv', 'dataset', 'author', 'Observation'],
  files: ['Manifest.csv', 'file', 'folder', 'File']
};
const format = n => n.toLocaleString('en-US');
const failure = e => (e?.name === 'AbortError' ? '' : e.message || 'Download interrupted. Try again.');

async function loadTable(file, signal) {
  const response = await fetch(archiveRoot + file, {signal});
  if (!response.ok) throw Error('The study register is unavailable. Try again.');
  const [names,...rows] = csvRows(await response.text());
  return rows.map(v => Object.fromEntries(names.map((name,i) => [name, v[i]])));
}

function ZipDownload({manifest}) {
  const [state, set] = useState('ready');
  const [size, report] = useState(0);
  const job = useRef();
  useEffect(() => () => job.current?.abort(), []);
  async function getZip() {
    set('busy');
    report(0);
    const run = job.current = new AbortController();
    try {
      const blob = await complete(manifest, run.signal, report);
      run.signal.throwIfAborted();
      save(blob, manifest.filename);
      set('done');
    } catch (e) { set(failure(e) || 'ready'); }
  }
  return <div class="ar-zip">
    {state === 'busy' ? <>
      <progress aria-label="Research ZIP download" value={size} max={manifest.bytes}/>
      <span role="status">{Math.round(100*size/manifest.bytes)}% verified</span>
      <button onClick={() => job.current?.abort()}>Cancel</button>
    </> : <>
      <button class="ar-primary" disabled={!manifest} onClick={getZip}>Download full study · {manifest ? sizeLabel(manifest.bytes) : 'ZIP'}</button>
      {state === 'done' && <span role="status">All parts verified. Download started.</span>}
      {state !== 'ready' && state !== 'done' && <span role="alert">{state}</span>}
    </>}
  </div>;
}

function FileViewer({manifest, entry, detail}) {
  const [result,set] = useState({});
  const [attempt,retry] = useState(0);
  useEffect(() => {
    if (!entry) return;
    const run = new AbortController();
    set({});
    member(manifest, entry, run.signal).then(async file => {
      let view;
      try { view = await preview(file, entry.extension); } catch { /* verified file still downloadable */ }
      if (!run.signal.aborted) set({file, view});
    }).catch(e => { if (!run.signal.aborted) set({error:failure(e)}); });
    return () => run.abort();
  }, [entry, attempt]);
  // A tall preview can shift the sticky column above the navigation bar.
  // Restore its heading only while the reader is still focused on it.
  useEffect(() => {
    const panel = detail.current;
    if (result.file && panel && document.activeElement === panel &&
      panel.getBoundingClientRect().top < parseFloat(getComputedStyle(panel).scrollMarginTop))
      panel.scrollIntoView({block:'start'});
  }, [result.file]);
  if (!entry) return <p>File not found. <a href="#files">Browse the archive</a></p>;
  const {file,view,error} = result;
  const heading = view?.rows?.[0] || [];
  return <div class="ar-inspection">
    <div class="ar-meta" role="status">{sizeLabel(entry.size)} · {entry.extension.toUpperCase()} {file && ' · SHA-256 verified'}</div>
    <h3 id="ar-record-title">{entry.file}</h3>
    {error ? <p role="alert">{error} <button onClick={() => retry(attempt+1)}>Retry</button></p> :
    !file ? <p>Reading and verifying the original file…</p> : <>
      <button class="ar-primary" onClick={() => save(file, entry.file.split('/').pop())}>Save original file</button>
      <details><summary>File checksum</summary><code>{entry.sha}</code></details>
      {view?.text && <pre tabIndex={0}>{view.text}</pre>}
      {heading.length>0 && <>
        <p class="ar-meta">Preview · first {view.rows.length-1} rows{heading.length>40?' · first 40 columns':''}</p>
        <div class="ar-table" tabIndex={0} role="region" aria-label="Data preview">
          <table><thead><tr>{heading.slice(0,40).map((name,i) => <th key={i} scope="col">{name}</th>)}</tr></thead>
          <tbody>{view.rows.slice(1).map((cells,i) => <tr key={i}>{cells.slice(0,40).map((value,j) => <td key={j}>{value}</td>)}</tr>)}</tbody></table>
        </div>
      </>}
      {!view && <p>This file is available in its original format. Save it to inspect it locally.</p>}
    </>}
  </div>;
}

function Finding({row}) {
  return <article class="ar-finding">
    <div class="ar-meta">{row.id} · {row.group || row.dataset}</div>
    <h3 id="ar-record-title">{row.question || row.author + ' (' + row.year + ')'}</h3>
    <p>{row.finding || row.observation}</p>
    <h4>Limit</h4><p>{row.limit}</p>
    {row.file ? <>
      <h4>Supporting file</h4>
      <a href={fileLink(row.file)}>{row.file}</a>
    </> : <>
      <h4>Source</h4><p>{row.locator}</p>
      <a href={row.url} target="_blank" rel="noopener noreferrer">Open source paper →</a>
    </>}
    <div class="ar-permalink"><a href={'#'+(row.question?'questions':'observations')+'/'+row.id}>Link to {row.id}</a></div>
  </article>;
}

function Index({kind, keyValue, data}) {
  const [file,title,category,label] = kinds[kind];
  const source = data[kind];
  const [query, change] = useState('');
  const [scope, filter] = useState('');
  const [type, restrict] = useState('');
  const [page, advance] = useState(0);
  const register = useRef(null);
  const detail = useRef(null);
  const pendingFocus = useRef(null);
  const files = kind === 'files';
  const groups = useMemo(() => Array.from(new Set(source.map(x => x[category]))).sort(), [source, category]);
  const types = useMemo(() => files ? Array.from(new Set(source.map(x => x.extension))).sort() : [], [source]);
  const key = row => row.id || row.file;
  const selected = source.find(r => key(r) === keyValue);
  const list = useMemo(() => {
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return source.filter(row => {
      if ((scope && row[category] !== scope) || (type && row.extension !== type)) return false;
      const text = (files ? row.file : Object.values(row).join(' ')).toLowerCase();
      return words.every(word => text.includes(word));
    });
  }, [source, query, scope, type]);
  useEffect(() => {
    pendingFocus.current = selected;
    if (!selected) return;
    const index = list.indexOf(selected);
    if (index >= 0) advance(Math.floor(index / pageSize));
    else { change(''); filter(''); restrict(''); advance(Math.floor(source.indexOf(selected)/pageSize)); }
  }, [keyValue]);
  const start = page * pageSize;
  const shown = list.slice(start,start+pageSize);
  const selectedOnPage = shown.includes(selected);
  const match = selectedOnPage ? selected : shown[0];
  const link = row => files ? fileLink(row.file) : '#' + kind + '/' + row.id;
  function focusRecord() {
    const panel = detail.current;
    if (!panel || panel.closest('[hidden]')) return;
    panel.focus({preventScroll:true});
    const {top} = panel.getBoundingClientRect();
    const margin = parseFloat(getComputedStyle(panel).scrollMarginTop) || 0;
    if (window.innerWidth <= 780 || top < margin - 10 || top > window.innerHeight * .55)
      panel.scrollIntoView({block:'start'});
  }
  // A deep link can open a different page or clear a filter first. Move focus
  // once the requested record has rendered, never on subsequent search edits.
  useEffect(() => {
    if (selectedOnPage && pendingFocus.current === selected) {
      pendingFocus.current = null;
      focusRecord();
    }
  }, [keyValue, selectedOnPage]);
  function returnToList() {
    const row = register.current?.querySelector('a[aria-current]');
    row?.focus({preventScroll:true});
    row?.scrollIntoView({block:'center',inline:'nearest'});
  }
  return <div class="ar-index">
    <div class="ar-controls">
      <label>Search {format(source.length)} {label.toLowerCase()}s
        <input type="search" value={query} placeholder={files?'Filename or folder':kind==='questions'?'Topic, finding or ID':'Paper, observation or ID'} onInput={e=>{change(e.currentTarget.value);advance(0);}}/>
      </label>
      <label>{files?'Folder':kind==='questions'?'Topic':'First author'}
        <select value={scope} onChange={e=>{filter(e.currentTarget.value);advance(0);}}>
          <option value="">All</option>{groups.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
      </label>
      {files && <label>Format<select value={type} onChange={e=>{restrict(e.currentTarget.value);advance(0);}}>
        <option value="">All</option>{types.map(x => <option key={x} value={x}>{x}</option>)}
      </select></label>}
      <a href={archiveRoot+file} download={file}>{files?'Manifest':'Register'} · CSV</a>
    </div>
    <div class="ar-columns">
      <div class="ar-list" ref={register}>
        <div class="ar-paging">
          <span role="status">{list.length ? format(start+1)+'–'+format(start+shown.length)+' of '+format(list.length) : 'No results'}</span>
          <button disabled={!page} onClick={()=>advance(page-1)}>Previous</button>
          <button disabled={start+pageSize>=list.length} onClick={()=>advance(page+1)}>Next</button>
        </div>
        {!list.length && <p>No matches. <button onClick={()=>{change('');filter('');restrict('');advance(0);}}>Clear filters</button></p>}
        {shown.map(r => <a key={key(r)} href={link(r)}
          onClick={e=>{
            if (r===selected && !e.button && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) focusRecord();
          }}
          aria-current={(files ? r===selected : r===match) ? 'true' : undefined}>
          <span>{r.id || sizeLabel(r.size)}</span>{kind==='observations' ? r.author + ' · ' + r[title] : r[title]}
        </a>)}
      </div>
      <div class="ar-detail" id="ar-detail" ref={detail} tabIndex={-1} role="region"
        aria-labelledby={files || match ? 'ar-record-title' : undefined} aria-label={!files && !match ? 'No matches' : undefined}>
        {files ? keyValue && selected && list.includes(selected) ?
          <FileViewer key={keyValue} entry={selected} manifest={data.manifest} detail={detail}/> :
          <div class="ar-finding">
            <h3 id="ar-record-title">Read one file at a time</h3>
            <p>Choose a file to verify it, preview its contents and save the original bytes. Opening a file fetches only the part of the ZIP that contains it.</p>
            <h4>Start here</h4>
            {['README.md','journal/events.md','confirmation/summary.csv','Investigations.csv','Evidence.csv','Manifest.csv'].map(name => <a class="ar-shortcut" href={fileLink(name)} key={name}>{name}</a>)}
          </div>
        : match && <Finding row={match}/>}
        {selectedOnPage && <button class="ar-return" onClick={returnToList}>Return to selected {label.toLowerCase()}</button>}
      </div>
    </div>
  </div>;
}

export default function ResearchArchive({route='questions'}) {
  const [kind,...rest] = route.split('/');
  let keyValue;
  try { keyValue = decodeURIComponent(rest.join('/')); } catch { keyValue = ''; }
  const [data,set] = useState(null);
  const [error,warn] = useState('');
  const [attempt,retry] = useState(0);
  useEffect(() => {
    const run = new AbortController();
    warn('');
    Promise.all([catalogue(run.signal),loadTable('Investigations.csv',run.signal),loadTable('Evidence.csv',run.signal)])
      .then(([{entries,manifest},questions,observations]) => set({files:entries,manifest,questions,observations}))
      .catch(e => {if(!run.signal.aborted) warn(failure(e));});
    return () => run.abort();
  }, [attempt]);
  return <section class="ar-wrap" aria-label="Merkel well research archive">
    <div class="ar-title">
      <div>
        <div class="ar-meta">25 December 2026 · Four-hour computational study</div>
        <h2>The Merkel well study</h2>
        <p>Follow each finding to its data. The 273 questions draw on 53 studies, several of which share the same simulations. The 61 literature observations are indexed separately.</p>
      </div>
      <div class="ar-downloads">
        <ZipDownload manifest={data?.manifest}/>
        <a href={archiveRoot+'Merkel-Well-Study.pdf'} target="_blank" rel="noopener">Read the 107-page report →</a>
        {data && <details><summary>ZIP contents and checksum</summary>
          <p>The original {format(data.manifest.bytes)} bytes include all {format(data.files.length)} files. Each part is verified before the browser joins them.</p>
          <code>{data.manifest.sha256}</code></details>}
      </div>
    </div>
    <nav aria-label="Study registers">
      <a href="#questions" aria-current={kind==='questions'?'page':undefined}>273 questions</a>
      <a href="#observations" aria-current={kind==='observations'?'page':undefined}>61 observations</a>
      <a href="#files" aria-current={kind==='files'?'page':undefined}>3,665 files</a>
      <a href="#resources">All studies</a>
      <a href="#atlas">Research atlas</a>
      <a href="#merkel">Paired results</a>
    </nav>
    {error ? <p role="alert">{error} <button onClick={()=>retry(attempt+1)}>Retry</button></p>:
    data ? <Index key={kind} kind={kind} data={data} keyValue={keyValue}/> : <p role="status">Loading the research index…</p>}
  </section>;
}
