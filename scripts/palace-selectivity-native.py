"""Matched NEURON reference for the fixed Allen 601927090 selectivity challenge.

Run from outside the directory containing x86_64, with the path to the
compiled original mechanisms in CORTEX_ACTIVE_MECHANISM_LIBRARY. See
.github/workflows/verify-selectivity-native.yml for the pinned environment.
No JavaScript solver, response trace or voltage-derived input is used.
"""
import argparse
import gzip
import hashlib
from importlib.machinery import SourceFileLoader
from importlib.metadata import version
import json
import math
from pathlib import Path
import platform

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SID = 601927090
NATIVE = '9.0.1'
BASE_SHA = '457fe99ff57078c906244322f80468f36e1a05cd8d30cc7fdb5d6913d8f4a4de'
OFFSETS = [[0, 0, 0], [150, 0, 0], [-150, 0, 0]]
SHIFTS = [[0, 0, 0], [-5, 0, 0], [5, 0, 0], [0, -5, 0], [0, 5, 0], [0, 0, -5], [0, 0, 5]]
SCHEDULE = {10: [.005, .0025, .00125, .000625], 5: [.00125, .000625], 2.5: [.00125, .000625]}
PADS = np.array([[0, 0, -55], [-16, 20, -55], [0, 120, -55]])  # sites 0, 2 and 12
SIGMA, AMPLITUDE, SETTLE, DURATION, SAMPLE = .3, 25, 100, 12, .025
BOUNDARIES = [.2, .7, 1.2, DURATION]  # ms, end of each constant interval
KCL_LIMIT = 1e-8


def encode(data):
    return json.dumps(data, separators=(',', ':'), allow_nan=False).encode()


def write_gzip(path, data):
    payload = gzip.compress(encode(data), mtime=0)
    path.write_bytes(payload)
    return hashlib.sha256(payload).hexdigest()


def steps(duration, dt):
    count = round(duration / dt)
    if count < 1 or abs(count * dt - duration) > 1e-10:
        raise ValueError('Each boundary must lie on the integration grid')
    return count


def orientation(angles):
    # The published orientation precedes [X,Z,-Y] and +90 degrees about X.
    # The latter two frame changes cancel exactly for the locked orientation.
    a, b, c = angles
    sa, sb, sc = map(math.sin, angles)
    ca, cb, cc = map(math.cos, (a, b, c))
    rx = np.array([[1, 0, 0], [0, ca, -sa], [0, sa, ca]])
    ry = np.array([[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]])
    rz = np.array([[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]])
    return rz @ ry @ rx


def pad_lead(points, radii, center):
    """Square-pad midpoint integral in SI. Return mV/µA or µV/nA."""
    pitch = 1.5e-6
    grid = (np.arange(8) - 3.5) * pitch
    x, y = np.meshgrid(grid, grid)
    samples = np.column_stack((x.ravel(), y.ravel(), np.zeros(64)))
    distances = (points[:, None, :] - center) * 1e-6 - samples
    softened = np.sum(distances**2, axis=2) + (radii[:, None]*1e-6)**2 + pitch**2/(4*math.pi)
    return 1e-3 * np.mean(1/np.sqrt(softened), axis=1) / (4 * math.pi * SIGMA)


def pieces(nodes, rotation):
    """Physical paths, with the larger endpoint radius for each piece."""
    segments = []
    for node in nodes:
        if not node['areaUm2']:
            continue
        if node['kind'] == 'soma':
            segments.append((node['centerUm'], node['centerUm'], node['diameterUm']/2))
            continue
        path, diameter = node['pathUm'], node['pathDiameterUm']
        for i in range(1, len(path)):
            segments.append((path[i-1], path[i], max(diameter[i-1:i+1])/2))
    a, b, radii = map(np.asarray, zip(*segments))
    return a @ rotation.T, b @ rotation.T, radii[:, None]


def intersects(paths, offset, anchor):
    # Rev 2 shank envelope in the fixed world frame, relative to site 0.
    # Local site 0 is (-24, -12, 9800) µm. World axes are (-x, -z, -y).
    a, b, radii = paths
    start, delta = a + offset - anchor, b - a
    lo, hi = np.array([-59, -200, -24]) - radii, np.array([11, 9800, 0]) + radii
    parallel = np.abs(delta) < 1e-12
    if_outside = parallel & ((start < lo) | (start > hi))
    divisor = np.where(parallel, 1, delta)
    t0, t1 = (lo-start) / divisor, (hi-start) / divisor
    enter = np.maximum(0, np.max(np.where(parallel, 0, np.minimum(t0, t1)), axis=1))
    end = np.minimum(1, np.min(np.where(parallel, 1, np.maximum(t0, t1)), axis=1))
    return bool(np.any((enter <= end) & ~np.any(if_outside, axis=1)))


