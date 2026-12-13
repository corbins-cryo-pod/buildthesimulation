// The published Cortex loader accepts gzip bytes via its readAsset hook.
// A server using Content-Encoding: gzip lets fetch transparently decompress
// them. Normalize that case at the boundary so the pinned loader can still
// check the model identity, variant and cache using its existing code.
export async function cellAsset(path,request=fetch){
  const response=await request(path);
  if(!response.ok)throw Error('Unable to load cortical model ('+response.status+').');
  const bytes=await response.arrayBuffer();
  const prefix=new Uint8Array(bytes,0,Math.min(bytes.byteLength,2));
  if(prefix[0]===0x1f&&prefix[1]===0x8b)return bytes;
  const stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}
