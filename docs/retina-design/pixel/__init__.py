"""Single-photodiode retinal pixels, electrode polarization and charge recovery.

Distances in µm, time in ms, current in µA, R in kΩ, voltages in mV, C in nF,
irradiance at the aperture in mW/mm², and charge in nC. See README.md.
"""
from functools import partial
import numpy as np
from scipy.integrate import solve_ivp
from scipy.special import wrightomega

KB_OVER_E = 8.617333262145e-2  # mV/K


class Pixel:
    """One isolated pair. The only dynamic state is the voltage across both interfaces."""
    def __init__(self, design, R_kohm, *, guard=1., flash=9.8, fps=25.,
                 responsivity=.51, ideality=1.5, saturation_pA=.3, kelvin=310.,
                 c_mF_cm2=6., return_c_mF_cm2=None, shunt=None):
        self.design = dict(design)
        self.r = float(design['r'])
        self.inner, self.outer = map(float, (design['inner'], design['outer']))
        self.guard, self.flash, self.fps = float(guard), float(flash), float(fps)
        self.Re = float(R_kohm)
        self.Rs = float(design['shunt'] if shunt is None else shunt)
        self.responsivity, self.ideality, self.kelvin = map(float, (responsivity, ideality, kelvin))
        self.saturation_pA = float(saturation_pA)
        self.c_mF_cm2 = float(c_mF_cm2)
        self.return_c_mF_cm2 = self.c_mF_cm2 if return_c_mF_cm2 is None else float(return_c_mF_cm2)
        values = (self.Re, self.Rs, self.r, self.inner, self.outer, self.responsivity,
                  self.ideality, self.kelvin, self.c_mF_cm2, self.return_c_mF_cm2,
                  self.flash, self.fps)
        if not all(np.isfinite(x) and x > 0 for x in values):
            raise ValueError('Expected finite positive geometry, resistances and operating parameters')
        if not np.isfinite(self.saturation_pA) or self.saturation_pA < 0:
            raise ValueError('saturation_pA must be finite and nonnegative')
        if not (0 <= guard and self.r + 2*guard < self.inner < self.outer):
            raise ValueError('Invalid annular aperture')
        self.period = 1000. / self.fps
        if not self.flash < self.period:
            raise ValueError('Missing dark interval')
        self.area = np.pi*((self.inner-self.guard)**2 - (self.r+self.guard)**2)
        self.active_area = np.pi*self.r**2
        self.return_area = np.pi*(self.outer**2 - self.inner**2)
        self.Ca = .01 * self.c_mF_cm2 * self.active_area
        self.Cr = .01 * self.return_c_mF_cm2 * self.return_area
        self.C = 1./(1./self.Ca + 1./self.Cr)
        self.Is = self.saturation_pA * 1e-6
        self.a = KB_OVER_E * self.kelvin * self.ideality
        self.G = 1./self.Re + 1./self.Rs
        self.tau_ms = .001 * (self.Rs+self.Re) * self.C

    def photo(self, irradiance):
        """Photogenerated current in µA."""
        return (.001 * self.area * self.responsivity) * _drive(irradiance)

    def _voltage(self, injected, g):
        # Solve injected = g*u + Is*expm1(u/a). Omega avoids overflow.
        u = injected/g
        if not self.Is:
            return u
        b = self.Is / (g*self.a)
        return np.where(injected == 0., 0., u + self.a*(b - wrightomega(np.log(b)+b+u/self.a)))

    def oc(self, irradiance):
        """Open-circuit terminal voltage including the integrated shunt in mV."""
        return self._voltage(self.photo(irradiance), 1./self.Rs)

    def _i(self, v, j):
        return (self._voltage(j+v/self.Re, self.G) - v)/self.Re

    def current(self, irradiance, V=0.):
        """Instantaneous signed current, positive from the active pole into tissue."""
        return self._i(_drive(V), self.photo(irradiance))

    def _ode(self, t, v, j):
        return (1000./self.C) * self._i(v, j)

    def _phase(self, j, v, stop, t=None):
        s = solve_ivp(partial(self._ode, j=j.ravel()), (0., float(stop)), v.ravel(),
                      t_eval=t, method='DOP853', atol=2e-10, rtol=3e-10)
        if not s.success:
            raise RuntimeError(s.message)
        if t is None:
            return s.y[:, -1].reshape(v.shape)
        return s.y.T.reshape((len(t),)+v.shape)

    def step(self, irradiance, V=0.):
        """Advance one 40 ms frame (configurable). Broadcast irradiance and mV V.

        Pass the returned 'next' voltage as V next time. Peak means onset of the
        flash, i.e., largest *magnitude* signed current in the illuminated phase.
        A dim flash following a bright one can have negative charge transfer.
        """
        j, v = np.broadcast_arrays(self.photo(irradiance), _drive(V))
        return self._step(j, v)

    def _step(self, j, v):
        top = self._phase(j, v, self.flash)
        nxt = self._phase(np.zeros(1), top, self.period-self.flash)
        dq = (top-v) * (.001*self.C)
        i0 = self._i(v, j)
        i1 = self._i(top, j)
        return dict(peak=i0, mean=dq/self.flash, end=i1, charge=dq,
                    terminal=np.maximum(v+self.Re*i0, top+self.Re*i1),
                    recovery=self._i(top, 0.), top=top, next=nxt)

    def trace(self, irradiance, V=0., times_ms=None, *, details=False):
        """One flash followed by darkness. Time first, repeated samples allowed.

        t=flash is the recovery side of the discontinuity. To evaluate the
        preceding side, pass np.nextafter(flash, 0.). With details=True returns
        a dict of current, stored, terminal, charge (signed since t=0), and photo.
        """
        t = _drive(times_ms)
        if t.ndim != 1 or t.size == 0:
            raise ValueError('Expected a nonempty 1D set of nonnegative times')
        j, v = np.broadcast_arrays(self.photo(irradiance), _drive(V))
        tu, inv = np.unique(t, return_inverse=True)
        k = np.searchsorted(tu, self.flash)
        a = self._phase(j, v, self.flash, np.r_[tu[:k], self.flash])
        if k == tu.size:
            values = a[:-1]
        elif tu[-1] == self.flash:
            values = a
        else:
            b = self._phase(np.zeros(1), a[-1], tu[-1]-self.flash, tu[k:]-self.flash)
            values = np.concatenate((a[:-1], b))
        stored = values[inv]
        photo = (t < self.flash).reshape((-1,)+(1,)*v.ndim) * j
        current = self._i(stored, photo)
        if not details:
            return current
        return dict(current=current, stored=stored, terminal=stored+self.Re*current,
                    charge=(.001*self.C)*(stored-v), photo=photo)

    def lut(self, ne=129, nv=33, emax=3.):
        """Regular V-by-irradiance grid for repeated video. Starting state V=0.

        Rows start at 0 mV and end after the longest possible carry from emax.
        Columns span [0,emax] mW/mm² inclusive. Use bilinear interpolation.
        """
        if min(ne, nv) < 2 or not np.isfinite(emax) or emax <= 0:
            raise ValueError('Check LUT extent and sample count')
        # V never exceeds open-circuit voltage. At least the linear shunt
        # discharge takes place after the flash. Round this bound up in mV.
        vmax = np.ceil(self.oc(emax)*np.exp(-(self.period-self.flash)/self.tau_ms))
        vmax = float(max(1., vmax))
        v = np.linspace(0., vmax, nv)[:, None]
        e = np.linspace(0., emax, ne)
        # Avoid a distribution-dependent BLAS thread pool for large grids.
        blocks = [self.step(e, sub) for sub in np.array_split(v, max(1, int(np.ceil(ne*nv/8192))))]
        fields = {key: np.concatenate([b[key] for b in blocks]) for key in blocks[0]}
        return dict(ne=int(ne), nv=int(nv), emax=float(emax), vmax=vmax, **fields)

    @staticmethod
    def lookup(table, irradiance, V=0., keys=('mean', 'next')):
        """Broadcast a video frame over the LUT. Out-of-range input raises."""
        ne, nv = table['ne'], table['nv']
        e, v = np.broadcast_arrays(_drive(irradiance), _drive(V))
        if np.any(e > table['emax']) or np.any(v > table['vmax']):
            raise ValueError('Frame outside LUT extent')
        x = e*((ne-1)/table['emax'])
        y = v*((nv-1)/table['vmax'])
        i = np.minimum(x.astype(np.intp), ne-2)
        j = np.minimum(y.astype(np.intp), nv-2)
        u, w = x-i, y-j
        result = {}
        for k in keys:
            a = table[k]
            result[k] = (1.-w)*((1.-u)*a[j,i]+u*a[j,i+1]) + w*((1.-u)*a[j+1,i]+u*a[j+1,i+1])
        return result


def _drive(x):
    a = np.asarray(x, dtype=float)
    if not a.size or not np.all(np.isfinite(a)) or np.any(a < 0.):
        raise ValueError('Nonnegative finite inputs required')
    return a
