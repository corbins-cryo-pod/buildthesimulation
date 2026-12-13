"""Create a compact, static viewer dataset from the solver outputs."""
import csv
import json
import sys
from pathlib import Path
work = Path(sys.argv[1])
root = Path('public/models/cortex/validation/culture')
alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
def read(name):
    with (work / (name + '.csv')).open() as f:
        return list(csv.DictReader(f))
def sheet(name):
    values = read(name)
    assert len(values) == 10000
    codes = []
    for i, row in enumerate(values):
        assert int(row['cell_id']) == i + 1 and int(row['invalid']) == 0
        site = int(row['contact_zero_based'])
        x = site % 385 - int(float(row['ais_x_um']) / 10)
        y = site // 385 - int(float(row['ais_y_um']) / 10)
        step = round(float(row['lowest_hit_uA']) / .025)
        assert -3 <= x <= 3 and -3 <= y <= 3 and 1 <= step <= 48
        status = int(row['class']) + 4*int(row['first_class']) + 16*int(row['old_class'])
        codes.append(alphabet[status] + alphabet[7*(y+3)+x+3] + alphabet[step])
    return ''.join(codes)
data = dict(version=1, primary=sheet('active'), spaced=sheet('spaced'), patterns=[], waves={})
joint = read('joint')
assert len(joint)==22
diag = read('diagnostic') if (work / 'diagnostic.csv').exists() else joint[:7]
for size in sorted({int(j['requested']) for j in joint}):
    subset = [r for r in joint if int(r['requested']) == size]
    mask = (work / f'mask-1-{size}.txt').read_text()
    assert len(mask)==10000 and set(mask) <= set('0123')
    assert mask.count('3')==int(subset[0]['target_hits'])
    assert mask.count('1')==int(subset[0]['off_veto'])
    assert mask.count('3')+mask.count('2')==size
    packed = ''.join(alphabet[int(mask[i:i+3],4)] for i in range(0,len(mask),3))
    runs = [[int(r[k]) for k in ('target_hits','off_hits','off_veto')] for r in subset]
    ext = next(row for row in diag if int(row['requested'])==size)
    assert all(ext[k]==v for k,v in subset[0].items())
    distal = [int(ext[k]) for k in ('target_distal','off_distal')]
    data['patterns'].append(dict(n=size, mask=packed, runs=runs, distal=distal))
for size in (1,1000,4706,9412):
    wave=read(f'wave-{size}')
    assert len(wave)==500
    data['waves'][size] = [[round(float(r[k]),1) for k in ('soma','tip')] for r in wave[:300:2]]
(root/'active.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
