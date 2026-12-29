// Jung et al. (2025), Fig. 1 and Methods. Local coordinates in micrometres.
// Datum z=0 is the exposed TiN plateau. Rows increase downward from the top left.
export const B=Object.freeze({id:'BTSD-ACAD-0050',revision:'Jung-2025.W1',width:12000,length:12000,thickness:48,
  upperExclusive:50,rows:256,columns:256,columnPitch:26.5,rowPitch:29,size:14,x:-1650,y:950,
  silicon:23,back:10,overhang:20,pi:2.5,tin1:.24,tin2:.36,
  corner:1.28,bevel:.88,lip:.32,inset:2.5,insetFloor:2.08,insetDepth:.12,offset:2.8,
  initial:32896,rateUp:108.48,rateDown:54.24,bits:10,impedanceOhm:205000,eisHz:1000});
export const modes={
  256:{name:'Static',rate:33900,rms:7.68,sd:3.11,n:15163},
  1024:{name:'Dynamic',rate:8475,rms:16.51,sd:6.85,n:62245}
};
export function dimensions(d=B){
 const tin=d.tin1+d.tin2,top=d.pi-tin,backend=d.thickness-d.back-d.pi-d.silicon,
 dx=(d.columns-1)*d.columnPitch,dy=(d.rows-1)*d.rowPitch,w=dx+d.size,h=dy+d.size;
 return {...d,tin,top,backend,dx,dy,w,h,left:d.width/2+d.x-w/2,right:d.width/2-d.x-w/2,
   bottom:d.length/2+d.y-h/2,north:d.length/2-d.y-h/2,coatedWidth:d.width+2*d.overhang};
}
export function address(i,d=B){
 if(!Number.isInteger(i)||i<0||i>=d.rows*d.columns)throw RangeError('Site outside array');
 const r=Math.floor(i/d.columns),c=i%d.columns,pr=r>>1,pc=c>>1,slot=2*(r%2)+c%2;
 const id='E'+String(i+1).padStart(5,'0');
 return {id,index:i,r,c,pr,pc,slot,amp:pr*(d.columns/2)+pc+1,terminal:'T'+id.slice(1),
  center:[d.x+(c-(d.columns-1)/2)*d.columnPitch,d.y+((d.rows-1)/2-r)*d.rowPitch,0]};
}
export function quartet(amp){
 if(!Number.isInteger(amp)||amp<1||amp>16384)throw RangeError('Amplifier');
 const j=2*((amp-1)%128)+512*Math.floor((amp-1)/128);
 return [j,j+1,j+256,j+257];
}
// Spacing is the number of skipped pixels, per Methods p.1283.
export function route({mode=1024,row=56,col=56,gapX=0,gapY=0,slot=0,reference='CE'}={}){
 if(![256,1024].includes(mode)||![gapX,gapY,slot,row,col].every(Number.isInteger)||
   Math.min(row,col,gapX,gapY,slot)<0||slot>3||Math.max(gapX,gapY)>7||
   row+15*(1+gapY)>127||col+15*(1+gapX)>127||!['CE','COL'].includes(reference))throw RangeError('Invalid 16 × 16 selection');
 const streams=[];
 for(let r=0;r<16;r++)for(let c=0;c<16;c++){
  const x=col+c*(1+gapX),y=row+r*(1+gapY),amp=y*128+x+1,ids=quartet(amp);
  for(let k=0;k<4;k++)if(mode===1024||k===slot)streams.push({index:ids[k],amp,slot:k,
    channel:streams.length,reference:reference==='CE'?'CE':'COL['+x+']'});
 }
 return streams;
}
export function bench(index,mode=1024,gapX=0,gapY=0,reference='CE',slot=address(index).slot){
 const a=address(index),start=(p,g)=>Math.max(0,Math.min(p-7*(1+g),127-15*(1+g)));
 // Retain the requested pixel whenever a legal phase exists.
 const anchor=(p,g)=>{for(let i=8;i>=-7;i--){const k=i<0?8-i:i,b=p-k*(1+g);if(b>=0&&b+15*(1+g)<=127)return b}return start(p,g)};
 const selection={mode,gapX,gapY,reference,slot,row:anchor(a.pr,gapY),col:anchor(a.pc,gapX)};
 const streams=route(selection),m=modes[mode],sampleRate=mode*m.rate;
 return {a,selection,streams,m,sampleRate,payloadMbps:sampleRate*B.bits/1e6,nyquistHz:m.rate/2,
   tile:quartet(a.amp).map(i=>({...address(i),channel:streams.find(t=>t.index===i)?.channel??null}))};
}
export function pulse(uA=10,positiveUs=50,negativeUs=50,groundUs=100){
 if(![uA,positiveUs,negativeUs,groundUs].every(Number.isFinite)||uA<10||uA>1020||
  Math.min(positiveUs,negativeUs,groundUs)<0||Math.max(positiveUs,negativeUs,groundUs)>350)throw RangeError('Outside Methods limits');
 const p=uA*positiveUs,n=-uA*negativeUs;
 return {positivePC:p,negativePC:n,netBeforeGroundPC:p+n,returnPC:-p-n,groundUs,postGroundPC:null};
}
export function stiffness(h,E=130e9,nu=.28){
 if(!(h>=0&&E>0&&nu>-.99&&nu<.5))throw RangeError('Plate parameters');
 return E*(h*1e-6)**3/(12*(1-nu**2))*1e6;
}
export function interfaceAt1k(ohms=B.impedanceOhm){return {idealCapNF:1e9/(2*Math.PI*B.eisHz*ohms),phaseDeg:null}}
export function differential(signalUv,refUv){return signalUv-refUv}
export function siteMM(i){
 const a=address(i);return {id:a.id,terminal:a.terminal,pixel:a.amp,positionMm:a.center.map(x=>x/1000),normal:[0,0,1],
  channel:null,contactAreaMm2:B.size**2*1e-6,positionMeaning:'TiN plateau center, projected area'};
}
