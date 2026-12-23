import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
export const prerender=true;
export async function GET() {
  // Use the actual, unbundled public Foundry modules in Node at build time.
  const url=pathToFileURL(resolve('src/lib/crystal-palace/register/catalogue.mjs')).href;
  const {catalogue}=await import(/* @vite-ignore */ url);
  return Response.json(catalogue());
}
