import {browserApps} from './browser-apps.js';
import {bookmarks, sources, destination, loadRoute, readWebsite, publicReaderAddress, readPublicText} from './workstation-web.js';
import {createWorkstationDisplay} from './workstation-display.js';
import {makeWorkstation, pickWorkstation} from './workstation-fixture.js';
import './atrium-workstation.css';

const home = {kind:'home',title:'Internet workstation'};
const frameNote = 'If this page stays blank, use Open in tab. Some sites require their own browser tab.';

export function createAtriumWorkstation({host, exitVR, openApp, onClose}) {
  const display = createWorkstationDisplay();
  const ui = document.createElement('dialog');
  ui.className='palace-webdesk';ui.setAttribute('aria-label','Atrium internet workstation');
  ui.innerHTML=`<header class="webdesk-head"><div><small>Build the Simulation · Crystal Palace</small><h2>Internet workstation</h2></div><button data-close type="button">Close</button></header>
    <form><label class="webdesk-address">Search or enter a web address<input type="text" maxlength="2048" autocomplete="off" spellcheck="false" autocapitalize="none" enterkeyhint="go" placeholder="Search or enter a web address" /></label>
    <label class="webdesk-source">Search with<select></select></label><button class="webdesk-go">Go</button></form>
    <nav aria-label="Workstation navigation"><button type="button" data-back>Back</button><button type="button" data-home>Home</button><a data-open target="_blank" rel="noopener noreferrer" hidden>Open in tab</a></nav>
    <section class="webdesk-body" aria-label="Browser content"></section>`;
  host.append(ui);
  const find=selector=>ui.querySelector(selector);
  const input=find('input'), select=find('select'), body=find('section'), full=find('[data-open]');
  for(const [id,label] of Object.entries(sources))select.add(new Option(label,id));
  const s={active:false,xr:false,edit:false,symbols:false,upper:false,draft:'',mode:'web',offset:0,links:false,page:home};
  let fixture=null, timer, pending=null, route=home, history=[], disposed=false;
  function element(tag,txt,cls) {
    const el=document.createElement(tag);if(txt)el.textContent=txt;if(cls)el.className=cls;return el;
  }
  function list(items) {
    const ul=element('ul',null,'webdesk-shelf');
    for(const row of items){
      const li=element('li'), b=element('button');b.type='button';
      b.append(element('strong',row.label));
      if(row.detail)b.append(element('span',row.detail));
      b.onclick=()=>visit(typeof row.route==='function'?row.route():row.route);
      li.append(b);ul.append(li);
    }
    body.append(ul);
  }
  const readerMessage='Read via Jina sends this public address to Jina Reader and brings its text back to the desk.';
  function draw() {
    display.render({...s,active:s.active&&s.xr},actions);
    if(fixture)fixture.map.needsUpdate=true;
    if(!ui.open)return;
    input.value=s.draft;select.value=s.mode;
    find('[data-back]').disabled=!history.length;
    const p=s.page;
    full.hidden=!p.url;
    full.textContent=p.kind==='results'?'Search DuckDuckGo':'Open in tab';
    if(p.url)full.href=p.url;else full.removeAttribute('href');
    body.replaceChildren();
    if(p.kind==='home'){
      const nav=element('nav');nav.setAttribute('aria-label','Open apps in your browser');
      for(const app of Object.values(browserApps)){
        const link=element('a',app.label+' ↗');link.href=app.url;link.target='_blank';link.rel='noopener noreferrer';nav.append(link);
      }
      body.append(nav,element('h3','Reference shelf'));list(bookmarks);return;
    }
    if(p.source)body.append(element('small',p.source,'webdesk-imprint'));
    const title=element('h3',p.title);title.setAttribute('aria-live','polite');body.append(title);
    if(p.kind==='results'){
      if(!p.items.length)body.append(element('p','No results. Try a different search term.'));
      list(p.items);
    } else if(p.kind==='site'){
      if(publicReaderAddress(p.url)){
        const read=element('button','Read via Jina');read.onclick=actions.reader;
        body.append(read,element('p',readerMessage,'webdesk-note'));
      }
      if(new URL(p.url).protocol==='https:' || p.url.startsWith(location.origin+'/')){
        body.append(element('p',frameNote,'webdesk-note'));
        const frame=element('iframe');frame.title='Website requested at '+p.url;
        frame.setAttribute('sandbox','allow-scripts allow-forms');frame.referrerPolicy='no-referrer';
        frame.src=p.url;body.append(frame);
      } else body.append(element('p','Open this HTTP site in a separate browser tab.'));
    } else {
      if(p.body)body.append(element('p',p.body,'webdesk-text'));
      if(p.items?.length)list(p.items);
      if(p.kind==='error'){
        const retry=element('button','Try again');retry.onclick=actions.retry;body.append(retry);
      }
      if(p.kind==='external'){
        const link=element('a','Open '+p.title);link.href=p.url;link.target='_blank';link.rel='noopener noreferrer';body.append(link);
      }
    }
    body.scrollTop=0;
  }
  function cancel(){
    clearTimeout(timer);pending?.abort();pending=null;
  }
  function siteFallback(page){
    return {...page,reader:publicReaderAddress(page.url),body:publicReaderAddress(page.url)?readerMessage:'Select Full site to continue in the headset browser.'};
  }
  async function visit(next,remember=true) {
    cancel();
    if(remember && route!==next){
      history.push({route,draft:s.draft,mode:s.mode});if(history.length>40)history.shift();
    }
    route=next;s.offset=0;s.links=false;s.edit=false;
    if(next.kind==='search'){s.mode=next.source;s.draft=next.query;}
    else if(next.url)s.draft=next.url;
    else if(next.kind==='home')s.draft='';
    const network=next.kind==='search'||next.kind==='wiki'||next.kind==='reader'||(s.xr && next.kind==='site');
    if(!network){
      s.page=next.kind==='external'?{...next,body:'Open the full browser to view web search results.'}:next;
      draw();return;
    }
    const request=new AbortController();pending=request;
    const timeout=next.source==='papers'?30000:next.kind==='reader'?25000:14000;
    timer=setTimeout(()=>request.abort(),timeout);
    s.page={kind:'loading',title:'Connecting…',source:next.title || sources[next.source]};draw();
    try{
      let p;
      if(next.kind==='reader')p=await readPublicText(next,request.signal);
      else if(next.kind==='site')p=await readWebsite(next,request.signal);
      else p=await loadRoute(next,request.signal);
      if(disposed || pending!==request)return;
      s.page=p.kind==='site'?siteFallback(p):p;
    }catch{
      if(disposed || pending!==request)return;
      s.page=next.kind==='site'?siteFallback(next):
        {kind:'error',title:next.kind==='reader'?'Text view unavailable':'Could not reach the source',body:next.kind==='reader'?'Open the original site in your browser, or try again later.':'Check your connection and try again.',url:next.url || (next.source==='web'?'https://duckduckgo.com/?q='+encodeURIComponent(next.query):undefined)};
    }finally{
      if(pending===request){clearTimeout(timer);pending=null;draw();}
    }
  }
  function close(){
    if(!s.active)return;
    cancel();s.active=false;s.edit=false;
    if(ui.open)ui.close();body.replaceChildren();draw();onClose?.();
  }
  function open(xr){
    const refresh=s.page.kind==='loading' || ((route.kind==='site'||s.page.kind==='site') && s.xr!==xr);
    s.active=true;s.xr=xr;s.edit=false;
    if(xr){if(ui.open)ui.close();body.replaceChildren();}
    else if(!ui.open){ui.showModal();input.focus({preventScroll:true});}
    if(refresh)visit(route,false);
    else draw();
  }
  const actions={
    visit,close,openApp(id){close();openApp?.(id);},
    reader(){if(publicReaderAddress(s.page.url))visit({kind:'reader',title:s.page.title,url:s.page.url});},
    home:()=>visit(home),
    back(){const last=history.pop();if(!last)return;s.draft=last.draft;s.mode=last.mode;visit(last.route,false);},
    retry:()=>visit(route,false),
    editOn(){s.edit=true;draw();},editOff(){s.edit=false;draw();},
    mode(value){s.mode=value;draw();},key(k){s.draft=(s.draft+k).slice(0,2048);draw();},
    symbols(){s.symbols=!s.symbols;draw();},shift(){s.upper=!s.upper;draw();},erase(){s.draft=s.draft.slice(0,-1);draw();},clear(){s.draft='';draw();},
    scroll(delta,count){s.offset=Math.min(count-1,Math.max(0,s.offset+delta));draw();},
    toggleLinks(){s.links=!s.links;s.offset=0;draw();},
    submit(){
      try{visit(destination(s.draft,s.mode));}
      catch(e){s.page={kind:'input',title:'Check the address',body:e.message};s.edit=false;draw();}
    },
    async full(){
      const url=s.page.url;if(!url)return;
      try{
        await exitVR?.();
        if(disposed)return;
        open(false);
        const next=destination(url);
        visit(next.kind==='wiki'||route.kind==='external'||route.kind==='search'?{kind:'external',title:new URL(url).hostname,url}:next);
        full.focus({preventScroll:true});
      }catch{
        s.page={...s.page,body:'Exit VR with the headset menu to open the full site.'};draw();
      }
    }
  };
  ui.addEventListener('cancel',e=>{e.preventDefault();close();});
  find('[data-close]').onclick=close;find('[data-back]').onclick=actions.back;find('[data-home]').onclick=actions.home;
  input.oninput=()=>{s.draft=input.value;};select.onchange=()=>{s.mode=select.value;};
  find('form').onsubmit=e=>{e.preventDefault();actions.submit();};
  draw();
  return {
    mount(scene){fixture=makeWorkstation(display.canvas);scene.add(fixture.group);},
    setVisible(visible){if(fixture)fixture.group.visible=visible;},
    get isOpen(){return s.active;},
    open,close,
    select(ray,blocked,onActivate){
      const point=pickWorkstation(fixture,ray,blocked);
      if(!point)return false;
      if(!s.active)onActivate();else if(s.xr)display.select(point);
      return true;
    },
    dispose(){disposed=true;cancel();if(ui.open)ui.close();ui.remove();}
  };
}
