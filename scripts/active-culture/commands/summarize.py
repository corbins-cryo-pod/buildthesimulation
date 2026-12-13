"""Combine raw event tables, audit membership, and pack first crossings for the replay."""
import argparse
import base64
import csv
import json
from pathlib import Path
import numpy as np

parser = argparse.ArgumentParser()
parser.add_argument('work', type=Path)
parser.add_argument('--count', type=int, default=40, help='Development subset, starting at pattern 1')
args = parser.parse_args()
root, count = args.work, args.count
if not 1 <= count <= 40 or not __debug__:
    raise ValueError("Expected 1 to 40 patterns and assertions enabled")
dest = root / ('results' if count == 40 else 'partial')
dest.mkdir(exist_ok=True)
N = 10000
arms = ('before', 'fit')
masks = np.array([list(map(int, row)) for row in (root / 'masks').read_text().splitlines()], dtype=bool)
assert masks.shape == (40, N) and (masks.sum(axis=1) == 1000).all()
assert (masks.reshape(4, 10, N).sum(axis=1) == 1).all()
assert np.unique(masks, axis=1).shape[1] == N
wave = np.loadtxt(root / 'envelope.csv', skiprows=1, delimiter=',')[:, 1]
assert len(wave) == 1500 and max(abs(wave)) == 1 and abs(wave.sum()) < 1e-9
late_phase_ms = np.maximum(wave, 0).sum() * .01
assert abs(late_phase_ms - 2.70) < 1e-10


def pack(a, dtype='<u2'):
    return base64.b64encode(np.ascontiguousarray(a, dtype=dtype).tobytes()).decode()


def csv_rows(name, rows):
    with (dest / name).open('w', newline='') as f:
        out = csv.DictWriter(f, list(rows[0]))
        out.writeheader()
        out.writerows(rows)


def read(name, end=1500):
    s = (root / (name + '.csv')).read_text().split('\n', 1)[1]
    a = np.fromstring(s.strip().replace('\n', ','), sep=',').reshape(N, 14)
    assert np.array_equal(a[:, 0], np.arange(N) + 1)
    t = a[:, 6:11].astype(int)
    assert ((t == -1) | ((t > 50) & (t <= end))).all()
    body, shaft, tip, side1, side2 = t.T
    assert np.array_equal(body > 0, a[:, 11] > 0)
    full = np.where((body > 0) & (shaft > 0) & (tip > shaft), np.maximum(body, tip), 0)
    assert np.array_equal(full > 0, a[:, -1])
    assert np.array_equal((full > 0) & (full <= 500), a[:, -2])
    return a, np.maximum(0, np.column_stack((body, full, tip, side1, side2)))


def vector(name):
    d = np.fromfile(root / (name + '.bin'), dtype='<f8')
    assert d.shape == (385 * 210,) and max(abs(d)) <= 1.2000001
    assert abs(d.sum()) < 1e-6 and np.maximum(d, 0).sum() <= 900.00001
    return d


def charge(main, late):
    # Absolute integrated charge includes both polarities and every return.
    q = .4 * abs(main) + 2 * late_phase_ms * abs(late)
    return dict(sites=int((q > 1e-10).sum()), abs_nC=float(q.sum()),
                peak_phase_nC=float(max(.2 * abs(main).max(), late_phase_ms * abs(late).max())),
                peak_uA=float(max(abs(main).max(), abs(late).max())),
                bank_uA=float(max(np.maximum(main, 0).sum(), np.maximum(late, 0).sum())))


def rules(a, req):
    return np.stack([a[..., 1] > 0,
                     np.where(req, (a[..., 1] > 0) & (a[..., 3:].min(-1) > 0), a.max(-1) > 0)])


def stats(req, event):
    miss, extra = req & ~event, ~req & event
    mh, eh = miss.any(0), extra.any(0)
    return dict(hits=int(req.sum() - miss.sum()), extras=int(extra.sum()),
                missed_cells=int(mh.sum()), extra_cells=int(eh.sum()), both=int((mh & eh).sum()),
                passes=int((~mh & ~eh).sum()), exact_patterns=int((~(miss | extra).any(1)).sum()))


