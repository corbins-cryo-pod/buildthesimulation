"""Targeted temporal and spatial refinement, with the native protocol locked.

From outside the directory containing x86_64, use the original 9.0.1
environment and CORTEX_ACTIVE_MECHANISM_LIBRARY. Run all parts sequentially:

    python scripts/palace-selectivity-extension.py --output native-extra

CI runs the three parts in isolated Python processes and merges their files.
The reference contains unaligned waveforms for the zero control and four
placements per resolution. Compare each pair with the original JS screens.
"""
import argparse
import gzip
from hashlib import sha256
from importlib.metadata import version
from importlib.util import module_from_spec, spec_from_file_location
import json
import math
from pathlib import Path
import platform
import shutil

ROOT = Path(__file__).resolve().parents[1]
REFERENCE = ROOT / 'scripts/palace-selectivity-native.py'
REFERENCE_HASH = '3c40a80f859d6ee557029fc8b372a4640f81d3057047345c2513d8b0be6fe805'
SHIFTS = [[0, 0, 0], [-5, 0, 0], [0, -5, 0], [0, 0, 5]]
# Keep either dt or mesh fixed relative to an earlier comparison.
PARTS = {'time-03125': (10, .0003125), 'time-015625': (10, .00015625),
         'mesh-125': (1.25, .00125)}
MODEL_FILE = 'allen601927090-1.25.json.gz'


def digest(path):
    return sha256(Path(path).read_bytes()).hexdigest()


def load(name, path):
    spec = spec_from_file_location(name, path)
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def write(path, obj):
    data = json.dumps(obj, separators=(',', ':'), allow_nan=False).encode()
    path.write_bytes(gzip.compress(data, mtime=0))


def simulate(labels, output):
    if digest(REFERENCE) != REFERENCE_HASH:
        raise RuntimeError('The pinned NEURON reference changed')
    n = load('locked_reference', REFERENCE)
    if version('neuron') != n.NATIVE:
        raise RuntimeError(f'Use NEURON {n.NATIVE}')
    from neuron import h
    model = load('cell_library', ROOT/'scripts/cortex-cell-library-model.py')
    base = n.verify_base(model)
    metadata = json.loads((ROOT/'src/lib/cortex/models/library-metadata.json').read_text())
    angles = next(m['orientationRadians'] for m in metadata if m['specimenId'] == n.SID)
    rotation = n.orientation(angles)
    # Only restrict which of the existing positions to solve. The integrator,
    # waveform, three independent cells, controls and detector remain identical.
    if SHIFTS != [n.SHIFTS[i] for i in (0, 1, 3, 6)]:
        raise RuntimeError('Reference placements changed')
    n.SHIFTS = SHIFTS
    model.original.load_mechanisms()
    h.nlayer_extracellular(1)
    cvode = h.CVode()
    cvode.active(0)
    cvode.use_fast_imem(1)
    h.secondorder = 0
    metadata = dict(schema='bts.selectivity-native-extension/1', specimenId=n.SID,
                    sourceCommit=base['sourceCommit'], sourceHashes=base['sourceHashes'],
                    generatorSha256=digest(__file__), nativeReferenceSha256=digest(REFERENCE),
                    neuronVersion=n.NATIVE, pythonVersion=platform.python_version(), numpyVersion=n.np.__version__,
                    orientationRadians=angles, offsetsUm=n.OFFSETS, shiftsUm=SHIFTS,
                    timing=dict(settleMs=n.SETTLE, durationMs=n.DURATION, sampleMs=n.SAMPLE,
                                endMs=n.BOUNDARIES, amplitudesUa=[0, -n.AMPLITUDE, n.AMPLITUDE, 0]),
                    temperatureC=34, initialMv=-80, sigmaSm=n.SIGMA, padSamples=64)
    for label in labels:
        mesh, dt = PARTS[label]
        stats, nodes, segments, sections = n.generate(h, model, base, mesh, output)
        rows = []
        n.run_resolution(h, nodes, segments, rotation, n.pieces(nodes, rotation), mesh, dt, rows)
        del segments, sections
        write(output/f'{label}.json.gz', dict(metadata=metadata, mesh=stats, rows=rows))


