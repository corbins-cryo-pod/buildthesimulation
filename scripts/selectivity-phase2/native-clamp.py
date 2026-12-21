"""Matched NEURON current-clamp check for the unscaled development commands.

Inputs contain donor, cell and sweep identifiers and two currents only. Every
command drives the same unmodified Allen 601927090 model. No donor waveform,
fit target, calibrated gain or observed response is read.
"""
from argparse import ArgumentParser
from collections import Counter
from hashlib import sha256
from importlib.metadata import version
from importlib.util import module_from_spec, spec_from_file_location
import json
import math
from pathlib import Path
import platform

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
COMMANDS = Path(__file__).with_name('commands.json')
COMMAND_HASH = '622edb1ea2e155fb50472626024506bd9480026d712d93681a823b587ffdb180'
DT = (.005, .00125)
SETTLE, PRE, PULSE, POST, STRIDE = 100, 20, 3, 27, .025
LENGTH = PULSE + POST


def load(name, path):
    spec = spec_from_file_location(name, path)
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def read_commands(path=COMMANDS):
    raw = path.read_bytes()
    payload = json.loads(raw)
    if set(payload) != {'commands'} or not isinstance(payload['commands'], list):
        raise ValueError('Expected current commands only')
    commands = payload['commands']
    for c in commands:
        if set(c) != {'id', 'donor', 'cell', 'sweep', 'holdingPa', 'incrementPa'}:
            raise ValueError('Unexpected command fields')
        if (c['id'] != f"{c['cell']}-{c['sweep']}" or not isinstance(c['sweep'], int)
                or not all(type(c[k]) in (int, float) and math.isfinite(c[k]) for k in ('holdingPa', 'incrementPa'))
                or abs(c['holdingPa']) > 2000 or not 0 < c['incrementPa'] < 20000):
            raise ValueError('Invalid identifier, bias or step current')
    if (len({c['id'] for c in commands}) != 12
            or sorted(Counter(c['donor'] for c in commands).values()) != [2]*6):
        raise ValueError('Expected two distinct commands from each of six donors')
    if sha256(raw).hexdigest() != COMMAND_HASH:
        raise ValueError('Frozen current commands changed')
    return commands


def response(v, dt, previous):
    """Same [0,20) ms candidate window as replay.mjs, on the integration clock."""
    if (dt not in DT or len(v) != round(LENGTH/dt)+1
            or not np.isfinite(v).all() or not math.isfinite(previous)):
        raise ValueError('Incomplete or nonfinite trial')
    values = np.r_[previous, v]
    first = None
    for i in np.flatnonzero((values[:-1] < -25) & (values[1:] >= -25)):
        old, new = values[i:i+2]
        t = float((i-1 + (-25-old)/(new-old))*dt)
        if t < 0 or t >= 20:
            continue
        if first is None:
            first = t
        overshoot = False
        for j in range(i+1, len(values)):
            if not overshoot and (j-1)*dt > t+3+1e-9:
                break
            if values[j] >= 0:
                overshoot = True
            if values[j] < -40:
                if overshoot:
                    return first, t
                # A recovered subthreshold excursion cannot borrow a later
                # event's overshoot. Resume at the next upward crossing.
                break
    return first, None


def run(h, soma, commands, dt):
    h.dt, h.steps_per_ms = dt, 1/dt
    clamp = h.IClamp(soma(.5))
    clamp.delay, clamp.dur = 0, 1e9
    voltage = h.Vector().record(soma(.5)._ref_v)
    clock = h.Vector().record(h._ref_t)
    steps = lambda ms: round(ms/dt)
    times = SETTLE + PRE + np.arange(steps(LENGTH)+1)*dt
    results = {}
    for holding in dict.fromkeys(c['holdingPa'] for c in commands):
        clamp.amp = holding/1000
        h.finitialize(-80)
        for _ in range(steps(SETTLE + PRE)):
            h.fadvance()
        previous, baseline = voltage.as_numpy()[-2:].tolist()
        state = h.SaveState()
        state.save()
        for c in commands:
            if c['holdingPa'] != holding:
                continue
            # Restore the full conditioned state for this exact bias only.
            state.restore()
            h.frecord_init()
            for duration, increment in [(PULSE, c['incrementPa']), (POST, 0)]:
                clamp.amp = (holding + increment)/1000
                for _ in range(steps(duration)):
                    h.fadvance()
            v = voltage.as_numpy().copy()
            if (v[0] != baseline or len(clock) != len(times)
                    or not np.allclose(clock.as_numpy(), times, rtol=0, atol=1e-7)):
                raise RuntimeError('Wrong restored state or trial clock')
            first, event = response(v, dt, previous)
            trace = v[::steps(STRIDE)].tolist()
            if len(trace) != 1201:
                raise RuntimeError('Incomplete display grid')
            results[c['id']] = dict(**c, dtMs=dt, baselineMv=baseline, previousMv=previous,
                                    firstCrossingMs=first, predictedMs=event, somaMv=trace)
            print(c['id'], 'dt ms', dt, 'first crossing ms', first, 'response ms', event, flush=True)
    return [results[c['id']] for c in commands]


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    output = parser.parse_args().output
    commands = read_commands()
    native = load('reference', ROOT/'scripts/palace-selectivity-native.py')
    if version('neuron') != native.NATIVE:
        raise RuntimeError(f'Use NEURON {native.NATIVE}')
    from neuron import h
    model = load('cell_library', ROOT/'scripts/cortex-cell-library-model.py')
    base = native.verify_base(model)
    model.original.load_mechanisms()
    sections, soma, stub, center = model.make_cell(native.SID, 10)
    nodes, _ = model.original.discretize(sections, soma, center)
    original = base['variants']['10']
    if (len(nodes) != 176 or h.celsius != 34 or len(stub) != 2
            or [n['id'] for n in nodes] != [n['id'] for n in original]):
        raise RuntimeError('Unexpected cable, soma or fit')
    for a, b in zip(nodes, original):
        if a['parent'] != b['parent'] or any(not math.isclose(a[p], b[p], abs_tol=1e-7, rel_tol=1e-8)
                                              for p in ('areaUm2', 'edgeUs', 'sectionX')):
            raise RuntimeError('Native cell differs from the frozen 10 µm model')
    h.CVode().active(0)
    h.secondorder = 0
    rows = [r for dt in DT for r in run(h, soma, commands, dt)]
    output.mkdir(parents=True, exist_ok=True)
    data = dict(schema='bts.intracellular-native/1', model=base['id'], meshUm=10, temperatureC=34,
                commandsSha256=COMMAND_HASH, generatorSha256=model.sha(__file__),
                assetSha256=native.BASE_SHA, sourceCommit=base['sourceCommit'],
                neuronVersion=native.NATIVE, numpyVersion=np.__version__, pythonVersion=platform.python_version(),
                initialMv=-80, settleMs=SETTLE, preMs=PRE, stepMs=PULSE, postMs=POST, sampleMs=STRIDE,
                eventWindowMs=[0, 20], gain=1, timeMs=(np.arange(1201)*STRIDE).tolist(), rows=rows)
    digest = native.write_gzip(output/'clamp-reference.json.gz', data)
    print('Complete. Reference SHA-256', digest)


if __name__ == '__main__':
    main()
