"""Run independently from docs/retina-design: python -m pixel.verify

By default the numerical audit prints a JSON summary. To recreate the CSVs and
verification.json, append --out pixel . NumPy and SciPy suffice.
"""
import os
for var in ('OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS', 'OMP_NUM_THREADS'):
    os.environ[var] = '1'

from argparse import ArgumentParser
from pathlib import Path
import csv
import json
import math

import numpy as np
from scipy.optimize import brentq

from . import Pixel
from .coupling import Cluster, study
from conductor import Kernel

HERE = Path(__file__).resolve().parent
SPEC = json.loads((HERE.parent/'spec.json').read_text())
EMAX = 3.
BINS = (129, 33)


def _independent(p, e, v):
    """Scalar RK4 in SI units with a fresh bracketed terminal-voltage solve."""
    j = p.area*1e-9*p.responsivity*e
    rc = p.Re*1000.
    rs = p.Rs*1000.
    vt = 1.380649e-23*p.kelvin*p.ideality/1.602176634e-19
    i0 = p.saturation_pA*1e-12
    c = p.C*1e-9

    def current(s, ph):
        def f(u):
            return (u-s)/rc + u/rs + i0*math.expm1(u/vt) - ph
        return (brentq(f, -1., 2., xtol=2e-15)-s)/rc

    def advance(s, ph, ms):
        steps = math.ceil(ms/.025)
        dt = ms*.001/(steps*c)
        for _ in range(steps):
            k1 = dt*current(s, ph)
            k2 = dt*current(s+.5*k1, ph)
            k3 = dt*current(s+.5*k2, ph)
            k4 = dt*current(s+k3, ph)
            s += (k1+2*k2+2*k3+k4)/6.
        return s

    left = v*.001
    top = advance(left, j, p.flash)
    nxt = advance(top, 0., p.period-p.flash)
    return dict(peak=current(left,j)*1e6, end=current(top,j)*1e6,
                recovery=current(top, 0.)*1e6, charge=(top-left)*c*1e9,
                top=top*1000., next=nxt*1000.)


def accounting(p, e, v=0.):
    """Charge, Kirchhoff and optical/electrical energy accounting by quadrature."""
    x, w = np.polynomial.legendre.leggauss(64)
    t = np.r_[p.flash*.5*(1.+x), p.flash+(p.period-p.flash)*.5*(1.+x)]
    weights = np.r_[w*.5*p.flash, w*.5*(p.period-p.flash)]
    tr = p.trace(e, v, t, details=True)
    i, u, ph = (tr[k] for k in ('current','terminal','photo'))
    diode = p.Is*np.expm1(u/p.a)
    shunt = u/p.Rs
    state = p.step(e, v)
    delta = float(.0005*p.C*(state['next']**2-v**2))
    # µA × mV × ms = pJ. Optical power per µm² in nW.
    generated = float(weights @ (ph*u))
    electrolyte = float(weights @ (i*i*p.Re))
    diode_loss = float(weights @ (diode*u))
    shunt_loss = float(weights @ (shunt*u))
    incident = float(e*p.area*p.flash)
    injected = float(weights[:64]@i[:64])
    recovered = float(weights[64:]@i[64:])
    residual = generated-electrolyte-diode_loss-shunt_loss-delta
    return dict(incident_pJ=incident, generated_pJ=generated, load_pJ=electrolyte,
                diode_pJ=diode_loss, shunt_pJ=shunt_loss, storage_pJ=delta,
                injected_nC=injected, recovered_nC=recovered, energy_error_pJ=abs(residual),
                charge_error_nC=float(max(abs(injected-state['charge']),
                                         abs((state['next']-v)*p.C*.001-injected-recovered))),
                kcl_uA=float(max(abs(ph-diode-shunt-i))))


