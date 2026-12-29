"""Rebuild Delhaye et al. 2021 CC BY 4.0 single-unit replay data.

Run with Python 3.12, NumPy and SciPy. The supplied cache directory will hold
three unmodified public files. No MATLAB runtime or credentials are required.
"""
import argparse
import base64
import hashlib
import io
import json
from pathlib import Path
import urllib.request

import numpy as np
from scipy.io import loadmat
from scipy.io.matlab._mio5 import MatFile5Reader
from scipy.special import expit
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import minimize

BASE = 'https://zenodo.org/api/records/4818439/files/'
DIGESTS = {'data_summary': 'fe24578ed500432c903a980f3a82d60f',
           'U115-04-trans1': 'ea00bf7dcd63eeaa83639948b72f243f',
           'U110-06-trans1': 'ea91bfa660b2e881c1e70cf354013917'}
N = 6900  # common valid half-open interval [0,6900), endpoint missing once
DT = 20   # ms in each rate bin, and stride of exported display signals
NB = N // DT
assert N % DT == 0


def read_table(directory, name):
    path = directory / (name + '.mat')
    if not path.exists():
        path.parent.mkdir(exist_ok=True, parents=True)
        urllib.request.urlretrieve(BASE+path.name+'/content', path)
    if hashlib.md5(path.read_bytes()).hexdigest() != DIGESTS[name]:
        raise ValueError(f'Published checksum differs for {path.name}')
    # The original files use two different MATLAB v5 table layouts. The
    # column names and values are ordinary nested matrices in the workspace.
    ws = io.BytesIO(loadmat(path, simplify_cells=True)['__function_workspace__'].tobytes())
    reader = MatFile5Reader(ws, byte_order='<', struct_as_record=True, squeeze_me=False)
    reader.initialize_read()
    ws.seek(8)
    header, _ = reader.read_var_header()
    arr = reader.read_var_array(header, process=False)['MCOS'][0, 0]['arr'][0].ravel()
    names, data = (7, 2) if name == 'data_summary' else (4, 5)
    return {str(k.item()): v for k, v in zip(arr[names].ravel(), arr[data].ravel(), strict=True)}


def encode(vals, dtype):
    vals = np.rint(vals)
    assert np.isfinite(vals).all() and vals.min() >= np.iinfo(dtype).min and vals.max() <= np.iinfo(dtype).max
    return base64.b64encode(vals.astype(dtype).tobytes()).decode('ascii')


def covariates(raw, idx):
    # Offline description, not a causal predictor. Gaussian filtering and
    # centered differences operate within one trial, never across trials.
    fz, fx, fy, ft, pos = (gaussian_filter1d(raw[key][:N, idx], 12)
                           for key in ('fz', 'fx', 'fy', 'ft', 'pt'))
    v = np.gradient(pos) * 1000
    nz = np.gradient(fz) * 1000
    nx, ny, nt = [np.gradient(f) * 1000 for f in (fx, fy, ft)]
    positive = lambda x: np.maximum(x, 0)
    signed = [fx, fy, nx, ny, nt, nz, v]
    fields = [np.clip(fz, 0, 5), ft, np.hypot(nx, ny), np.abs(v)]
    for val in signed:
        fields.extend([positive(val), positive(-val)])
    # Current and previous 20, 60 and 120 ms. Limit influence of large
    # no-contact plate excursions by using bounded derivatives.
    cur = np.arcsinh(np.array(fields).T.reshape(NB, DT, -1).mean(axis=1))
    return np.column_stack([cur[np.maximum(np.arange(NB) - lag, 0)] for lag in (0,1,3,6)])


