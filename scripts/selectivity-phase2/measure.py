"""Read only the pinned development list. Retain derived command and event features."""
from collections import Counter
import hashlib
import json
from pathlib import Path
import shutil
import tempfile
import time
import urllib.request

import h5py
import numpy as np
from cohort import query

HERE = Path(__file__).resolve().parent
LOCK = '3a3e12e23664ed3902dc83132dd45c281ff9718f3449d678842e7869869b8679'


def split():
    raw = (HERE/'split.json').read_bytes()
    if hashlib.sha256(raw).hexdigest() != LOCK:
        raise ValueError('Protocol split changed')
    plan = json.loads(raw)
    donors = {r['donor'] for r in plan['development']}
    if len(donors) != 9 or donors.intersection(plan['reservedDonors'] + list(plan['exposure'].values())):
        raise ValueError('Invalid development assignment')
    return plan


def source(cell):
    spec = query(f'model::Specimen,rma::criteria,[id$eq{cell}],'
                 'ephys_result(well_known_files(well_known_file_type[name$eqNWBDownload])),'
                 "rma::include,ephys_result(well_known_files(well_known_file_type)),rma::options[num_rows$eq'all']")
    files = spec[0]['ephys_result']['well_known_files']
    ids = [int(f['id']) for f in files if f['well_known_file_type']['name'] == 'NWBDownload']
    if len(ids) != 1 or spec[0]['id'] != cell:
        raise ValueError('Ambiguous source file')
    return ids[0]


def get_nwb(file_id, path):
    for attempt in range(3):
        try:
            with urllib.request.urlopen(f'https://api.brain-map.org/api/v2/well_known_file_download/{file_id}', timeout=90) as f:
                with path.open('wb') as dest:
                    shutil.copyfileobj(f, dest)
            with path.open('rb') as f:
                return hashlib.file_digest(f, 'sha256').hexdigest()
        except OSError:
            if attempt == 2:
                raise
            time.sleep(5 * (attempt + 1))


def label(x):
    x = np.asarray(x).ravel()[0]
    return (x.decode() if isinstance(x, bytes) else str(x)).strip()


def pipeline(f):
    by = [label(v) for v in f.get('general/generated_by', [])]
    version = by[by.index('version') + 1] if 'version' in by else '0.0'
    return version, tuple(map(int, version.split('.')[:2])) >= (1, 1)


def values(series, unit, factor, convert, window=slice(None)):
    d = series['data']
    if not label(d.attrs['unit']).lower().startswith(unit):
        raise ValueError('unexpected unit')
    unit_scale = float(d.attrs['conversion']) if convert else 1.
    return d[window].astype('float64') * (unit_scale * factor)


def command(sweep, convert):
    ts = sweep['stimulus/timeseries']
    rate = float(ts['starting_time'].attrs['rate'])
    if not 10000 <= rate <= 500000:
        raise ValueError('unexpected sample rate')
    samples = lambda ms: int(round(rate*ms/1000))
    x = values(ts, 'a', 1e12, convert)
    if not np.isfinite(x).all():
        raise ValueError('nonfinite command')
    # Ignore the small test pulse early in the sweep. Use the global positive
    # plateau and its adjacent hold to localize the short square.
    k = int(x.argmax())
    if k < samples(23) or k+samples(31) >= len(x):
        raise ValueError('missing command window')
    hold = float(np.median(x[k-samples(20):k-samples(4)]))
    high = x > hold + 0.5*(x[k]-hold)
    left = np.flatnonzero(~high[:k])
    right = np.flatnonzero(~high[k:])
    if not len(left) or not len(right):
        raise ValueError('no complete pulse')
    i, j = int(left[-1]+1), int(k+right[0])
    width = (j-i)*1000/rate
    if abs(width-3) > .050001:
        raise ValueError('pulse width')
    if i < samples(20) or i+samples(30) >= len(x):
        raise ValueError('incomplete window')
    pre, plateau, post = x[i-samples(20):i], x[i:j], x[j:i+samples(30)+1]
    baseline = float(np.median(pre))
    height = float(np.median(plateau)) - baseline
    if not 0 < height < 20000 or abs(baseline) > 2000:
        raise ValueError('unexpected amplitude')
    if max(abs(pre-baseline).max(), abs(post-baseline).max(),
           abs(plateau-baseline-height).max()) > max(2, .02*height):
        raise ValueError('nonrectangular command')
    # In these NWB files bias_current is a separate DC term in amperes.
    # Require a zero command baseline so it cannot be double-counted.
    if abs(baseline) > 0.01:
        raise ValueError('ambiguous current baseline')
    bias = float(sweep['response/timeseries/bias_current'][()])*1e12 if 'bias_current' in sweep['response/timeseries'] else float('nan')
    if not np.isfinite(bias) or abs(bias)>2000:
        bias = None
    return dict(start=i, rateHz=rate, durationMs=width, holdingPa=round(bias, 5) if bias is not None else None,
                incrementPa=round(height, 5))


