import { screen } from './pulse.js';
import { loadFiniteContact } from '../cortex/finite-contact.js';
self.onmessage=async({data})=>{
  try {
    const field=await loadFiniteContact();
    self.postMessage(screen(field,data.cells,data.pulse));
  } catch (e) { self.postMessage({error:e.message}); }
};
