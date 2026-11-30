import { aggregateEvidence } from './device-evidence.mjs';
export const registryEvidence = aggregateEvidence(import.meta.glob('../data/device-evidence/*.json', { eager: true }));
