import {numbers,unpack,when,evaluate} from './events.js';
import {playback} from './player.js';
async function main(){
 const study=await Promise.all(['study','round-1','round-2','round-3','round-4'].map(async file=>{
  const r=await fetch(new URL('./'+file+'.json',import.meta.url));
  if(!r.ok)throw Error('Unable to load '+file);
  return r.json();
 }));
 const D=study[0];D.records=study.slice(1).flat();
 return playback(D,{numbers,unpack,when,evaluate});
}
window.ready=main().catch(e=>{
 document.getElementById('status').textContent='The saved trials could not be loaded. Reload to try again.';
 console.error(e);return false;
});
