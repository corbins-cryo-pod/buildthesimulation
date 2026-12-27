// An archive and an active save are different storage systems. This gate
// guarantees archive-first replacement, not a fictitious cross-database
// transaction. If the second write fails, the original remains the active run;
// archive retention is idempotent for the identical snapshot.
export function resetTransaction({capture,archive,commit,onFailure}){
  let ticket=null;
  function run(){
    if(ticket)return ticket.promise;
    const attempt={cancelled:false,promise:null};
    ticket=attempt;
    attempt.promise=(async()=>{
      let frozen;
      try{
        frozen=capture(); // synchronous snapshot before any asynchronous work
        await archive(frozen);
        if(attempt.cancelled)return false;
        // Commit must be synchronous: no user input between the final storage
        // comparison, replacement write and installation of the new state.
        return commit(frozen)===true;
      }catch(error){
        if(!attempt.cancelled)onFailure?.(error,frozen);
        return false;
      }
    })().finally(()=>{if(ticket===attempt)ticket=null;});
    return attempt.promise;
  }
  return {run,invalidate(){if(ticket)ticket.cancelled=true;},
    get pending(){return !!ticket&&!ticket.cancelled;}};
}
