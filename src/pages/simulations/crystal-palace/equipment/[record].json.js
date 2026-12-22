import { catalogue, records } from '../../../../data/equipment/dossiers.js';

export const prerender = true;

export function getStaticPaths() {
  return [{params:{record:'_catalog'},props:{data:catalogue}},
    ...Array.from(records,([record,data])=>({params:{record},props:{data}}))];
}

export function GET({props}) {
  return new Response(JSON.stringify(props.data),{
    headers:{'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'},
  });
}
