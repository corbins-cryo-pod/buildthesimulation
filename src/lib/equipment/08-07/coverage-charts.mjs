import {faces,cap,scoreColor} from './coverage-ledger.mjs';
const ns='http://www.w3.org/2000/svg';
const attr=(tag,atts,text)=>{const e=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(atts))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e};
const lum=h=>{const v=h.match(/[0-9a-f]{2}/gi).map(s=>parseInt(s,16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]};
export function markerInk(score){const L=lum(scoreColor(score)),dark=lum('#141311'),light=lum('#fff5df');return (L+.05)/(dark+.05)>(light+.05)/(L+.05)?'#141311':'#fff5df'}
export function mapGeometry(s,result,face){
 if(!faces.includes(face))throw TypeError('Unknown fictional face');
 return result.faces[face].rows.map(p=>({id:p.id,face,x:160+35*p.x,y:159-35*p.y,score:p.score,fill:scoreColor(p.score),ink:markerInk(p.score),matched:p.id===s.site,selected:p.id===s.site&&face===s.face}))
}
export function zoneGeometry(result){
 const out=[];for(const [i,zone]of ['core','middle','rim'].entries())for(const [k,face]of faces.entries()){
  const mean=result.faces[face].zones[i].mean;out.push({zone,face,x:53+i*82+k*28,y:178-138*mean,width:24,height:138*mean,mean})
 }return out
}
export function updateCharts(el,result,s){
 for(const face of faces)el('map-'+face).toggleAttribute('hidden',!result);
 el('zone-chart').toggleAttribute('hidden',!result);
 if(!result){for(const k of ['grid-A','grid-B','zone-bars'])el(k).replaceChildren();el('chart-note').textContent='Current fictional coverage unknown; no map inferred.';return}
 for(const face of faces){
  const a=result.faces[face];el('map-'+face).setAttribute('aria-label','Fictional face '+face+' discrete score map: '+a.above+' of '+a.loci+' at arbitrary threshold. No measured activation.');
  el('grid-'+face).replaceChildren(...mapGeometry(s,result,face).map(p=>{
   const g=attr('g',{'data-site':p.id,'data-face':face,'data-score':p.score,'data-matched':p.matched});
   g.append(attr('title',{},'Face '+face+' '+p.id+' · '+p.score+' / '+cap+' fictional score'));
   g.append(attr('rect',{x:p.x-16,y:p.y-16,width:32,height:32,rx:2,fill:p.fill,class:p.selected?'cell selected':p.matched?'cell matched':'cell'}));
   g.append(attr('text',{x:p.x,y:p.y-2,fill:p.ink,'text-anchor':'middle',class:'locus-id'},p.id),attr('text',{x:p.x,y:p.y+12,fill:p.ink,'text-anchor':'middle',class:'locus-score'},p.score));return g
  }))
 }
 el('zone-bars').replaceChildren(...zoneGeometry(result).map(p=>{const g=attr('g',{'data-zone':p.zone,'data-face':p.face});g.append(attr('title',{},p.zone+' face '+p.face+' mean '+p.mean.toFixed(3)));g.append(attr('rect',{x:p.x,y:p.y,width:p.width,height:p.height,class:'zone-'+p.face}));return g}));
 el('chart-note').textContent='Both faces are independent fictional integer marks. Color and height reflect the same 0–12 index. Zonal mean is normalized to 0–1, not a measured surface, activation threshold or process result.'
}