def classify(v, physical, dt, amp):
    """Classify every integration interval before sampling for plotting."""
    if v.shape != (len(physical), steps(DURATION, dt)+1) or not np.isfinite(v).all():
        raise ValueError('Incomplete or nonfinite native membrane voltage')
    soma = v[0]
    ix, k = np.nonzero((v[:, :-1] < -25) & (v[:, 1:] >= -25))
    start = v[ix, k]
    times = dt * (k + (-25-start)/(v[ix, k+1]-start))
    first_time = first_index = None
    if len(times):
        first = int(np.argmin(times))
        first_time, first_index = float(times[first]), physical[ix[first]]
    soma_cross = ap = recovery = pending = reason = None
    overshoot = during_drive = False
    on, off = steps(.2, dt), steps(1.2, dt)
    for i in range(len(soma)-1):
        before, after = soma[i], soma[i+1]
        if before < -25 <= after:
            t = float(dt * (i + (-25-before)/(after-before)))
            if soma_cross is None:
                soma_cross = t
            if pending is None or (not overshoot and t - pending > 3):
                pending, overshoot = t, False
                driven = bool(amp and on <= i < off)
        if pending is not None:
            if (i+1)*dt - pending <= 3 and after >= 0:
                overshoot = True
            if after < -40:
                if overshoot and ap is None:
                    ap, during_drive = pending, driven
                    recovery = float(dt * (i + (-40-before)/(after-before)))
                pending = None
    late = bool(ap is None and len(times) and max(times) > DURATION-3)
    if ap is None:
        if pending is not None:
            reason = 'Trial ended before somatic recovery.'
        elif late and np.any(v[:, -1] >= -25):
            reason = 'Local depolarization still elevated at the end of trial.'
    status = 'unresolved' if reason else 'ap' if ap is not None else 'local' if len(times) else 'quiet'
    peak = int(np.argmax(soma))
    stride = steps(SAMPLE, dt)
    trace = soma[::stride]
    return dict(status=status, fired=None if reason else status == 'ap', reason=reason,
                somaPeakMv=float(soma[peak]), somaPeakMs=peak*dt, somaCrossingMs=soma_cross,
                apCrossingMs=ap, duringDrive=during_drive, repolarizationMs=recovery,
                firstLocalMs=first_time, firstLocalIndex=first_index, lateLocal=late,
                durationMs=DURATION, timeMs=(np.arange(len(trace))*SAMPLE).astype(np.float32).tolist(),
                somaMv=trace.tolist())


def project(current, lead, dt):
    # Skip t=0, before any trial step has completed. Include capacitive current.
    if current.shape != (len(lead), steps(DURATION, dt)+1) or not np.isfinite(current[:, 1:]).all():
        raise ValueError('Incomplete or nonfinite native membrane current')
    residual = float(np.max(np.abs(current[:, 1:].sum(axis=0))))
    signal = lead @ current[:, steps(SAMPLE, dt)::steps(SAMPLE, dt)]
    return dict(maxResidualNa=residual, neuralUv=signal.tolist())


