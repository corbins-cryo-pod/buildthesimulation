const NS='http://www.w3.org/2000/svg';
const item=(svg,tag,attrs={},txt)=>{const n=svg.ownerDocument.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,String(v));if(txt!==undefined)n.textContent=String(txt);return n};
const put=(svg,tag,attrs,txt)=>{const n=item(svg,tag,attrs,txt);svg.appendChild(n);return n};
const text=(svg,x,y,v,cl='')=>put(svg,'text',{x,y,class:cl,'text-anchor':'middle'},v);
const rect=(svg,x,y,w,h,cl,attrs={})=>put(svg,'rect',{x,y,width:w,height:h,class:cl,...attrs});
export function renderPlates({projection,network,trace},r){
 const o=r.original,p=r.plate;
 for(const s of [projection,network,trace])s.replaceChildren();
 for(let v=0;v<=50;v+=10){const y=258-v*3.6;put(projection,'line',{x1:52,x2:520,y1:y,y2:y,class:'gridline'});text(projection,26,y+6,v,'tick')}
 if(o.present)for(const [i,n]of o.authoredAu.entries()){const x=94+i*112,h=o.displayAu[i]*3.6;rect(projection,x-30,258-h,60,h,n>50?'above-bar':'value-bar');text(projection,x,250-h,n+(n>50?'*':''));text(projection,x,289,i+1,'tick')}
 else text(projection,280,155,'Source absent','chart-note');
 text(network,280,25,'Fictional fixed coordinate board','chart-note');
 for(let i=0;i<6;i++)text(network,93+i*77,57,i+1,'tick');
 for(let j=0;j<4;j++)text(network,27,102+j*78,['A','B','C','D'][j],'tick');
 for(const [i,v]of p.records.entries()){const x=56+i%6*77,y=74+Math.floor(i/6)*78;const cl=v.source===null?'unknown-cell':v.member?'included-cell':'excluded-cell';rect(network,x,y,74,74,cl,{'data-cell':v.id});if(v.id===p.selected.id)rect(network,x+2,y+2,70,70,'selected-cell');text(network,x+37,y+27,v.id,'cell-label');text(network,x+37,y+58,v.source===null?'—':v.source+(v.above?'*':''),'cell-label')}
 for(let j=0;j<4;j++){const y=55+j*63,rows=p.records.filter(v=>v.row==='ABCD'[j]&&v.member),known=rows.filter(v=>v.source!==null),missing=rows.length-known.length;text(trace,24,y+24,'ABCD'[j]);rect(trace,55,y,known.length*49,32,'value-bar');rect(trace,55+known.length*49,y,missing*49,32,'unknown-cell');text(trace,405,y+24,'K '+known.length,'chart-note');text(trace,505,y+24,'M '+missing,'chart-note')}
}
export function renderTable(dom,p){const doc=dom.ownerDocument;dom.replaceChildren(...p.records.map(v=>{const row=doc.createElement('tr');if(v.id===p.selected.id)row.dataset.selected='true';for(const x of [v.id,v.source??'Unknown',v.display??'Unknown',v.above?'Yes':'No',v.member?'Included':'Excluded']){const td=doc.createElement('td');td.textContent=String(x);row.append(td)}return row}))}
export function renderMonitor(canvas,r,dark){
 const g=canvas.getContext('2d'),o=r.original;g.fillStyle=dark?'#302f2d':'#e8dfce';g.fillRect(0,0,canvas.width,canvas.height);g.fillStyle=dark?'#f0e7d5':'#302d28';g.font='bold 34px BTS Gothic,Arial,sans-serif';g.textAlign='center';g.fillText('DETACHED FIXED CHART '+o.tag,canvas.width/2,48);g.font='25px BTS Gothic,Arial,sans-serif';
 if(o.present){for(let k=0;k<=50;k+=10){const y=350-k*5;g.strokeStyle=dark?'#817969':'#a59a85';g.beginPath();g.moveTo(66,y);g.lineTo(600,y);g.stroke();g.fillStyle=dark?'#f0e7d5':'#302d28';g.fillText(k,33,y+8)}
 for(const [i,v]of o.authoredAu.entries()){const x=129+i*132,h=o.displayAu[i]*5;g.fillStyle=v>50?'#b7854f':dark?'#99adb2':'#60777a';g.fillRect(x-38,350-h,76,h);g.fillStyle=dark?'#f0e7d5':'#302d28';g.fillText(v+(v>50?'*':''),x,340-h);g.fillText(i+1,x,389)}
 }else g.fillText('NO SOURCE VALUES',canvas.width/2,230);
 g.fillStyle=dark?'#f0e7d5':'#302d28';g.font='21px BTS Gothic,Arial,sans-serif';g.fillText('Arbitrary values · * above display ceiling · no sample',canvas.width/2,430);
}
export function markerCanvas(doc,id){const c=doc.createElement('canvas');c.width=192;c.height=96;const g=c.getContext('2d');g.fillStyle='#e8dfce';g.fillRect(0,0,192,96);g.strokeStyle='#302d28';g.lineWidth=5;g.strokeRect(3,3,186,90);g.fillStyle='#302d28';g.font='bold 46px BTS Gothic,Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(id,96,48);return c}
