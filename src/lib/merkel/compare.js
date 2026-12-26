// Each record describes one receiver on one simulated nerve. Only the
// independent reset trial supports the two stricter binomial criteria.
export const receivers = {
  base: ['Original', 'Greedy search for up to two labels in each 2 ms bin.'],
  refine5: ['Refine 5', 'Start with the best set of up to two labels, then add, remove or swap candidates, up to five labels per bin.'],
  exact2: ['Exact 2', 'Compare all 301 sets of zero, one or two labels in each bin.'],
  greedy5: ['Greedy 5', 'Allow up to five forward additions in each bin.'],
  soft3: ['Soft 3', 'Use Refine 5 with a lower penalty of 3 for each active label.'],
  strict8: ['Strict 8', 'Use Refine 5 with a higher penalty of 8 for each active label.'],
  strict12: ['Strict 12', 'Use Refine 5 with a higher penalty of 12 for each active label.'],
  choose: ['Pilot choice', 'Pick a decoder separately for each layout using the 64-trial pilot.'],
};
export const schedules = {
  rest: ['New reset', 'Reset before each 200 ms command'],
  flat: ['200 / 200', '200 ms lit in 200 ms'],
  early: ['100 / 200', '100 ms lit in 200 ms'],
  slow: ['150 / 300', '150 ms lit in 300 ms'],
  space: ['200 / 400', '200 ms lit in 400 ms'],
};
export const designs = {
  local256: '256 inlets → 64 chambers',
  plain100: '100 fixed wells',
};
export const rules = {
  screen: 'Observed counts',
  all: 'One-sided tests',
  intervals: 'Simultaneous bounds',
};
export const primary = {arm:'local256', mode:'reset', policy:'refine5', rule:'screen', size:4, clock:'space'};

function unpack(arm, policy, settings, clockIndex, cutoffs) {
  const {size, mode} = settings;
  const stream = mode === 'stream';
  // The sequence challenge always uses the four chosen by the refined pilot,
  // even when evaluating the baseline receiver.
  const nomination = arm.reset[stream ? 'refine5' : policy][size - 1];
  if (!nomination) return null;
  const [mask, lowest, highest, chosen] = nomination;
  const [exact, outside, streak, physical, correct, packets] = stream
    ? arm.stream[policy][clockIndex]
    : [lowest, highest];
  const parents = arm.ids.filter((_, i) => mask & (1 << i));
  const chambers = arm.sites.filter((_, i) => mask & (1 << i));
  return {
    pass: exact >= cutoffs[0] && outside <= cutoffs[1],
    exact, outside, streak, physical, correct, packets,
    mask, parents, chambers, receiver: chosen || policy,
  };
}

export function compare(data, selected) {
  const settings = selected.mode === 'stream'
    ? {...selected, size:4, rule:'screen', policy:'refine5'}
    : selected;
  const {mode, arm, policy, size, rule, clock} = settings;
  const limits = data.cutoffs[rule][size - 1];
  const clockIndex = data.clocks.indexOf(clock);
  const rows = data.layouts.map(layout => {
    const baseline = unpack(layout[arm], 'base', settings, clockIndex, limits);
    const candidate = unpack(layout[arm], policy, settings, clockIndex, limits);
    const outcome = !candidate ? 'unassigned'
      : baseline.pass ? (candidate.pass ? 'both' : 'loss')
      : candidate.pass ? 'gain' : 'neither';
    return {seed: layout.seed, baseline, candidate, outcome};
  });
  const counts = {both:0, gain:0, loss:0, neither:0, unassigned:0};
  for (const row of rows) counts[row.outcome]++;
  const n = rows.length;
  const base = counts.both + counts.loss;
  const next = counts.both + counts.gain;
  const assigned = n - counts.unassigned;
  const physical = rows.filter(r => r.candidate?.physical).length;
  const change = (next - base) / n * 100;
  const planned = mode === 'reset' && arm === 'local256' && size === 4
    && policy === 'refine5' && rule === 'screen';
  return {settings, limits, counts, rows, n, base, next, assigned, physical, change, planned};
}

export function resultsCSV(result) {
  const {settings, limits, rows} = result;
  const {mode, arm, size, policy, rule, clock} = settings;
  const stream = mode === 'stream';
  const common = [
    'seed', 'arm', 'study', 'clock', 'size', 'words', 'trials_per_word', 'policy',
    'rule', 'exact_min', 'outsider_max', 'assigned', 'paired_outcome',
  ];
  const fields = [
    'receiver', 'parent_ids', 'chamber_ids', 'minimum_exact_count',
    'maximum_outsider_count', 'passed',
  ];
  if (stream) fields.push('word_classes_passed', 'physical_pass', 'exact_of_2048', 'clean_blocks_of_256');
  const values = rec => rec ? [
    rec.receiver, rec.parents.join(' '), rec.chambers.join(' '), rec.exact,
    rec.outside, Number(rec.pass),
    ...(stream ? [rec.streak, rec.physical, rec.correct, rec.packets] : []),
  ] : fields.map(name => name === 'passed' ? 0 : '');
  const header = [...common, ...['original', 'comparison'].flatMap(tag => fields.map(name => tag + '_' + name))];
  return [header, ...rows.map(row => [
    row.seed, arm, stream ? 'sequence' : 'confirmation', stream ? clock : '',
    size, 2**size, 128, policy, rule, limits[0], limits[1], Number(!!row.candidate), row.outcome,
    ...values(row.baseline), ...values(row.candidate),
  ])].map(row => row.map(v => '"' + String(v).replaceAll('"', '""') + '"').join(',')).join('\r\n') + '\r\n';
}

// One row per distinct parent/chamber pair plus an explicit row for every
// nonentrant. The data store zero contact counts separately from empty visits.
export function visits(layout, arm) {
  const records = [];
  for (const [site, values] of Object.entries(layout[arm].wells)) {
    for (let i=1; i<values.length; i+=2) {
      records.push({id:values[i], site:Number(site), contacts:values[i+1], live:values[0]});
    }
  }
  return records;
}

export function branchesCSV(layout) {
  const rows = [['seed','arm','parent_id','y_um','z_um','compatible_label','chamber_id','live_cells_in_chamber','contact_count']];
  for (const arm of Object.keys(designs)) {
    const pairs = visits(layout, arm);
    layout.xy.forEach(([y,z], id) => {
      const fields = [layout.seed, arm, id, y, z, Number(layout.compatible.includes(id))];
      const entries = pairs.filter(entry => entry.id === id);
      if (!entries.length) rows.push([...fields, '', '', '']);
      for (const entry of entries) rows.push([...fields, entry.site, entry.live, entry.contacts]);
    });
  }
  return rows.map(row => row.join(',')).join('\r\n') + '\r\n';
}
