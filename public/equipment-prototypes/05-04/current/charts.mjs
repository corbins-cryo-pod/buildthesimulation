const NS='http://www.w3.org/2000/svg';
const make=(tag,attrs={},value=null)=>{const n=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,String(v));if(value!==null)n.textContent=value;return n};
const append=(svg,tag,attrs,value)=>svg.append(make(tag,attrs,value));
const fmt=n=>Math.abs(n)>0&&Math.abs(n)<.001?n.toExponential(1):Number(n.toPrecision(4)).toString();
const dashes={65:'',70:'7 4',75:'2 4'};
function frame(svg,{w=640,h=218,minX,maxX,minY,maxY,xTicks,yTicks,xTitle,yTitle,title}){
 svg.replaceChildren();svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
 const x0=65,y0=25,x1=w-17,y1=h-37,X=x=>x0+(x-minX)/(maxX-minX)*(x1-x0),Y=y=>y1-(y-minY)/(maxY-minY)*(y1-y0);
 append(svg,'text',{x:x0,y:15,class:'plot-text'},title);
 for(const x of xTicks){append(svg,'line',{x1:X(x),x2:X(x),y1:y0,y2:y1,class:'plot-grid'});append(svg,'text',{x:X(x),y:y1+16,'text-anchor':'middle',class:'plot-text'},fmt(x))}
 for(const y of yTicks){append(svg,'line',{x1:x0,x2:x1,y1:Y(y),y2:Y(y),class:'plot-grid'});append(svg,'text',{x:x0-8,y:Y(y)+4,'text-anchor':'end',class:'plot-text'},fmt(y))}
 append(svg,'line',{x1:x0,x2:x1,y1:y1,y2:y1,class:'plot-axis'});append(svg,'line',{x1:x0,x2:x0,y1:y0,y2:y1,class:'plot-axis'});
 append(svg,'text',{x:(x0+x1)/2,y:h-5,'text-anchor':'middle',class:'plot-text'},xTitle);
 append(svg,'text',{x:14,y:(y0+y1)/2,transform:`rotate(-90 14 ${(y0+y1)/2})`,'text-anchor':'middle',class:'plot-text'},yTitle);
 return {X,Y,x0,x1,y0,y1,svg};
}
function blank(svg,title){svg.replaceChildren();append(svg,'text',{x:24,y:28,class:'plot-text'},title);append(svg,'text',{x:24,y:64,class:'plot-text'},'No verified data available.')}
function curve(f,rows,xKey,yKey,{cls='prediction',dash='',wrap=false}={}){
 let last=null,segments=[];
 for(const r of rows){const y=r[yKey];if(!Number.isFinite(y)||!Number.isFinite(r[xKey])){last=null;continue}const p=`${f.X(r[xKey]).toFixed(3)},${f.Y(y).toFixed(3)}`;segments.push((last===null||wrap&&Math.abs(y-last)>180?'M':'L')+p);last=y;}
 if(segments.length)append(f.svg,'path',{d:segments.join(' '),class:cls,'stroke-dasharray':dash});
}
export function spectra(psi,delta,captures,report){
 const rows=report?.input?.rows??Object.values(captures??{}).filter(Boolean).flatMap(c=>c.rows);
 const prediction=report?.fit?.residuals??[];
 if(!rows.length){blank(psi,'Ψ · amplitude ratio');blank(delta,'Δ · wrapped phase');return}
 for(const [svg,key,pred,top,tick,title,wrap]of [[psi,'psiDeg','predPsiDeg',90,15,'Ψ · amplitude ratio',false],[delta,'deltaDeg','predDeltaDeg',360,60,'Δ · phase difference',true]]){
  const f=frame(svg,{minX:380,maxX:900,minY:0,maxY:top,xTicks:[380,500,600,700,800,900],yTicks:Array.from({length:top/tick+1},(_,i)=>i*tick),xTitle:'Wavelength (nm)',yTitle:'Degrees',title});
  for(const a of [65,70,75]){
   const obs=rows.filter(r=>r.angleDeg===a),pr=prediction.filter(r=>r.angleDeg===a);
   if(pr.length)curve(f,pr,'wavelengthNm',pred,{cls:'prediction trace'+a,dash:dashes[a],wrap});
   for(const r of obs){if(r[key]!==null&&Number.isFinite(r[key]))append(svg,'circle',{cx:f.X(r.wavelengthNm),cy:f.Y(r[key]),r:2.6,class:'observed trace'+a})}
  }
 }
}
export function profile(svg,report){
 if(!report){blank(svg,'Thickness search');return}
 const fit=report.fit,p=fit.profile,yMax=Math.max(.1,...p.map(x=>x.rmsDeg)),xMin=fit.diagnostics.rangeNm[0],xMax=fit.diagnostics.rangeNm[1];
 const f=frame(svg,{h:242,minX:xMin,maxX:xMax,minY:0,maxY:yMax,xTicks:[0,200,400,600,800,1000],yTicks:[0,yMax/4,yMax/2,yMax*3/4,yMax],xTitle:'Thickness (nm)',yTitle:'RMS (°)',title:'Thickness search · fixed n, k'});
 curve(f,p,'thicknessNm','rmsDeg',{cls:'profile-line'});
 for(const c of fit.diagnostics.candidates)append(svg,'circle',{cx:f.X(c.thicknessNm),cy:f.Y(c.rmsDeg),r:4,class:'candidate'});
 append(svg,'circle',{cx:f.X(fit.thicknessNm),cy:f.Y(fit.rmsDeg),r:5,class:'candidate'});
}
export function residuals(svg,report){
 if(!report){blank(svg,'Residuals · Ψ and wrapped Δ');return}
 const data=report.fit.residuals,mag=Math.max(.00001,...data.flatMap(r=>[Math.abs(r.psiResidualDeg??0),Math.abs(r.deltaResidualDeg??0)])),h=mag*1.08;
 const f=frame(svg,{minX:380,maxX:900,minY:-h,maxY:h,xTicks:[380,500,600,700,800,900],yTicks:[-h,-h/2,0,h/2,h],xTitle:'Wavelength (nm)',yTitle:'Residual (°)',title:'Residuals · Ψ solid, wrapped Δ dashed'});
 for(const a of [65,70,75]){
  const rows=data.filter(r=>r.angleDeg===a);curve(f,rows,'wavelengthNm','psiResidualDeg',{cls:'prediction trace'+a});
  curve(f,rows,'wavelengthNm','deltaResidualDeg',{cls:'prediction trace'+a,dash:'5 4'});
  if(rows.length===1){for(const k of ['psiResidualDeg','deltaResidualDeg'])if(Number.isFinite(rows[0][k]))append(svg,'circle',{cx:f.X(rows[0].wavelengthNm),cy:f.Y(rows[0][k]),r:3,class:'candidate'})}
 }
}
