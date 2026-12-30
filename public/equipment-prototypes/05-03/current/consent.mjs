// Station-owned, nonblocking explicit replacement consent.
// No native script-pausing confirm; no synthetic affirmative or overlapping request.
export function createReplacementConsent({dialog,title,message,cancel,accept}){
 let pending=null;
 function finish(confirmed){
  const request=pending;if(!request)return false;
  pending=null;
  try{if(dialog.open)dialog.close();}
  catch(error){request.reject(error);return false;}
  request.resolve(confirmed===true);return true;
 }
 accept.addEventListener("click",event=>{if(event.isTrusted===true&&dialog.open)finish(true);});
 cancel.addEventListener("click",event=>{if(event.isTrusted===true&&dialog.open)finish(false);});
 // A real Escape cancel is a negative response. Block the default close so
 // the pending promise is always settled once by this controller.
 dialog.addEventListener("cancel",event=>{event.preventDefault();if(event.isTrusted===true&&dialog.open)finish(false);});
 // Dismissal by document/browser lifecycle or external close never authorizes.
 dialog.addEventListener("close",()=>{if(pending&&!dialog.open)finish(false);});
 return Object.freeze({
  get pending(){return pending!==null},
  ask(repair=false,newWitness=false,grid=false){
   if(pending||dialog.open)throw Error("Another replacement is awaiting consent");
   if(typeof dialog.showModal!=="function"||typeof dialog.close!=="function")throw Error("Explicit replacement dialog unavailable");
   title.textContent=grid?"Replace ideal topography source":repair?"Repair damaged session":newWitness?"Start new AFM teaching record":"Replace current teaching session";
   message.textContent=grid?"Assign this validated exact input grid to the same dry teaching coupon? Prior acquisition will be withdrawn, source bytes remain in the session journal.":repair?"Replace the damaged original record with this validated replay? Export the exact recovery bytes first if needed.":newWitness?"Replace the current record with the original validated AFM witness? Export the current record first if needed.":"Replace the current teaching session with this validated portable input record?";
   accept.textContent=grid?"Assign exact grid":repair?"Repair saved session":newWitness?"Start new original AFM witness":"Replace saved session";
   return new Promise((resolve,reject)=>{
    pending={resolve,reject};
    try{dialog.showModal();if(!dialog.open)throw Error("Explicit replacement dialog did not open");cancel.focus();}
    catch(error){pending=null;try{if(dialog.open)dialog.close();}catch{}reject(error);}
   });
  },
  abort(){return finish(false)}
 });
}
