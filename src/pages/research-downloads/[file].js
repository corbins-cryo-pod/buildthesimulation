import { downloads } from '../../lib/research/edition.mjs';

export function getStaticPaths() {
  return Array.from(downloads.keys(), file => ({ params: { file } }));
}

export function GET({params}) {
  const {body, type} = downloads.get(params.file);
  return new Response(body, {headers: {'Content-Type': type}});
}
