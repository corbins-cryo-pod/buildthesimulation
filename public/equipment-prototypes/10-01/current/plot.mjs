// Native technical canvas drawing; exact original arrays, display only.
const PALETTES={dark:{bg:"#24221e",ink:"#f0e3cd",grid:"#746956",a:"#dfbf8c",b:"#a9c8cf"},light:{bg:"#e9dfcd",ink:"#3c3126",grid:"#baa990",a:"#75512b",b:"#436b76"}};
const label=(x,s,a,b,{size=13,align="left",font="BTS Century",color}={})=>{x.font=size+'px "'+font+'",Georgia,serif';x.textAlign=align;x.textBaseline="middle";if(color)x.fillStyle=color;x.fillText(s,a,b)};
const number=v=>{if(Math.abs(v)<1e-12)return "0";return Number(v.toPrecision(4)).toString()};
export function plotSeries(r){if(!r)return null;const ic=r.parameters.mode==="IC",c=r.columns,units=ic?"mV":"pA",factor=ic?1000:1e12;
 return {time:c.timeS.map(v=>v*1000),primary:c.primaryOutputV,response:(ic?c.electrodeV:c.currentA).map(v=>v*factor),node:c.membraneV.map(v=>v*1000),units,title:ic?"Ideal series + RC response":"Ideal analytical current",primaryTitle:"Ideal scaled output · no hardware"}
}
function plot(y,series,width,height,x,P,{unit,title,color,lo=null,hi=null,last=false}={}){
 const a=series[0],t=series[1],R=20,T=y+30,B=y+height-28,h=B-T,tickSize=14;
 let min=lo??Math.min(...a),max=hi??Math.max(...a);if(max<=min){const q=Math.max(1,Math.abs(min)*.1);min-=q;max+=q}else if(lo===null&&hi===null){const e=(max-min)*.06;min-=e;max+=e}
 // Keep exact original mathematical tick values, range and five time divisions.
 // Measure their actual same-family native width, including long near-zero labels.
 x.font=tickSize+'px "BTS Century",Georgia,serif';
 const maxYWidth=Math.max(...[0,.5,1].map(r=>x.measureText(number(max-r*(max-min))).width));
 const L=Math.max(72,Math.ceil(maxYWidth)+14),w=width-L-R;
 if(w<40||h<35)return;
 const xx=k=>L+(t[k]-t[0])/(t.at(-1)-t[0])*w,yy=v=>B-(v-min)/(max-min)*h;
 // Preserve the same title, typeface and unit; only align the header to
 // the canvas edges at supported narrow widths when normal spacing would overlap.
 x.font='14px "BTS Gothic",Georgia,serif';const titleWidth=x.measureText(title).width;
 x.font='13px "BTS Century",Georgia,serif';const unitWidth=x.measureText(unit).width;
 const headerFits=L+titleWidth+6<=width-R-unitWidth;
 label(x,title,headerFits?L:8,y+10,{size:14,font:"BTS Gothic",color:P.ink});label(x,unit,width-(headerFits?R:8),y+10,{size:13,align:"right",color:P.ink});
 x.strokeStyle=P.grid;x.lineWidth=1;
 for(let i=0;i<=4;i++){let r=i/4,px=L+r*w,py=T+r*h;x.beginPath();x.moveTo(L,py);x.lineTo(width-R,py);x.moveTo(px,T);x.lineTo(px,B);x.stroke();if(i%2===0||i===4)label(x,number(max-r*(max-min)),L-7,py,{size:tickSize,align:"right",color:P.ink});label(x,number(t[0]+r*(t.at(-1)-t[0])),px,B+11,{size:tickSize,align:"center",color:P.ink})}
 x.save();x.beginPath();x.rect(L,T,w,h);x.clip();x.strokeStyle=color;x.lineWidth=1.7;x.beginPath();for(let i=0;i<a.length;i++){const px=xx(i),py=yy(a[i]);if(i===0)x.moveTo(px,py);else x.lineTo(px,py)}x.stroke();x.restore();
 if(last)label(x,"Time (ms)",L+w/2,y+height-3,{size:13,align:"center",color:P.ink});
}
export function renderRCCanvas(canvas,state,diagnostic,theme){const x=canvas.getContext("2d"),w=canvas.width,h=canvas.height,P=PALETTES[theme]??PALETTES.dark;x.fillStyle=P.bg;x.fillRect(0,0,w,h);const r=diagnostic?.record,s=plotSeries(r);
 if(!state||!s){label(x,"No current mathematical sweep",w/2,h/2,{size:16,align:"center",color:P.ink});return}
 const ph=Math.floor((h-20)/2);plot(4,[s.response,s.time],w,ph,x,P,{unit:s.units,title:s.title,color:P.a});plot(4+ph+8,[s.primary,s.time],w,ph,x,P,{unit:"V",title:s.primaryTitle,color:P.b,last:true,lo:-10,hi:10});
}
