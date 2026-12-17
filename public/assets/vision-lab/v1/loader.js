// Versioned, gzip-compressed parts allow the site to cache the large anatomical
// volume separately from the controller, the study archive and the spot banks.
const url=name=>new URL(name,import.meta.url)
export async function get(name){
 const r=await fetch(url(name))
 if(!r.ok)throw new Error(name+' could not load ('+r.status+').')
 return r
}
export function loader(progress) {
 const manifest=get('data/manifest.json').then(r=>r.json())
 const cache=new Map()
 let opened=0
 const primary=['mesh','graph','axons','arc']
 async function read(key) {
  const m=await manifest, entry=m[key], size=primary.reduce((s,k)=>s+m[k].bytes,0)
  const pieces=await Promise.all(Array.from({length:entry.chunks},async(_,i)=>{
    const part=await (await get('data/'+entry.file+'-'+i+'.bin')).arrayBuffer()
    if(primary.includes(key)){opened+=part.byteLength;progress(opened/size)}
    return part
  }))
  const blob=new Blob(pieces)
  if(blob.size!==entry.bytes)throw Error('Incomplete specimen data. Refresh to try again.')
  const stream=new Response(blob.stream().pipeThrough(new DecompressionStream('gzip')))
  if(entry.codec==='json')return stream.json()
  const buf=await stream.arrayBuffer()
  if(entry.codec==='float')return new Float32Array(buf)
  // Lossless coding. Ten uint16 fields per primitive, delta-coded by column,
  // low byte followed by high byte planes. Integer wrap is intentional.
  const parts=new Uint8Array(buf),rows=parts.length/20,out=new Uint16Array(rows*10)
  if(!Number.isInteger(rows))throw Error('Incomplete geometry.')
  for(let field=0;field<10;field++){
    let value=0,start=2*field*rows
    for(let j=0;j<rows;j++){
      value=(value+parts[start+j]+(parts[start+rows+j]<<8))&65535
      out[j*10+field]=value
    }
  }
  return out
 }
 return key=>{
  if(!cache.has(key))cache.set(key,read(key).catch(e=>{cache.delete(key);throw e}))
  return cache.get(key)
 }
}
export async function fragment(host,name) {
 const [html,css,shared]=await Promise.all([name+'.html',name+'.css','instrument.css'].map(f=>get(f).then(r=>r.text())))
 const r=host.attachShadow({mode:'open'})
 r.innerHTML='<style>'+css+'\n'+shared+'</style>'+html
 return r
}