def run_resolution(h, nodes, segments, rotation, paths, mesh, dt, rows):
    physical = [i for i, node in enumerate(nodes) if node['areaUm2'] > 0]
    if physical[0] != 0 or nodes[0]['kind'] != 'soma':
        raise RuntimeError('Unexpected soma mapping')
    membrane = [segments[i] for i in physical]
    centers = np.asarray([nodes[i]['centerUm'] for i in physical]) @ rotation.T
    radius = np.asarray([nodes[i]['diameterUm']/2 for i in physical])
    h.dt, h.steps_per_ms = dt, 1/dt
    for seg in membrane:
        seg.e_extracellular = 0
    h.finitialize(-80)
    for _ in range(steps(SETTLE, dt)):
        h.fadvance()
    initial = h.SaveState()
    initial.save()
    baseline = np.asarray([s.v for s in membrane])
    # Native recording avoids downsampling voltage peaks or checking current
    # balance only at displayed samples. Drop vectors before changing the mesh.
    clock = h.Vector().record(h._ref_t)
    voltage = [h.Vector().record(s._ref_v) for s in membrane]
    current = [h.Vector().record(s._ref_i_membrane_) for s in membrane]
    # Initialize NEURON's recording list before the first checkpoint restore.
    h.finitialize(-80)
    boundaries = [steps(t, dt) for t in BOUNDARIES]
    expected = SETTLE + np.arange(boundaries[-1]+1)*dt
    control_id = len(rows)
    for case, shift in enumerate([SHIFTS[0], *SHIFTS]):
        control = case == 0
        amp = 0 if control else AMPLITUDE
        drive, sense, reference = PADS + shift
        overlap = [i for i, offset in enumerate(OFFSETS) if intersects(paths, offset, drive)]
        issues = ['Probe intersects cell geometry.'] if overlap else []
        cells = []
        for index, offset in enumerate(OFFSETS):
            lead = pad_lead(centers + offset, radius, drive)
            sense_lead = pad_lead(centers + offset, radius, sense) - pad_lead(centers + offset, radius, reference)
            for seg in membrane:
                seg.e_extracellular = 0
            initial.restore()
            h.frecord_init()
            begin = 0
            for end, signed_amp in zip(boundaries, (0, -amp, amp, 0)):
                for seg, phi in zip(membrane, signed_amp*lead):
                    seg.e_extracellular = float(phi)
                for _ in range(begin, end):
                    h.fadvance()
                begin = end
            if not np.allclose(clock.as_numpy(), expected, atol=1e-7, rtol=0):
                raise RuntimeError('Unexpected native integration clock')
            v = np.asarray([s.as_numpy() for s in voltage])
            if not np.array_equal(v[:, 0], baseline):
                raise RuntimeError('Conditioned voltage was not restored')
            cell = classify(v, physical, dt, amp)
            del v
            cell.update(project(np.asarray([s.as_numpy() for s in current]), sense_lead, dt))
            cell['phasePotentialMv'] = [float(-amp*lead[0]), float(amp*lead[0])]
            if cell['reason'] or (control and cell['status'] != 'quiet'):
                issues.append(f'Cell {index} has an unresolved response or a nonquiet control.')
            if cell['maxResidualNa'] > KCL_LIMIT:
                issues.append(f'Cell {index} exceeded the current residual limit.')
            cells.append(cell)
        signal = np.sum([c['neuralUv'] for c in cells], axis=0)
        valid = not issues
        target_only = cells[0]['fired'] and not any(c['fired'] for c in cells[1:])
        row = dict(controlId=control_id, control=control, ampUa=amp, sigmaSm=SIGMA, deltaUm=shift,
                   meshUm=mesh, dtMs=dt, nodes=len(nodes), driveUm=drive.tolist(), senseUm=sense.tolist(),
                   referenceUm=reference.tolist(), cells=cells, neuralUv=signal.tolist() if valid else None,
                   peakUv=float(np.max(np.abs(signal))) if valid else None,
                   maxResidualNa=max(c['maxResidualNa'] for c in cells), overlap=overlap, issues=issues,
                   valid=valid, targetOnly=target_only if valid and not control else None)
        rows.append(row)
        print('mesh, dt, amplitude, shift:', mesh, dt, amp, shift, [c['status'] for c in cells],
              'target AP ms:', cells[0]['apCrossingMs'], 'max residual nA:', row['maxResidualNa'], issues, flush=True)
        if control and not valid:
            raise RuntimeError(f'Failed zero-current control: {issues}')


def verify_base(model):
    path = ROOT / f'public/models/cortex/library/allen{SID}-10.json.gz'
    if model.sha(path) != BASE_SHA:
        raise RuntimeError('Baseline mesh changed')
    base = json.loads(gzip.decompress(path.read_bytes()))
    if base['specimenId'] != SID or base['sourceCommit'] != model.COMMIT or base['neuronVersion'] != NATIVE:
        raise RuntimeError('Unexpected source model or NEURON version')
    for name, digest in base['sourceHashes'].items():
        folder = model.original.KINETICS if name.endswith('.mod') else model.ASSETS
        if model.sha(folder/name) != digest:
            raise RuntimeError(f'Source changed: {name}')
    if (model.sha(model.__file__) != base['generatorSha256'] or
            model.sha(model.original.__file__) != base['geometryAdapterSha256']):
        raise RuntimeError('The morphology generator changed')
    return base


