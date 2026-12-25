"""Recreate recordings.json with Python 3 in an empty directory.
Run python extract.py [path/to/ALL_ISIs.csv]. Without an argument the exact
versioned public file is fetched. No external Python dependencies.
"""
import csv, hashlib, io, json, sys
from itertools import accumulate
from pathlib import Path
from urllib.request import urlopen

url = 'https://ndownloader.figshare.com/files/46053870'
digest = '1010fd788a79d8aaec85319441580ac4c07d56f648b19024183152c821a7e6b1'
raw = Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else urlopen(url, timeout=60).read()
if hashlib.sha256(raw).hexdigest() != digest:
    raise ValueError('Source version mismatch')
source = list(csv.DictReader(io.StringIO(raw.decode('utf-8-sig'))))
examples = [
    ('SA-I', 'SC-36-2', [2,3,4]),
    ('SA-II','SC-38-6', [3,5,7]),
    ('FA-II','SC-19-1', [8,4,11]),
    ('HFA','SC-35-3', [2,3,6]),
    ('Field','SC-47-4',[4,6,5]),
    ('CT','SC2-03-01',[7,1,3]),
]
gestures = [('attention','Tapping'),('love','Stroking'),('sadness','Holding')]
length = 8000
result = {
 'credit':'Adapted from Shan Xu (2024), Models and data, Figshare v1, CC BY 4.0. Intervals accumulated, aligned and cropped.',
 'doi':'https://doi.org/10.6084/m9.figshare.25739310.v1',
 'license':'CC BY 4.0',
 'licenseURL':'https://creativecommons.org/licenses/by/4.0/',
 'licenseMetadata':'https://api.datacite.org/dois/10.6084/m9.figshare.25739310.v1',
 'paper':'https://doi.org/10.1109/TAFFC.2024.3435060',
 'sourceFile':'ALL_ISIs.csv','url':url,'sha256':digest,
 'method':'Human radial nerve microneurography during forearm touch. Cumulative interval endpoints relative to each recording’s first endpoint, 0 to <8 s. Contact onset unavailable. Independent trials, no voltage samples. Labels follow the source CSV. The authors excluded SA-I from their classification analysis. Clips are examples, not group averages.',
 'gestures':{'Tapping':'Repeated groups of index-finger taps','Stroking':'Light back-and-forth fingertip strokes','Holding':'Sustained hold with gentle squeezing'},
 'durationMs':length,'records':[]
}
for kind, unit, trials in examples:
    for trial,(stimulus,gesture) in zip(trials,gestures):
        selected = [r for r in source if r['UnitName']==unit and int(r['StimNumber'])==trial]
        assert selected and all(r['Stimulus']==stimulus and r['UnitType']==kind for r in selected)
        intervalValues = [float(r['isi.sec'])*1000 for r in selected]
        ms = [round(v) for v in intervalValues]
        assert all(abs(a-b)<1e-6 and b>0 for a,b in zip(intervalValues,ms))
        # Follow the authors' SVM_classification.py cumulative interval method.
        # The first listed endpoint, not an invented spike preceding it, sets t=0.
        ends = list(accumulate(ms))
        times = [t-ends[0] for t in ends if t-ends[0] < length]
        assert ends[-1]-ends[0]>=length and times[0]==0
        assert [b-a for a,b in zip(times,times[1:])]==ms[1:len(times)]
        assert times[-1]+ms[len(times)]>=length
        result['records'].append(dict(type=kind,unit=unit,trial=trial,stimulus=stimulus,
            gesture=gesture,spikesMs=times,count=len(times)))
        print(kind, unit, trial, gesture, len(times), times[-1])
Path('recordings.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n', encoding='utf-8')
