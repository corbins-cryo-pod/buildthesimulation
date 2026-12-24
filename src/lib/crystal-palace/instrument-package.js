// The revised exhibits ship as self-contained third-party-style bundles. Adapt
// only the digest-pinned program. Keep its model loader, hit tests and reducers.
export function adaptInstrument(source, record) {
  const boundary = source.lastIndexOf('Multiple instances of Three.js');
  if (boundary < 0) throw Error('Missing instrument renderer');
  let app = source.slice(boundary);
  let library = source.slice(0,boundary);
  function replaceOnce(text, regex, replacement) {
    let found = 0;
    const result = text.replace(regex, (...args) => { found++; return replacement(...args); });
    if (found !== 1) throw Error('Instrument adapter signature changed: ' + regex);
    return result;
  }
  // The room supplies the only GPU renderer, reference space and frame clock.
  app = replaceOnce(app, /new [\w$]+\(\{(?=canvas\b|antialias\b)/g, ()=>'window.palaceBench.renderer({');
  // Standalone studio environment maps need a GPU convolution pass. The meshes
  // inherit the Palace's lighting and environment when drawn in the shared room.
  app=app.replace(/[$\w]+\.fromScene\([^()]*\)\.texture/g,'null');
  // The 08-01 bonder uses Vector3.length as a number when posing its lever.
  // A NaN scale otherwise prevents the working model from fitting its bench.
  app=app.replace('Hs.manipulator_lever_rod.scale.y*o.length/Od','Hs.manipulator_lever_rod.scale.y*o.length()/Od');
  // Summit has no general DUT import. Scope the bridge to this verified
  // release and the transient work order. A free exercise keeps its 1 kΩ
  // coupon and normal save/replay, including its original voltage requests.
  if(record.sha256==='a5e35ab9d9ea743242bdc68bcbaef62d9b041f3e57803230cb3b72b131719375'){
    app=replaceOnce(app,/let c=Ud\(n\),l=n.revisions\+1/g,()=>
      'let host=window.palaceBench,path=host.probePath,'+
      'c=Ud(path?{...n,coupon:{...n.coupon,sampleId:path.sampleId,resistors:path.resistors,provenance:path.provenance}}:n),'+
      'l=n.revisions+1');
    app=replaceOnce(app,/return o\("sweep",\.76,/g,match=>
      'if(path)host.probeSweep=structuredClone(h);'+match);
    app=replaceOnce(app,/n\.coupon\?"Dry 1 [^"]+centered on the chuck\."/g,match=>
      'n.coupon&&window.palaceBench.probePath?"Two-pad route adapter centered on the chuck.":'+match);
  }
  for (const name of record.dispatch) {
    const pattern = new RegExp('(?:async )?function ' + name.replace(/\$/g,'\\$') + '\\(([^;]*?)\\)\\{','g');
    app = replaceOnce(app,pattern,(header)=>{
      const hook='window.palaceBench.command(arguments,'+JSON.stringify(name)+');';
      if(!header.startsWith('async '))return header+hook;
      const native='palaceAsync'+name;
      return header.slice(6)+hook+'return window.palaceBench.task('+native+'(...arguments))}'+header.replace('function '+name,'function '+native);
    });
  }
  // Keep the exact surface and UV that the instrument's own hit test used.
  library = library.replace(/(intersectObjects?\([^{}]*\)\{[^{}]*?)([\w$]+)\.sort\(([\w$]+)\),\2\}/g,
    (_,prefix,hits,order)=>prefix+hits+'.sort('+order+'),window.palaceBench.hits('+hits+')}');
  if (!library.includes('window.palaceBench.hits(')) throw Error('Missing instrument raycaster');
  // GLTFParser calls this after all loader extensions have finished.
  const modelHook = /(for\(let [\w$]+ of ([\w$]+)\.scenes\)[\w$]+\.updateMatrixWorld\(\);)/g;
  app = replaceOnce(app,modelHook,(match,loop,result)=>'window.palaceBench.model('+result+'.scene);'+match);
  return library+app;
}

// Reverse the two publication hooks from viewer-publication.mjs before
// comparing the digest. The room supplies the actual renderer and environment.
export function originalInstrumentProgram(id,published) {
  const source=published.replaceAll(';globalThis.BTSViewer?.attach(this);','');
  return id==='07-14'?source.replace('_d.userData.viewerMatte=true;',''):source;
}

export async function loadInstrumentDocument(id, record, signal) {
  const base = new URL('/equipment-revised/'+encodeURIComponent(id)+'/', location.origin);
  async function read(path) {
    const url = new URL(path,base);
    if (!url.href.startsWith(base.href)) throw Error('Invalid exhibit path');
    const response = await fetch(url,{signal});
    if (!response.ok) throw Error('Instrument download failed ('+response.status+')');
    return (await response.text()).replace(/\r\n?/g,'\n');
  }
  const doc = new DOMParser().parseFromString(await read(record.entry),'text/html');
  const scripts = [...doc.scripts];
  const external = typeof record.script === 'string';
  const script = external
    ? scripts.find(el=>el.getAttribute('src')?.split('?')[0]===record.script)
    : scripts.find(el=>el.textContent.includes('Multiple instances of Three.js'));
  if (!script) throw Error('Instrument script unavailable');
  const published=external ? await read(record.script) : script.textContent;
  const source=originalInstrumentProgram(id,published);
  const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(source));
  const hash = Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  if (hash !== record.sha256) throw Error('This exhibit revision needs a room adapter update');
  const url = URL.createObjectURL(new Blob([adaptInstrument(source,record)],{type:'text/javascript'}));
  script.textContent='';
  script.setAttribute('src',url);
  const baseElement = doc.createElement('base');
  baseElement.href=base.href;
  const host = doc.createElement('script');
  host.textContent='window.palaceBench=window.frameElement.palaceBench; window.palaceBench.bindWindow(window);';
  doc.head.prepend(baseElement,host);
  return {html:'<!doctype html>'+doc.documentElement.outerHTML,dispose:()=>URL.revokeObjectURL(url)};
}
