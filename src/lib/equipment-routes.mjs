// Read the same work orders and station assignments used by the workbench.
// Keep the public simulation modules out of the directory's client bundle.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { deviceRoutes } from './device-routes.js';

const source = file => pathToFileURL(resolve('public/simulations/foundry', file)).href;
const load = file => import(/* @vite-ignore */ source(file));

async function buildIndex() {
  const [{lines}, {nativeStep}] = await Promise.all([
    load('probe-catalog.js'), load('probe-native-map.js')
  ]);
  const byStation = new Map();
  const probes = [];
  for (const {id: family, key, label, steps} of lines) {
    const device = deviceRoutes.find(route => route.key === key);
    probes.push({key, label, family});
    for (const step of steps) {
      const {id, kind} = nativeStep(step);
      if (!byStation.has(id)) byStation.set(id, []);
      const visits = byStation.get(id);
      let route = visits.find(item => item.key === key);
      if (!route) {
        route = {key, label, device, stops: []};
        visits.push(route);
      }
      route.stops.push({number: step.ordinal, title: step.title, kind, outside: step.mode === 'external'});
    }
  }
  return {byStation, probes};
}

let cached;
export function equipmentRoutes() {
  return cached ??= buildIndex();
}

// The manual describes nominal settings, so these tables need no client solver.
export async function instrumentStudies() {
  const [{lines}, {nativeStep}, {setup, blank, forecast}] = await Promise.all([
    load('probe-catalog.js'), load('probe-native-map.js'), load('physics.js')
  ]);
  return lines.map(line => {
    const {knobs} = setup(line);
    const {assumptions} = forecast(line, {physics: blank(line), bank: 0, face: 'top'});
    const stops = line.steps.map(step => {
      const info = nativeStep(step);
      const equipment = info.kind === 'record' ? step.machine : info.id + ' · ' + (info.title || step.machine);
      const method = info.kind === 'record' ? 'Record only' : info.kind === 'native'
        ? (info.adapter ? 'Keyed carrier' : 'Original receiver') : 'Station fixture';
      return {title: step.ordinal + ' · ' + step.title, equipment, method, reason: info.reason};
    });
    return {key: line.key, label: line.label, knobs, assumptions, stops};
  });
}
