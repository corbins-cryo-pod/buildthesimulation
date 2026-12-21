"""Test the frozen command-only input, onset boundary, response window and recovery."""
from importlib.util import module_from_spec, spec_from_file_location
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
spec = spec_from_file_location('clamp', ROOT/'scripts/selectivity-phase2/native-clamp.py')
clamp = module_from_spec(spec)
spec.loader.exec_module(clamp)


class CurrentClamp(unittest.TestCase):
    def test_frozen_inputs(self):
        commands = clamp.read_commands()
        self.assertEqual(len(commands), 12)
        self.assertEqual(len({c['holdingPa'] for c in commands}), 10)
        with TemporaryDirectory() as temp:
            path = Path(temp)/'bad.json'
            commands[0]['eventsMs'] = []
            path.write_text(json.dumps({'commands': commands}))
            with self.assertRaisesRegex(ValueError, 'Unexpected command fields'):
                clamp.read_commands(path)

    def test_include_onset_exclude_twenty_ms(self):
        for dt in clamp.DT:
            v = np.full(round(30/dt)+1, -80.)
            v[0:2] = [-25., 5.]
            self.assertEqual(clamp.response(v, dt, -80.), (0., 0.))
            v[0:2] = -80.
            i = round(20/dt)
            v[i:i+2] = [-25., 5.]
            self.assertEqual(clamp.response(v, dt, -80.), (None, None))
            v[i] = 5.
            first, event = clamp.response(v, dt, -80.)
            self.assertTrue(first == event < 20.)

    def test_overshoot_and_recovery(self):
        v = np.full(6001, -80.)
        v[100:800] = -25.
        v[701] = 0.
        self.assertEqual(clamp.response(v, .005, -80.), (.5, None))
        v[700] = 0.
        self.assertEqual(clamp.response(v, .005, -80.), (.5, .5))
        v[800:] = -40.
        self.assertEqual(clamp.response(v, .005, -80.), (.5, None))

    def test_recovered_excursion_cannot_borrow_later_overshoot(self):
        v = np.full(6001, -80.)
        v[100] = -25.
        v[110:112] = [-25., 5.]
        self.assertEqual(clamp.response(v, .005, -80.), (.5, .55))
        v[101:110] = -40.
        self.assertEqual(clamp.response(v, .005, -80.), (.5, .5))

    def test_fail_closed(self):
        v = np.full(6001, -80.)
        with self.assertRaises(ValueError):
            clamp.response(v[:-1], .005, -80.)
        v[1] = np.nan
        with self.assertRaises(ValueError):
            clamp.response(v, .005, -80.)


if __name__ == '__main__':
    unittest.main()
