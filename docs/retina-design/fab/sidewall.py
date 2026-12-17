"""Single-pixel stress study of a non-ideal sidewall and optical shadow.

Use the same conductor mesh, material values and photovoltaic diode as the
design study. Only the boundary contacts and uniform optical intensity change.
Run from the study root as OPENBLAS_NUM_THREADS=1 python -m fab.sidewall
"""
from pathlib import Path
import csv
import json
import numpy as np
from scipy.integrate import solve_ivp
from scipy.linalg import solve
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import splu

from conductor import BASE
from conductor.reference import _mesh
from pixel import Pixel

HERE = Path(__file__).resolve().parent
SPEC = json.loads((HERE.parent / 'spec.json').read_text())


def aperture(d, angle):
    """Clear fraction of annulus outside the swept shadow of a cylinder."""
    r = d['r']
    a, b = r + SPEC['guard'], d['inner'] - SPEC['guard']
    shift = d['h'] * np.tan(np.deg2rad(angle))
    assert 0 <= shift and shift + r + b < d['pitch']

    def integral(q, y):
        return .5 * (y * np.sqrt(max(0., q*q - y*y)) + q*q*np.arcsin(min(y/q, 1.)))

    def over(q):  # area inside capsule, outside a circle of radius q
        if shift <= q-r:
            return 0.
        u = max(0., (q*q - r*r - shift**2) / (2*shift))
        y = np.sqrt(max(0., r*r - u*u))
        return 2 * (shift*y + integral(r, y) - integral(q, y))

    return 1. - (over(a) - over(b)) / (np.pi * (b*b - a*a))


def ports(d, D, factor):
    """P1 axisymmetric FE projection to face, wall and annulus ports.

    Adapted from conductor.reference.elements(). Since axial coordinates on
    the sidewall need not be uniform, integrate each actual edge separately.
    """
    r, z, rv, zv, T = _mesh(d, D, factor)
    x, y = r.ravel()[T], z.ravel()[T]
    dx, dy = [v[:, [1, 2, 0]] - v[:, [2, 0, 1]] for v in (x, y)]
    twice = (x*dy).sum(axis=1)
    layers = np.searchsorted(D + np.array([0, 59.1, 94.3, 151, 162.1]), y.mean(axis=1))
    weights = np.pi*np.asarray(BASE)[layers]*x.mean(axis=1)/twice
    k = (dx[:, :, None]*dx[:, None, :] + dy[:, :, None]*dy[:, None, :])*weights[:, None, None]
    row = np.broadcast_to(T[:, :, None], k.shape)
    col = np.broadcast_to(T[:, None, :], k.shape)
    matrix = coo_matrix((k.ravel(), (row.ravel(), col.ravel())), shape=(r.size, r.size)).tocsc()
    del T, x, y, row, col, k, dx, dy

    # Nodal areas of flat disks on the exact mesh, in square micrometres.
    tip, ring = np.zeros_like(r), np.zeros_like(r)
    for a, b, h, out in [(0., d['r'], d['h'], tip), (d['inner'], d['outer'], 0., ring)]:
        i = np.searchsorted(zv, h)
        j, l = np.searchsorted(rv, [a, b])
        v0, v1 = r[i, j:l], r[i, j+1:l+1]
        m = np.pi*(v1-v0)/3
        out[i, j:l] += m*(2*v0+v1)
        out[i, j+1:l+1] += m*(2*v1+v0)
    assert np.isclose(tip.sum(), np.pi*d['r']**2)
    assert np.isclose(ring.sum(), np.pi*(d['outer']**2-d['inner']**2))

    free = (matrix.diagonal()>0).reshape(r.shape)
    free[-1, :] = free[:, -1] = False
    domain = free.ravel()
    sys = matrix[domain, :][:, domain]
    lu = splu(sys, permc_spec='MMD_AT_PLUS_A', diag_pivot_thresh=0., options={'SymmetricMode': True})
    idx = np.zeros_like(r, dtype=int)
    idx[free] = np.arange(int(free.sum()))
    mask = (tip+ring > 0) | ((r == d['r']) & (z <= d['h']))
    contacts = idx[mask]
    probes = idx[np.searchsorted(zv, [D, D+70, D+156.5]), 0]
    A = np.empty((contacts.size, contacts.size))
    B = np.empty((len(probes), contacts.size))
    src = np.zeros(sys.shape[0])
    for j, node in enumerate(contacts):
        src[node] = 1.
        v = lu.solve(src)
        A[:, j], B[:, j] = 1000.*v[contacts], 1000.*v[probes]
        src[node] = 0.
    assert np.max(abs(A-A.T)) < 1e-7
    # Nodes on the tip edge collect flux from both the vertical and flat areas.
    side = np.flatnonzero(((r == d['r']) & (z <= d['h']))[mask])
    axial = z[mask][side]
    assert axial[0] == 0. and axial[-1] == d['h'] and np.all(np.diff(axial)>0.)

    def wall(skirt):
        # Nodal integrals of basis functions for the part at z >= h-skirt.
        out = np.zeros(len(contacts))
        s, t = axial[:-1], axial[1:]
        q = np.clip((d['h']-skirt-s)/(t-s), 0., 1.)
        length = np.pi*d['r']*(t-s)
        out[side[:-1]] += length*(1.-q)**2
        out[side[1:]] += length*(1.-q*q)
        assert np.isclose(out.sum(), 2*np.pi*d['r']*skirt)
        return out
    return A, B, tip[mask], ring[mask], wall


