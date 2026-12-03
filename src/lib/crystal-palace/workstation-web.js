// Research indices accept browser requests. General web search uses the Palace’s fixed Wiby endpoint.
const wikiApi = 'https://en.wikipedia.org/w/api.php';
const pmcApi = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search';
export const sources = {web:'Web (Wiby)', wiki:'Wikipedia', papers:'Research papers'};

export function destination(value, source = 'web') {
  const raw = value.trim();
  if (!raw) throw Error('Enter a search term or a web address.');
  const scheme = /^[a-z][\w+.-]*:/i.test(raw);
  const host = /^(?:[\w-]+\.)+[\w-]+(?::\d+)?(?:[/?#]|$)/i.test(raw);
  if (scheme || host || raw.startsWith('//')) {
    let url;
    try { url = new URL(raw.startsWith('//') ? 'https:'+raw : scheme ? raw : 'https://'+raw); }
    catch { throw Error('Check the spelling of the web address.'); }
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password)
      throw Error('Use an HTTP or HTTPS address without a username or password.');
    if (url.hostname === 'en.wikipedia.org' && url.pathname.startsWith('/wiki/')) {
      let title;
      try { title = decodeURIComponent(url.pathname.slice(6)).replaceAll('_',' '); } catch {}
      if (title) return {kind:'wiki', title, url:url.href};
    }
    return {kind:'site', title:url.hostname, url:url.href};
  }
  if(raw.length>512)throw Error('Shorten the search to 512 characters.');
  return {kind:'search', source, query:raw};
}

export const bookmarks = [
  {label:'Device catalog', detail:'Build the Simulation', route:() => destination(location.origin+'/devices/')},
  {label:'Neural engineering', detail:'Wikipedia', route:() => destination('https://en.wikipedia.org/wiki/Neural_engineering')},
  {label:'Peripheral nerve interfaces', detail:'Europe PMC', route:() => destination('peripheral nerve interfaces','papers')},
];

async function api(endpoint, params, signal) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams(params).toString();
  const response = await fetch(url, {signal, credentials:'omit', referrerPolicy:'no-referrer'});
  if (!response.ok) throw Error('The source is unavailable. Try again in a moment.');
  const data = await response.json();
  if (data.error) throw Error('The source could not complete this request.');
  return data;
}
function templateFor(markup) {
  const template = document.createElement('template');
  template.innerHTML = markup; // Template contents remain inert and never enter the page.
  return template.content;
}
const plain = markup => templateFor(markup || '').textContent.replace(/\s+/g,' ').trim();
const wikiPage = title => 'https://en.wikipedia.org/wiki/'+encodeURIComponent(title.replaceAll(' ','_'));

export async function loadRoute(route, signal) {
  if (route.kind === 'wiki') {
    const data = await api(wikiApi, {action:'query', format:'json', formatversion:2, origin:'*',
      prop:'extracts', explaintext:1, exchars:9500, redirects:1, titles:route.title}, signal);
    const page = data.query?.pages?.[0];
    if (!page || page.missing || !page.extract) throw Error('This entry has no readable text.');
    return {kind:'article', title:page.title, source:'Wikipedia contributors · CC BY-SA 4.0', url:wikiPage(page.title), body:page.extract};
  }
  if (route.kind !== 'search') return route;
  let items;
  if (route.source === 'web') {
    const data=await api(new URL('/api/palace/web-search',location.origin),{q:route.query},signal);
    items=data.items.map(row=>({label:plain(row.title),detail:plain(row.snippet),route:destination(row.url)}));
  } else if (route.source === 'papers') {
    const data = await api(pmcApi, {query:route.query, format:'json', resultType:'core', pageSize:8}, signal);
    items = (data.resultList?.result || []).map(paper => {
      const title = plain(paper.title);
      const source = [paper.journalTitle || paper.journalInfo?.journal?.title, paper.pubYear].filter(Boolean).join(' · ') || 'Europe PMC';
      const url = 'https://europepmc.org/article/'+encodeURIComponent(paper.source)+'/'+encodeURIComponent(paper.id);
      return {label:title, detail:source, route:{kind:'article', title, source, url,
        body:plain(paper.abstractText) || 'Europe PMC has no abstract for this record. Open the source to read more.'}};
    });
  } else {
    const data = await api(wikiApi, {action:'query', format:'json', formatversion:2, origin:'*',
      list:'search', srsearch:route.query, srlimit:8}, signal);
    items = (data.query?.search || []).map(row => ({label:row.title, detail:plain(row.snippet),
      route:{kind:'wiki', title:row.title, url:wikiPage(row.title)}}));
  }
  return {kind:'results', title:route.query, source:route.source === 'papers' ? 'Europe PMC' : sources[route.source], items,
    url:route.source==='web'?'https://duckduckgo.com/?q='+encodeURIComponent(route.query):undefined};
}