sheet = np.loadtxt(root / 'spaced.txt')
xy = sheet[:, :2] - 28 * np.column_stack((np.cos(sheet[:, 3]), np.sin(sheet[:, 3])))
data = dict(xy=pack(np.rint(xy * 10)), groups=[], records=[], summary={})
rows, audits = [], []
codes = np.empty((2, 2, count, N), dtype=bool)
for j in range(count):
    p = j + 1
    req = masks[j]
    base, main, late = [vector(name) for name in (f'base-all-{p}-40-steered', f'fit-{p}-main', f'fit-{p}-late')]
    variants = [charge(base, base * 0), charge(main, late)]
    records = []
    for k, name in enumerate(arms):
        a, t = read(f'{name}-{p}')
        assert np.array_equal(a[:, 1], req)
        if not k:
            signature = a[:, :6]
        else:
            assert np.array_equal(signature, a[:, :6])
        records.append(t)
        codes[k, :, j] = rules(t, req)
        row = dict(pattern=p, round=1 + j // 10, group=1 + j % 10, arm=name)
        for key, e in zip(('full', 'strict'), codes[k, :, j]):
            row[key + '_hits'] = int((e & req).sum())
            row[key + '_extras'] = int((e & ~req).sum())
        row.update(variants[k], repeated_somas=int((a[:, 11] > 1).sum()),
                   latest_step=int(t.max()), latest_full_step=int(t[:, 1].max()),
                   late_first_full=int((t[:, 1] > 1000).sum()))
        rows.append(row)
        if (root / f'{name}-{p}-extended.csv').is_file():
            b, v = read(f'{name}-{p}-extended', 3000)
            assert np.array_equal(b[:, :6], signature) and np.array_equal(np.where(v > 1500, 0, v), t)
            audits.append(dict(pattern=p, arm=name, new_probes=int((v[:, [0, 2, 3, 4]] > 1500).sum()),
                               new_full=int((v[:, 1] > 1500).sum()), added_somas=int((b[:, 11] - a[:, 11]).sum())))
    data['groups'].append(variants)
    keep = req | (records[0].max(1) > 0) | (records[1].max(1) > 0)
    data['records'].append(pack(np.column_stack([np.arange(N) + req * 32768, *records])[keep]))

csv_rows('patterns.csv', rows)
indices = np.nonzero(masks.T)[1].reshape(N, 4) + 1
out = [{'cell_id':i + 1, **{f'pattern_{r + 1}':v for r, v in enumerate(indices[i])}} for i in range(N)]
for k, name in enumerate(arms):
    for r, rule in enumerate(('full', 'strict')):
        tag = name + '_' + rule
        event = codes[k, r]
        series = data['summary'][tag] = {}
        for first, last in [(0, count), (10, count)] + [(0, x) for x in (10, 20, 30, 40)] + [(x, x + 10) for x in range(0, 40, 10)]:
            if first < last <= count:
                series[f'{first + 1}-{last}'] = stats(masks[first:last], event[first:last])
        if count >= 10 and k == 0:
            assert series['1-10']['passes'] == (8843, 8244)[r]
        hits, extras = (masks[:count] & event).sum(0), (~masks[:count] & event).sum(0)
        num = masks[:count].sum(0)
        for i, row in enumerate(out):
            row[tag + '_hits'], row[tag + '_extras'] = hits[i], extras[i]
            row[tag + '_pass'] = int(hits[i] == num[i] and not extras[i])
        print(tag, series[f'1-{count}'])
csv_rows('cells.csv', out)
data['extended'] = audits
if audits:
    csv_rows('extension.csv', audits)
if count == 40:
    assert {a['arm'] for a in audits if a['pattern'] == 1} == set(arms)
for a in audits:
    print('extended', a)
if len(audits) >= 2:
    data['trace'] = []
    for name in arms:
        s = np.loadtxt(root / f'{name}-1-trace-6380.csv', skiprows=1, delimiter=',')
        assert np.array_equal(s[:, 0], np.arange(3001))
        data['trace'].append(pack(np.rint(s[:, 1:4] * 100), '<i2'))
    site = int(np.loadtxt(root / 'spaced.csv', skiprows=1, delimiter=',', usecols=[10])[6379])
    amp = vector('fit-1-late')[site]
    data.update(site=site, drive=pack(np.rint(wave * amp * 100000), '<i4'))
(dest / 'summary.json').write_text(json.dumps(data['summary'], indent=2) + '\n')
(dest / 'study.json').write_text(json.dumps(data, separators=(',', ':')) + '\n')
