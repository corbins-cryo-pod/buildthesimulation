import {connect} from './model.js';
import {start} from './app.js';
async function read(name){
 const response=await fetch(new URL(name,import.meta.url));
 if(!response.ok)throw Error('Cannot load '+name);
 return response.json();
}
window.ready=Promise.all([read('./results.json'),read('./routes.json'),read('../reach/study.json')])
 .then(args=>start(connect(...args))).catch(e=>{
  document.getElementById('status').textContent='Could not load the study. Refresh the page or open the offline copy.';
  console.error(e);
 });
