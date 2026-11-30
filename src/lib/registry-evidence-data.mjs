import { readFileSync, readdirSync } from 'node:fs';
import { aggregateEvidence } from './device-evidence.mjs';
const directory = new URL('../data/device-evidence/', import.meta.url);
export const registryEvidenceData = aggregateEvidence(Object.fromEntries(readdirSync(directory)
  .filter(name => name.endsWith('.json'))
  .map(name => [name, JSON.parse(readFileSync(new URL(name, directory), 'utf8'))])));
