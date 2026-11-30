import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { metrics, metricClaim, plotValue } from '../../lib/device-evidence.mjs';
import { registryEvidence } from '../../lib/device-evidence-index';
import { hasPlate } from '../../lib/registry-plate/records.js';
export const GET: APIRoute = async () => {
  const devices = (await getCollection('designs')).filter(entry => !entry.data.draft)
    .map(({slug,data}) => {
      const record = registryEvidence[slug];
      return {
        slug, title: data.title, url: `/devices/${slug}/`, status: data.status,
        interfaceClass: data.interface_class,
        configuration: record?.configuration ?? null, interactiveModel: hasPlate(data.device_id),
        metrics: Object.fromEntries(Object.keys(metrics).map(key => {
          const claim = metricClaim(record, key);
          return [key, claim ? {...claim, plottedValue: plotValue(claim,key)} : null];
        })),
        components: record?.components ?? [],
        claims: record?.claims ?? [],
      };
    }).sort((a,b) => a.slug.localeCompare(b.slug, 'en', {numeric:true}));
  return new Response(JSON.stringify({schema:1, scope:'Source-linked public engineering reference; null is not zero or a negative finding. No clinical use or as-built package completeness implied.',metrics,devices}, null, 2), {
    headers:{'Content-Type':'application/json; charset=utf-8'},
  });
};