def lut_audit(p, table, seed=20261217):
    """Off-node interpolation errors for both one step and a sequence of 75 frames."""
    t = {key: v.astype(np.float32) if isinstance(v, np.ndarray) else v for key,v in table.items()}
    rng = np.random.default_rng(seed)
    grid_e = rng.random(4096)*t['emax']
    grid_v = rng.random(4096)*t['vmax']
    ref = p.step(grid_e, grid_v)
    interp = p.lookup(t,grid_e, grid_v, keys=ref.keys())
    scale = float(p.step(t['emax'])['mean'])
    errors = dict(grid_uA=float(max(abs(ref['mean']-interp['mean']))),
                  peak_uA=float(max(abs(ref['peak']-interp['peak']))),
                  carry_mV=float(max(abs(ref['next']-interp['next']))),
                  scale_uA=scale)
    # Low-intensity, repeated, alternating, dark, bright and continually varied levels.
    sequence = rng.random((75, 32))*t['emax']
    sequence[:,0] = 0.
    sequence[:,1] = t['emax']
    sequence[::2,2:6] = t['emax']
    sequence[1::2,2:6] = 0.
    sequence[:,6:9] *= 1e-2
    sequence[35:45,9:21] = 0.
    r, s = np.zeros(32), np.zeros(32, dtype=np.float32)
    err, err_v = [], []
    for light in sequence:
        a = p.step(light, r)
        b = p.lookup(t,light, s)
        err.extend(abs(a['mean']-b['mean']))
        r = a['next']
        s = b['next'].astype(np.float32)
        err_v.extend(abs(r-s))
        if min(r) < -1e-9 or max(r) > t['vmax']:
            raise AssertionError('Carry is outside the physically reachable interval')
        r = np.maximum(0., r)
    return dict(**errors, max_frame_uA=float(max(err)), max_carry_mV=float(max(err_v)),
                rms_frame_fraction=float(np.sqrt(np.mean(np.square(err)))/scale),
                worst_fraction=float(max(errors['grid_uA'], max(err))/scale))


def direct_audit(p):
    """Independent scalar trajectory and closed-form shunt-only solution."""
    mid = float(p.step(2.)['next'])
    errs = []
    for e, v in [(0.,mid), (.11,mid), (2.,0.), (3.,mid)]:
        ref = _independent(p,e,v)
        step = p.step(e,v)
        errs.append({k: float(abs(ref[k]-step[k])) for k in ref})
    # No diode branch. The integrated shunt remains in the circuit.
    test = Pixel(p.design,p.Re,saturation_pA=0.)
    tx = np.array([0., .003, 2., 9.8-1e-10, 9.8, 10., 40., 100.])
    vt = test.Rs*test.photo(2.)
    top = vt+(mid-vt)*np.exp(-test.flash/test.tau_ms)
    current = np.where(tx < test.flash, (vt-mid)*np.exp(-tx/test.tau_ms),
                       -top*np.exp(-(tx-test.flash)/test.tau_ms))/(test.Rs+test.Re)
    return dict(brent_rk4_uA=max(max(e[k] for k in ('peak','end','recovery')) for e in errs),
                brent_rk4_mV=max(max(e[k] for k in ('top','next')) for e in errs),
                brent_rk4_nC=max(e['charge'] for e in errs),
                shunt_only_uA=float(max(abs(current-test.trace(2.,mid,tx)))))


def audit(p):
    box = p.lut(*BINS,emax=EMAX)
    lut = lut_audit(p,box)
    direct = direct_audit(p)
    budget = [accounting(p,e,v) for e,v in [(0.,box['vmax']), (2.,0.), (3.,box['vmax'])]]
    errors = {key:max(b[key] for b in budget) for key in ('energy_error_pJ','charge_error_nC','kcl_uA')}
    for b in budget:
        if not all(-1e-8 <= b[k] <= b['incident_pJ']+max(-b['storage_pJ'],0.)+1e-8
                   for k in ('generated_pJ','load_pJ','diode_pJ','shunt_pJ')):
            raise AssertionError('Energy account outside passive bounds')
    p_end = p.trace(2.,0.,[10.*p.tau_ms+p.flash],details=True)
    after = abs(float(p_end['stored'][0])/float(p.step(2.)['top']))
    assert after <= math.exp(-10.) + 1e-8
    assert errors['energy_error_pJ'] < 3e-4 and errors['charge_error_nC'] < 2e-6
    assert errors['kcl_uA'] < 1e-10
    assert lut['worst_fraction'] < .001
    assert direct['brent_rk4_uA'] < 1e-6 and direct['brent_rk4_mV'] < 5e-5
    assert direct['brent_rk4_nC'] < 2e-6 and direct['shunt_only_uA'] < 1e-6
    return dict(**errors, **direct, tail_fraction_10tau=after, lut=lut)


def incident_fraction(p, h, angle_deg):
    """Aperture left after orthographic shadowing by its own cylinder.

    Parallel rays tilted along the x axis. Integrate intercepted lengths inside
    the +x half annulus for |y| <= r, respecting the two circular boundaries.
    """
    from scipy.integrate import quad
    offset = h*math.tan(math.radians(abs(angle_deg)))
    a, b, r = p.r+p.guard, p.inner-p.guard, p.r
    if offset <= p.guard:
        return 1.
    def shadow(y):
        tip = math.sqrt(max(0.,r*r-y*y))+offset
        lo = math.sqrt(max(0.,a*a-y*y))
        hi = math.sqrt(max(0.,b*b-y*y))
        return max(0., min(tip,hi)-lo)
    breaks = []
    for border in (a, b):
        axial = .5*(border**2-r**2-offset**2)/offset
        if 0 < axial < r:
            breaks.append(math.sqrt(r*r-axial*axial))
    lost = 2.*quad(shadow,0.,r,epsabs=1e-9,points=sorted(breaks))[0]
    return 1.-lost/p.area


