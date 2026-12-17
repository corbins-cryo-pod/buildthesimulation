"""Quick circuit, registration and state-carry tests. No packaged simulator needed."""
import unittest
import numpy as np

from . import Pixel
from .coupling import Cluster
from .clip import PairMap, cycle, match_levels, SPEC
from .stress import pupil
from conductor import Kernel


class PixelTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.design = next(d for d in SPEC['designs'] if d['id']=='S28')
        cls.k = Kernel(cls.design,47,refine=.4)
        cls.p = Pixel(cls.design,cls.k.access)

    def test_sources_and_interfaces(self):
        p=self.p
        self.assertAlmostEqual(p.photo(2.),.51*.002*np.pi*(9**2-6**2),places=13)
        self.assertAlmostEqual(p.Ca,.06*np.pi*25.,places=13)
        self.assertAlmostEqual(p.Cr,.06*np.pi*(12**2-10**2),places=13)
        self.assertLess(p.C,min(p.Ca,p.Cr))
        self.assertTrue(all(v==0. for v in p.step(0.).values()))
        self.assertTrue(all(0. < p.current(2.,v) < p.photo(2.) for v in [0.,5.,100.]))

    def test_time_axis_and_reversal(self):
        p=self.p
        v=np.array([0.,2.,10.])
        e=np.array([0.,.5,2.])
        t=np.array([9.8,0.,9.8,40.,np.nextafter(9.8,0.)])
        a=p.trace(e,v,t,details=True)
        b=p.step(e,v)
        self.assertEqual(a['current'].shape,(5,3))
        np.testing.assert_allclose(a['current'][0],b['recovery'],rtol=1e-9)
        np.testing.assert_allclose(a['current'][1],b['peak'],rtol=1e-9)
        np.testing.assert_array_equal(a['current'][0],a['current'][2])
        np.testing.assert_allclose(a['current'][4],b['end'],rtol=1e-9)
        np.testing.assert_allclose(a['stored'][3],b['next'],rtol=1e-9)
        self.assertLess(p.step(0.,b['next'][-1])['mean'],0.)
        np.testing.assert_allclose(b['charge'],b['mean']*9.8)

    def test_bounds_and_domains(self):
        p=self.p
        t=p.lut(ne=33,nv=9)
        self.assertTrue(np.all(t['next']>=0))
        self.assertLess(np.max(t['next']),t['vmax'])
        self.assertEqual(p.lookup(t,0.)['next'],0.)
        for bad in [-1.,np.inf,np.nan,[]]:
            with self.assertRaises(ValueError):
                p.step(bad)
        for bad in [(3.1,0.),(2.,t['vmax']+.1)]:
            with self.assertRaises(ValueError):
                p.lookup(t,*bad)
        with self.assertRaises(ValueError):
            Pixel(self.design,self.k.access,guard=2.5)
        with self.assertRaises(ValueError):
            Pixel(self.design,self.k.access,flash=40.)

    def test_coupled_solver_on_two_frames(self):
        # Independently compare Newton's method and full-array Picard iteration.
        c=Cluster(self.k,2)
        M=PairMap(self.k,c.xy)
        self.assertLess(M.abs_bound,1.)
        self.assertLess(M.check(),1e-7)
        levels=np.vstack([np.linspace(0.,2.,c.n),np.linspace(2.,0.,c.n)])
        first=c.step(levels[0])
        second=c.step(levels[1],first['next'])
        from scipy.integrate import simpson
        waves=np.empty((2,82,c.n),dtype=np.float32)
        amp,err=cycle(self.p,M,levels,waves=waves)
        np.testing.assert_allclose(waves[0,0],first['peak'],atol=2e-8)
        np.testing.assert_allclose(waves[0,20],first['end'],atol=2e-8)
        np.testing.assert_allclose(waves[0,21],first['recovery'],atol=2e-8)
        np.testing.assert_allclose(waves[1,0],second['peak'],atol=2e-8)
        mean=simpson(waves[:,:21].astype(float),dx=.05,axis=1)
        np.testing.assert_allclose(mean,amp,atol=1e-7)
        self.assertLess(err,1e-9)
        np.testing.assert_allclose(amp,np.stack((first['mean'],second['mean'])),atol=2e-8,rtol=0.)

    def test_energy_match_with_dark_and_clipped_frames(self):
        linear=np.array([[.3,.1],[.5,.5],[.1,.15],[0.,0.],[.3,.4]])
        binary=np.array([[.2,.8],[.1,.1],[0.,0.],[0.,0.],[.6,.1]])
        peak,clipped,target=match_levels(linear,binary,2.)
        np.testing.assert_allclose(peak,[.8,2.,2.,2.,2.])
        np.testing.assert_array_equal(clipped,[False,True,True,False,False])
        np.testing.assert_allclose(peak[~clipped]*binary[~clipped].mean(axis=1),target[~clipped])
        self.assertTrue((peak[clipped]*binary[clipped].mean(axis=1)<target[clipped]).all())
        with self.assertRaises(ValueError):
            match_levels(linear,binary[:-1],2.)

    def test_optical_symmetry(self):
        p=self.p
        wave=2*np.pi*np.array([[1./96.,0.],[0.,1./96.]])
        dc,u=pupil(p,wave)
        self.assertEqual(dc,1.)
        self.assertAlmostEqual(u[0],u[1])
        clear,v=pupil(p,wave,tilt=10.)
        clear2,w=pupil(p,wave,tilt=10.,azimuth=180.)
        self.assertLess(clear,1.)
        self.assertEqual(clear,clear2)
        np.testing.assert_allclose(v,w.conj(),atol=1e-12)
        self.assertGreater(abs(v[0].imag),1e-3)
        self.assertAlmostEqual(v[1].imag,0.)


if __name__=='__main__':
    unittest.main()
