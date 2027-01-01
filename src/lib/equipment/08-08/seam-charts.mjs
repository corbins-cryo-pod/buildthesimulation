import {drafts,sites,edges,sitePosition} from './seam-ledger.mjs';
const NS='http://www.w3.org/2000/svg';
function node(tag,attrs={},text){const n=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))if(v!==undefined)n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n}
function ring(svg,record,state,draft){
 svg.replaceChildren();svg.toggleAttribute('hidden',!record);if(!record)return;
 svg.append(node('rect',{x:0,y:0,width:400,height:260,class:'mark-paper'}));
 const translate=([x,z])=>[200+x*300,110+z*260];
 for(const [i,p]of sites.entries()){
  const [x,y]=translate(sitePosition(p)),horizontal=p.edge==='North'||p.edge==='South',w=horizontal?21:17,h=horizontal?15:12;
  const n=node('rect',{x:x-w/2,y:y-h/2,width:w,height:h,class:'mark-cell '+(record.rows[i].mark?'marked':'unmarked')+(state.site===p.id?' matched':''),'data-site':p.id,'data-draft':draft});n.append(node('title',{},p.id+' · '+p.edge+' · '+(record.rows[i].mark?'marked':'unmarked')));svg.append(n)
 }
 for(const [word,x,y]of [['North',200,19],['East',382,113],['South',200,213],['West',18,113]])svg.append(node('text',{x,y,'text-anchor':'middle',transform:word==='East'||word==='West'?'rotate('+(word==='East'?90:-90)+' '+x+' '+y+')':undefined},word));
 svg.append(node('text',{x:200,y:104,'text-anchor':'middle',class:'mark-heading'},'Draft '+draft));
 svg.append(node('text',{x:200,y:127,'text-anchor':'middle'},record.covered+' / '+sites.length+' marks'));
 svg.append(node('text',{x:200,y:237,'text-anchor':'middle'},record.gapRuns+' gap runs · longest '+record.longestGap));
}
export function updateCharts(el,result,state){
 for(const draft of drafts)ring(el('chart-'+draft.toLowerCase()),result?.drafts[draft],state,draft);
 const t=el('chart-note');t.textContent=result?'Compare the same numbered loci. Gold = marked; charcoal = unmarked. The outlined locus is matched on both drafts. A closed outline is not a physical seal.':'No verified fictional outlines.';
 const body=el('edge-table');body.replaceChildren();if(!result)return;
 for(const edge of edges){const row=document.createElement('tr');for(const [i,value]of [edge,...drafts.map(d=>{const x=result.drafts[d].spans.find(p=>p.edge===edge);return x.covered+' / '+x.total})].entries()){const n=document.createElement(i===0?'th':'td');if(i===0)n.scope='row';n.textContent=value;row.append(n)}body.append(row)}
}
