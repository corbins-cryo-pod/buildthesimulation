// The 3D authored display and separate chart consume the same original record.
// Axis units and sample indices remain explicit; clipping comes from the original solver.
export function renderScopeCanvas(canvas,state,diagnostic,mode="chart",theme="dark"){
 const W=canvas.width,H=canvas.height,x=canvas.getContext("2d");if(!x)return;
 const dark=mode==="screen"||theme==="dark",bg=dark?"#211e1a":"#f0e7d8",fg=dark?"#f0dbb0":"#32281e",grid=dark?"#564d3d":"#b9aa95",trace=dark?"#f8ca51":"#8b520c",trigger=dark?"#a8cdd0":"#2e7182";
 x.fillStyle=bg;x.fillRect(0,0,W,H);const size=Math.max(12,Math.round(W/48)),small=Math.max(11,Math.round(W/58)),f=mode==="screen"?Math.max(20,Math.round(W/48)):size;
 x.font="bold "+f+"px Arial";x.fillStyle=fg;x.textAlign="left";x.textBaseline="top";
 const compact=W<500;const top=compact?36:Math.max(48,Math.round(H*.11)),left=compact?49:Math.max(72,Math.round(W*.075)),right=compact?11:Math.round(W*.045),bottom=compact?39:Math.max(52,Math.round(H*.12)),plotW=W-left-right,plotH=H-top-bottom;
 x.fillText(mode==="screen"?"CH1 · SYNTHETIC":compact?"CH1 · IDEAL":"CH1 · ORIGINAL IDEAL SOLVER",left,7,W-left-right);
 if(!state||!diagnostic?.record){x.font="bold "+Math.max(12,Math.round(W/44))+"px Arial";x.textAlign="center";x.textBaseline="middle";x.fillText(!state?"NO RECOVERED INPUT":diagnostic?.error?"CURRENT CAPTURE REFUSED":"NO CURRENT CAPTURE",W/2,H/2,W*.90);return}
 const r=diagnostic.record,c=r.settings,v=r.voltageV,t=r.timeRelativeS,n=v.length,lo=c.centerV-5*c.voltsDiv,hi=c.centerV+5*c.voltsDiv;
 const px=i=>left+plotW*i/(n-1),py=a=>top+plotH*(hi-a)/(hi-lo);
 x.strokeStyle=grid;x.lineWidth=Math.max(1,W/1000);x.beginPath();for(let i=0;i<=10;i++){const u=left+plotW*i/10,z=top+plotH*i/10;x.moveTo(u,top);x.lineTo(u,top+plotH);x.moveTo(left,z);x.lineTo(left+plotW,z)}x.stroke();
 x.font=small+"px Arial";x.fillStyle=fg;x.textBaseline="middle";x.textAlign="right";
 for(const i of compact?[0,5,10]:[0,2,4,6,8,10])x.fillText((hi-(hi-lo)*i/10).toPrecision(3),left-5,top+plotH*i/10,left-7);
 x.textAlign="left";x.fillText("V",4,top-12);x.textAlign="center";x.textBaseline="top";
 for(const i of compact?[0,5,10]:[0,2,4,6,8,10]){const j=Math.round((n-1)*i/10);x.fillText((t[j]*1000).toPrecision(3),px(j),top+plotH+5,Math.max(36,plotW/(compact?3:6)))}
 x.fillText("ms · trigger-relative",left+plotW/2,H-small-3,plotW);
 x.save();x.beginPath();x.rect(left,top,plotW,plotH);x.clip();
 x.strokeStyle=trigger;x.setLineDash([5,4]);x.beginPath();const tx=px(r.sampling.triggerIndex);x.moveTo(tx,top);x.lineTo(tx,top+plotH);x.stroke();x.setLineDash([]);
 x.strokeStyle=trace;x.lineWidth=Math.max(1.5,W/620);x.beginPath();for(let i=0;i<n;i++)i?x.lineTo(px(i),py(v[i])):x.moveTo(px(i),py(v[i]));x.stroke();
 const cursors=diagnostic.cursors??[];for(const [j,i]of cursors.entries()){x.strokeStyle=j===0?"#ec7859":"#7fc8aa";x.lineWidth=Math.max(1,W/900);x.beginPath();x.moveTo(px(i),top);x.lineTo(px(i),top+plotH);x.stroke()}x.restore();
 if(!compact){x.font="bold "+small+"px Arial";x.fillStyle=fg;x.textAlign="right";x.textBaseline="top";x.fillText((r.measurements.clipCount?"CLIPPED · ":"")+(diagnostic.deltaS*1000).toPrecision(4)+" ms cursor Δ",W-right,8,W*.43)}
}
