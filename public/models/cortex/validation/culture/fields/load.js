import {start,attach} from './app.js';
async function read(path){
 const r=await fetch(new URL(path,import.meta.url));
 if(!r.ok)throw Error('Could not load the simulations');
 return r.json();
}
window.ready=Promise.all([read('./results.json'),read('../reach/study.json')]).then(([d,r])=>start(attach(d,r))).catch(e=>{
 const box=document.getElementById('loading');box.hidden=false;box.textContent='The recorded responses could not be loaded. Please reload the page.';throw e;
});
