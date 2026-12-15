import {start} from './app.js';
import {readCulture} from './model.js';
async function load(key){
 const r=await fetch(new URL(key+'.json',import.meta.url));
 if(!r.ok)throw Error('Cannot read culture '+key);
 return readCulture(await r.json());
}
window.ready=Promise.all(['A','B','C'].map(load)).then(start).catch(e=>{
 document.getElementById('status').textContent='Could not load the study. Refresh or use the offline viewer.';
 console.error(e);
});
