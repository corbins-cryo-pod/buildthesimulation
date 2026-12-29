/**
 * Presentation pass for the web editions of the independent teaching apps.
 * Original downloadable/packed files are not modified: only rendered output is
 * rewritten. No model, script, embedded dataset or SVG geometry is recolored.
 */
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {readFile, rename, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import postcss from 'postcss';
import {correctArchive08ReferenceLinks} from './equipment-08-02-archive-publication.mjs';
import {correctRevised08ReferenceLinks} from './equipment-08-02-revised-publication.mjs';
import {artworkPath,foundryPath,licensePath,masmanidisNotice,licensed64DArtwork,licensed64DFoundry} from '../src/lib/crystal-palace/foundry/masmanidis-publication.mjs';

const Mark = 'data-bts-technical';
const paletteLink = '/styles/technical-publication.css';
const checksum = text => createHash('sha256').update(text).digest('hex');
const readJSON = async path => JSON.parse(await readFile(path,'utf8'));
const hueRange = (r,g,b) => {
  const max = Math.max(r,g,b), min = Math.min(r,g,b), d = max-min;
  if (!d) return 0;
  const h = max===r ? (g-b)/d : max===g ? 2+(b-r)/d : 4+(r-g)/d;
  return (h*60+360)%360;
};
const roles = /(?:^|[_.#\s\-="'\[])(?:fail|failed|error|warning|danger|good|bad|success|pass|passed|valid|invalid|ready|fault|safe|unsafe|pending|unknown|incompatible|match|on|off|live|thermal|volts?|wavelength|legend|spectrum|signal|trace|dose|substrate|resist|wafer|material|beam|pixel|scientific)(?:$|[\s_.#"':\-\]])/i;
// Preserve pixels, plot marks and physical indicator colors. Normal UI panels
// alongside them can still use the site's paper/graphite tones.
const media = /(?:^|[\s,>+~(]):?(?:global\()?\s*(?:svg|canvas)(?:$|[\s.#:[),])|(?:^|[.#])(?:[\w-]*-)?(?:viewport|raster|heatmap|plot|scope-grid|overlay|reticle)(?:$|[\s.#:[,)])/i;
const paint = /^(?:--[\w-]+|color|background(?:-color|-image)?|border(?:-[\w-]+)?|outline(?:-color)?|(?:box|text)-shadow|accent-color|caret-color)$/;
const noPalette = /^--(?:font|mono|serif|sans|head|title|shadowDepth)/i;

export function warmColor(hex, role='') {
  const val=hex.slice(1);
  if (![3,4,6,8].includes(val.length)) return hex;
  const v=val.length<5?[...val].map(x=>x+x).join(''):val;
  const [r,g,b]=v.match(/../g).map(x=>parseInt(x,16));
  const l=Math.round(.2126*r+.7152*g+.0722*b);
  const hue=hueRange(r,g,b);
  const delta=Math.max(r,g,b)-Math.min(r,g,b);
  // Keep meaningful warm, red and blue status hues; replace green/teal styling.
  if (!(hue>=68 && hue<=205) && !(l>=230 && delta<=40 && !roles.test(role))) return hex;
  let rgb;
  if (l>=238) rgb=[245,241,230];
  else if (l>=218) rgb=[l+4,l+1,l-9];
  else if (l>=155) rgb=[l+8,l+2,l-10];
  else if (l>=93) rgb=[l+9,l+2,l-9];
  else rgb=[l+3,l+1,Math.max(0,l-3)];
  return '#'+rgb.map(x=>Math.min(x,255).toString(16).padStart(2,'0')).join('')+v.slice(6);
}
function warmValue(value,role) {
  // Ignore URL fragments and data URIs, including inline graphical assets.
  return value.replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)|#[0-9a-f]{3,8}(?![\w-])/gi,
    token=>token.startsWith('#')?warmColor(token,role):token);
}
const splitSelectors = text => {
  let stack=0, quote='',start=0,out=[];
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='\\'){i++;continue;}
    if(quote){if(quote===c)quote='';continue;}
    if(c==='"'||c==="'"){quote=c;continue;}
    if(c==='('||c==='[')stack++;
    if(c===')'||c===']')stack--;
    if(c===','&&!stack){out.push(text.slice(start,i));start=i+1;}
  }
  return [...out,text.slice(start)];
};
const addTheme = (sel,dark) => {
  const f=`[data-theme=${dark?'dark':'light'}]`;
  const s=sel.trim();
  return /^(?:html\b|:root\b)/.test(s)?s.replace(/^(?:html\b|:root\b)/,x=>x+f):`html${f} ${s}`;
};

export function restyleCSS(css,{file='virtual.css',theme=true}={}) {
  const tree=postcss.parse(css,{from:file});
  tree.walkDecls(d=>{
    if (!paint.test(d.prop)||noPalette.test(d.prop)) return;
    const sel=d.parent.selector??'';
    if(media.test(sel)||roles.test(sel)||roles.test(d.prop)) return;
    d.value=warmValue(d.value,sel);
  });
  if(theme) tree.walkAtRules('media',at=>{
    const match=at.params.match(/^\(\s*prefers-color-scheme\s*:\s*(light|dark)\s*\)$/i);
    if(!match)return;
    at.walkRules(rule=>{rule.selector=splitSelectors(rule.selector).map(sel=>addTheme(sel,match[1]==='dark')).join(',');});
    at.replaceWith(...at.nodes);
  });
  return tree.toString();
}

function chrome(kind){
  const area=kind==='atlas'||kind==='foundry'?'Foundry':'Equipment register';
  const href=area==='Foundry'?'/simulations/foundry/':'/simulations/equipment/';
  return `<div id="bts-technical-mast"><a class="bts-technical-brand" href="/">Build the Simulation</a><nav aria-label="Build the Simulation"><a href="/devices/">Devices</a><a href="/simulations/equipment/">Equipment</a><a href="/simulations/">Simulations</a><a href="/companies/">Companies &amp; Labs</a><a href="/applications/">Applications</a>${area==='Foundry' ? `<a href="${href}">Foundry</a>` : ''}<button type="button" data-theme-toggle aria-pressed="false">Theme</button></nav></div>`;
}
export function restyleHTML(html,kind,themeScript,file='virtual.html'){
  if (html.includes(`<html ${Mark}=`) || !/<html(?:\s|>)/i.test(html)) throw new Error(`Unexpected technical document: ${file}`);
  // Only the header contains authored style tags; later HTML may contain
  // templates/serialized libraries that resemble markup but are executable data.
  const body=/<body\b[^>]*>/i.exec(html);
  const boundary=body?.index??html.search(/<(?:main|header)\b/i);
  if(boundary<0)throw new Error(`Missing technical document body: ${file}`);
  let head=html.slice(0,boundary), tail=html.slice(boundary);
  const silicon=/^simulations\/(?:masmanidis-64d-foundry|neuropixels-foundry)\//.test(file)?' data-bts-lab="silicon"':'';
  head=head.replace(/<html\b/i,`<html ${Mark}="${kind}"${silicon}`);
  head=head.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style\s*>)/gi,
    (_,open,css,close)=>open+restyleCSS(css,{file})+close);
  if(kind==='atlas'){
    head=head.replace(/content="#143b37"/,'content="#f5f1e6"');
    // The cover illustration is editorial artwork, not workflow geometry.
    const plate=tail.indexOf('<figure class="plate">'), end=tail.indexOf('</figure>',plate);
    if(plate>=0&&end>plate)tail=tail.slice(0,plate)+warmValue(tail.slice(plate,end))+tail.slice(end);
  }
  const boot=`<link rel="stylesheet" href="${paletteLink}"><script>${themeScript}</script>`;
  if(/<\/head\s*>/i.test(head)) head=head.replace(/<\/head\s*>/i,m=>boot+m);
  else head+=boot;
  const skip=/^(<body\b[^>]*>\s*)(<a\b(?=[^>]*\bclass=["']skip(?:["'\s]))[^>]*>[\s\S]*?<\/a>\s*)?/i.exec(tail);
  const i=skip?.[0].length??0;
  return head+tail.slice(0,i)+chrome(kind)+tail.slice(i);
}

const hash = async path=>checksum(await readFile(path));
const optionalBytes=async path=>{
  try{return await readFile(path);}
  catch(e){if(e.code==='ENOENT')return null;throw e;}
};
const atomic = async (path,text)=>{
  // Astro can copy or link static inputs; never mutate the original inode.
  const tmp=join(dirname(path),'.bts-publishing-'+path.split(/[\\/]/).at(-1));
  await writeFile(tmp,text);await rename(tmp,path);
};
const pathFromURL = url => {
  if(!/^\/(?:[\w-]+\/)+$/.test(url)) throw new Error(`Invalid technical route: ${url}`);
  return url.slice(1)+'index.html';
};

export async function brandTechnicalPublication(root, out){
  const ledger=await readJSON(join(root,'src/data/foundry-atlas/lab-releases.json'));
  const proto=await readJSON(join(root,'src/data/equipment-prototypes-2026-11-27.json'));
  const revised=await readJSON(join(root,'payloads/equipment-revised/manifest.json'));
  const updates=await readJSON(join(root,'payloads/phase4-static/manifest.json'));
  const jobs=[
    // Only brand a standalone public source. The combined Foundry and
    // its legacy redirects are Astro pages and already have their own layout.
    ...(existsSync(join(root,'public/simulations/foundry/atlas/index.html'))
      ? [{kind:'atlas',path:'simulations/foundry/atlas/index.html'}] : []),
    ...Object.values(ledger).map(x=>({kind:'foundry',path:pathFromURL(x.url),sha:x.sha256})),
    ...proto.devices.map(x=>({kind:'equipment',path:pathFromURL(x.href),sha:x.sha256})),
    ...revised.files.filter(x=>/\.(?:html|css)$/i.test(x.path)).map(x=>({kind:'equipment',path:'equipment-revised/'+x.path,sha:x.sha256})),
    ...updates.files.filter(x=>/^equipment-phase4\/.*\.(?:html|css)$/i.test(x.path)).map(x=>({kind:'equipment',path:x.path,sha:x.sha256}))
  ];
  // Canonical tokens, namespaced because old apps each own their own CSS variables.
  const canonical=postcss.parse(await readFile(join(root,'public/styles/theme.css'),'utf8'));
  const aliases=canonical.nodes.filter(n=>n.type==='rule'&&[':root','html[data-theme="dark"]'].includes(n.selector)).map(n=>{
    const rule=n.clone();
    rule.nodes=rule.nodes.filter(d=>d.type==='decl'&&d.prop.startsWith('--'));
    rule.walkDecls(d=>{d.prop='--bts-site-'+d.prop.slice(2);d.value=d.value.replaceAll('var(--','var(--bts-site-');});
    return rule.toString();
  }).join('\n');
  const theme=(await readFile(join(root,'public/scripts/theme.js'),'utf8')).trim();
  const sheet=await readFile(join(root,'public'+paletteLink),'utf8');
  await atomic(join(out,paletteLink.slice(1)),aliases+'\n'+sheet);
  const verify={};
  // Astro copies the historical public inputs before this hook. Annotate
  // only the served copy, preserving its pinned source inode and bytes.
  // Unrelated scoped publication fixtures do not contain this artwork.
  const rawSource=await optionalBytes(join(root,'public',artworkPath));
  const rawServed=await optionalBytes(join(out,artworkPath));
  const hasFoundry=jobs.some(job=>job.path===foundryPath);
  let sourceNotice=null;
  if(rawSource!==null||rawServed!==null||hasFoundry){
    if(rawSource===null||rawServed===null||!rawSource.equals(rawServed))throw new Error('Missing or changed Masmanidis source artwork copy');
    sourceNotice=masmanidisNotice(root);
    const servedNotice=await readFile(join(out,licensePath));
    if(!servedNotice.equals(Buffer.from(sourceNotice,'utf8')))throw new Error('Masmanidis served source license drift');
    const licensed=licensed64DArtwork(rawServed.toString('utf8'),sourceNotice);
    await atomic(join(out,artworkPath),licensed);
    verify['/'+artworkPath]=checksum(licensed);
    verify['/'+licensePath]=checksum(servedNotice);
  }
  for(const job of jobs){
    const file=join(out,job.path);
    const b=await readFile(file);
    // The pinned evidence is checked before the presentation layer is added.
    if(job.sha&&checksum(b)!==job.sha)throw new Error(`Technical source drift: ${job.path}`);
    const original=b.toString('utf8');
    const licensed=job.path===foundryPath?licensed64DFoundry(original,sourceNotice):original;
    const corrected=correctRevised08ReferenceLinks(correctArchive08ReferenceLinks(licensed,job),job);
    const dressed=job.path.endsWith('.css')?restyleCSS(corrected,{file:job.path}):restyleHTML(corrected,job.kind,theme,job.path);
    if(dressed!==original)await atomic(file,dressed);
    verify['/'+job.path]=checksum(dressed);
  }
  verify[paletteLink]=await hash(join(out,paletteLink.slice(1)));
  await writeFile(join(out,'technical-publication.json'),JSON.stringify(verify,null,2)+'\n');
  return jobs.length;
}
