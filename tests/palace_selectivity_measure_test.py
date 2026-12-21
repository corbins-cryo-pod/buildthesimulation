"""Offline checks for the human development protocol using synthetic arrays.

Run from the project root with python tests/palace_selectivity_measure_test.py.
These exercise the extractor without opening any local or remote NWB file.
"""
import contextlib
import io
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

import numpy as np


ROOT = Path(__file__).resolve().parents[1]
if not (ROOT/'scripts/selectivity-phase2/measure.py').is_file():
    ROOT = Path.cwd()
with patch.object(sys, 'path', [str(ROOT/'scripts/selectivity-phase2'), *sys.path]):
    import cohort
    import measure


class Dataset:
    """Just the attribute and slicing operations used by the extractor."""
    def __init__(self, value, **attrs):
        self.values = np.asarray(value)
        self.attrs = attrs

    def __getitem__(self, key):
        return self.values[key]


RATE = 50_000
ONSET = 2_000
STIM, RESP = 'stimulus/timeseries', 'response/timeseries'


def example(increment=400., bias=-30e-12):
    x = np.zeros(4_000)
    x[100:350] = 20.  # An earlier, smaller check pulse.
    x[ONSET:ONSET+150] = increment
    y = np.full(4_000, -60.)
    command = {'data': Dataset(x, unit=b'Amps', conversion=1e-12),
               'aibs_stimulus_name': Dataset(b'Short Square'),
               'starting_time': Dataset(0., rate=RATE)}
    response = {'data': Dataset(y, unit=b'Volts', conversion=1e-3),
                'starting_time': Dataset(0., rate=RATE)}
    if bias is not None:
        response['bias_current'] = Dataset([bias], unit=b'Amps')
    return {STIM: command, RESP: response}


class Allocation(unittest.TestCase):
    def test_whole_donors_and_reproducible_order(self):
        plan = measure.split()
        known = set(plan['exposure'].values())
        reserved = set(plan['reservedDonors'])
        development = {x['donor'] for x in plan['development']}
        self.assertEqual((len(known), len(reserved), len(development)), (12, 4, 9))
        self.assertEqual(len(known | reserved | development), 25)
        self.assertEqual(plan['sameCell']['donor'], plan['exposure']['601927090'])
        # Same donor IDs, invented alternatives and no reserved specimen IDs.
        def entry(cell, donor, layer='3', dendrite='aspiny'):
            return dict(cell=cell, donor=donor, layer=layer, dendrite=dendrite)
        rows = [entry(int(c), d) for c, d in plan['exposure'].items()]
        rows += [entry(i, donor) for i, donor in enumerate(reserved, 1)]
        rows += [entry(100, 101, layer='2'), entry(101, 102, dendrite='spiny')]
        for row in plan['development']:
            rows += [entry(**row), entry(row['cell']+1, row['donor'])]
        rebuilt = cohort.split(rows[::-1])
        self.assertEqual(json.loads(json.dumps(rebuilt)), plan)

    def test_edited_manifest_fails_closed(self):
        with patch.object(Path, 'read_bytes', return_value=b'{}'):
            with self.assertRaisesRegex(ValueError, 'split changed'):
                measure.split()


