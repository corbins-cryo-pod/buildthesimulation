"""Charge and energy accounting from just the replay currents and optical inputs."""
from .clip import SPEC, PairMap
from . import Pixel
from conductor import Kernel
import csv
from argparse import ArgumentParser
from pathlib import Path
import numpy as np
from scipy.integrate import simpson


def audit(d, folder, encoder):
    """Integrate currents from the saved traces independently of solver states."""
    base = folder if encoder=='linear' else folder / encoder
    def read(suffix):
        return np.load(base / (d['id']+'-'+suffix+'.npy'), mmap_mode='r')
    xy, E, waves = read('xy'), read('irradiance'), read('motion')
    k = Kernel(d, 47)
    p = Pixel(d, k.access)
    M = PairMap(k, xy)
    n = len(xy)
    assert E.shape == (75, n) and waves.shape == (75, 82, n)
    assert M.abs_bound < 1.
    # No saved voltages. Recover V from signed currents by Simpson quadrature
    # at the even samples in each phase. Check KCL at those samples and use
    # all samples for the energy quadrature. Work in pJ, nC, mV, ms, µA.
    q = np.zeros(n)
    energy = np.zeros(4)
    residual = phase_charge = peak_q = 0.
    for e, frame in zip(E, waves):
        J = p.photo(e)
        for light, dur, block in ((J, p.flash, frame[:21]),
                                  (np.zeros(n), p.period-p.flash, frame[21:])):
            I = block.astype(float)
            dt = dur/(len(I)-1)
            rise = (dt/3.)*(I[:-1:2]+4.*I[1::2]+I[2::2])
            q_series = np.vstack((q, q+np.cumsum(rise, axis=0)))
            phase_charge = max(phase_charge, float(abs(q_series[-1]-q).max()))
            q = q_series[-1].copy()
            # Interpolate interfacial charge at the odd samples by integrating
            # the quadratic interpolant through the neighboring current triple.
            q_dense = np.empty_like(I)
            q_dense[::2] = q_series
            q_dense[1::2] = q_series[:-1]+dt/12.*(5.*I[:-1:2]+8.*I[1::2]-I[2::2])
            peak_q = max(peak_q, float(abs(q_dense).max()))
            tissue = p.Re*I
            for j, amps in enumerate(I):
                tissue[j] += M.apply(amps)
            U = tissue+(1000./p.C)*q_dense
            diode = p.Is*np.expm1(U/p.a)
            kcl = I+U/p.Rs+diode-light
            residual = max(residual, float(abs(kcl[::2]).max()))
            power = np.vstack(((U*light).sum(axis=1), (U*U).sum(axis=1)/p.Rs,
                               (U*diode).sum(axis=1), (I*tissue).sum(axis=1)))
            energy += simpson(power, dx=dt, axis=1)
    # Convert total pJ to time-averaged µW over the 3-second clip.
    duration = len(E)*p.period
    scale = .001/duration
    pin, shunt, diode, tissue = energy*scale
    stored = 500.*(q@q)/p.C*scale
    optical = np.sum(E, dtype=float)*p.area*p.flash*scale
    gap = abs(pin-shunt-diode-tissue-stored)/pin
    return dict(id=d['id'], encoder=encoder, gap_um=47,
                frames=len(E), sites=n, mean_flash_mW_mm2=np.mean(E, dtype=float),
                aperture_uW=optical, electrical_uW=pin, shunt_uW=shunt,
                diode_uW=diode, tissue_uW=tissue, retained_pJ=stored/scale,
                max_phase_nC=phase_charge, max_stored_nC=peak_q,
                max_final_nC=abs(q).max(), kcl_error_uA=residual,
                relative_balance_error=gap)


def main():
    ap = ArgumentParser()
    ap.add_argument('--waves', type=Path, default=Path('pixel/work'))
    ap.add_argument('--out', type=Path, default=Path('pixel/replay-audit.csv'))
    args = ap.parse_args()
    rows = []
    for encoder in ('linear','binary','matched'):
        for d in reversed(SPEC['designs']):
            if d['id'] in ('P30','S28','P40'):
                r = audit(d, args.waves, encoder)
                print(r, flush=True)
                rows.append(r)
                assert r['relative_balance_error'] < 1e-4 and r['kcl_error_uA'] < 1e-4
    # Check that absolute optical input agrees within each device, framewise.
    for name in ('P40','P30','S28'):
        fn=name+'-irradiance.npy'
        ref=np.load(args.waves/fn).mean(axis=1,dtype=float)
        alt=np.load(args.waves/'matched'/fn).mean(axis=1,dtype=float)
        np.testing.assert_allclose(ref,alt,rtol=1e-12,atol=1e-14)
    with args.out.open('w', newline='') as fp:
        w = csv.DictWriter(fp, fieldnames=list(rows[0]), lineterminator='\n')
        w.writeheader()
        for row in rows:
            w.writerow({k:f'{v:.10g}' if isinstance(v,(float,np.floating)) else v for k,v in row.items()})


if __name__ == '__main__':
    main()
