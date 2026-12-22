import {revision,modules} from '../../../../../lib/crystal-palace/foundry/probe-publication.mjs';

export function getStaticPaths(){
  return Array.from(modules.keys(),name=>({params:{revision,name}}));
}

export function GET({params}){
  if(params.revision!==revision||!modules.has(params.name))return new Response(null,{status:404});
  return new Response(modules.get(params.name),{headers:{'Content-Type':'text/javascript; charset=utf-8'}});
}
