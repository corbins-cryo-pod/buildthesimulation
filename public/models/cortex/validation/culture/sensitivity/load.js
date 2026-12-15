import {start} from './app.js';
window.ready=fetch(new URL('results.json',import.meta.url)).then(response=>{
 if(!response.ok)throw new Error('Missing sensitivity data');
 return response.json();
}).then(start).catch(error=>{
 document.getElementById('title').textContent='Comparison data unavailable. Reload to try again.';
 throw error;
});