def events(v, dt, zero):
    t = []
    for k in np.flatnonzero((v[:-1] < -25) & (v[1:] >= -25)):
        when = (k - zero + (-25-v[k])/(v[k+1]-v[k]))*dt
        last = min(len(v), int(np.floor((when+3)/dt+zero+1e-8))+1)
        overshoot = np.flatnonzero(v[k+1:last] >= 0)
        if len(overshoot) and np.any(v[k+1+overshoot[0]:] < -40):
            t.append(float(when))
    return t


def observations(sweep, meta, convert):
    stim = sweep['stimulus/timeseries']
    ts = sweep['response/timeseries']
    rate = float(ts['starting_time'].attrs['rate'])
    if rate != meta['rateHz'] or not np.isclose(ts['starting_time'][()], stim['starting_time'][()], rtol=0, atol=1e-8):
        raise ValueError('unaligned time bases')
    zero, end = int(round(rate*.020)), int(round(rate*.030))
    i = meta['start']
    v = values(ts, 'v', 1e3, convert, slice(i-zero, i+end+1))
    if len(v) != zero+end+1 or not np.isfinite(v).all() or max(abs(v)) > 1000:
        raise ValueError('missing or nonphysical voltage')
    corrected = events(v-14, 1000/rate, zero)
    raw = events(v, 1000/rate, zero)
    return dict(baselineMv=float(np.median(v[:zero]))-14,
                observedMs=next((t for t in corrected if 0 <= t < 20), None),
                uncorrectedMs=next((t for t in raw if 0 <= t < 20), None),
                preEvents=sum(t < 0 for t in corrected), eventsMs=corrected)


def extract(f, row):
    if int(f['general/aibs_specimen_id'][()]) != row['cell']:
        raise ValueError('Unexpected specimen')
    version, scale = pipeline(f)
    eligible, excluded, names = [], [], Counter()
    for key in f['epochs']:
        if not key.startswith('Sweep_'):
            continue
        group = f['epochs'][key]
        detail = group['stimulus/timeseries']
        kind = label(detail['aibs_stimulus_name'][()]) if 'aibs_stimulus_name' in detail else 'unknown'
        names[kind] += 1
        if kind.lower() != 'short square':
            continue
        n = int(key.split('_')[1])
        try:
            eligible.append(dict(sweep=n, **command(group, scale)))
        except ValueError as e:
            excluded.append(dict(sweep=n, reason=str(e)))
    eligible.sort(key=lambda r: (r['incrementPa'], r['sweep']))
    selected = eligible if len(eligible) <= 12 else [eligible[i] for i in np.rint(np.linspace(0, len(eligible)-1, 12)).astype(int)]
    sweeps = query(f"model::EphysSweep,rma::criteria,[specimen_id$eq{row['cell']}],rma::options[num_rows$eq'all']")
    print('Current metadata:', [k for k in sweeps[0] if 'curr' in k or 'bias' in k or 'hold' in k])
    for s in selected:
        ts = f['epochs'][f"Sweep_{s['sweep']}"]['response/timeseries']
        b = ts.get('bias_current')
        info = next((r for r in sweeps if r['sweep_number'] == s['sweep']), {})
        print(s['sweep'], 'raw bias', b[()] if b is not None else None, 'bias pA', info.get('bias_current_pa'), 'holding pA', info.get('holding_current_pa'))
        s['apiBiasPa'] = info.get('bias_current_pa')
        try:
            s.update(observations(f['epochs'][f"Sweep_{s['sweep']}"], s, scale))
            s['valid'] = True
        except ValueError as e:
            s.update(valid=False, reason=str(e))
    print(row['cell'], version, names, 'eligible:', len(eligible), 'excluded:', Counter(s['reason'] for s in excluded))
    return dict(**row, pipeline=version, eligible=len(eligible), excluded=excluded, sweeps=selected)


def main():
    plan = split()
    out = Path('artifacts/selectivity-development')
    out.mkdir(exist_ok=True, parents=True)
    rows = []
    pins = HERE/'sources.json'
    expected = json.loads(pins.read_text()) if pins.exists() else None
    for r in [plan['sameCell'], *plan['development']]:
        if r['donor'] in plan['reservedDonors']:
            raise ValueError('Reserved donor')
        file_id = source(r['cell']) if not expected else expected[str(r['cell'])]['fileId']
        with tempfile.TemporaryDirectory() as d:
            path = Path(d)/'input.nwb'
            sha = get_nwb(file_id, path)
            if expected and sha != expected[str(r['cell'])]['sha256']:
                raise ValueError('Source file changed')
            with h5py.File(path, 'r') as f:
                rows.append(extract(f, dict(**r, fileId=file_id, sha256=sha)))
    pins = {r['cell']: dict(fileId=r['fileId'], sha256=r['sha256']) for r in rows}
    (out/'sources.json').write_text(json.dumps(pins, indent=2)+'\n')
    (out/'measurements.json').write_text(json.dumps(dict(lock=LOCK, records=rows), allow_nan=False)+'\n')


if __name__ == '__main__':
    main()
