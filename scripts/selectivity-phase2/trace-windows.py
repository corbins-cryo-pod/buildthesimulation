"""Display-only 100 µs bin means, derived from the same eligible development sweeps."""
import gzip
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import h5py
import numpy as np
from measure import HERE, split, get_nwb, extract, values, pipeline


def display_windows():
    allocation = split()
    sources = json.loads((HERE / 'sources.json').read_text())
    rows = []
    for rec in allocation['development']:
        if rec['donor'] in allocation['reservedDonors']:
            raise ValueError('Unexpected reserved donor')
        pin = sources[str(rec['cell'])]
        with TemporaryDirectory() as temp:
            path = Path(temp) / 'cell.nwb'
            if get_nwb(pin['fileId'], path) != pin['sha256']:
                raise ValueError('Unexpected recording revision')
            with h5py.File(path, 'r') as f:
                selected = extract(f, dict(**rec, **pin))
                _, scale = pipeline(f)
                for s in selected['sweeps']:
                    if not s['valid']:
                        continue
                    group = f['epochs'][f"Sweep_{s['sweep']}"]['response/timeseries']
                    stride = round(s['rateHz']/10000)
                    if stride*10000 != s['rateHz']:
                        raise ValueError('No exact native binning')
                    window = slice(s['start']-200*stride, s['start']+300*stride)
                    v = values(group, 'v', 1e3, scale, window)-14
                    means = v.reshape((500, stride)).mean(axis=1)
                    rows.append(dict(**rec, **pin, sweep=s['sweep'], start=s['start'],
                                     incrementPa=s['incrementPa'], holdingPa=s['holdingPa'],
                                     rateHz=s['rateHz'], observedMs=s['observedMs'],
                                     recordedMv=np.round(means, 4).tolist()))
    if len(rows) != 63:
        raise ValueError('Unexpected trial count')
    target = Path('artifacts/selectivity-traces')
    target.mkdir(exist_ok=True, parents=True)
    (target/'windows.json.gz').write_bytes(gzip.compress(json.dumps(rows, allow_nan=False).encode(), mtime=0))


if __name__ == '__main__':
    display_windows()
