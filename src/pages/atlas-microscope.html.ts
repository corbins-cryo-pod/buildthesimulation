import { buildMicroscope } from "../../scripts/build-microscopy.mjs";
export const prerender = true;
export function GET() {
  const { html } = buildMicroscope();
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
