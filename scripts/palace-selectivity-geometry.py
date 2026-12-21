"""Audit the locked 601927090 mesh family, independent of NEURON and JavaScript.

Run python scripts/palace-selectivity-geometry.py native-output --extension
after extracting the native artifacts. Omit --extension to check only the
10, 5 and 2.5 µm meshes. The JSON report is written to standard output.
"""
from argparse import ArgumentParser
from bisect import bisect_right
from collections import defaultdict
from hashlib import sha256
import gzip
import json
from math import dist, fsum, hypot, isclose, isfinite, pi
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSET = ROOT / 'public/models/cortex/library/allen601927090-10.json.gz'
BASE_HASH = '457fe99ff57078c906244322f80468f36e1a05cd8d30cc7fdb5d6913d8f4a4de'


def check(condition, message):
    if not condition:
        raise ValueError(message)


def read(path, digest):
    content = path.read_bytes()
    check(sha256(content).hexdigest() == digest, f'Unexpected digest for {path.name}')
    return json.loads(gzip.decompress(content))


def group(data, mesh):
    """Verify node ordering, segment mapping and the analytic tapered cable."""
    check(list(data['variants']) == [str(mesh)], 'Wrong variant or mixed payload')
    nodes = data['variants'][str(mesh)]
    ra = data['fit']['passive'][0]['ra']
    sections, result = defaultdict(list), {}
    for index, n in enumerate(nodes):
        p = n['parent']
        check((index == 0 and p == -1 and n['edgeUs'] == 0)
              or (0 <= p < index and isfinite(n['edgeUs']) and n['edgeUs'] > 0),
              f"Non-tree edge at {n['id']}")
        sections[n['sectionId']].append((index, n))
    check(len(sections) == 32 and nodes[0]['kind'] == 'soma', 'Section or root changed')
    for name, pairs in sections.items():
        total = len(pairs)-1
        at = pairs[0][0]
        group_nodes = [p[1] for p in pairs]
        check(total > 0 and total % 2 == 1, f'{name} needs an odd physical segment count')
        check(name != 'soma[0]' or total == 1, 'Unexpected soma segmentation')
        parent = group_nodes[0]['parent']
        attach = None if parent < 0 else nodes[parent]['id']
        check(attach is None or attach == 'soma[0]:0' or attach.endswith(':junction'),
              f'{name} attached away from an allowed junction')
        arc, shape = [], []
        analytic_r = max_area_error = 0.
        for k, (index, n) in enumerate(pairs):
            check(at+k == index and (k == 0 or n['parent'] == index-1), f'{name} has a broken chain')
            if k == total:
                check(n['id'] == name+':junction' and n['kind'] == 'junction' and n['sectionX'] == 1
                      and n['areaUm2'] == n['lengthUm'] == n['diameterUm'] == 0
                      and dist(shape[-1][:3], n['centerUm']) < 1e-8, f'Invalid junction on {name}')
                continue
            check(n['id'] == f'{name}:{k}' and n['areaUm2'] > 0 and n['diameterUm'] > 0
                  and isclose(n['sectionX'], (k+.5)/total, abs_tol=1e-12), f'Bad segment mapping on {name}')
            check(0 < n['lengthUm'] and (n['kind'] == 'soma' or n['lengthUm'] <= mesh + 1e-6),
                  f'Segment exceeds limit on {name}')
            path, diameter = n['pathUm'], n['pathDiameterUm']
            check(len(path) == len(diameter) >= 2 and path[0] == n['startUm'] and path[-1] == n['endUm']
                  and min(diameter) > 0, f'Invalid radius or end location on {name}')
            if shape:
                check(dist(shape[-1], path[0]+[diameter[0]]) < 1e-8, f'Path gap on {name}')
            else:
                shape.append(path[0]+[diameter[0]])
                arc.append(0.)
            # A frustum with endpoint diameters d0,d1 has lateral area
            # pi*(d0+d1)*slant/2 and integral axial resistance proportional to 1/(d0*d1).
            area = 0.
            for a, b, d0, d1 in zip(path, path[1:], diameter, diameter[1:]):
                length = dist(a, b)
                check(length > 0, f'Degenerate frustum on {name}')
                arc.append(arc[-1]+length)
                shape.append(b+[d1])
                area += pi*(d0+d1)*hypot(length, (d1-d0)/2)/2
                analytic_r += .04*ra*length/(pi*d0*d1)  # Ω cm, µm → MΩ
            max_area_error = max(max_area_error, abs(area/n['areaUm2']-1))
        # The soma has a single voltage at its midpoint and only a distal
        # half-edge. All other sections include both terminal half-edges.
        if parent < 0:
            analytic_r /= 2
        resistance = fsum(1/n['edgeUs'] for n in group_nodes if n['edgeUs'])
        resistance_error = abs(analytic_r/resistance-1)
        # SWC path points have single-precision coordinates. The exact 30 µm
        # stub lengths round slightly differently when measured from xyz.
        check(max(max_area_error, resistance_error) < 1e-6, f'Frustum mismatch on {name}')
        result[name] = dict(parent=attach, kind=group_nodes[0]['sectionType'], arc=arc, shape=shape,
                            areaUm2=fsum(n['areaUm2'] for n in group_nodes),
                            lengthUm=fsum(n['lengthUm'] for n in group_nodes), resistanceMOhm=resistance,
                            areaTolerance=max_area_error, resistanceTolerance=resistance_error)
        for n in group_nodes[:-1]:
            check(dist(point(result[name], n['sectionX'])[:3], n['centerUm']) < 1e-6,
                  f'Field location changed on {name}')
    for i in [0, 1]:
        stub = result[f'axon_stub[{i}]']
        check(isclose(stub['lengthUm'], 30, abs_tol=1e-6) and all(x[3] == 1 for x in stub['shape']),
              'Unexpected directed axon stub')
    return result


