// Each search mode has a fixed upstream. Only the search text is forwarded.
export async function onRequestGet({request}) {
  const params=new URL(request.url).searchParams;
  const q=params.get('q')?.trim(), papers=params.get('source')==='papers';
  if(!q || q.length>512)return Response.json({error:'Enter up to 512 characters.'},{status:400});
  const upstream=papers ? new URL('https://www.ebi.ac.uk/europepmc/webservices/rest/search') : new URL('https://wiby.me/json/');
  upstream.search=new URLSearchParams(papers?{query:q,format:'json',resultType:'core',pageSize:'8'}:{q});
  try {
    // Older Pages compatibility dates support manual redirects. Treat a redirect
    // as an upstream error without following it to a different origin.
    const response=await fetch(upstream.href,{redirect:'manual',signal:AbortSignal.timeout(papers?22000:9000),
      headers:{Accept:'application/json'}});
    if(!response.ok)return Response.json({error:'Web index returned HTTP '+response.status+'.'},{status:502});
    const rows=await response.json();
    if(papers){
      if(!Array.isArray(rows.resultList?.result))throw Error();
      const items=rows.resultList.result.slice(0,8).map(p=>({
        title:p.title,source:p.source,id:p.id,pubYear:p.pubYear,
        journalTitle:p.journalTitle || p.journalInfo?.journal?.title,abstractText:String(p.abstractText||'').slice(0,16000)
      }));
      return Response.json({items},{headers:{'Cache-Control':'no-store'}});
    }
    if(!Array.isArray(rows))throw Error();
    const items=[];
    for(const row of rows){
      try {
        const url=new URL(row.URL);
        if(!['http:','https:'].includes(url.protocol)||url.username||url.password)continue;
        items.push({title:String(row.Title||url.hostname).slice(0,300),url:url.href,
          snippet:String(row.Description||row.Snippet||'').slice(0,500)});
        if(items.length===8)break;
      } catch {}
    }
    return Response.json({items},{headers:{'Cache-Control':'no-store'}});
  } catch {return Response.json({error:'Web search is temporarily unavailable.'},{status:503});}
}
