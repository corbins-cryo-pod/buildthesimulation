import {documents, localRoute} from './sections.js';
import '../../styles/biohybrid.css';
import '../../styles/axon-interface.css';
import '../../styles/sim-hero.css';

// One source of truth for every methods chapter and question. Import only
// the article from the site's static, same-origin edition. Keep disclosures,
// source anchors and tables, without duplicating a second site header.
const editions=new Map();
export async function read(id) {
  if (editions.has(id)) return editions.get(id);
  const [title,url]=documents[id];
  const res=await fetch(url);
  if (!res.ok || new URL(res.url).origin!==location.origin) throw Error('Could not load '+title+'.');
  const dom=new DOMParser().parseFromString(await res.text(),'text/html');
  const article=dom.querySelector('article.bh-methods,.ax-methods');
  if (!article) throw Error('The article is unavailable.');
  for(const node of article.querySelectorAll('script,style,link,iframe'))node.remove();
  for(const el of article.querySelectorAll('[id]')) el.id='ref-'+el.id;
  for(const h of article.querySelectorAll('h1')) {
    const heading=document.createElement('h2');
    heading.className=h.className+' bi-reference-title';
    heading.append(...h.childNodes);h.replaceWith(heading);
  }
  for(const a of article.querySelectorAll('a[href]')) {
    const target=new URL(a.getAttribute('href'),res.url);
    if(target.origin===location.origin) {
      const local=localRoute(target.pathname,target.hash);
      a.href=local ? '#'+local : target.href;
    } else if(/^https?:$/.test(target.protocol)){
      a.target='_blank';a.rel='noopener noreferrer';
    }
  }
  const imported=document.importNode(article,true);
  editions.set(id,imported);
  return imported;
}
