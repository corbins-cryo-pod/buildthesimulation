// Web publication only: keep downloadable HTML, archives, datasets and meshes pinned.
import {parse} from 'acorn';
import {createHash} from 'node:crypto';
import {readFile, readdir, rename, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
const layouts = '/styles/viewer-theme.css';
const loader = '/scripts/viewer-theme.js';
const v = '?viewer-theme=1';
const explicit = /\bnew\s+((?:[$A-Z_a-z][$\w]*\.)?WebGLRenderer)(?=\s*\()/g;
export function adaptThreeSource(code) {
  return code.replace(explicit, (_, ctor) => 'new (globalThis.BTSViewer?.constructorFor('+ctor+') ?? '+ctor+')');
}
export function nativeViewerTheme(projectRoot) {
  return {name:'bts-3d-viewer-theme',enforce:'pre',transform(code,id) {
    if (!id.startsWith(projectRoot+'src/') || !/\.(?:astro|[cm]?[jt]sx?)(?:$|\?)/.test(id) || !code.includes('WebGLRenderer')) return;
    const changed = adaptThreeSource(code);
    if (changed !== code) return {code:changed, map:null};
  }};
}

function addBundleHook(code, file) {
  if (!code.includes('this.isWebGLRenderer')) return {code:adaptThreeSource(code), bundled:0};
  const root=parse(code,{ecmaVersion:'latest',sourceType:'module',allowHashBang:true});
  const stack=[root], inserts=[];
  while(stack.length) {
    const n=stack.pop();
    if(n.type==='MethodDefinition' && n.kind==='constructor') {
      const b=n.value.body;
      if(/this\.isWebGLRenderer\s*=/.test(code.slice(b.start,Math.min(b.end,b.start+1600)))) inserts.push(b.end-1);
    }
    for (const [k,v] of Object.entries(n)) {
      if (k==='loc') continue;
      if (Array.isArray(v)) { for(const x of v) if(x?.type) stack.push(x); }
      else if(v?.type) stack.push(v);
    }
  }
  if (!inserts.length) throw new Error('Could not bind bundled WebGLRenderer: '+file);
  for (const offset of inserts.sort((a,b)=>b-a)) code=code.slice(0,offset)+';globalThis.BTSViewer?.attach(this);'+code.slice(offset);
  return {code,bundled:inserts.length};
}

// The legacy atlas renders its anatomy through bloom and tone mapping to an
// offscreen buffer. Composite only the viewing matte after those passes so it
// neither blooms nor goes through the anatomical color transform.
const fingerV3Script = 'assets/finger-pathway-atlas/v3/viewer.js';
function adaptFingerV3Composer(code) {
  const output = 'composer.addPass(new T.OutputPass());';
  const draw = 'renderer.setScissorTest(false);composer.render();';
  if (!code.includes(output) || !code.includes(draw)) {
    throw new Error('Recheck the Finger Atlas V3 display composer');
  }
  return code.replace(output, `const outputPass = new T.OutputPass();
 const viewerMatte = new T.Vector3();
 if (globalThis.BTSViewer) {
   renderPass.clearColor = new T.Color(0);
   renderPass.clearAlpha = 0;
   outputPass.uniforms.btsMatte = {value: viewerMatte};
   outputPass.material.fragmentShader =
     'uniform vec3 btsMatte;\\n' + outputPass.material.fragmentShader
       .replace('gl_FragColor = texture2D( tDiffuse, vUv );', \`
          gl_FragColor = texture2D( tDiffuse, vUv );
          gl_FragColor.rgb /= max(gl_FragColor.a, 0.0001);
       \`)
       .replace(/}\\s*$/, \`
          gl_FragColor.rgb = mix(btsMatte, gl_FragColor.rgb, gl_FragColor.a);
          gl_FragColor.a = 1.0;
       }\`);
   window.addEventListener('bts:viewer-theme', () => { needsRender = true; });
 }
 composer.addPass(outputPass);`)
    .replace(draw, `renderer.setScissorTest(false);
 const originalBackground = scene.background;
 if (globalThis.BTSViewer) {
   viewerMatte.set(...globalThis.BTSViewer.rgb());
   scene.background = null;
 }
 try { composer.render(); } finally { scene.background = originalBackground; }`);
}

export function adaptStaticScript(code,file) {
  if (file === fingerV3Script) code = adaptFingerV3Composer(code);
  // These two oversized, empty support slabs are display mats, not equipment.
  // Keep this explicit; never guess a model's scientific material by its color.
  const mats={
    'equipment-phase4/03-08/app.js':['o.position.y=-.025,t.add(o)','o'],
    'equipment-revised/07-14/viewer.bundle.js':['_d.position.set(0,-.026,-.55);zn.add(_d)','_d'],
  };
  const mat=mats[file];
  if(mat) {
    if(!code.includes(mat[0])) throw new Error('Recheck the display-only backdrop: '+file);
    code=code.replace(mat[0],mat[0]+(mat[0].includes(';')?';':',')+mat[1]+'.userData.viewerMatte=true');
  }
  return addBundleHook(code,file);
}

function rawViewer(code,file) {
  if (file==='models/neuropixels-engineering/neuropixels-3d-viewer.html') {
    code=code.replace(/<button id="theme"/,'<button data-theme-toggle id="theme"')
      .replace(/\$\('theme'\)\.onclick=\(\)=>\{theme=theme==='light'\?'dark':'light';[^}]+}/,
        "const syncSiteTheme=()=>{theme=document.documentElement.dataset.theme||'light';document.body.classList.toggle('dark',theme==='dark');render();};window.addEventListener('bts:themechange',syncSiteTheme);syncSiteTheme()")
      .replace('gl.clearColor(...bg,1)','globalThis.BTSViewer.clearGL(gl,...bg,1)');
  } else if (file==='labs/neurotissue-v4/index.html') {
    code=code.replace('gl.clearColor(this.bg[0], this.bg[1], this.bg[2], 1)','globalThis.BTSViewer.clearGL(gl,this.bg[0],this.bg[1],this.bg[2],1)')
      .replace("g.fillStyle='#0a0d10';g.fillRect(0,0,this.W,this.Hh)","g.fillStyle=globalThis.BTSViewer.color();g.fillRect(0,0,this.W,this.Hh)")
      .replace('if (view.dirty) view.render();', 'if (view.dirty || view.btsMatte !== globalThis.BTSViewer.color()) { view.btsMatte=globalThis.BTSViewer.color(); view.render(); }');
  }
  return code;
}
const darkBoot = '/* Runs in the head before paint, including the standalone atlas viewers. */';
export function adaptStaticDocument(html,file) {
  let bundled=0, adapted=0;
  const out=rawViewer(html.replace(/(<script\b([^>]*?)>)([\s\S]*?)(<\/script\s*>)/gi,(all,open,attrs,source,close)=>{
    if (/\bsrc\s*=/.test(attrs) || /\btype\s*=\s*["'](?:application\/[^"']+|importmap|speculationrules)["']/.test(attrs)) return all;
    if (!source.includes('WebGLRenderer')) return all;
    const result=addBundleHook(source,file);bundled+=result.bundled;
    if(result.code!==source) adapted++;
    return open+result.code+close;
  }),file).replace(/(<script\b[^>]*?\bsrc\s*=\s*)(["'])([^"'?]+\.m?js)\2/gi, (tag,pre,q,src)=>{
    if (/^(?:https?:)?\/\//.test(src) || src.startsWith('/vendor/')) return tag;
    return pre+q+src+(src === '/'+fingerV3Script ? '?viewer-theme=2' : v)+q;
  }).replaceAll('/simulations/foundry/cleanroom-player.js"', '/simulations/foundry/cleanroom-player.js'+v+'"')
    .replaceAll("/simulations/foundry/cleanroom-player.js'", "/simulations/foundry/cleanroom-player.js"+v+"'");
  const siteTheme = out.includes(darkBoot) || /src=["']\/scripts\/theme\.js/.test(out) ? '' : '<script src="/scripts/theme.js?v=3"></script>';
  const boot = siteTheme + '<link rel="stylesheet" href="'+layouts+'"><script src="'+loader+'"></script>';
  // Before any authored inline JavaScript, including non-module model viewers.
  const anchor=/<head\b[^>]*>/i.test(out) ? /<head\b[^>]*>/i : /<html\b[^>]*>/i;
  const code=out.replace(anchor, tag=>tag+boot);
  return {code,bundled,adapted};
}
async function* files(base,dir='') {
  for (const item of await readdir(join(base,dir),{withFileTypes:true})) {
    if (item.name.startsWith('.')) continue;
    const rel=dir?dir+'/'+item.name:item.name;
    if(item.isDirectory()) yield* files(base,rel);
    else if(item.isFile()) yield rel;
  }
}
const scripts=/^(?:scripts\/cortex|assets\/finger-pathway-atlas\/v3\/|equipment-(?:phase4|revised)\/|simulations\/|labs\/|vendor\/three\/three\.module)/;
const pages=/^(?:models\/neuropixels-engineering\/neuropixels-3d-viewer\.html$|equipment-(?:phase4|revised|prototypes)\/|simulations\/|labs\/)/;
const digest=code=>createHash('sha256').update(code).digest('hex');
async function replace(path,code) {
  const tmp=join(dirname(path),'.bts-viewer-'+path.split('/').at(-1));
  await writeFile(tmp,code);
  await rename(tmp,path);
}
export async function publishViewerThemes(root,out) {
  const ledgerPath=join(out,'technical-publication.json');
  const ledger=JSON.parse(await readFile(ledgerPath,'utf8'));
  const counts={documents:0,scripts:0,bundledConstructors:0};
  const changed=[];
  for await(const rel of files(join(root,'public'))) {
    const html=rel.endsWith('.html')&&pages.test(rel);
    const js=/\.[cm]?js$/.test(rel)&&scripts.test(rel);
    if(!html&&!js) continue;
    const path=join(out,rel);
    const initial=await readFile(path,'utf8');
    const cleanroom=rel==='simulations/foundry/cleanroom-player.js';
    if(js&&!cleanroom&&!initial.includes('WebGLRenderer')) continue;
    const result=cleanroom?{code:initial.replace("'./cleanroom-world-3d.js'","'./cleanroom-world-3d.js"+v+"'").replace("'cleanroom-player.css'","'cleanroom-player.css"+v+"'"),bundled:0}:html?adaptStaticDocument(initial,rel):adaptStaticScript(initial,rel);
    if(result.code===initial) continue;
    await replace(path,result.code);
    if(ledger['/'+rel]) ledger['/'+rel]=digest(result.code);
    counts[html?'documents':'scripts']++;
    counts.bundledConstructors+=result.bundled;
    changed.push({file:rel,bundled:result.bundled});
  }
  await replace(ledgerPath,JSON.stringify(ledger,null,2)+'\n');
  await writeFile(join(out,'viewer-theme-coverage.json'),JSON.stringify({counts,changed},null,2)+'\n');
  return counts;
}