def estimated_rates(features, counts, folds):
    # Entire repeat numbers are withheld across all directions and coatings.
    # Mean / SD computed solely on each fold's training set. One GLM per unit.
    out = np.zeros_like(counts, dtype=float)
    for fold in sorted(set(folds)):
        test = folds == fold
        train_x = np.vstack(features[~test])
        mean, sd = train_x.mean(axis=0), np.maximum(train_x.std(axis=0), .01)
        def standardize(x):
            xx = np.clip((x-mean)/sd, -5, 5)
            return np.column_stack([np.ones(len(x)), xx])
        x = standardize(train_x)
        y = counts[~test].ravel().astype(float)
        beta = np.zeros(x.shape[1])
        beta[0] = np.log(y.mean())
        def objective(b):
            z = x @ b
            mu = np.logaddexp(0, z)
            # log likelihood up to an additive constant, ridge strength 25
            pen = np.r_[0., b[1:]]
            return np.sum(mu-y*np.log(mu)) + 12.5*(pen@pen), (x.T @ (expit(z)*(1-y/mu))) + 25*pen
        result = minimize(objective, beta, jac=True, method='L-BFGS-B',
                          options={'ftol': 1e-10,'maxiter': 2000})
        if not result.success:
            raise RuntimeError(result.message)
        out[test] = np.logaddexp(0,standardize(np.vstack(features[test])) @ result.x).reshape(-1,NB)*1000/DT
    return out


def build(folder, output):
    summary = read_table(folder, 'data_summary')
    output.mkdir(exist_ok=True,parents=True)
    allrows = []
    for name in list(DIGESTS)[1:]:
        unit = name.split('-trans')[0]
        table = read_table(folder, name)
        row, = [i for i,s in enumerate(summary['FileNameUCL'][:,0]) if s.item()==name]
        idx = np.flatnonzero(summary['isInvalid'][row] == 0)
        assert not summary['isVoid'][row,0] and len(idx)==summary['NbTrials'][row,0]==39
        assert summary['Digit'][row,0] == 3 and summary['TargetNF'][row,0].item() == 4
        cellclass = summary['UnitType'][row,0].item().replace('AI','A-I')
        assert cellclass in ('FA-I','SA-I')
        raw = table['spk'][:N,idx].T
        assert raw.shape==(39,N) and np.isin(raw,[0,1]).all() and not np.nansum(table["spk"][N:,idx])
        observed = raw.reshape(-1,NB,DT).sum(axis=2)
        features = np.stack([covariates(table,k) for k in idx])
        rates = estimated_rates(features, observed, idx%5)
        rows = []
        for j,k in enumerate(idx):
            times = np.flatnonzero(raw[j])
            assert np.all(np.diff(times)>0)
            material = summary['Material_str'][row,k].item()
            direction = summary['Direction_str'][row,k].item()
            assert material in ('rainoff','glass') and direction in ('U','D','R','P')
            # MATLAB indices start at 1. Time zero is the first exported sample.
            phases = {key: (summary[key][row,k].reshape(-1).astype(int)-1).tolist()
                      for key in ('loadingIdx','fwdIdx','bwdIdx','unloadingIdx')}
            marks = list(sum(phases.values(), []))
            assert len(marks)==8 and marks==sorted(marks) and marks[0]>=0 and marks[-1]<N
            contact = int(summary['contactIdx'][row,k])-1
            release = int(summary['releaseIdx'][row,k])-1
            values = np.stack([table[key][:N:DT,k] for key in ('fz','ft','pt')])
            traces = encode(values*1000,'<i2')
            curve = encode(rates[j]*10,'<u2')
            rows.append(dict(unit=unit,kind=cellclass,number=int(k+1),repeat=int(k%5+1),
                             direction=direction,surface=material,contact=contact,release=release,
                             marks=marks,spikes=times.tolist(),traces=traces,curve=curve))
        print(name, 'valid repeats',len(rows),'total spikes',int(raw.sum()),
              'count MAE', round(float(np.abs(observed.sum(axis=1)-rates.sum(axis=1)*DT/1000).mean()),3),
              'range Hz', rates.min(), rates.max())
        allrows.extend(rows)
    path = output / 'delhaye.mjs'
    path.write_text('// Derived from doi.org/10.7554/eLife.64679 · CC BY 4.0 · see docs/nerv/references.md\n'
                    + 'export default '+json.dumps(allrows,ensure_ascii=False,allow_nan=False,separators=(',',':'))+';\n')
    print(path, path.stat().st_size, 'bytes')


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('cache', type=Path)
    p.add_argument('--out', type=Path, default=Path('public/nerv/recordings'))
    opts = p.parse_args()
    build(opts.cache,opts.out)
