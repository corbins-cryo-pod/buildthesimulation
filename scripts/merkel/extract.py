"""Derive the paired-layout explorer from the original four-hour study.

    python3 scripts/merkel/extract.py /path/to/Merkel-Well-Research.zip

Only standard library modules are needed. No code from the ZIP runs here.
Scores and shortlist indices remain exact. Transverse coordinates are rounded
to two decimals for visualization. The archive preserves their full precision.
"""
import argparse
import csv
import gzip
import hashlib
import io
import json
from pathlib import Path
from zipfile import ZipFile

OUTPUT = Path(__file__).resolve().parents[2] / 'src/lib/merkel/layouts.json'
ARMS = ['plain100', 'local256']
POLICIES = ['base', 'refine5', 'greedy5', 'exact2', 'soft3', 'strict8', 'strict12', 'choose']
CLOCKS = ['rest', 'flat', 'early', 'slow', 'space']
SEEDS = range(1234501, 1234629)


def integral(value, scale):
    n = float(value) * scale
    if abs(n - round(n)) > 1e-5:
        raise ValueError(f'{value} is not an integer count per {scale}')
    return round(n)


def table(rows, *keys):
    indexed = {tuple(row[k] for k in keys): row for row in rows}
    if len(indexed) != len(rows):
        raise ValueError(f'Duplicate key on {keys}')
    return indexed


