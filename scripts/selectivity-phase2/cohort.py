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
