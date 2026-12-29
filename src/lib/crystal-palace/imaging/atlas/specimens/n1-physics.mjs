// All geometric arguments in µm. A recording address is independent of artwork.
export const n1={id:'BTSD-0002',revision:'PRIME-2024.r3',threads:64,count:16,pitch:200,
  pi:2,core:.4,stack:4.4,trace:2,min:16,max:84,join:72,R:4600,s0:1600,
  originY:21800,entry:108,fan:220,exitY:12500,exitZ:-530,start:-200,end:3400,
  diameter:24000,height:9000,bore:13800,hole:730,outer:15800,disc:8750,
  bounds:{polymerGPa:[1,5],metalGPa:[60,180],fill:[0,1]}};
export function widthAt(s){
  return n1.join+(n1.min-n1.join)*(s-n1.start)/(n1.end-n1.start);
}
export function arc(s,u=0,r=n1.R){
  const a=(s-n1.s0)/r;
  return [(r-u)*Math.sin(a),r*(1-Math.cos(a))+u*Math.cos(a)-n1.stack/2];
}
export function address(thread,contact){
  const index=thread*n1.count+contact,s=contact*n1.pitch,angle=(s-n1.s0)/n1.R;
  const x=(thread-(n1.threads-1)/2)*n1.fan;
  const point=u=>{const [y,z]=arc(s,u);return [x,n1.originY+y,z]};
  return {id:'site-'+index,index,thread,contact,sUm:s,widthUm:widthAt(s),center:point(n1.stack/2),
    neutralUm:point(0),normal:[0,angle===0?0:-Math.sin(angle),Math.cos(angle)],part:'cover-film',
    instance:'T'+thread+'.upper',marker:'mark-'+index,detailGroup:'T'+thread,face:'top',
    terminal:'N1.T'+thread+'.P'+contact,locationOnly:true,electricalFace:null,
    areaUm2:null,wetAreaUm2:null,effectiveAreaUm2:null};
}
// Euler-Bernoulli local section. A symmetric smeared middle layer bounds
// sensitivity. E in Pa, w,t in m. No estimate of local metal occupancy.
export function stiffness(wUm,polymerGPa,metalGPa,fill,thickness=n1.stack){
  const w=wUm*1e-6,h=thickness*1e-6,c=n1.core*1e-6,E=polymerGPa*1e9,d=fill*(metalGPa-polymerGPa)*1e9;
  const easy=w*(E*h**3+d*c**3)/12,hard=w**3*(E*h+d*c)/12;
  return {easy,hard,ratio:hard/easy};
}
export function sensitivity(w){
  const a=n1.bounds;
  return [stiffness(w,a.polymerGPa[0],a.metalGPa[0],0),stiffness(w,a.polymerGPa[1],a.metalGPa[1],1)];
}
// Thevenin reference case. Positive real ratios in units of Z0. No pulse.
export function divider(input=10,medium=.2,interfaceZ=.75,lead=.05,vs=1,ref=0){
  const series=medium+interfaceZ+lead;
  const gain=input===Infinity?1:input/(input+series);
  return {gain,vout:(vs-ref)*gain,current:(vs-ref)/(input+series)};
}
export function bench(data,selected,fault=null,input=10){
  const nodes=new Map(data.terminals.map(x=>[x.id,x]));
  const rows=data.sites.map(a=>{
    const t=nodes.get(a.terminal);
    if(!t||t.instance!==a.instance||t.channel!==null||a.electricalFace!==null)throw Error('Unresolved site binding '+a.id);
    const connected=a.thread!==fault;
    return {id:a.id,thread:a.thread,contact:a.contact,terminal:t.id,center:a.center,connected,selected:selected===a.index,
      transfer:connected?divider(input).gain:null};
  });
  const live=rows.filter(a=>a.connected).length;
  return {rows,live,physical:rows.length,selected:rows[selected],selectedLive:+rows[selected].connected,
    connectedThreads:live/n1.count,returns:null,reference:'ideal remote bench node',bounds:sensitivity(data.sites[selected].widthUm)};
}