def verify_part(part, label):
    mesh, dt = PARTS[label]
    rows, stats = part['rows'], part['mesh']
    if len(rows) != 5 or stats['nodes'] <= 0:
        raise ValueError(f'{label}: incomplete run')
    for i, (r, delta) in enumerate(zip(rows, [SHIFTS[0], *SHIFTS])):
        if (r['meshUm'] != mesh or r['dtMs'] != dt or r['deltaUm'] != delta or r['control'] != (i == 0)
                or r['controlId'] != 0 or r['ampUa'] != (0 if i == 0 else 25) or r['sigmaSm'] != .3
                or r['nodes'] != stats['nodes'] or len(r['cells']) != 3):
            raise ValueError(f'{label} row {i}: wrong physical or numerical settings')
        for c in r['cells']:
            if (len(c['somaMv']) != 481 or len(c['timeMs']) != 481 or len(c['neuralUv']) != 480
                    or not all(math.isfinite(x) for x in [*c['somaMv'], *c['timeMs'], *c['neuralUv']])
                    or (i == 0 and c['status'] != 'quiet')):
                raise ValueError(f'{label} row {i}: incomplete waveform or failed control')


def merge(source, output):
    # Standard library only. Reindex control references after concatenation.
    common, rows, meshes = None, [], {}
    for label, (mesh, _) in PARTS.items():
        with gzip.open(source/f'{label}.json.gz') as f:
            part = json.load(f)
        verify_part(part, label)
        if common is None:
            common = part['metadata']
            if (common['generatorSha256'] != digest(__file__) or common['nativeReferenceSha256'] != REFERENCE_HASH
                    or common['neuronVersion'] != '9.0.1' or common['specimenId'] != 601927090):
                raise ValueError('Unexpected reference provenance')
        if common != part['metadata'] or meshes.setdefault(str(mesh), part['mesh']) != part['mesh']:
            raise ValueError(f'{label}: cannot combine different solver environments or meshes')
        control_id = len(rows)
        rows.extend({**r, 'controlId': control_id} for r in part['rows'])
    if digest(source/MODEL_FILE) != meshes['1.25']['sha256']:
        raise ValueError('Fine mesh does not match the native trial')
    if source.resolve() != output.resolve():
        shutil.copyfile(source/MODEL_FILE, output/MODEL_FILE)
    path = output/'reference-extension.json.gz'
    write(path, {**common, 'meshes': meshes, 'rows': rows})
    summary = dict(referenceSha256=digest(path), generatorSha256=digest(__file__), meshes=meshes,
                   total=len(rows), valid=sum(r['valid'] for r in rows),
                   maxResidualNa=max(r['maxResidualNa'] for r in rows),
                   rows=[dict(meshUm=r['meshUm'], dtMs=r['dtMs'], control=r['control'], deltaUm=r['deltaUm'],
                              statuses=[c['status'] for c in r['cells']], targetApMs=r['cells'][0]['apCrossingMs'],
                              duringDrive=r['cells'][0]['duringDrive'], issues=r['issues']) for r in rows])
    (output/'summary-extension.json').write_text(json.dumps(summary, allow_nan=False, indent=2)+'\n')
    if summary['valid'] != len(rows):
        raise RuntimeError('Invalid trials retained in diagnostic record')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    options = parser.add_mutually_exclusive_group()
    options.add_argument('--part', choices=PARTS)
    options.add_argument('--merge', type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    if not args.merge:
        simulate([args.part] if args.part else list(PARTS), args.output)
    if not args.part:
        merge(args.merge or args.output, args.output)


if __name__ == '__main__':
    main()
