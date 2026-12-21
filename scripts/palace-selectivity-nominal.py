"""Final, fixed time-step sequence at the 10 µm nominal placement.

Each run restores the same fully conditioned cell for the target and both
neighbors under zero current and the unscaled nominal drive. The stopping
step is fixed in advance and does not depend on any comparison outcome.
"""
from argparse import ArgumentParser
import gzip
from hashlib import sha256
from importlib.metadata import version
from importlib.util import module_from_spec, spec_from_file_location
import json
from pathlib import Path
import platform

ROOT = Path(__file__).resolve().parents[1]
REFERENCE = ROOT/'scripts/palace-selectivity-native.py'
REFERENCE_HASH = '3c40a80f859d6ee557029fc8b372a4640f81d3057047345c2513d8b0be6fe805'
PARTS = {'078125': .000078125, '0390625': .0000390625, '01953125': .00001953125}
STOP = ('This nominal-only study stops at 0.01953125 µs regardless of agreement. '
        'No finer step was tested. The finest trace remains a numerical comparator.')


def digest(path):
    return sha256(Path(path).read_bytes()).hexdigest()


def load(name, path):
    spec = spec_from_file_location(name, path)
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def solve(labels, output):
    if digest(REFERENCE) != REFERENCE_HASH:
        raise RuntimeError('Native solver changed')
    n = load('native', REFERENCE)
    if version('neuron') != n.NATIVE:
        raise RuntimeError(f'Use NEURON {n.NATIVE}')
    from neuron import h
    model = load('cell_library', ROOT/'scripts/cortex-cell-library-model.py')
    base = n.verify_base(model)
    metadata = json.loads((ROOT/'src/lib/cortex/models/library-metadata.json').read_text())
    angles = next(m['orientationRadians'] for m in metadata if m['specimenId'] == n.SID)
    rotation = n.orientation(angles)
    # run_resolution prepends a zero-current control to this placement list.
    n.SHIFTS = [[0, 0, 0]]
    model.original.load_mechanisms()
    h.nlayer_extracellular(1)
    cvode = h.CVode()
    cvode.active(0)
    cvode.use_fast_imem(1)
    h.secondorder = 0
    stats, nodes, segments, sections = n.generate(h, model, base, 10, output)
    paths = n.pieces(nodes, rotation)
    common = dict(schema='bts.selectivity-native-nominal/1', specimenId=n.SID,
                  sourceCommit=base['sourceCommit'], sourceHashes=base['sourceHashes'],
                  generatorSha256=digest(__file__), nativeReferenceSha256=REFERENCE_HASH,
                  neuronVersion=n.NATIVE, numpyVersion=n.np.__version__, pythonVersion=platform.python_version(),
                  meshes={'10': stats}, orientationRadians=angles, offsetsUm=n.OFFSETS, shiftsUm=n.SHIFTS,
                  timing=dict(settleMs=n.SETTLE, durationMs=n.DURATION, sampleMs=n.SAMPLE,
                              endMs=n.BOUNDARIES, amplitudesUa=[0, -n.AMPLITUDE, n.AMPLITUDE, 0]),
                  temperatureC=34, initialMv=-80, sigmaSm=n.SIGMA, padSamples=64,
                  plannedStepsMs=list(PARTS.values()), stoppingRule=STOP)
    for label in labels:
        dt, rows = PARTS[label], []
        for t in [n.SETTLE, n.SAMPLE, *n.BOUNDARIES]:
            n.steps(t, dt)
        print('Begin nominal step in ms', dt, flush=True)
        n.run_resolution(h, nodes, segments, rotation, paths, 10, dt, rows)
        check_rows(rows, dt)
        n.write_gzip(output/f'reference-nominal-{label}.json.gz', {**common, 'rows': rows})
        if not all(r['valid'] for r in rows):
            raise RuntimeError('Invalid native trial. Inspect the exported diagnostic record.')


def check_rows(rows, dt):
    if len(rows) != 2:
        raise ValueError('A complete zero and driven pair is required')
    for i, r in enumerate(rows):
        if (r['meshUm'] != 10 or r['dtMs'] != dt or r['deltaUm'] != [0, 0, 0]
                or r['control'] != (i == 0) or r['ampUa'] != 25*i or r['sigmaSm'] != .3
                or r['controlId'] != 0 or len(r['cells']) != 3 or r['nodes'] != 176):
            raise ValueError('Wrong nominal trial or resolution')
        for c in r['cells']:
            if (len(c['timeMs']) != 481 or len(c['somaMv']) != 481 or len(c['neuralUv']) != 480
                    or (i == 0 and c['status'] != 'quiet')):
                raise ValueError('Incomplete trace or failed control')


def merge(source, output):
    common, rows = None, []
    for label, dt in PARTS.items():
        with gzip.open(source/f'reference-nominal-{label}.json.gz') as stream:
            data = json.load(stream)
        block = data.pop('rows')
        check_rows(block, dt)
        if (data['generatorSha256'] != digest(__file__) or data['nativeReferenceSha256'] != REFERENCE_HASH
                or data['neuronVersion'] != '9.0.1' or data['specimenId'] != 601927090
                or (common is not None and data != common)):
            raise ValueError('Incompatible solver, machine environment or study inputs')
        common = data
        control_id = len(rows)
        rows.extend({**r, 'controlId': control_id} for r in block)
    target = output/'reference-nominal.json.gz'
    data = json.dumps({**common, 'rows': rows}, separators=(',', ':'), allow_nan=False)
    target.write_bytes(gzip.compress(data.encode(), mtime=0))
    summary = dict(referenceSha256=digest(target), generatorSha256=digest(__file__),
                   meshes=common['meshes'], total=len(rows), valid=sum(r['valid'] for r in rows),
                   maxResidualNa=max(r['maxResidualNa'] for r in rows), stoppingRule=STOP,
                   rows=[dict(meshUm=10, dtMs=r['dtMs'], control=r['control'], deltaUm=r['deltaUm'],
                              statuses=[c['status'] for c in r['cells']], targetApMs=r['cells'][0]['apCrossingMs'],
                              duringDrive=r['cells'][0]['duringDrive'], issues=r['issues']) for r in rows])
    (output/'summary-nominal.json').write_text(json.dumps(summary, allow_nan=False, indent=2)+'\n')
    if summary['valid'] != len(rows):
        raise RuntimeError('Invalid trials in diagnostic record')
    print(STOP)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--output', required=True, type=Path)
    options = parser.add_mutually_exclusive_group()
    options.add_argument('--part', choices=PARTS)
    options.add_argument('--merge', type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    if not args.merge:
        solve([args.part] if args.part else list(PARTS), args.output)
    if not args.part:
        merge(args.merge or args.output, args.output)


if __name__ == '__main__':
    main()