// Read plain text from pages which opt into cross-origin access. Size and type are
// checked before parsing. Sites that need scripts, sign-in or framing permissions
// can always be opened directly in the visitor's browser.
export async function readWebsite(route, signal) {
  if (!route.url.startsWith('https:') && !route.url.startsWith(location.origin+'/')) return route;
  const response = await fetch(route.url, {signal, credentials:'omit', referrerPolicy:'no-referrer'});
  const type = response.headers.get('Content-Type') || '';
  if (!response.ok || !/^(?:text\/(?:html|plain)\b|application\/xhtml\+xml\b)/i.test(type) || !response.body) return route;
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let size = 0, markup = '';
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 2_000_000) { await reader.cancel(); return route; }
      markup += decoder.decode(value, {stream:true});
    }
  } finally { reader.releaseLock(); }
  markup += decoder.decode();
  const doc = templateFor(markup);
  const main = doc.querySelector('article,main,[role="main"]') || doc;
  for (const node of main.querySelectorAll('script,style,noscript,nav,footer,form,svg,template')) node.remove();
  const body = type.includes('text/plain') ? markup.trim() :
    Array.from(main.querySelectorAll('h2,h3,p,li'), el => el.textContent.trim().replace(/\s+/g,' ')).filter(Boolean).join('\n\n');
  if (!body) return route;
  const links = [];
  const seen = new Set();
  for (const a of main.querySelectorAll('a[href]')) {
    const label = a.textContent.trim().replace(/\s+/g,' ');
    if (!label || a.getAttribute('href').startsWith('#')) continue;
    try {
      const url = new URL(a.getAttribute('href'),response.url);
      if (!/^https?:$/.test(url.protocol) || seen.has(url.href)) continue;
      const next = destination(url.href);
      links.push({label, detail:url.hostname, route:next}); seen.add(url.href);
    } catch {}
    if (links.length >= 20) break;
  }
  return {kind:'article', title:doc.querySelector('title')?.textContent.trim() || route.title,
    source:new URL(response.url).hostname, url:response.url, body:body.slice(0,30000), items:links};
}

// The optional text service receives only the plain public address shown on the
// desk. Query strings, fragments, credentials, IP literals and local names stay out.
export function publicReaderAddress(value) {
  let u;
  try {u=new URL(value);} catch {return false;}
  return ['https:','http:'].includes(u.protocol) && !u.search && !u.hash && !u.port &&
    !u.username && !u.password && /\.[a-z]{2,}$/i.test(u.hostname) &&
    !/(?:^|\.)(?:localhost|local|internal|intranet|lan|home|test|invalid|onion|arpa)$/i.test(u.hostname);
}
export async function readPublicText(route,signal) {
  if(!publicReaderAddress(route.url))throw Error('Use the full browser for this address.');
  const response=await fetch('https://r.jina.ai/'+route.url,{signal,credentials:'omit',referrerPolicy:'no-referrer',
    headers:{Accept:'application/json','X-Robots-Txt':'*','X-Respond-With':'text','X-With-Links-Summary':'true'}});
  if(!response.ok)throw Error('This page is unavailable in Jina Reader.');
  const {data}=await response.json();
  if(!data?.text || data.httpStatus>=400)throw Error('This site did not provide readable text.');
  const items=[];
  for(const [label,href] of Object.entries(data.links||{})){
    try{
      const next=destination(new URL(href,route.url).href);
      if(next.url)items.push({label,detail:new URL(next.url).hostname,route:next});
    }catch{}
    if(items.length===20)break;
  }
  return {kind:'article',title:data.title || route.title,source:new URL(route.url).hostname+' · Jina Reader',
    url:route.url,body:data.text.slice(0,30000),items};
}