def build(z):
    def read(name):
        raw = z.read('Merkel-Well-Research/' + name)
        if name != 'Manifest.csv' and hashlib.sha256(raw).hexdigest() != hashes[name]:
            raise ValueError(f'Unexpected bytes in {name}')
        return gzip.decompress(raw) if name.endswith('.gz') else raw

    def rows(name):
        return list(csv.DictReader(io.StringIO(read(name).decode('utf-8-sig'))))

    hashes = {r['file']: r['sha256'] for r in rows('Manifest.csv')}
    keys = ['seed', 'arm', 'size', 'policy']
    confirmation = table(rows('confirmation/devices.csv.gz'), *keys)
    certainty = table([r for r in rows('certainty/devices.csv.gz') if r['cohort'] == 'repeat'], *keys)
    sequence = table(rows('sequence/devices.csv.gz'), 'seed', 'arm', 'clock', 'policy')
    overlap = table([r for r in rows('sequence/identity_overlap.csv') if r['n'] == '4'], 'seed', 'policy')
    assert len(confirmation) == len(certainty) == len(SEEDS) * len(ARMS) * 5 * len(POLICIES)
    assert len(sequence) == len(SEEDS) * len(ARMS) * len(CLOCKS) * 2
    cutoffs = {r: [] for r in ['screen', 'all', 'intervals']}
    cutoff_rows = table(rows('certainty/cutoffs.csv'), 'size', 'n', 'rule')
    for size in range(1, 6):
        cutoffs['screen'].append([116, 6])
        for rule in ['all', 'intervals']:
            t = cutoff_rows[str(size), '128', rule]
            cutoffs[rule].append([int(t[k]) for k in ['exact_min', 'outsider_max', 'minimum_n']])

    def reset(meta, seed, arm, size, policy):
        key = str(seed), arm, str(size), policy
        r, c = confirmation[key], certainty[key]
        mask = int(r['mask'])
        assert int(r['eligible']) == len(meta['ids'])
        assert mask.bit_count() == size * int(r['present']) and mask < 2 ** len(meta['ids'])
        assert int(r['present']) == int(c['present']) == (size <= len(meta['ids']))
        low, high = integral(r['worst'], 128), integral(r['leak'], 128)
        assert (low, high) == (int(c['lowest']), int(c['highest']))
        for rule, limits in cutoffs.items():
            minimum, maximum = limits[size - 1][:2]
            assert int(c[rule]) == (bool(mask) and low >= minimum and high <= maximum)
        assert r['calibrated'] == c['screen']
        if not mask:
            return None
        assert policy == 'choose' or policy == r['choice']
        return [mask, low, high] + ([r['choice']] if policy == 'choose' else [])

    def stream(meta, seed, arm, clock, policy):
        r = sequence[str(seed), arm, clock, policy]
        original = confirmation[str(seed), arm, '4', 'refine5']
        assert r['mask'] == original['mask'] and r['earlier'] == original['calibrated']
        if clock == 'space':
            check = overlap[str(seed), policy]
            ids = sorted(v for i, v in enumerate(meta['ids']) if int(r['mask']) & (1 << i))
            assert ids == list(map(int, check[arm].split()))
            assert int(check[arm + '_pass']) == int(float(r['passes'] or 0))
        if r['present'] == '0':
            assert not r['passes']
            return None
        low, high = integral(r['worst'], 128), integral(r['danger'], 128)
        streak = int(r['streak'])
        assert (low >= 116 and high <= 6) == (r['passes'] == '1') == (streak == 16)
        return [low, high, streak, int(r['physical_pass']), integral(r['joint'], 2048), integral(r['packet'], 256)]

    def contact_map(trial):
        # Indexed by chamber. Each row stores the live count followed by
        # (parent ID, contact count) pairs. Keep visitors with zero contacts.
        wells = {}
        for w in trial['wells']:
            parents = w['entrants']
            assert len(parents) == len(set(parents))
            assert all(link[1] in parents for link in w['links'])
            assert all(0 <= parent < 24 for parent in parents)
            if parents:
                wells[w['id']] = [w['live']]
                for parent in parents:
                    wells[w['id']].extend([parent, sum(link[1] == parent for link in w['links'])])
        return wells

    layouts = []
    for seed in SEEDS:
        history = json.loads(read(f'confirmation/runs/{seed}.json'))
        assert len(history) == 2
        assert history[0]['coords'] == history[1]['coords'] and history[0]['eligible'] == history[1]['eligible']
        assert len(history[0]['coords']) == 24
        layout = {
            'seed': seed, 'xy': [[round(x, 2), round(y, 2)] for x, y in history[0]['coords']],
            'compatible': [j for j, ok in enumerate(history[0]['eligible']) if ok],
        }
        for i, arm in enumerate(ARMS):
            trial = history[i]
            meta = json.loads(read(f'confirmation/scored/{seed}_{i}.json'))['meta']
            assert trial['seed'] == meta['seed'] == seed and trial['arm'] == meta['arm'] == arm
            assert len(set(meta['ids'])) == len(set(meta['sites'])) == meta['eligible']
            assert all(trial['eligible'][j] for j in meta['ids'])
            assert all(0 <= s < trial['side'] ** 2 for s in meta['sites'])
            layout[arm] = {
                'ids': meta['ids'], 'sites': meta['sites'], 'side': trial['side'],
                'wells': contact_map(trial),
                'reset': {p: [reset(meta, seed, arm, n, p) for n in range(1, 6)] for p in POLICIES},
                'stream': {p: [stream(meta, seed, arm, c, p) for c in CLOCKS] for p in ['base', 'refine5']},
            }
        layouts.append(layout)

    primary, = rows('confirmation/primary.csv')
    baseline, passes, gains, losses = 0, 0, 0, 0
    for layout in layouts:
        r = layout['local256']['reset']
        a, b = [int(bool(t) and t[1] >= 116 and t[2] <= 6) for t in [r['base'][3], r['refine5'][3]]]
        baseline += a
        passes += b
        gains += b > a
        losses += b < a
    assert (baseline, passes, gains, losses) == tuple(int(primary[k]) for k in ('baseline', 'passes', 'gains', 'losses'))
    assert (baseline, passes, gains, losses) == (15, 36, 22, 1)
    return {'primary': primary, 'cutoffs': cutoffs, 'clocks': CLOCKS, 'layouts': layouts}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path)
    parser.add_argument('--out', type=Path, default=OUTPUT)
    args = parser.parse_args()
    with ZipFile(args.archive) as z:
        result = build(z)
    args.out.write_text(json.dumps(result, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f"Verified {len(result['layouts'])} matched layouts and generated {args.out}")
