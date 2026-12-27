"""Optional import, run from the project root. Never run during site builds."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen
import json, sys, time
root = Path(sys.argv[1])
allen = root/'allen'
nmo = root/'nmo'
for folder in (allen,nmo):
    (folder/'swc').mkdir(parents=True,exist_ok=True)

def fetch(url, dest):
    if not dest.exists():
        for i in range(3):
            try:
                with urlopen(url,timeout=45) as res:
                    data = res.read()
                dest.write_bytes(data)
                break
            except OSError:
                if i == 2: raise
                time.sleep(2**i)
    return dest

def neuromorpho(row):
    i, label, url = row
    item = json.loads(fetch('https://neuromorpho.org/api/neuron/id/'+str(i), nmo/f'{i}.json').read_bytes())
    assert item['neuron_id'] == i
    fetch(url,nmo/'swc'/f'{i}.swc')
    return {**item,'type':label,'swc_url':url}

def specimen(row):
    if row.get('nrwkf__id'):
        url = 'https://api.brain-map.org/api/v2/well_known_file_download/'+str(row['nrwkf__id'])
        fetch(url,allen/'swc'/f"{row['specimen__id']}.swc")

with ThreadPoolExecutor(4) as pool:
    selection = json.loads(Path(__file__).with_name('selection.json').read_text())
    (nmo/'index.json').write_text(json.dumps(list(pool.map(neuromorpho,selection))))
    table = fetch('https://api.brain-map.org/api/v2/data/query.json?criteria=model::ApiCellTypesSpecimenDetail,rma::options%5Bnum_rows$eq%27all%27%5D',allen/'index.json')
    data = json.loads(table.read_bytes())
    assert data['success'] and len(data['msg']) == data['total_rows']
    list(pool.map(specimen, data['msg']))
