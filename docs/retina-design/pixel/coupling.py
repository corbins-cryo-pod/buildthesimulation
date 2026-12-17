"""Sensitivity check on the approximation of independent pixel circuits.

This auxiliary model couples all pairs in finite hexagonal islands through a
projection of single-pillar field solutions, without an implicit common return.
"""
import numpy as np
from scipy.integrate import solve_ivp
from scipy.linalg import solve
from scipy.spatial.distance import cdist

from . import Pixel


def island(pitch, rings):
    """Nested axial-coordinate hexagonal island. Center first."""
    ids = []
    m = int(rings)
    for q in range(-m, m+1):
        for s in range(-m, m+1):
            r = max(abs(q), abs(s), abs(q+s))
            if r <= m:
                ids.append((r, q, s))
    axial = np.asarray(sorted(ids))[:,1:]
    return pitch*axial @ np.array([[1., 0.], [.5, np.sqrt(.75)]])


class Cluster:
    def __init__(self, kernel, rings=2, *, mutual=True):
        self.pixel = Pixel(kernel.design, kernel.access)
        self.xy = island(kernel.design['pitch'], rings)
        self.n = self.xy.shape[0]
        self.dist = cdist(self.xy, self.xy)
        self.M = kernel.mutual(self.dist) if mutual else self.pixel.Re*np.eye(self.n)
        self.eig = np.linalg.eigvalsh(self.M)
        if self.eig.min() <= 0.:
            raise ArithmeticError('Non-passive tissue projection')
        self.G = np.linalg.inv(self.M)
        self.A = self.G + np.eye(self.n)/self.pixel.Rs
        self.max_residual_uA = 0.
        self.iterations = 0
        self.calls = 0

    def solve(self, j, v):
        """Solve instantaneous nonlinear KCL equations for all diode ports."""
        p = self.pixel
        rhs = j + self.G @ v
        # Initial terminal voltages from uncoupled one-pixel KCL.
        u = p._voltage(j+v/p.Re, p.G)
        self.calls += 1
        for n in range(16):
            di = p.Is*np.exp(u/p.a)
            err = rhs - self.A @ u - (di-p.Is)
            if np.max(np.abs(err)) < 3e-12:
                self.iterations += n
                self.max_residual_uA = max(self.max_residual_uA, float(np.max(np.abs(err))))
                return self.G @ (u-v), u
            J = self.A.copy()
            J.flat[::self.n+1] += di/p.a
            du = solve(J, err, assume_a='pos', check_finite=False, overwrite_a=True)
            u = u + np.minimum(du, 3.*p.a)
        raise ArithmeticError('Newton iteration failed')

    def phase(self, j, v, ms):
        def f(t, state):
            return self.solve(j, state)[0] * (1000./self.pixel.C)
        s = solve_ivp(f, (0., ms), v, method='DOP853', atol=3e-8, rtol=2e-8)
        if not s.success:
            raise ArithmeticError(s.message)
        return s.y[:,-1]

    def step(self, irradiance, V=0.):
        p = self.pixel
        j = np.broadcast_to(p.photo(irradiance), (self.n,))
        v = np.broadcast_to(V, (self.n,)).copy()
        peak, u0 = self.solve(j, v)
        top = self.phase(j, v, p.flash)
        end, u1 = self.solve(j, top)
        recovery, u2 = self.solve(0., top)
        nxt = self.phase(0., top, p.period-p.flash)
        q = (top-v)*(.001*p.C)
        return dict(peak=peak, mean=q/p.flash, end=end, charge=q, recovery=recovery,
                    top=top, next=nxt, u0=u0, u1=u1, u2=u2)


def scenarios(cluster, level):
    xy = cluster.xy
    pitch = cluster.pixel.design['pitch']
    center = np.arange(cluster.n) == 0
    return {
        'all': np.full(cluster.n, level),
        'point': level*center,
        'dark_center': level*(~center),
        'edge': level*(xy[:,0] >= -.1*pitch),
    }


def study(kernel, rings=2, level=2., patterns=None):
    """First flash, initially discharged. Each test starts from zero."""
    c = Cluster(kernel, rings)
    p = c.pixel
    outputs = scenarios(c, level)
    center_radius = c.dist[0]
    results = {}
    for key, light in outputs.items():
        if patterns and key not in patterns:
            continue
        base = p.step(light)
        fit = c.step(light)
        results[key] = dict(
            center_isolated_uA=float(base['mean'][0]),
            center_coupled_uA=float(fit['mean'][0]),
            peak_isolated_uA=float(base['peak'][0]),
            peak_coupled_uA=float(fit['peak'][0]),
            charge_isolated_nC=float(base['charge'][0]),
            charge_coupled_nC=float(fit['charge'][0]),
            error_l2_fraction=float(np.linalg.norm(base['mean']-fit['mean'])/np.linalg.norm(base['mean'])),
            total_charge_isolated_nC=float(base['charge'].sum()),
            total_charge_coupled_nC=float(fit['charge'].sum()),
            nearest_next_mV=float(fit['next'][np.argmin(np.where(center_radius==0, np.inf, center_radius))]),
        )
    return dict(n=c.n, nearest_fraction=float(c.M[0,1]/p.Re),
                eigen_min_kohm=float(c.eig[0]), eigen_max_kohm=float(c.eig[-1]),
                residual_uA=c.max_residual_uA, conditions=results)
