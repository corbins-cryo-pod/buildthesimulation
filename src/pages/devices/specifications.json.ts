import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { metrics } from '../../lib/device-evidence.mjs';
import { registryEvidence } from '../../lib/device-evidence-index';
import { comparisonDevices } from '../../lib/comparison-devices.mjs';

export const GET: APIRoute = async () => {
  const devices = comparisonDevices(await getCollection('designs'), await getCollection('companies'), registryEvidence);
  const scope = 'Public engineering references for the specified configurations. Null indicates missing or ineligible data. The plottedValue uses the metric unit. Estimates require opt-in on the comparison page.';
  return new Response(JSON.stringify({schema:1, scope, metrics, devices}, null, 2), {
    headers:{'Content-Type':'application/json; charset=utf-8'},
  });
};
