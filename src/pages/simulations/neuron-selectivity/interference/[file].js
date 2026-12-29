import { readFileSync } from 'node:fs';

// The archived offline edition contains the original arrays and CSVs. Publish
// those bytes separately so the article doesn't have to inline four MB of data.
export function getStaticPaths() {
  const source = readFileSync('public/simulations/neuron-selectivity/methods/files/Neuron-Interference-Study.html.txt', 'utf8');
  const replay = source.match(/const B=(\{.*?\}), \$=x=>document.getElementById/)[1];
  const files = new Map([['replay.json', replay]]);
  for (const [, name, encoded] of source.matchAll(/download="(trials|crossed|retrospective)\.csv" href="data:text\/csv;base64,([^"]+)"/g)) {
    files.set(name + '.csv', Buffer.from(encoded, 'base64').toString('utf8'));
  }
  if (files.size !== 4 || !JSON.parse(replay).cases) throw Error('Incomplete interference study');
  return Array.from(files, ([file, body]) => ({params: {file}, props: {body}}));
}

export function GET({params, props}) {
  const type = params.file.endsWith('.csv') ? 'text/csv' : 'application/json';
  return new Response(props.body, {headers: {'Content-Type': type + '; charset=utf-8'}});
}