class Commands(unittest.TestCase):
    def test_version_selects_si_or_conversion(self):
        self.assertEqual(measure.pipeline({}), ('0.0', False))
        for v, expected in [('1.0.3', False), ('1.1', True), ('2.0.1', True)]:
            with self.subTest(version=v):
                meta = {'general/generated_by': [b'name', b'writer', b'version', v.encode()]}
                self.assertEqual(measure.pipeline(meta), (v, expected))
                trial = example()
                if not expected:
                    trial[STIM]['data'].values *= 1e-12
                    trial[RESP]['data'].values *= 1e-3
                cmd = measure.command(trial, expected)
                self.assertEqual((cmd['start'], cmd['durationMs']), (ONSET, 3.))
                self.assertEqual((cmd['holdingPa'], cmd['incrementPa']), (-30., 400.))
                self.assertAlmostEqual(measure.observations(trial, cmd, expected)['baselineMv'], -74.)

    def test_missing_or_conflicting_bias_never_defaults_to_zero(self):
        for value, reason in [(None, 'absent'), (np.nan, 'nonfinite'), (18., 'unit conflict')]:
            with self.subTest(reason=reason):
                cmd = measure.command(example(bias=value), True)
                self.assertIsNone(cmd['holdingPa'])
                self.assertEqual(cmd['biasStatus'], reason)
        cmd = measure.command(example(bias=0.), True)
        self.assertEqual((cmd['holdingPa'], cmd['biasStatus']), (0., 'reported'))

    def test_reject_bad_stimuli(self):
        for name, sample, value in [('inconsistent plateau', ONSET+1, 360.),
                                    ('nonfinite sample', 0, np.nan),
                                    ('wrong width', slice(ONSET+145, ONSET+150), 0.)]:
            with self.subTest(name=name):
                trial = example()
                trial[STIM]['data'].values[sample] = value
                with self.assertRaises(ValueError):
                    measure.command(trial, True)
        trial = example()
        trial[STIM]['data'].values += 1.
        with self.assertRaisesRegex(ValueError, 'baseline'):
            measure.command(trial, True)
        trial = example()
        trial[STIM]['data'].attrs['unit'] = b'Volts'
        with self.assertRaisesRegex(ValueError, 'unit'):
            measure.command(trial, True)

    def test_select_before_reading_voltage_and_do_not_replace(self):
        sweeps = {f'Sweep_{i}': example(500.-i) for i in range(1, 16)}
        selected = [15, 14, 12, 11, 10, 9, 7, 6, 5, 4, 2, 1]
        for n in set(range(1, 16)).difference(selected):
            # Deliberate sentinel: attempting to read any omitted trace fails.
            sweeps[f'Sweep_{n}'][RESP]['data'] = None
        sweeps['Sweep_1'][RESP]['data'].values[ONSET] = np.nan
        sweeps['Sweep_16'] = example(1000.)
        sweeps['Sweep_16'][STIM]['aibs_stimulus_name'] = Dataset(b'Short Square - Triple')
        f = {'general/aibs_specimen_id': Dataset(100),
             'general/generated_by': [b'version', b'1.1'], 'epochs': sweeps}
        with contextlib.redirect_stdout(io.StringIO()):
            result = measure.extract(f, {'cell': 100, 'donor': 200})
        self.assertEqual(result['eligible'], 15)
        self.assertEqual([s['sweep'] for s in result['sweeps']], selected)
        self.assertEqual(sum(s['valid'] for s in result['sweeps']), 11)
        self.assertFalse(result['sweeps'][-1]['valid'])


class Responses(unittest.TestCase):
    def test_missing_or_unaligned_response(self):
        for error in ['different rate', 'different origin', 'truncated']:
            with self.subTest(error=error):
                t = example()
                ts = t[RESP]
                if error == 'different rate':
                    ts['starting_time'].attrs['rate'] = 10_000
                elif error == 'different origin':
                    ts['starting_time'] = Dataset(.001, rate=RATE)
                else:
                    ts['data'].values = ts['data'].values[:ONSET+1500]
                with self.assertRaises(ValueError):
                    measure.observations(t, measure.command(t, True), True)

    def test_correct_once_and_separate_raw_sensitivity(self):
        t = example()
        v = t[RESP]['data'].values
        v[ONSET-250:ONSET-248] = [-11., 20.]
        v[ONSET+50:ONSET+52] = [-11., 10.]  # Reaches 0 only in the raw view.
        v[ONSET+300:ONSET+302] = [-11., 14.]
        out = measure.observations(t, measure.command(t, True), True)
        self.assertEqual(out['eventsMs'], [-5., 6.])
        self.assertEqual(out['preEvents'], 1)
        self.assertEqual(out['observedMs'], 6.)
        self.assertAlmostEqual(out['uncorrectedMs'], (49.+35./49.)*.02)

    def test_include_zero_exclude_twenty(self):
        for k, expected in [(0, 0.), (999, 19.98), (1_000, None)]:
            with self.subTest(sample=k):
                t = example()
                t[RESP]['data'].values[ONSET+k:ONSET+k+2] = [-11., 20.]
                out = measure.observations(t, measure.command(t, True), True)
                self.assertEqual(out['observedMs'], expected)

    def test_overshoot_and_recovery_boundaries(self):
        v = np.full(1_501, -70.)
        v[50:] = -25.
        v[201] = 0.
        v[-1] = -41.
        self.assertEqual(measure.events(v, .02, 0), [])
        v[200] = 0.
        self.assertEqual(measure.events(v, .02, 0), [1.])
        v[-1] = -40.
        self.assertEqual(measure.events(v, .02, 0), [])

    def test_recovery_aborts_a_crossing_that_never_overshot(self):
        v = np.full(1_501, -70.)
        v[50] = -25.                 # Failed upcrossing at 1 ms.
        v[100:102] = [-25., 1.]      # Successful event at 2 ms.
        self.assertEqual(measure.events(v, .02, 0), [2.])
        # A failed pre-pulse crossing must not inherit the later event.
        self.assertEqual(measure.events(v, .02, 75), [.5])


if __name__ == '__main__':
    unittest.main()
