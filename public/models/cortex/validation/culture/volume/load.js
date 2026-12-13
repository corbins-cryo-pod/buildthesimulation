import {start} from './player.js';
async function read(name){
 const r=await fetch(new URL('./'+name+'.json',import.meta.url));
 if(!r.ok)throw Error('Unable to read '+name);
 return r.json();
}
window.ready=read('culture').then(d=>start(d,read)).catch(e=>{
 document.getElementById('progress').textContent='The simulation data could not load. Reload to retry.';
 console.error(e);return false;
});
