import {atlas} from '../../../lib/cell-atlas/catalog.mjs';
export function getStaticPaths() {
  return Array.from(atlas().geometry.keys(),key=>({params:{key}}));
}
export function GET({params}) {
  return new Response(atlas().geometry.get(params.key),{headers:{'Content-Type':'application/octet-stream'}});
}
