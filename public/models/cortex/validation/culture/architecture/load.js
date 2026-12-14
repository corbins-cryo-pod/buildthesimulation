import {start} from './app.js';
import {connect} from './study.js';
async function read(path){
 const response=await fetch(new URL(path,import.meta.url));
 if(!response.ok)throw Error('Unable to read the recorded simulations.');
 return response.json();
}
window.ready=Promise.all([read('./study.json'),read('../reach/study.json')]).then(([d,r])=>start(connect(d,r))).catch(e=>{
 const b=document.getElementById('loading');b.hidden=false;b.textContent='Simulation could not load. Please reload the page.';throw e;
});
