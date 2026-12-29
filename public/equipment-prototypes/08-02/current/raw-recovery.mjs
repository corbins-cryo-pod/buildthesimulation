// localStorage stores JavaScript UTF-16 code units, not arbitrary files.
// A normal JSON/raw text download is UTF-8. Blob([raw]) would silently
// replace unpaired UTF-16 surrogates with U+FFFD; for corrupted stored
// strings preserve every code unit explicitly in little endian, no BOM.
function wellFormed(raw){
 for(let i=0;i<raw.length;i++){
  const c=raw.charCodeAt(i);
  if(c>=0xd800&&c<=0xdbff){
   if(i+1===raw.length)return false;
   const next=raw.charCodeAt(i+1);if(next<0xdc00||next>0xdfff)return false;i++;
  }else if(c>=0xdc00&&c<=0xdfff)return false;
 }
 return true;
}
export function encodeRawRecovery(name,raw){
 if(typeof raw!=='string')throw Error('Raw recovery requires the original stored text.');
 if(wellFormed(raw))return {name,type:'application/json;charset=utf-8',bytes:new TextEncoder().encode(raw),encoding:'UTF-8'};
 const bytes=new Uint8Array(raw.length*2);
 for(let i=0;i<raw.length;i++){const u=raw.charCodeAt(i);bytes[2*i]=u&255;bytes[2*i+1]=u>>>8;}
 return {name:name.replace(/\.json$/i,'')+'.utf16le.bin',type:'application/octet-stream',bytes,encoding:'UTF-16LE code units (no BOM)'};
}
