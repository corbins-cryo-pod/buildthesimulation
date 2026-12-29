// Only full-width, bank-aligned windows. IMRO type 1110 mode 2, group A=B.
// Inverse mapping is built once in the specimen. A geometric index is never
// interpreted as an amplifier channel.
export function route1110(bank,channel){
 if(!Number.isInteger(bank)||bank<0||bank>=16||!Number.isInteger(channel)||channel<0||channel>=384)throw RangeError('NP1110 bank or channel');
 const odd=channel%2,group=2*Math.floor(channel/32)+odd;
 const pair=[[0,3,1,2],[1,2,0,3]][bank%2][group%4];
 const lane=((channel>>1)&1)^((bank>>2)&1)^odd,slot=(channel>>2)&7;
 const column=pair*2+lane,row=bank*48+8*(group>>2)+(odd?7-slot:slot);
 return {bank,group,channel,row,column,index:row*8+column};
}
export function beam1110(d,forceUN=1,E=169){
 const {width:w,thickness:t,length:L,taper}=d;
 // Load at the shoulder, not the mathematical point of a zero-width tip.
 const span=(L-taper)*1e-6;
 return [w*t**3/12,t*w**3/12].map((I,i)=>{
   const EI=E*1e9*I*1e-24,k=3*EI/span**3;
   return {axis:i?'z':'x',load:i?'x':'z',Ium4:I,EINm2:EI,stiffnessNm:k,deflectionUm:forceUN/k};
 });
}
export function bench1110(spec,index,bank,loadM=27.2,forceUN=1,E=169){
 const site=spec.sites[index],d=spec.dimensions,chain=spec.circuit;
 if(!(loadM>0&&E>0&&forceUN>=0)||!site||!chain.routing[bank])throw RangeError('Invalid bench state');
 const route=chain.routing[bank].find(([id])=>id===site.terminal);
 const loss=Z=>({ratioPct:100*Z/(loadM*1e6),resistivePct:100*Z/(Z+loadM*1e6)});
 const {electrodeUV,ampUV,testOhm,baselineUV,baselineOhm}=chain.ye;
 const ultra=Math.hypot(electrodeUV,ampUV),original=Math.hypot(baselineUV,ampUV);
 return {site:site.id,terminal:site.terminal,centerUm:site.center,bank,channel:route?.[1]??null,
   outputs:chain.routing[bank].length,reference:'REF + GND · Pt bath',loading:{loadM,imec:loss(chain.impedanceOhm),ye:loss(testOhm),np1:loss(baselineOhm)},
   noiseUV:{ultra,original,modelDelta:ultra-original,measuredDelta:chain.ye.deltaUV,ci95:chain.ye.ci95UV},
   forceUN,E,beam:beam1110(d,forceUN,E),nominalUm2:d.size**2,projectedUm2:site.areaUm2,
   wetUm2:site.wetAreaUm2,effectiveUm2:null};
}
export function terminals1110(spec){
 const map=new Map();
 spec.circuit.routing.forEach((r,b)=>r.forEach(([t,ch])=>map.set(t,route1110(b,ch))));
 const header='terminal,instance,role,face,site,index,row,col,x_um,y_um,z_center_um,bank,group,channel_if_bank_selected,projected_um2,model_wet_um2,effective_um2';
 const pts=new Map(spec.sites.map(s=>[s.terminal,s]));
 return [header,...spec.terminals.map(t=>{
  const s=pts.get(t.id),p=map.get(t.id);
  return [t.id,t.instance,t.role,s?.face??'top',s?.id,s?.index,p?.row,p?.column,...(s?.center??t.center),p?.bank,p?.group,p?.channel,s?.areaUm2,s?.wetAreaUm2,null].join(',');
 })].join('\n')+'\n';
}
