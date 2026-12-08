export function createHologramLibrary(refresh) {
  let rows=[], lookup=new Map(), job=null, ready=false, error=false;
  let kind='neurons', group=null, page=0, query='';
  async function load() {
    if(job || ready)return;
    const request=new AbortController();
    job=request;error=false;
    try {
      const response=await fetch('/simulations/crystal-palace/holograms/catalog.json',{signal:request.signal});
      if(!response.ok)throw Error();
      const entries=await response.json();
      if(request.signal.aborted)return;
      lookup=new Map(entries.map(row=>[row.id,row]));
      rows=entries;ready=true;
    } catch { if(!request.signal.aborted)error=true; }
    finally {job=null;if(!request.signal.aborted)refresh();}
  }
  function view() {
    const collection=rows.filter(row=>row.library===kind), groups=new Map();
    for(const row of collection)groups.set(row.group,(groups.get(row.group)??0)+1);
    const search=query.toLowerCase().trim();
    const listing=group!==null || !!search;
    const items=listing?collection
      .filter(row=>(!group || group===row.group) && (!search || [row.label,row.id,row.detail,row.group].join(' ').toLowerCase().includes(search)))
      .map(row=>[row.label,'hologram:'+row.id,{detail:row.detail,disabled:row.format==='record'}]):
      [['All '+(kind==='devices'?'devices':'neurons'),'library:all',{detail:collection.length+' entries'}],
        ...Array.from(groups,([name,count])=>[name,'library:group:'+name,{detail:count+' entries'}])];
    const pages=Math.max(1,Math.ceil(items.length/8));page=Math.min(page,pages-1);
    return {title:kind==='neurons'?'Neuron atlas':'Neural devices',group,listing,items:items.slice(page*8,page*8+8),
      total:items.length,page,pages,ready,error,query};
  }
  return {
    view,get:id=>lookup.get(id),
    open(value){kind=value;group=null;page=0;query='';load();},
    search(text){query=text;page=0;},
    navigate(action){
      if(action==='retry'){load();return;}
      if(action==='next'){page++;return;}
      if(action==='prev'){page=Math.max(0,page-1);return;}
      group=action==='groups'?null:action==='all'?'':action.slice(6);page=0;query='';
    },
    dispose(){job?.abort();}
  };
}
