import {start} from './app.js';
const read=async f=>{
 const res=await fetch(new URL(f,import.meta.url));
 if(!res.ok)throw Error('Missing replay data');
 return res.json();
};
window.ready=Promise.all([read('./study.json'),read('../volume/culture.json')]).then(([D,C])=>start(D,C)).catch(e=>{
 document.getElementById('loading').textContent='The replay could not be loaded. Reload this page to try again.';throw e;
});
