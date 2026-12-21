"""Build a metadata-only eligibility frame. No voltage, AP or response filtering."""
import collections
import json
import pathlib
import time
import urllib.parse
import urllib.request


def query(criteria):
    url = 'https://api.brain-map.org/api/v2/data/query.json?' + urllib.parse.urlencode({'criteria': criteria})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=60) as response:
                result = json.load(response)
            if not result['success'] or len(result['msg']) != int(result['total_rows']):
                raise ValueError('incomplete RMA result')
            return result['msg']
        except (OSError, ValueError):
            if attempt == 2:
                raise
            time.sleep(3 + 5 * attempt)


def frame():
    rows = query("model::ApiCellTypesSpecimenDetail,rma::options[num_rows$eq'all']")
    cells = []
    for r in rows:
        if str(r['donor__species']).lower() != 'homo sapiens' or not r['donor__id']:
            continue
        cells.append(dict(cell=int(r['specimen__id']), donor=int(r['donor__id']),
                          layer=str(r['structure__layer']), dendrite=r['tag__dendrite_type']))
    if not cells or len({r['cell'] for r in cells}) != len(cells):
        raise RuntimeError('Check RMA response format and species labels.')
    return sorted(cells, key=lambda r: r['cell'])


if __name__ == '__main__':
    cells = frame()
    count = collections.Counter((r['layer'], r['dendrite']) for r in cells)
    print('Human cells, donors:', len(cells), len({r['donor'] for r in cells}))
    print(count)
    print('Study cells:', [r for r in cells if r['cell'] in (571654895, 601927090)])
    target = pathlib.Path('artifacts/selectivity-cohort')
    target.mkdir(parents=True, exist_ok=True)
    (target/'frame.json').write_text(json.dumps(cells, separators=(',', ':')))


def split(cells):
    """Freeze by whole donor, including every fit in the site's 16-cell library."""
    import hashlib
    prior = [508378649, 508417989, 526734407, 528038990, 529807751, 529878215,
             531520637, 531526539, 541536216, 541563728, 548457754, 569844159,
             571500474, 571654895, 601927090, 614651270]
    known = {i['cell']: i['donor'] for i in cells if i['cell'] in prior}
    if sorted(known) != prior:
        raise ValueError('Incomplete model donor provenance')
    eligible = collections.defaultdict(list)
    for c in cells:
        if c['layer'] == '3' and c['dendrite'] == 'aspiny' and c['donor'] not in known.values():
            eligible[c['donor']].append(c['cell'])
    key = lambda donor: hashlib.sha256(f'bts-phase2-v1/{donor}'.encode()).hexdigest()
    ordered = sorted(eligible, key=key)
    if len(ordered) != 13:
        raise ValueError('Source frame changed. Use the locked list for replay.')
    return dict(source='Allen Cell Types Database', species='Homo sapiens', layer='3',
                dendrite='aspiny', exposure=known,
                development=[dict(donor=i, cell=min(eligible[i])) for i in ordered[:9]],
                reservedDonors=ordered[9:], sameCell=dict(cell=601927090, donor=known[601927090]))