def generate(h, model, base, mesh, output, setup=True):
    sections, soma, stub, center = model.make_cell(SID, mesh)
    nodes, segments = model.original.discretize(sections, soma, center)
    physical = [n for n in nodes if n['areaUm2'] > 0]
    if mesh == 10:
        # Cross-platform floating point can differ below the geometry tolerance.
        original = base['variants']['10']
        if len(nodes) != len(original):
            raise RuntimeError('Baseline node count changed')
        for n, expected in zip(nodes, original):
            for key in ('id', 'parent', 'kind', 'sectionId', 'sectionType'):
                if n[key] != expected[key]:
                    raise RuntimeError('Baseline topology changed')
            for key in ('areaUm2', 'edgeUs', 'diameterUm', 'sectionX', 'centerUm', 'lengthUm'):
                if not np.allclose(n[key], expected[key], rtol=1e-8, atol=1e-7):
                    raise RuntimeError(f'Baseline {key} changed at {n["id"]}')
        digest = BASE_SHA
    else:
        data = {**base, 'variants': {str(mesh): nodes}}
        digest = write_gzip(output / f'allen{SID}-{mesh}.json.gz', data)
    stats = dict(sha256=digest, nodes=len(nodes), membranes=len(physical), sections=len(sections),
                 areaUm2=sum(n['areaUm2'] for n in physical), axonStubUm=sum(s.L for s in stub),
                 maxNonSomaticLengthUm=max(n['lengthUm'] for n in physical if n['kind'] != 'soma'))
    print(mesh, stats, flush=True)
    if (not math.isclose(stats['axonStubUm'], 60, abs_tol=1e-5)
            or stats['maxNonSomaticLengthUm'] > mesh + 1e-6 or h.celsius != 34):
        raise RuntimeError('Unexpected stub, mesh or temperature')
    if not setup:
        return stats
    for sec in sections:
        sec.insert('extracellular')
        for seg in sec:
            seg.xg[0], seg.xc[0], seg.xraxial[0] = 1e9, 0, 1e9
    return stats, nodes, segments, sections


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    output = parser.parse_args().output
    output.mkdir(parents=True, exist_ok=True)
    if version('neuron') != NATIVE:
        raise RuntimeError(f'Use NEURON {NATIVE}')
    from neuron import h
    model = SourceFileLoader('cell_library', str(ROOT / 'scripts/cortex-cell-library-model.py')).load_module()
    base = verify_base(model)
    metadata = json.loads((ROOT / 'src/lib/cortex/models/library-metadata.json').read_text())
    angles = next(m['orientationRadians'] for m in metadata if m['specimenId'] == SID)
    rotation = orientation(angles)
    model.original.load_mechanisms()
    h.nlayer_extracellular(1)
    cvode = h.CVode()
    cvode.active(0)
    cvode.use_fast_imem(1)
    h.secondorder = 0
    rows, meshes = [], {}
    # Preserve the meshes as a separate artifact even on native solve failure.
    for mesh in SCHEDULE:
        if mesh != 10:
            generate(h, model, base, mesh, output, setup=False)
    for mesh, dts in SCHEDULE.items():
        stats, nodes, segments, sections = generate(h, model, base, mesh, output)
        meshes[str(mesh)] = stats
        paths = pieces(nodes, rotation)
        for dt in dts:
            run_resolution(h, nodes, segments, rotation, paths, mesh, dt, rows)
        # Keep Python-created axon sections alive through the last trial.
        del segments, sections
    result = dict(schema='bts.selectivity-native/1', specimenId=SID, sourceCommit=base['sourceCommit'],
                  sourceHashes=base['sourceHashes'], generatorSha256=model.sha(__file__),
                  neuronVersion=NATIVE, pythonVersion=platform.python_version(), numpyVersion=np.__version__,
                  meshes=meshes, orientationRadians=angles, offsetsUm=OFFSETS, shiftsUm=SHIFTS,
                  timing=dict(settleMs=SETTLE, durationMs=DURATION, sampleMs=SAMPLE,
                              endMs=BOUNDARIES, amplitudesUa=[0, -AMPLITUDE, AMPLITUDE, 0]),
                  detector='-25 mV somatic upcrossing, >=0 mV within 3 ms and recovery below -40 mV',
                  native='Fixed step, secondorder=0, extracellular, fast_imem. Independent sealed cells.',
                  recording='Sites 2 minus 12, outward nA, completed intervals only. Direct artifact excluded.',
                  temperatureC=34, initialMv=-80, sigmaSm=SIGMA, padSamples=64, rows=rows)
    digest = write_gzip(output / 'reference.json.gz', result)
    summary = dict(referenceSha256=digest, generatorSha256=result['generatorSha256'], meshes=meshes,
                   total=len(rows), valid=sum(row['valid'] for row in rows),
                   maxResidualNa=max(row['maxResidualNa'] for row in rows),
                   rows=[dict(meshUm=r['meshUm'], dtMs=r['dtMs'], control=r['control'], deltaUm=r['deltaUm'],
                              statuses=[c['status'] for c in r['cells']], targetApMs=r['cells'][0]['apCrossingMs'],
                              duringDrive=r['cells'][0]['duringDrive'], issues=r['issues']) for r in rows])
    (output / 'summary.json').write_text(json.dumps(summary, indent=2, allow_nan=False) + '\n')
    if len(rows) != 64 or not all(r['valid'] for r in rows):
        raise RuntimeError('Incomplete or invalid trials. Inspect the exported diagnostic record.')


if __name__ == '__main__':
    main()