def capacitor_test(p, e=2., Cj=.03):
    """Sensitivity to the additional diode-junction state. Cj in nF."""
    from scipy.integrate import solve_ivp
    from scipy.optimize import minimize_scalar

    def solve(j, duration, initial):
        def slope(t, y):
            u, v = y
            i = (u-v)/p.Re
            d = j - u/p.Rs - p.Is*math.expm1(u/p.a) - i
            return 1000.*d/Cj, 1000.*i/p.C

        def jac(t, y):
            u = y[0]
            du = -p.G - p.Is*math.exp(u/p.a)/p.a
            return np.array([[du,1./p.Re],[1./p.Re,-1./p.Re]])*np.array([[1000./Cj],[1000./p.C]])

        s = solve_ivp(slope,(0.,duration),initial,method='Radau',jac=jac,
                      dense_output=True,atol=1e-9,rtol=1e-8)
        if not s.success:
            raise ArithmeticError(s.message)
        return s

    light = solve(float(p.photo(e)),p.flash,[0.,0.])
    off = solve(0.,p.period-p.flash,light.y[:,-1])
    def negative_i(t):
        u,v = light.sol(t)
        return float((v-u)/p.Re)
    peak = minimize_scalar(negative_i,method='bounded',bounds=(0.,p.flash),
                           options={'xatol':1e-9})
    base = p.step(e)
    q = light.y[1,-1]*p.C*.001
    return dict(Cj_pF=Cj*1000.,peak_ms=peak.x,peak_uA=-peak.fun,
                onset_ratio=-peak.fun/base['peak'],charge_nC=q,
                charge_ratio=q/base['charge'],end_mV=light.y[0,-1],
                next_mV=off.y[1,-1],next_junction_mV=off.y[0,-1])


def sensitivity(d, Re, e=2.):
    """One perturbation at a time, first flash. Fixed nominal tissue geometry."""
    p = Pixel(d,Re)
    cases = [
        ('reference',p,e),
        ('SIROF_4.5_mF_cm2',Pixel(d,Re,c_mF_cm2=4.5),e),
        ('SIROF_6.5_mF_cm2',Pixel(d,Re,c_mF_cm2=6.5),e),
        ('shunt_80pct',Pixel(d,Re,shunt=p.Rs*.8),e),
        ('shunt_120pct',Pixel(d,Re,shunt=p.Rs*1.2),e),
        ('access_80pct',Pixel(d,Re*.8),e),
        ('access_120pct',Pixel(d,Re*1.2),e),
        ('responsivity_0.48_A_W',Pixel(d,Re,responsivity=.48),e),
        ('responsivity_0.54_A_W',Pixel(d,Re,responsivity=.54),e),
        ('dark_current_x10',Pixel(d,Re,saturation_pA=3.),e),
        ('ideality_1.3',Pixel(d,Re,ideality=1.3),e),
        ('ideality_1.6',Pixel(d,Re,ideality=1.6),e),
        ('guard_0.75_um',Pixel(d,Re,guard=.75),e),
        ('guard_1.25_um',Pixel(d,Re,guard=1.25),e)
    ]
    if d['h'] > 0.:
        for label, side in [('TiO2',.025), ('Pt',.240)]:
            ratio = 2.*d['h']/p.r
            cases.append((label+'_side_C_lumped',Pixel(d,Re,c_mF_cm2=6.+ratio*side,return_c_mF_cm2=6.),e))
        for angle in (5.,10.,14.):
            frac = incident_fraction(p,d['h'],angle)
            cases.append((f'tilt_{int(angle)}_deg',p,e*frac))
    ref = float(p.step(e)['mean'])
    for label, q, light in cases:
        s = q.step(light)
        yield dict(id=d['id'], case=label, E_mW_mm2=light, photo_uA=q.photo(light),
                   Ca_nF=q.Ca, Cr_nF=q.Cr, Re_kohm=q.Re, Rs_kohm=q.Rs, mean_uA=s['mean'],
                   ratio=s['mean']/ref, charge_nC=s['charge'], terminal_mV=s['terminal'],
                   retained_fraction=s['next']/s['top'])