def point(section, x):
    arc, shape = section['arc'], section['shape']
    t = x*arc[-1]
    i = min(bisect_right(arc, t), len(arc)-1)
    f = (t-arc[i-1])/(arc[i]-arc[i-1])
    return [a + (b-a)*f for a, b in zip(shape[i-1], shape[i])]


def compare(base, other):
    check(base.keys() == other.keys(), 'Section identity changed')
    report = {}
    for key in ('areaUm2', 'lengthUm', 'resistanceMOhm'):
        peak = max(abs(base[name][key]-other[name][key]) for name in base)
        check(peak < 1e-7, f'{key} changed under refinement')
        report[key] = peak
    geometry = 0.
    for name, a in base.items():
        b = other[name]
        check(a['parent'] == b['parent'] and a['kind'] == b['kind'], f'Attachment or type changed on {name}')
        # Check both sets of polyline breakpoints so a dropped bend cannot hide
        # between matching section endpoints. Fourth component is diameter.
        for one, two in ((a,b), (b,a)):
            for t, p in zip(one['arc'], one['shape']):
                geometry = max(geometry, dist(p, point(two, t/one['arc'][-1])))
    check(geometry < 1e-6, 'Section path or diameter profile changed')
    report['pathAndDiameterUm'] = geometry
    return report


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path)
    parser.add_argument('--extension', action='store_true')
    args = parser.parse_args()
    base = read(ASSET, BASE_HASH)
    origin = group(base, 10)
    report = {}
    for mesh in [10, 5, 2.5] + ([1.25] if args.extension else []):
        name = 'summary-extension.json' if mesh == 1.25 else 'summary.json'
        metadata = json.loads((args.directory/name).read_text())['meshes'][str(mesh)]
        data = read(ASSET if mesh == 10 else args.directory/f'allen601927090-{mesh}.json.gz', metadata['sha256'])
        check({k:v for k,v in data.items() if k != 'variants'} == {k:v for k,v in base.items() if k != 'variants'},
              'Mesh source, fit or generator differs')
        sections = group(data, mesh)
        nodes = len(data['variants'][str(mesh)])
        area = fsum(s['areaUm2'] for s in sections.values())
        check(nodes == metadata['nodes'] and len(sections) == metadata['sections']
              and nodes-len(sections) == metadata['membranes'] and isclose(area, metadata['areaUm2']),
              'Manifest does not describe this mesh')
        report[str(mesh)] = dict(nodes=nodes, sections=len(sections), areaUm2=area,
                                 maxSectionDifference=compare(origin, sections),
                                 maxRelativeAreaError=max(s['areaTolerance'] for s in sections.values()),
                                 maxRelativeResistanceError=max(s['resistanceTolerance'] for s in sections.values()))
    print(json.dumps(report, indent=2, allow_nan=False))


if __name__ == '__main__':
    main()
