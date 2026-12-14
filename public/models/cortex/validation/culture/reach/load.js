import {start} from './app.js';
window.ready=fetch(new URL('./study.json',import.meta.url)).then(r=>{
  if(!r.ok)throw Error('Could not load replay');
  return r.json();
}).then(start).catch(e=>{
  const notice=document.getElementById('loading');
  notice.hidden=false;notice.textContent='The recorded responses could not be loaded. Please reload the page.';
  throw e;
});
