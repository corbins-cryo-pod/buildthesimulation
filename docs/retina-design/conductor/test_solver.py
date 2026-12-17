"""Fast regression checks. More extensive comparisons are in verify.py."""
import unittest
import numpy as np
from . import BASE,Kernel
from .bloch import three_d
from .contest import lead
from .charging import run_case
from .reference import half_space,layered
from .periodic import periodic,isolated_sum

D=47.
flat = dict(pitch=40.,r=7.,h=0.,inner=17.,outer=19.,shunt=900.,id='F40')
pillar = dict(pitch=28.,r=5.,h=35.,inner=10.,outer=12.,shunt=2755.,id='S28')

class SolverTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.k=Kernel(pillar,D,refine=.45)

    def test_geometry(self):
        with self.assertRaises(ValueError):
            Kernel(pillar,35.)
        with self.assertRaises(ValueError):
            Kernel(flat,D,sigma=(0.,)*6)
        with self.assertRaises(ValueError):
            self.k.potential(-1.,D)
        with self.assertRaises(ValueError):
            self.k.mutual(pillar['outer'])
        self.assertEqual(self.k.mutual(0.),self.k.access)
        self.assertEqual(self.k.grid([0.,1.],[0.,D,D+70.])[0].shape,(3,2))

    def test_energy_and_incidence(self):
        self.assertLess(abs(self.k.check['source_net_uA']),1.e-12)
        self.assertLess(self.k.check['residual_L2'],1.e-10)
        self.assertAlmostEqual(self.k.check['power_uW'],.001*self.k.access)
        self.assertGreater(self.k.potential(0.,35.),0.)
        self.assertLess(self.k.potential(11.,0.),0.)
        self.assertEqual(self.k.field(0.,D)[0],0.)
        self.assertGreater(self.k.field(0.,D)[1],0.)
        center = self.k.potential(0.,D)-self.k.potential(0.,D+70.)
        self.assertLess(abs(center/85.28-1.),.012)

    def test_conductivity(self):
        k=Kernel(pillar,D,sigma=np.array(BASE)*2.,refine=.45)
        self.assertAlmostEqual(k.access*2.,self.k.access,places=8)
        np.testing.assert_allclose(np.array(k.grid([0.,30.],[D,D+70.]))*2.,
                                   np.array(self.k.grid([0.,30.],[D,D+70.])),rtol=1.e-8)
        r=np.array([0.,1.,25.])
        for z,s0,s1 in zip(self.k.layers,BASE[:-1],BASE[1:]):
            np.testing.assert_allclose(self.k.field(r,z)[1]*s1,
                                       self.k.field(r,z-1.e-7)[1]*s0,rtol=1.e-6,atol=1.e-8)

    def test_analytic_and_spectral(self):
        z=np.array([3.,6.,10.,15.,30.,D,74.])
        k=Kernel(flat,D,sigma=(.1,)*6,refine=.45)
        v,e=half_space(flat,z)
        np.testing.assert_allclose(k.potential(0.,z),v,rtol=.012)
        np.testing.assert_allclose(k.field(0.,z)[1],e,rtol=.012)
        k=Kernel(flat,D,refine=.45)
        z,r=np.array([D,D+70.,D+156.5]),np.array([0.,10.,20.])
        test=layered(flat,D,BASE,r,z)
        np.testing.assert_allclose(k.grid(r,z)[0],test[0],rtol=.012)

    def test_uniform_illumination(self):
        k=Kernel(flat,D,refine=.5)
        summed=isolated_sum(k,layers=20)
        cell=periodic(flat,D,BASE,refine=.7)
        self.assertLess(abs(cell['access_kohm']/summed['access_kohm']-1.),.02)
        solid=periodic(pillar,D,BASE,refine=.7)
        self.assertGreater(solid['access_kohm'],1.4*self.k.access)

    def test_spatial_modes(self):
        q=2.*np.pi/144.*np.array([np.cos(.3),np.sin(.3)])
        a=three_d(pillar,D,q,refine=.5)
        b=three_d(pillar,D,-q,refine=.5)
        c,_=lead(pillar,q,.5)
        np.testing.assert_allclose([a['load'],a['gain'],a['rms']],
                                   [b['load'],b['gain'],b['rms']],rtol=1.e-7)
        np.testing.assert_allclose([a['load'],a['gain'],a['rms']],c[1],rtol=1.e-7)
        self.assertGreaterEqual(a['rms'],abs(a['gain']))

    def test_capacitive_boundary(self):
        a=run_case(pillar,D,refine=.35)
        self.assertLess(a['metal_residual_mV'],1.e-8)
        self.assertLess(a['initial_R'],a['uniform_R'])
        self.assertGreater(a['initial_r2'],a['uniform_r2'])
        self.assertLess(abs(a['integrated_r2']-a['uniform_r2']),.03)

if __name__=='__main__':
    unittest.main()