def test(d, D, mesh, ports, coat, lip, angle):
    """Physically conducting metal + local linear capacitors, one first flash."""
    A, B, tip, ring, wall = ports
    # 6 mF/cm² SIROF is 0.06 nF/µm². 'coat' is in µF/cm².
    side = (wall(d['h'])-wall(lip))*coat*1.e-5 + wall(lip)*.06
    ct = tip*.06
    cp = (tip+ring)*.06 + side
    include = cp>0.
    cap, side, ct = cp[include], side[include], ct[include]
    A = A[include, :][:, include]
    B = B[:, include]
    plus = ring[include] == 0.
    # Enforce a single metal voltage on each pole after adding the charge
    # voltage of each elemental patch. KCL is checked at both poles.
    G = solve(A, np.eye(A.shape[0]), assume_a='pos')
    M = np.column_stack([plus, ~plus]).astype(float)
    signs = np.array([1., -1.])
    P = solve(M.T@G@M, np.eye(2), assume_a='pos')
    w = G@M@P@signs
    Q = G-G@M@P@M.T@G
    Re = float(signs@P@signs)
    p = Pixel(d, Re, flash=SPEC['flash'], fps=SPEC['fps'])
    level = SPEC['peak']*aperture(d, angle)
    inv = 1000./cap
    assert np.allclose(M.T@w, signs)
    assert np.allclose(Q@M, 0.)

    def flow(t, v, L):
        I = float(p.current(L, w@v))
        return inv*(w*I-Q@v)

    def jac(t, v, L):
        U = w@v + Re*float(p.current(L, w@v))
        grad = (1./(Re*(p.G+p.Is*np.exp(U/p.a)/p.a))-1.)/Re
        return inv[:, None]*(grad*np.outer(w, w)-Q)

    def integrate(x, duration, L):
        ans = solve_ivp(flow, (0., duration), x, method='Radau', jac=jac,
                        args=(L,), atol=3.e-9, rtol=1.e-8)
        if not ans.success:
            raise RuntimeError(ans.message)
        return ans.y[:, -1]

    x = np.zeros_like(inv)
    top = integrate(x, p.flash, level)
    end = integrate(top, p.period-p.flash, 0.)
    moments = cap*top/1000.
    recovery = cap*end/1000.
    assert np.abs(moments.sum())<2.e-8 and np.abs(recovery.sum())<2.e-8
    q = float(moments[plus].sum())
    qt = float(ct@top/1000.)
    qw = float(side@top/1000.)
    assert np.isclose(q, qt+qw)
    i = flow(p.flash, top, level)/inv
    metal = A@i+top
    error = max(np.ptp(metal[plus]), np.ptp(metal[~plus]))
    assert error<1.e-6
    V = B@moments/p.flash
    return dict(id=d['id'],gap_um=D,mesh=mesh,coat_uF_cm2=coat,lip_um=lip,
                angle_deg=angle,clear_fraction=level/SPEC['peak'],wall_tip_C=side.sum()/ct.sum(),
                flash_nC=q,tip_nC=qt,wall_nC=qw,wall_fraction=qw/q,drop_mV=V[0]-V[1],
                nfl_mV=V[2],residual_fraction=recovery[plus].sum()/q,metal_residual_mV=error)


def run():
    # Only the centered pixel is driven. Fixed contrast. No stochastic effects.
    baseline = HERE.parent/'conductor'/'charging.csv'
    ref = {}
    if baseline.exists():
        for row in csv.DictReader(baseline.open()):
            ref[row['id'], float(row['D']), float(row['mesh'])] = float(row['distributed_mean_drop'])
    writer = None
    with (HERE/'sidewall.csv').open('w') as f:
        for d in SPEC['designs']:
            if not d['h']:
                continue
            ds = SPEC['gaps'] if d['id']=='S28' else [SPEC['gap']]
            for D in ds:
                for mesh in ([.65, .90] if d['id']=='S28' else [.65]):
                    data = ports(d,D,mesh)
                    for coat, lip, angle in [(0,0,0),(25,0,0),(240,0,0),(25,1,0),(25,0,5),(25,1,5)]:
                        row = test(d, D, mesh, data, coat, lip, angle)
                        if coat==0:
                            base = row['drop_mV']
                            if (d['id'],D,mesh) in ref:
                                assert np.isclose(base,ref[d['id'],D,mesh],rtol=2.e-7)
                        row['relative_drop'] = row['drop_mV']/base
                        if writer is None:
                            writer = csv.DictWriter(f, fieldnames=list(row), lineterminator='\n')
                            writer.writeheader()
                        writer.writerow({k: ('%.10g'%v if isinstance(v,float) else v) for k,v in row.items()})
                    f.flush()
                    print(d['id'],D,mesh)

if __name__=='__main__':
    run()