def tabulate(d, D, p, e):
    """First flash and periodic train for a single illuminated pixel."""
    first = p.step(e)
    bright = first
    residual = 0.
    for it in range(35):
        last = residual
        residual = bright['next']
        if abs(float(residual)-float(last)) < 1e-8:
            break
        bright = p.step(e, residual)
    else:
        raise AssertionError('No periodic state')
    dark = p.step(0., residual)
    power = accounting(p, e, residual)
    return dict(id=d['id'],gap_um=D,irradiance_mW_mm2=e,area_um2=p.area,
                pitch_um=d['pitch'],shunt_kohm=p.Rs,access_kohm=p.Re,
                C_active_nF=p.Ca,C_return_nF=p.Cr,C_series_nF=p.C,
                tau_dark_linear_ms=p.tau_ms,photo_uA=p.photo(e),open_mV=p.oc(e),
                first_peak_uA=first['peak'],first_mean_uA=first['mean'],
                first_charge_nC=first['charge'],first_offset_mV=first['top'],
                first_recovery_uA=first['recovery'],first_remainder_mV=first['next'],
                repeating_onset_uA=bright['peak'],repeating_mean_uA=bright['mean'],
                repeating_charge_nC=bright['charge'],repeating_recovery_uA=bright['recovery'],
                repeating_end_uA=bright['end'],repeating_terminal_mV=bright['terminal'],
                repeating_remainder_mV=residual,repeating_offset_mV=bright['top'],
                repeating_active_polarization_mV=bright['top']*p.C/p.Ca,
                repeating_return_polarization_mV=-bright['top']*p.C/p.Cr,
                repeating_active_phase_mC_cm2=100.*bright['charge']/p.active_area,
                repeating_return_phase_mC_cm2=-100.*bright['charge']/p.return_area,
                following_black_mean_uA=dark['mean'],**power)


def clean(v):
    if isinstance(v,dict):
        return {k:clean(x) for k,x in v.items()}
    if isinstance(v,list):
        return [clean(x) for x in v]
    if isinstance(v,(int,str)):
        return v
    return float(f'{float(v):.10g}')


def report():
    assert SPEC['guard']==1. and SPEC['flash']==9.8 and SPEC['fps']==25.
    assert SPEC['peak']==2. and SPEC['diodes']==1 and SPEC['wavelength']==880.
    tests, pulses, checks, couples, speed = {}, [], [], [], []
    for d in SPEC['designs']:
        for D in SPEC['gaps']:
            k = Kernel(d,D)
            p = Pixel(d,k.access)
            print('Checking', d['id'], D, flush=True)
            tag = f"{d['id']}-{D}"
            data = audit(p)
            tests[tag] = data
            pulses.extend(tabulate(d,D,p,e) for e in (1.,2.,3.))
            speed.append(dict(id=d['id'],gap_um=D,**capacitor_test(p)))
            if D == SPEC['gap']:
                checks.extend(sensitivity(d,k.access))
                uncoupled = Cluster(k,rings=2,mutual=False)
                levels = np.linspace(0.,3.,uncoupled.n)
                u = uncoupled.step(levels)
                a = p.step(levels)
                err = float(max(abs(u['mean']-a['mean'])))
                assert err < 1e-7
                data['diagonal_cluster_uA'] = err
            # Larger islands check convergence of central full-field drive.
            for rings in ((2,4,6,8) if D == SPEC['gap'] else (2,)):
                c = study(k,rings,patterns=['all'] if rings>2 else None)
                for pattern, values in c.pop('conditions').items():
                    couples.append(dict(id=d['id'],gap_um=D,pattern=pattern,**c,**values))
    summary = dict(
        lut=dict(ne=BINS[0],nv=BINS[1],emax=EMAX),
        worst={key:max(T[key] for T in tests.values() if key in T) for key in (
            'energy_error_pJ','charge_error_nC','kcl_uA','brent_rk4_uA','brent_rk4_mV',
            'brent_rk4_nC','shunt_only_uA','tail_fraction_10tau','diagonal_cluster_uA')},
        worst_lut={key:max(T['lut'][key] for T in tests.values()) for key in (
            'grid_uA','peak_uA','carry_mV','max_frame_uA','max_carry_mV',
            'rms_frame_fraction','worst_fraction')},
        checks=tests)
    return clean(summary), clean(pulses), clean(checks), clean(couples), clean(speed)


def main():
    ap = ArgumentParser()
    ap.add_argument('--out',type=Path,help='Write CSVs and JSON to this directory')
    args = ap.parse_args()
    data, pulses, checks, couples, speed = report()
    print(json.dumps({k:v for k,v in data.items() if k!='checks'}, indent=2))
    if args.out:
        args.out.mkdir(parents=True,exist_ok=True)
        (args.out/'verification.json').write_text(json.dumps(data,indent=2,allow_nan=False)+'\n')
        for name, rows in [('pulse',pulses),('sensitivity',checks),('coupled',couples),('junction',speed)]:
            with (args.out/(name+'.csv')).open('w',newline='') as stream:
                writer = csv.DictWriter(stream,fieldnames=rows[0].keys(),lineterminator='\n')
                writer.writeheader()
                writer.writerows(rows)


if __name__ == '__main__':
    main()
