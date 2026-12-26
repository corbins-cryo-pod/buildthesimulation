import {useEffect, useMemo, useRef, useState} from 'preact/hooks';
import {branchesCSV, compare, designs, primary, receivers, resultsCSV, rules, schedules, visits} from '../lib/merkel/compare.js';
import data from '../lib/merkel/layouts.json';
import '../styles/merkel-explorer.css';

const outcomes = {
  both: 'Both passed', gain: 'Gained', loss: 'Lost', neither: 'Neither passed', unassigned: 'Unassigned',
};
const pct = v => (v * 100).toFixed(1) + '%';
const points = v => (v > 0 ? '+' : '') + v.toFixed(1);
const firstGain = compare(data, primary).rows.findIndex(row => row.outcome === 'gain');
const archiveFile = file => '#files/' + encodeURIComponent(file);

function saveCSV(contents, name) {
  const csv = new Blob([contents], {type:'text/csv;charset=utf-8'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(csv);
  a.download = name + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

function download(result) {
  const {arm, mode, rule, policy, size, clock} = result.settings;
  const name = ['merkel', arm, mode, size, policy, mode === 'stream' ? clock : rule].join('-');
  saveCSV(resultsCSV(result), name);
}

function Profile({result, profile, update}) {
  const {mode, policy, size, clock} = result.settings;
  const stream = mode === 'stream';
  return <div class="mx-profile">
    <div class="mx-axis">
      <span>{stream ? 'Lit / total · ms' : 'Parents'}</span>
      <span>Layouts passing all commands</span>
    </div>
    {profile.map(({key, base, next, n}) => {
      const label = stream ? schedules[key][0] : key + (key === 1 ? ' parent' : ' parents');
      const title = stream ? schedules[key][1] : label;
      return <button type="button" key={key}
        aria-pressed={key === (stream ? clock : size)}
        aria-label={title + ', Original ' + base + ', ' + receivers[policy][0] + ' ' + next + ' of ' + n}
        title={title}
        onClick={() => update(stream ? {clock:key} : {size:key})}>
        <span>{label}</span>
        <span class="mx-tracks" aria-hidden="true">
          <i style={{width:pct(base / n)}}></i>
          <i style={{width:pct(next / n)}}></i>
        </span>
        <span class="mx-values"><span>{base}</span><span>{next}</span></span>
      </button>;
    })}
  </div>;
}

function Cohort({result, selected, setSelected}) {
  const {rows, counts} = result;
  const cells = useRef(null);
  function move(e, index) {
    const step = getComputedStyle(cells.current).gridTemplateColumns.split(' ').length;
    const to = {
      ArrowRight:index + 1, ArrowLeft:index - 1, ArrowDown:index + step, ArrowUp:index - step,
      Home:0, End:rows.length - 1,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const target = Math.max(0, Math.min(rows.length - 1, to));
    setSelected(target);
    cells.current.children[target].focus();
  }
  function cycle(type) {
    for (let i=1; i<=rows.length; i++) {
      const index = (selected + i) % rows.length;
      if (rows[index].outcome === type) {
        setSelected(index);
        break;
      }
    }
  }
  return <div class="mx-cohort">
    <div class="mx-matrix" ref={cells} role="group" aria-label="Select a seed. Use the arrow keys to move between layouts.">
      {rows.map(({seed, outcome}, i) =>
        <button type="button" key={seed} data-outcome={outcome} aria-pressed={selected === i}
          aria-label={'Seed ' + seed + ' · ' + outcomes[outcome]} title={'Seed ' + seed + ' · ' + outcomes[outcome]}
          tabIndex={i === selected ? 0 : -1} onKeyDown={e => move(e, i)} onClick={() => setSelected(i)} />)}
    </div>
    <div class="mx-legend" role="group" aria-label="Jump to the next layout in a category">
      {Object.entries(outcomes).map(([key, name]) => <button type="button" key={key}
        disabled={!counts[key]} data-outcome={key} onClick={() => cycle(key)}
        title={'Show the next layout in this group'} aria-label={name + ', ' + counts[key] + ' layouts. Show next.'}>
        <i></i>{name} <b>{counts[key]}</b>
      </button>)}
    </div>
  </div>;
}

// Only the transverse points and the chamber grid are spatial data from
// the run. Curves pair identities with addresses without inventing paths.
function NerveMap({layout, row, settings}) {
  const {ids, sites, side, wells} = layout[settings.arm];
  const [focusID, setFocusID] = useState(-1);
  const focus = ids.indexOf(focusID);
  const [trace, setTrace] = useState(null);
  // Seed-matched designs share parent identities, never chamber indices.
  // Carry a parent across the switch. A chamber falls back to its first visitor.
  const branch = trace?.kind === 'site' && trace.arm !== settings.arm
    ? {kind:'id', number:trace.first} : trace;
  const show = (kind, number) => setTrace({
    kind, number, arm:settings.arm, first:kind === 'site' ? wells[number][1] : number,
  });
  const position = id => [110 + layout.xy[id][0], 110 + layout.xy[id][1]];
  const well = site => [306 + (site % side + 0.5) * 188 / side, 16 + (Math.floor(site / side) + 0.5) * 188 / side];
  const label = receivers[settings.policy][0];
  const pairs = ids.map((id, i) => {
    const a = !!(row.baseline?.mask & (1 << i)), b = !!(row.candidate?.mask & (1 << i));
    const type = a && b ? 'both' : a ? 'original' : b ? 'new' : 'other';
    return {id, site:sites[i], type, description:{
      both:'Both receivers', original:'Original only', new:label + ' only', other:'Shortlist only',
    }[type]};
  });
  const connections = visits(layout, settings.arm).map(c => ({...c, type:c.contacts ? 'new' : 'other'}));
  const via = id => connections.filter(c => c.id === id);
  const firstBranch = [...ids, ...layout.xy.keys()].find(id => via(id).length > 1) ?? ids[0] ?? 0;
  const selected = branch
    ? connections.filter(c => c[branch.kind] === branch.number)
    : pairs.filter((_, i) => focus === i || (focus === -1 && pairs[i].type !== 'other'));
  const entry = branch?.kind === 'site';
  const other = settings.arm === 'local256' ? 'plain100' : 'local256';
  const matched = branch && !entry && visits(layout, other).filter(c => c.id === branch.number);
  const routes = branch && selected.map(item =>
    (entry ? 'P' + item.id : 'C' + item.site) + ' (' + item.contacts + ' contact' + (item.contacts === 1 ? '' : 's') + ')'
  ).join(', ');
  const description = branch
    ? (entry ? 'Chamber ' + branch.number + ' · ' + wells[branch.number][0] + ' live cells' : 'Parent ' + branch.number + ' · ' +
        (layout.compatible.includes(branch.number) ? 'Compatible label' : 'Other label')) +
      (routes ? ' → ' + routes : ' · No recorded chamber entry')
    : pairs.map(({id, site, description}) => 'Parent ' + id + ', chamber ' + site + ', ' + description).join('. ');

  return <figure class="mx-figure">
    <div class="mx-kind" role="group" aria-label="Diagram view">
      <button type="button" aria-pressed={!branch} onClick={() => {setTrace(null); setFocusID(-1);}}>Receiver choices</button>
      <button type="button" aria-pressed={!!branch} onClick={() => !branch && show('id', pairs[focus]?.id ?? firstBranch)}>Day 90 branches</button>
    </div>
    <div class="mx-map-label"><span>24 sensory neurons</span><span>{side} × {side} chambers</span></div>
    <svg viewBox="0 0 510 220" role="img" aria-label={'Seed ' + layout.seed + '. ' + description}>
      <g class="mx-wire">
        <circle cx="110" cy="110" r="101" />
        <circle cx="110" cy="110" r="98" />
        <path d="M3 110H217 M110 3V217" stroke-dasharray="2 4" />
        <rect x="303" y="13" width="194" height="194" />
        {Array.from({length:side*side}, (_, i) => {
          const [x, y] = well(i);
          return <circle key={i} cx={x} cy={y} r={67 / side} class={wells[i] ? 'mx-entered' : ''}/>;
        })}
      </g>
      {layout.xy.map((_, id) => {
        const [x, y] = position(id);
        return <circle key={id} cx={x} cy={y} r="3.4" class="mx-parent"/>;
      })}
      {selected.map(({id, site, type}) => {
        const [x, y] = position(id);
        const [u, v] = well(site);
        return <g key={id + '-' + site} data-choice={type}>
          <path d={`M${x} ${y} C240 ${y},266 ${v},${u} ${v}`} class="mx-link" />
          <circle cx={x} cy={y} r="5.2" class="mx-assigned" />
          <circle cx={u} cy={v} r={55 / side} class="mx-assigned"/>
        </g>;
      })}
      {branch && !selected.length && <circle cx={position(branch.number)[0]} cy={position(branch.number)[1]} r="6" class="mx-isolated"/>}
      {/* The two native selectors below provide the full keyboard equivalent. */}
      {layout.xy.map((_, id) => {
        const [x, y] = position(id);
        return <circle key={'p'+id} cx={x} cy={y} r="7" class="mx-hit" onClick={() => show('id', id)}>
          <title>{'Trace parent ' + id + ' · ' + via(id).length + ' chambers'}</title>
        </circle>;
      })}
      {Object.keys(wells).map(key => {
        const [x, y] = well(+key);
        return <circle key={'w'+key} cx={x} cy={y} r={90/side} class="mx-hit" onClick={() => show('site', +key)}>
          <title>{'Inspect chamber ' + key + ' · ' + wells[key][0] + ' live cells'}</title>
        </circle>;
      })}
    </svg>
    {branch ? <>
      <div class="mx-lookup">
        <select aria-label="Trace a parent" value={entry ? '' : branch.number}
          onChange={e => show('id', +e.currentTarget.value)}>
          <option disabled value="">Select parent</option>
          {layout.xy.map((_, i) => <option key={i} value={i}>Parent {i} · {via(i).length} {via(i).length === 1 ? 'well' : 'wells'}</option>)}
        </select>
        <select aria-label="Inspect an occupied chamber" value={entry ? branch.number : ''}
          onChange={e => show('site', +e.currentTarget.value)}>
          <option disabled value="">Select chamber</option>
          {Object.entries(wells).map(([key, values]) => <option key={key} value={key}>Chamber {key} · {values[0]} live</option>)}
        </select>
      </div>
      <figcaption aria-live="polite"><b>{description}</b>.
        {matched && ' The same parent in the ' + (other === 'local256' ? 'routed' : 'fixed') + ' design ' +
          (matched.length ? 'reaches ' + matched.map(c => 'C' + c.site).join(', ') + '.' : 'has no recorded entry.')}
        {selected.some(c => !c.contacts) && ' A dashed curve marks entry without a surviving contact.'}
        {' '}<button type="button" class="mx-branch-csv" onClick={() => saveCSV(branchesCSV(layout), 'merkel-branches-' + layout.seed)}>Both designs ↓ CSV</button>
      </figcaption>
    </> : <>
      <div class="mx-shortlist" role="group" aria-label="Isolate one shortlisted parent and chamber">
        {pairs.map(({id, site, type, description}, i) => <button type="button" key={id}
          aria-pressed={focus === i} data-choice={type} onClick={() => setFocusID(focus === i ? -1 : id)}
          aria-label={'Parent ' + id + ', chamber ' + site + ', ' + description} title={description}>
          P{id} → C{site}
        </button>)}
      </div>
      <figcaption aria-live="polite">{focus === -1
        ? 'Select a label to isolate its assignment. Select a point or shaded well to inspect the branch record.'
        : pairs[focus].description + ' · Parent ' + pairs[focus].id + ' → chamber ' + pairs[focus].site + '. Select again to show the group.'}</figcaption>
    </>}
  </figure>;
}
function Inspection({result, selected, setSelected}) {
  const {rows, settings, n} = result;
  const row = rows[selected];
  const stream = settings.mode === 'stream';
  const layout = data.layouts[selected];
  return <div class="mx-inspection">
    <div class="mx-seed">
      <h3>Inspect a layout</h3>
      <div>
        <button type="button" aria-label="Previous seed" onClick={() => setSelected((selected+n-1) % n)}>←</button>
        <select aria-label="Simulation seed" value={selected} onChange={e => setSelected(+e.currentTarget.value)}>
          {rows.map(({seed}, i) => <option key={seed} value={i}>Seed {seed}</option>)}
        </select>
        <button type="button" aria-label="Next seed" onClick={() => setSelected((selected+1) % n)}>→</button>
      </div>
    </div>
    <NerveMap key={row.seed}
      layout={layout} row={row} settings={settings}/>
    <div class="mx-verdict" aria-live="polite">
      <span>{outcomes[row.outcome]}</span>
      <span>{layout[settings.arm].ids.length} shortlisted · {2 ** settings.size} commands required</span>
    </div>
    {row.candidate ? <>
      <table aria-label={'Receiver tests for seed ' + row.seed}>
        <thead><tr><th scope="col">Per command</th><th scope="col">Original</th>
          <th scope="col">{receivers[row.candidate.receiver][0]}</th></tr></thead>
        <tbody>
          <tr><th scope="row">Fewest exact · ≥{result.limits[0]}</th>
            {[row.baseline, row.candidate].map((r, i) => <td key={i} data-pass={String(r.exact >= result.limits[0])}>{r.exact}</td>)}
          </tr>
          <tr><th scope="row">Most outsiders · {result.limits[1] < 0 ? 'infeasible' : '≤' + result.limits[1]}</th>
            {[row.baseline, row.candidate].map((r, i) => <td key={i} data-pass={String(r.outside <= result.limits[1])}>{r.outside}</td>)}
          </tr>
          {stream && <tr><th scope="row">Classes passing</th><td>{row.baseline.streak} / 16</td><td>{row.candidate.streak} / 16</td></tr>}
          <tr><th scope="row">Whole group</th>{[row.baseline, row.candidate].map((r, i) =>
            <td key={i} data-pass={String(r.pass)}>{r.pass ? 'Pass' : 'Fail'}</td>)}</tr>
        </tbody>
      </table>
      <p>Each count is out of 128 trials. The extremes can occur on different commands.
        {row.baseline.mask !== row.candidate.mask && ' These receivers selected different groups.'}
        {settings.policy === 'choose' && ' The last column names the pilot’s choice.'}</p>
    </> : <p>Too few parents qualified to test this group size. This layout contributes zero passes to both totals.</p>}
  </div>;
}

function Criteria({result}) {
  const {settings:{mode, size, rule, policy, clock}, limits:[exact, outside, minimum]} = result;
  const stream = mode === 'stream';
  return <div class="mx-criteria">
    <div>
      <span class="mx-kicker">{2 ** size} commands · 128 trials each</span>
      {outside < 0 ? <p>Even zero outsider trials cannot meet this simultaneous bound at 128 trials. At least {minimum} trials per command would be needed.</p>
      : <p>Every command, including silence, needs at least <b>{exact} exact</b> trials and at most <b>{outside} outsider</b> trials.
        Both the simulated spikes and the decoded labels must match the request on the same trial. An extra parent in either set counts as an outsider.</p>}
    </div>
    <div>
      <span class="mx-kicker">{stream ? schedules[clock][1] : receivers[policy][0] + ' · ' + rules[rule]}</span>
      <p>{stream
        ? 'Both receivers use the same four parents chosen by Refine 5. A fresh sequence scores 2,048 commands after 64 warm-up commands on the same layouts.'
        : receivers[policy][1] + ' Each receiver selects its own group from the same 64-trial pilot. Each test starts from rest.'}
      </p>
    </div>
  </div>;
}

function Notes({result}) {
  const {settings:{mode, clock}, n, assigned, physical, planned} = result;
  if (planned) return <p class="mx-note">
    Refine 5 passed on {result.counts.gain} layouts that the original missed. It lost {result.counts.loss} previous pass.
    The paired 95% interval spans {points(data.primary.lower * 100)} to {points(data.primary.upper * 100)} percentage points under these model assumptions.
  </p>;
  if (mode === 'stream') return <p class="mx-note">
    {schedules[clock][1]}. {physical} of {n} layouts passed on simulated spikes alone. The joint test also requires accurate readout.
    {clock === 'rest' ? ' These fresh reset trials can differ from the original confirmation.' : ' Continuous commands share state.'}
  </p>;
  return <p class="mx-note">Exploratory comparison. {assigned} layouts had enough nominees. All {n} remain in the denominator, including those without a full group.</p>;
}

export default function MerkelExplorer({active=true}) {
  const [options, setOptions] = useState(primary);
  const [selected, setSelected] = useState(firstGain);
  const [restores, setRestores] = useState(0);
  const result = useMemo(() => compare(data, options), [options]);
  const {settings, base, next, n, assigned, change, planned} = result;
  const {arm, mode, policy, size, rule, clock} = settings;
  const {seed, outcome, candidate} = result.rows[selected];
  const stream = mode === 'stream';
  const profile = useMemo(() => (stream ? data.clocks : [1, 2, 3, 4, 5]).map(key => {
    const r = compare(data, {...settings, ...(stream ? {clock:key} : {size:key})});
    return {key, base:r.base, next:r.next, n:r.n};
  }), [settings]);
  const receiver = receivers[policy][0];
  const update = values => setOptions(old => ({...old, ...values}));
  useEffect(() => {
    if (!active) return;
    const title = stream ? 'Four parents · ' + schedules[clock][1] : size + (size === 1 ? ' parent' : ' parents') + ' · ' + rules[rule];
    const detail = {id:'merkel', title, metrics:[
      {label:'Original', value:base + ' / ' + n},
      {label:receiver, value:next + ' / ' + n},
      {label:'Assigned', value:assigned + ' / ' + n},
      {label:'Seed ' + seed, value:outcomes[outcome]},
    ], settings:{
      seed, outcome, arm, mode, size, policy, rule,
      ...(stream && {clock}),
      ...(policy === 'choose' && candidate && {chosenReceiver:candidate.receiver}),
    }, note:designs[arm] + ' · ' + (planned ? 'Planned comparison' : 'Exploratory') + ' · All commands must pass on a simulated layout.'};
    window.dispatchEvent(new CustomEvent('biohybrid:result', {detail}));
  }, [result, selected, active]);

  return <section class="mx-lab" aria-label="Merkel paired simulation results">
    <div class="mx-intro">
      <div>
        <span class="mx-kicker">25 December 2026 · Four-hour study</span>
        <h2>Can the receiver distinguish every command?</h2>
      </div>
      <div class="mx-actions">
        <button type="button" onClick={() => {setOptions(primary); setSelected(firstGain); setRestores(n => n + 1);}}>Restore primary test</button>
        <button type="button" onClick={() => download(result)}>Export {n} layouts ↓ CSV</button>
      </div>
    </div>
    <p class="mx-intro-copy">A sensory neuron can branch into several Merkel wells. We count it once as a parent. Four parents give 16 on/off combinations, including silence. A layout passes only when both the simulated nerve and the receiver reproduce every combination reliably.</p>
    <div class="mx-controls">
      <div role="group" aria-label="Command challenge" class="mx-toggle">
        <button type="button" aria-pressed={!stream} onClick={() => update({mode:'reset'})}>Reset trials</button>
        <button type="button" aria-pressed={stream} onClick={() => update({mode:'stream'})}>Stream test</button>
      </div>
      <label>Architecture<select value={arm} onChange={e => update({arm:e.currentTarget.value})}>
        {Object.entries(designs).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
      {stream ? <label class="mx-wide">Command schedule<select value={clock} onChange={e => update({clock:e.currentTarget.value})}>
        {Object.entries(schedules).map(([key, names]) => <option key={key} value={key}>{names[1]}</option>)}
      </select></label> : <>
        <label>Receiver<select value={policy} onChange={e => update({policy:e.currentTarget.value})}>
          {Object.entries(receivers).filter(([key]) => key !== 'base').map(([key, names]) => <option key={key} value={key}>{names[0]}</option>)}
        </select></label>
        <label>Evidence rule<select value={rule} onChange={e => update({rule:e.currentTarget.value})}>
          {Object.entries(rules).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></label>
      </>}
    </div>
    <div class="mx-main">
      <div class="mx-compare">
        <span class="mx-kicker">{planned ? 'Planned comparison' : 'Exploratory comparison'} · {n} simulated layouts</span>
        <div class="mx-summary" aria-live="polite">
          <span>Original <b>{base}<small> / {n}</small></b></span>
          <span>{receiver} <b>{next}<small> / {n}</small></b></span>
          <span>Change <b>{points(change)}<small> pp</small></b></span>
        </div>
        <Profile result={result} profile={profile} update={update}/>
        <Notes result={result}/>
        <h3>Follow a matched layout</h3>
        <p>Choose a tile or a category to inspect the same simulated nerve with both receivers.</p>
        <Cohort result={result} selected={selected} setSelected={setSelected}/>
      </div>
      <Inspection key={restores} result={result} selected={selected} setSelected={setSelected}/>
    </div>
    <Criteria result={result}/>
    <details>
      <summary>How to read the comparison and reproduce it</summary>
      <p>Each seed specifies one synthetic nerve with 24 parent identities shared between the two layouts. A 90-day growth model supplies the chamber contacts. A 32-contact receiver estimates which parents fired. The model supplies waveform labels and target compatibility. It assumes a light-driven relay and omits spontaneous background spikes. These tests cannot establish how many distinct sensations a person would feel.</p>
      <p>The first survey uses the original receiver to shortlist up to five compatible parents. The initial example is the first layout by seed that gained a pass in the planned comparison. A decoder can then choose a group of the requested size from that shortlist. The original decoder searches for at most two simultaneous labels per 2 ms bin. The word score combines detections across the command. A gain means only the comparison receiver passed. A loss means only the original passed. Changes are in percentage points (pp) over all 128 layouts.</p>
      <p>The observed rule checks counts. The one-sided rule requires every individual binomial test at 5% to support an exact probability above 90% and an outsider probability below 5%. The simultaneous rule divides 5% across twice the number of commands. These two rules reuse the reset trials and assume independent repeats. The continuous tests use the observed rule only. No adjustment covers comparisons between layouts or policies.</p>
      <p>The diagram uses the saved transverse coordinates rounded to two decimal places in simulated micrometres. Chamber positions are array indices. Labels use the archive’s zero-based IDs. Curves show associations, with no physical path length. Receiver choices show nominations. The day 90 view includes every recorded visitor and counts its links to Merkel cells, even when that count is zero. The source assigns compatibility as a simulated label. A nomination can be incorrect. The branch CSV includes both designs, with blank chamber fields for nonentrants. The comparison CSV lists the two receivers’ parent and chamber IDs in corresponding order. Unassigned rows count as zero passes, with trial counts left blank. An outsider limit of −1 marks an infeasible bound.</p>
      <p>For seed {seed}, inspect the <a href={archiveFile('confirmation/runs/' + seed + '.json')}>growth records for both designs</a> and the <a href={archiveFile('confirmation/scored/' + seed + (arm === 'plain100' ? '_0' : '_1') + '.json')}>receiver scores for this design</a>. The site’s extraction script checks the records against the archive manifest and the stored decisions.</p>
      <p>Read the <a href={archiveFile('confirmation/protocol.md')}>comparison protocol</a> and <a href={archiveFile('confirmation/primary.csv')}>primary result</a>. The archive pairs each finding with its data. Follow <a href="#questions/Q224">Q224 on the receiver comparison</a>, <a href="#questions/Q234">Q234 on the evidence rule</a> or <a href="#questions/Q241">Q241 on continuous commands</a>.</p>
      <p>Download individual layout tables for <a href={archiveFile('confirmation/devices.csv.gz')}>reset trials</a>, <a href={archiveFile('certainty/devices.csv.gz')}>evidence tests</a> and <a href={archiveFile('sequence/devices.csv.gz')}>command streams</a> from the <a href="#files">full study archive</a>.</p>
    </details>
  </section>;
}
