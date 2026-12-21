"""Fast component tests for the fixed NEURON protocol. Requires only NumPy.

Run with python tests/palace_selectivity_native_test.py. Native numerical
agreement is a separate test using the generated reference and the JS solver.
"""
import gzip
from importlib.util import module_from_spec, spec_from_file_location
import json
from pathlib import Path
import unittest

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SPEC = spec_from_file_location('native', ROOT/'scripts/palace-selectivity-native.py')
native = module_from_spec(SPEC)
SPEC.loader.exec_module(native)


class Detector(unittest.TestCase):
    def setUp(self):
        self.physical = [0, 4, 8]
        self.v = np.full((3, 2401), -80.)

    def result(self, drive=25):
        return native.classify(self.v, self.physical, .005, drive)

    def test_conditioned_control(self):
        value = self.result(0)
        self.assertEqual(value['status'], 'quiet')
        self.assertFalse(value['fired'])
        self.assertIsNone(value['apCrossingMs'])
        self.assertEqual(len(value['timeMs']), 481)
        self.assertEqual(value['timeMs'][1], float(np.float32(.025)))
        self.assertEqual(value['timeMs'][-1], 12)

    def test_earliest_physical_crossing_is_not_first_array_index(self):
        self.v[2, 63] = 20
        self.v[1, 63] = -10
        value = self.result()
        self.assertEqual(value['status'], 'local')
        self.assertEqual(value['firstLocalIndex'], 8)
        self.assertAlmostEqual(value['firstLocalMs'], .005*(62+.55))

    def test_between_display_samples_and_during_drive(self):
        self.v[0, 61] = 20
        value = self.result()
        self.assertEqual(max(value['somaMv']), -80)
        self.assertTrue(value['duringDrive'])
        self.assertTrue(value['fired'])
        self.assertEqual(value['somaPeakMv'], 20)
        self.assertAlmostEqual(value['apCrossingMs'], .005*(60+.55))
        self.assertAlmostEqual(value['repolarizationMs'], .005*(61+.6))

    def test_require_overshoot_within_three_ms(self):
        self.v[0, 300:902] = -10
        self.v[0, 901] = 0
        self.assertEqual(self.result()['status'], 'local')
        self.v[0, 899] = 0
        value = self.result()
        self.assertEqual(value['status'], 'ap')
        self.assertFalse(value['duringDrive'])

    def test_recovery_and_unresolved_endpoints(self):
        self.v[0, 350:] = 10
        value = self.result()
        self.assertEqual(value['status'], 'unresolved')
        self.assertIsNone(value['fired'])
        self.v[0, 400:] = -40
        self.assertIsNone(self.result()['fired'])
        self.v[0, 400:] = -41
        self.assertTrue(self.result()['fired'])
        self.v[0, :] = -80
        self.v[1, -5:] = -10
        self.assertIsNone(self.result()['fired'])

    def test_reject_invalid_or_incomplete_native_clocks(self):
        with self.assertRaises(ValueError):
            native.steps(.2, .003)
        with self.assertRaises(ValueError):
            native.classify(self.v[:, :-1], self.physical, .005, 25)
        self.v[0, 2] = np.nan
        with self.assertRaises(ValueError):
            self.result()


class Recording(unittest.TestCase):
    def test_record_completed_intervals_and_test_every_step(self):
        current = np.zeros((2, 2401))
        current[:, 0] = 999
        current[:, 5] = [3, -3]
        current[:, -1] = [-2, 2]
        current[0, 7] = 1e-6
        value = native.project(current, np.array([2., -1.]), .005)
        self.assertEqual(len(value['neuralUv']), 480)
        self.assertEqual(value['neuralUv'][0], 9.)
        self.assertEqual(value['neuralUv'][-1], -6.)
        self.assertEqual(value['maxResidualNa'], 1e-6)
        self.assertEqual(sum(value['neuralUv']), 3.)
        with self.assertRaises(ValueError):
            native.project(current[:, :-1], np.ones(2), .005)
        current[0, 7] = np.inf
        with self.assertRaises(ValueError):
            native.project(current, np.ones(2), .005)

    def test_conservative_shank_intersection(self):
        def crosses(a, b, radius=0.):
            return native.intersects((np.array([a]), np.array([b]), np.array([[radius]])),
                                     np.zeros(3), np.zeros(3))
        self.assertTrue(crosses([-100, 0, -10], [100, 0, -10]))
        self.assertFalse(crosses([-100, 0, 1], [100, 0, 1]))
        self.assertTrue(crosses([0, 0, 1], [0, 0, 1], 1.))
        self.assertFalse(crosses([0, -300, 0], [0, -201, 0]))

    def test_matches_published_nominal_fields_and_no_overlap(self):
        model_path = ROOT/'public/models/cortex/library/allen601927090-10.json.gz'
        with gzip.open(model_path) as source:
            nodes = json.load(source)['variants']['10']
        metadata = json.loads((ROOT/'src/lib/cortex/models/library-metadata.json').read_text())
        rotation = native.orientation(next(m['orientationRadians'] for m in metadata if m['specimenId'] == 601927090))
        np.testing.assert_allclose(rotation.T @ rotation, np.eye(3), atol=1e-12)
        self.assertAlmostEqual(np.linalg.det(rotation), 1)
        paths = native.pieces(nodes, rotation)
        nominal = np.asarray([nodes[0]['centerUm']]) @ rotation.T
        radius = np.array([nodes[0]['diameterUm']/2])
        expected = [119.58122506369415, 41.49185174191626, 41.49185174191626]
        for offset, field in zip(native.OFFSETS, expected):
            drive = native.pad_lead(nominal + offset, radius, native.PADS[0])
            self.assertAlmostEqual(25*drive[0], field, places=10)
            for shift in native.SHIFTS:
                self.assertFalse(native.intersects(paths, offset, native.PADS[0]+shift))


if __name__ == '__main__':
    unittest.main()
