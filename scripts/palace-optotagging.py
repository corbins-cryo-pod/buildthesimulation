"""Extract a three-unit, split-sample example from a public Allen NWB.
Run from the repo root with a local copy of session_829720705.nwb.
"""
import hashlib
import json
from pathlib import Path
import sys
import h5py
import numpy as np

URL = ('https://allen-brain-observatory.s3.amazonaws.com/visual-coding-neuropixels/'
       'ecephys-cache/session_829720705/session_829720705.nwb')
SHA = '0dba8c93cb1afcd2976f837aba31a9427767cc644aa422f26ca6257ea73fbb60'
OUTPUT = Path('public/models/cortex/validation/optotagging.json')


def extract(f):
    assert f['identifier'][()] == b'829720705'
    assert 'invalid_times' not in f['intervals']
    stim = f['processing/optotagging/optogenetic_stimulation']
    ii = np.flatnonzero((stim['stimulus_name'][:] == b'pulse') &
                        np.isclose(stim['duration'][:], .010))
    start = stim['start_time'][:][ii]
    level = stim['level'][:][ii]
    pulse_ids = stim['id'][:][ii]
    assert np.all(np.diff(start) > .050) and len(set(pulse_ids)) == len(ii)
    train = np.zeros(len(ii), dtype=bool)
    for v in sorted(set(level)):
        at = np.flatnonzero(level == v)
        train[at[:len(at)//2]] = True

    u = f['units']
    e = f['general/extracellular_ephys/electrodes']
    channels = {int(key): j for j, key in enumerate(e['id'][:])}
    good = ((u['quality'][:] == b'good') & (u['isi_violations'][:] < .5) &
            (u['amplitude_cutoff'][:] < .1) & (u['presence_ratio'][:] > .9))
    edges = np.r_[0, u['spike_times_index'][:]].astype(int)
    spikes = u['spike_times']

    def times(i):
        line = spikes[edges[i]:edges[i+1]]
        assert np.all(np.diff(line) >= 0)
        return line

    eligible = []
    for i in np.flatnonzero(good):
        j = channels[int(u['peak_channel_id'][i])]
        area = e['location'][j].decode()
        if not area.startswith('VIS') or not e['valid_data'][j]:
            continue
        s = times(i)
        def hits(lo, hi):
            return int((np.searchsorted(s, start[train]+lo) <
                        np.searchsorted(s, start[train]+hi)).sum())
        evoked, base = hits(.001, .009), hits(-.010, -.002)
        eligible.append(dict(i=int(i), id=int(u['id'][i]), area=area,
                             probe=int(e['probe_id'][j]), pre=base, post=evoked))

    # A and B rank by excess response on the early pulses, on separate
    # probes. C has the most baseline events on a third probe. Break ties
    # by ascending unit ID. No late response enters this selection.
    selected = []
    for label in 'ABC':
        def order(unit):
            score = unit['pre'] if label == 'C' else unit['post'] - unit['pre']
            return (-score, unit['id'])
        used = {unit['probe'] for unit in selected}
        selected.append(min((x for x in eligible if x['probe'] not in used), key=order))

    lines = [times(unit.pop('i')) for unit in selected]
    pulses = []
    for t, v, key, early in zip(start, level, pulse_ids, train):
        markers, events = [], []
        for s in lines:
            # Integer microseconds for the display only. Use the original
            # seconds and exact half-open edges for binary responses.
            window = s[np.searchsorted(s, t-.012):np.searchsorted(s, t+.014)]
            markers.append(np.rint(1e6*(window-t)).astype(int).tolist())
        for lo, hi in [(-.010, -.002), (.001, .009)]:
            events.append(''.join(str(int(np.searchsorted(s, t+lo) < np.searchsorted(s, t+hi)))
                                  for s in lines))
        pulses.append(dict(id=int(key), startSec=float(t), level=float(v), selection=bool(early),
                           pre=events[0], post=events[1], spikesUs=markers))
    return dict(schema='palace-optotagging/1', session=829720705, source=URL, sha256=SHA,
                genotype=f['general/subject/genotype'][()].decode(), eligible=len(eligible),
                units=selected, pulses=pulses)


if __name__ == '__main__':
    path = Path(sys.argv[1])
    with path.open('rb') as stream:
        if hashlib.file_digest(stream, 'sha256').hexdigest() != SHA:
            raise ValueError('Use the pinned Visual Coding NWB at '+URL)
    with h5py.File(path, 'r') as nwb:
        result = extract(nwb)
    print(result['eligible'], result['units'])
    for value in sorted(set(p['level'] for p in result['pulses'])):
        later = [p for p in result['pulses'] if p['level'] == value and not p['selection']]
        print(value, len(later), [p['pre'] for p in later], [p['post'] for p in later])
    OUTPUT.write_text(json.dumps(result, indent=2, allow_nan=False)+'\n')
